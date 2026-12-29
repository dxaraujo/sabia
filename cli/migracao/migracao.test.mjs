// node --test   (nesta pasta) — a migração do Sabiá 2 para o 3 no `sabia atualizar` (F06).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { acertarAdrs, acertarIds } from "../atualizacao/ids.mjs";
import { faltaNaMao } from "../atualizacao/index.mjs";
import { cfgComEquipe, conferirPas, converterPas, moverAdrs } from "../atualizacao/sabia2.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "migracao-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const exec = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8" });
const git = (p, ...a) => { const r = exec("git", ["-C", p, ...a]); assert.equal(r.status, 0, r.stderr); return r.stdout; };
const CAB = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n";
const SABIA2 = { produto: ".sabia/planejamento", branch_base: "develop", adr: "docs/adr", alvos: ["kiro"] };

/** Um projeto do Sabiá 2 com git: backlog, ficha, épico, ata, spec, ADR, teste com marca e commits com ids. */
function projeto(nome) {
  const p = path.join(raiz, nome), arq = {
    ".sabia/config/agentes.json": JSON.stringify(SABIA2),
    ".sabia/planejamento/backlog.md": "# Backlog\n" + CAB + "| EP-03 | Bloqueio | épico | fatiado | | | | | ana | 612010 | | | 2026-10-01 | |\n| FT-031 | Bloquear | fatia | em-andamento | | M | caio | EP-03 | ana | 4512 | | | 2026-10-02 | |\n| FT-0310 | Outra | fatia | nova | | | | | ana | | | | 2026-10-02 | |\n| AT-004 | Boletos | sustentação | nova | | | | | ana | | | | 2026-10-03 | |\n",
    ".sabia/planejamento/fatias/FT-031-bloquear-conta.md": "# FT-031 · Bloquear\n\n**Tipo:** fatia · **Pai:** EP-03\n",
    ".sabia/planejamento/epicos/EP-03-bloqueio/pitch.md": "# EP-03 · Bloqueio\n",
    ".sabia/planejamento/atas/ATA-07-2026-12-01-kickoff.md": "---\ntitle: kickoff\n---\n**Item:** EP-03 · FT-031\n",
    ".kiro/specs/ft-031-bloquear-conta/status.md": "# FT-031\n",
    "docs/adr/0007-banco-de-filas.md": "# 0007 Banco de filas\nOrigem FT-031\n",
    "src/test/BloqueioTest.java": "@DisplayName(\"FT-031 CT-01 bloqueia\") class T {}\n",
  };
  for (const [f, c] of Object.entries(arq)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), c); }
  git(p, "init", "-q", "-b", "develop");
  git(p, "-c", "user.email=a@x", "-c", "user.name=A", "add", ".");
  git(p, "-c", "user.email=a@x", "-c", "user.name=A", "commit", "-qm", "feat(FT-031): bloquear a conta");
  git(p, "-c", "user.email=a@x", "-c", "user.name=A", "commit", "-q", "--allow-empty", "-m", "docs: sem id");
  return p;
}

test("F06 a equipe no agentes.json: a sigla em minúsculas, sem produto e branch_base na raiz", () => {
  assert.deepEqual(cfgComEquipe(SABIA2, "PAB"), { adr: "docs/adr", alvos: ["kiro"], equipes: [{ sigla: "pab", nome: "pab", planejamento: ".sabia/planejamento", branch_base: "develop" }] });
  for (const ruim of ["", "pa", "ft", "pabxyzwklmn"]) assert.throws(() => cfgComEquipe(SABIA2, ruim), /sigla/, ruim);
  assert.throws(() => cfgComEquipe({ ...SABIA2, produto: "docs/produto" }, "pab"), /o Sabiá 3 o quer em \.sabia\/planejamento/);
});

test("os ids ganham a sigla: nos arquivos do Sabiá, nos nomes e nas marcas dos testes; o resto do código, os endereços e o git ficam; de novo, nada", () => {
  const p = projeto("ids"), ler = (f) => fs.readFileSync(path.join(p, f), "utf8"), w = (f, t) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); };
  const EQ = { sigla: "pab", planejamento: ".sabia/planejamento" };
  w(".sabia/local/loop-ft-031.json", '{"id":"FT-031","branch":"feature/FT-031-bloquear"}');
  w(".sabia/toolkits/t/skills/x.md", "ex.: FT-031\n");
  w("openspec/changes/archive/2026-11-01-ft-031-bloquear/nota.md", "FT-031 e RF-031, em https://git/x/-/tree/FT-031-bloquear e em archive/2026-11-01-ft-031-bloquear; FT-099 não é item\r\n");
  w("src/Bloqueio.java", "// FT-031: fica como está\n"); git(p, "add", "."); git(p, "-c", "user.email=a@x", "-c", "user.name=A", "commit", "-qm", "x");
  const linhas = acertarIds(p, EQ);
  assert.equal(linhas.length, 1);
  assert.match(linhas[0], /^5 ids com a sigla .* e 6 nomes, com as marcas CT-nn de 1 arquivos de teste$/);
  assert.match(ler(".sabia/planejamento/backlog.md"), /\| pab-ep-03 \| [\s\S]*\| pab-ft-031 \| [^\n]*\| pab-ep-03 \|[\s\S]*\| pab-ft-0310 \|[\s\S]*\| pab-at-004 \|/);
  assert.match(ler(".sabia/planejamento/fatias/pab-ft-031-bloquear-conta.md"), /^# pab-ft-031 · Bloquear\n\n.*\*\*Pai:\*\* pab-ep-03/);
  assert.ok(fs.existsSync(path.join(p, ".sabia/planejamento/epicos/pab-ep-03-bloqueio/pitch.md")) && fs.existsSync(path.join(p, ".kiro/specs/pab-ft-031-bloquear-conta/status.md")));
  assert.equal(ler(".sabia/planejamento/atas/pab-ata-07-2026-12-01-kickoff.md"), "---\ntitle: kickoff\n---\n**Item:** pab-ep-03 · pab-ft-031\n");
  assert.equal(ler("openspec/changes/archive/2026-11-01-pab-ft-031-bloquear/nota.md"), "pab-ft-031 e RF-031, em https://git/x/-/tree/FT-031-bloquear e em archive/2026-11-01-pab-ft-031-bloquear; FT-099 não é item\r\n");
  assert.equal(ler(".sabia/local/loop-pab-ft-031.json"), '{"id":"pab-ft-031","branch":"feature/FT-031-bloquear"}');
  assert.equal(ler("src/test/BloqueioTest.java"), '@DisplayName("pab-ft-031 CT-01 bloqueia") class T {}\n');
  assert.deepEqual([ler("src/Bloqueio.java"), ler(".sabia/toolkits/t/skills/x.md")], ["// FT-031: fica como está\n", "ex.: FT-031\n"]);
  assert.deepEqual([acertarIds(p, EQ), acertarIds(p, { sigla: "pab", planejamento: ".sabia/planejamento/pab" })], [[], []]);
  // o destino que já existe não é sobrescrito, e a branch aberta com o id antigo fica para a pessoa
  w(".sabia/planejamento/fatias/FT-031-bloquear-conta.md", "outra\n");
  assert.match(acertarIds(p, EQ)[1], /pab-ft-031-bloquear-conta\.md já existe: junte nele o .*FT-031-bloquear-conta\.md/);
  assert.match(ler(".sabia/planejamento/fatias/pab-ft-031-bloquear-conta.md"), /Bloquear/);
  w(".sabia/config/agentes.json", JSON.stringify(cfgComEquipe(SABIA2, "pab"))); git(p, "branch", "feature/FT-031-bloquear"); git(p, "branch", "feature/FT-0310");
  assert.deepEqual(faltaNaMao(p).filter((x) => x.includes("renomeie")), ["a branch feature/FT-031-bloquear tem o id sem a sigla: renomeie para feature/pab-ft-031-bloquear"]);
});

test("o ADR ganha a sigla no nome, no título e em quem o cita", () => {
  const p = projeto("adr-sigla"), a = path.join(p, ".sabia/adr"); fs.mkdirSync(a, { recursive: true });
  fs.writeFileSync(path.join(a, "0007-banco-de-filas.md"), "# 0007 · Banco de filas\n"); fs.writeFileSync(path.join(a, "0008-x.md"), "# 0008\nTroca a [0007](0007-banco-de-filas.md), de 0007\n");
  const eq = { sigla: "pab", planejamento: ".sabia/planejamento" }; fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), "{}");
  assert.match(acertarAdrs(p, eq)[0], /^2 ADRs com a sigla/);
  assert.deepEqual([fs.readdirSync(a), fs.readFileSync(path.join(a, "pab-0007-banco-de-filas.md"), "utf8"), fs.readFileSync(path.join(a, "pab-0008-x.md"), "utf8"), acertarAdrs(p, eq)],
    [["pab-0007-banco-de-filas.md", "pab-0008-x.md"], "# pab-0007 · Banco de filas\n", "# pab-0008\nTroca a [0007](pab-0007-banco-de-filas.md), de 0007\n", []]);
});

test("F06 os ADRs vão para .sabia/adr/ pelo git mv, com o nome de hoje", () => {
  const p = projeto("adr");
  const r = moverAdrs(p, SABIA2, exec);
  assert.deepEqual([r.cfg.adr, r.movidos], [".sabia/adr", [{ de: "docs/adr/0007-banco-de-filas.md", para: ".sabia/adr/0007-banco-de-filas.md" }]]);
  assert.match(git(p, "status", "--porcelain"), /^R  docs\/adr\/0007-banco-de-filas\.md -> \.sabia\/adr\/0007-banco-de-filas\.md/m);
  assert.deepEqual(moverAdrs(p, { adr: ".sabia/adr" }, exec).movidos, []);
});

const CCM = { nome: "Alfa", id: "_PA", time: { nome: "T", id: "_T", categoria: { nome: "C", id: "_C" } }, tipos: { ib: {} }, iteracoes: { "2026/Sprint 01": { id: "_I", planos: {} } }, backlog: { nome: "Backlog", id: "_B", plano: { nome: "Backlog", id: "_P" } }, horas: { "time-code": "x" } };
const comPa = (nome, pa) => { const p = path.join(raiz, nome), f = path.join(p, ".sabia/config/elm/pa_alfa.json"); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof pa === "string" ? pa : JSON.stringify(pa)); return { p, ler: () => JSON.parse(fs.readFileSync(f, "utf8")), texto: () => fs.readFileSync(f, "utf8") }; };
const eq = (...s) => ({ equipes: s.map((sigla) => ({ sigla })), elm: { pa: "alfa" } });

test("F12 o pa do Sabiá 2 vira ccm.equipes.<sigla>, sem mudar valor; de novo, nada; com várias equipes, só avisa", () => {
  const { p, ler, texto } = comPa("pa-conv", { ccm: CCM, rm: { nome: "R" } }), antes = texto();
  assert.match(conferirPas(p, eq("pab")).join(), /formato anterior, com time, backlog, iteracoes em ccm/);
  assert.deepEqual(converterPas(p, eq("pab"), { gravar: false }), [".sabia/config/elm/pa_alfa.json"]);
  assert.deepEqual(converterPas(p, eq("cor", "pag")), []);
  assert.equal(texto(), antes);
  converterPas(p, eq("PAB"));
  const { time, backlog, iteracoes, ...comum } = CCM;
  assert.deepEqual(ler(), { ccm: { ...comum, equipes: { pab: { time, backlog, iteracoes } } }, rm: { nome: "R" } });
  assert.deepEqual(Object.keys(ler().ccm), ["nome", "id", "equipes", "tipos", "horas"]);
  assert.deepEqual([converterPas(p, eq("pab")), conferirPas(p, eq("pab"))], [[], []]);
  // a ordem das chaves não importa, e o fim de linha do Windows fica
  const w = comPa("pa-crlf", JSON.stringify({ ccm: { backlog: CCM.backlog, nome: "Alfa", time: CCM.time } }, null, 2).replace(/\n/g, "\r\n"));
  converterPas(w.p, eq("pab"));
  assert.deepEqual([w.ler().ccm, /[^\r]\n/.test(w.texto())], [{ equipes: { pab: { time: CCM.time, backlog: CCM.backlog } }, nome: "Alfa" }, false]);
});

test("F12 a conferência do pa: a equipe que falta, a que sobra, o campo vazio, o arquivo ausente e o JSON inválido", () => {
  const { time, backlog, iteracoes: _i, ...comum } = CCM;
  const { p } = comPa("pa-conf", { ccm: { ...comum, equipes: { cor: { time }, xyz: { time, backlog } } } });
  assert.deepEqual(conferirPas(p, eq("cor", "pag")).map((x) => x.replace(/^\S+: /, "")), ["falta ccm.equipes.cor.backlog", "a equipe xyz não está no agentes.json", "falta a equipe pag em ccm.equipes"]);
  assert.match(conferirPas(comPa("pa-ruim", "{").p, eq("cor")).join(), /JSON inválido/);
  assert.deepEqual(conferirPas(path.join(raiz, "sem-pa"), { equipes: [{ sigla: "cor" }], elm: false }), []);
  assert.match(conferirPas(path.join(raiz, "sem-pa"), eq("cor")).join(), /pa_alfa\.json não existe/);
});
