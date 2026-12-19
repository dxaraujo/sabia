// node --test   (nesta pasta) — a migração do Sabiá 2 para o 3 no `sabia atualizar` (F06).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { cfgComEquipe, conferirPas, converterPas, levantamento, moverAdrs, orientacao, TITULOS_EWM, verificar } from "./migracao.mjs";
import * as s from "./sabia.mjs";
import { statusDoProjeto } from "./status.mjs";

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

test("F06 a equipe no agentes.json: a sigla em minúsculas, ids_com_sigla false, sem produto e branch_base na raiz", () => {
  assert.deepEqual(cfgComEquipe(SABIA2, "PAB"), { adr: "docs/adr", alvos: ["kiro"], equipes: [{ sigla: "pab", nome: "pab", planejamento: ".sabia/planejamento", branch_base: "develop" }], ids_com_sigla: false });
  for (const ruim of ["", "pa", "ft", "pabxyzwklmn"]) assert.throws(() => cfgComEquipe(SABIA2, ruim), /sigla/, ruim);
  assert.throws(() => cfgComEquipe({ ...SABIA2, produto: "docs/produto" }, "pab"), /o Sabiá 3 o quer em \.sabia\/planejamento/);
});

test("F06 o levantamento: ids, arquivos, o que renomear, commits, EWM e marcas, sem mudar nada", () => {
  const p = projeto("lev"), antes = git(p, "status", "--porcelain");
  const lev = levantamento(p, { sigla: "pab", exec, adr: "docs/adr" });
  assert.deepEqual(lev.ids.map((x) => `${x.antigo}→${x.novo}`), ["AT-004→pab-at-004", "ATA-07→pab-ata-07", "EP-03→pab-ep-03", "FT-031→pab-ft-031", "FT-0310→pab-ft-0310"]);
  assert.ok(lev.arquivos.some((x) => x.arquivo === ".sabia/planejamento/fatias/FT-031-bloquear-conta.md"));
  assert.deepEqual(lev.renomear.map((x) => x.para), [".sabia/planejamento/fatias/pab-ft-031-bloquear-conta.md", ".sabia/planejamento/epicos/pab-ep-03-bloqueio",
    ".sabia/planejamento/atas/pab-ata-07-2026-12-01-kickoff.md", ".kiro/specs/pab-ft-031-bloquear-conta", "docs/adr/pab-0007-banco-de-filas.md"]);
  assert.deepEqual(lev.commits.map((c) => c.assunto), ["feat(FT-031): bloquear a conta"]);
  assert.deepEqual(lev.ewm.map((x) => [x.antigo, x.ib]), [["EP-03", "612010"], ["FT-031", "4512"]]);
  assert.deepEqual(lev.marcas, [{ arquivo: "src/test/BloqueioTest.java", n: 1 }]);
  assert.equal(git(p, "status", "--porcelain"), antes);  // nada mudou
  const md = orientacao(lev, { base: "develop" });
  for (const x of ["# Migração para o Sabiá 3 — a sigla `pab`", "| FT-031 | pab-ft-031 |", "`git push --force-with-lease`", "`npx sabia migracao verificar --gravar`", "| `docs/adr/0007-banco-de-filas.md` | `docs/adr/pab-0007-banco-de-filas.md` |"])
    assert.ok(md.includes(x), x);
});

test("F06 os ADRs vão para .sabia/adr/ pelo git mv, com o nome de hoje", () => {
  const p = projeto("adr");
  const r = moverAdrs(p, SABIA2, exec);
  assert.deepEqual([r.cfg.adr, r.movidos], [".sabia/adr", [{ de: "docs/adr/0007-banco-de-filas.md", para: ".sabia/adr/0007-banco-de-filas.md" }]]);
  assert.match(git(p, "status", "--porcelain"), /^R  docs\/adr\/0007-banco-de-filas\.md -> \.sabia\/adr\/0007-banco-de-filas\.md/m);
  assert.deepEqual(moverAdrs(p, { adr: ".sabia/adr" }, exec).movidos, []);
});

test("F06 o painel avisa enquanto ids_com_sigla é false", () => {
  const p = projeto("painel");
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify(cfgComEquipe(SABIA2, "pab")));
  const st = statusDoProjeto({ projeto: p, exec: () => ({ status: 1, stdout: "" }) });
  assert.ok(st.quadro.alertas.some((a) => a.tipo === "migracao" && a.mensagem.includes(".sabia/migracao-v3.md")));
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

test("F12 a orientação da migração traz o que falta no pa", () => {
  const p = projeto("pa-ori");
  assert.match(orientacao(levantamento(p, { sigla: "pab", exec }), { base: "develop" }), /## Configuração do ELM \(0\)\n\nO projeto não tem `pa`\./);
  fs.mkdirSync(path.join(p, ".sabia/config/elm")); fs.writeFileSync(path.join(p, ".sabia/config/elm/pa_alfa.json"), JSON.stringify({ ccm: CCM }));
  assert.match(orientacao(levantamento(p, { sigla: "pab", exec }), { base: "develop" }), /## Configuração do ELM \([12]\)\n\n- `?\.sabia\/config\/elm\/pa_alfa\.json: formato anterior/);
});

test("F20 a verificação: diz cada lugar sem a sigla, não vira a chave com algo faltando e vira com tudo certo", async () => {
  const p = projeto("ver"), bare = path.join(raiz, "ver.git"), G = (...a) => git(p, "-c", "user.email=a@x", "-c", "user.name=A", ...a);
  spawnSync("git", ["init", "-q", "--bare", bare]);
  const w = (f, c) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), typeof c === "string" ? c : JSON.stringify(c, null, 2) + "\n"); };
  w(".sabia/config/agentes.json", { ...cfgComEquipe(SABIA2, "pab"), adr: ".sabia/adr", elm: { pa: "alfa" } });
  w(".sabia/config/elm/pa_alfa.json", { ccm: { equipes: { pab: { time: { id: "t", categoria: { id: "c" } }, backlog: { id: "b" } } } } });
  w(".sabia/planejamento/sprints/2026/sprint-01.md", "# 2026/Sprint 01 · 2026-12-01 → 2026-12-12\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| FT-031 | desenvolvimento | caio | DEV 4600 | | |\n");
  w(".agents/skills/sa-status/SKILL.md", "ex.: FT-031\n");  // o exemplo nos textos do Sabiá não conta
  G("rm", "-rqf", "docs"); w(".sabia/adr/0007-banco-de-filas.md", "# 0007\n");
  G("add", "-A"); G("commit", "-qm", "chore: sabiá 3"); G("remote", "add", "origin", bare); G("push", "-q", "origin", "develop", "develop:feature/FT-031-bloquear");
  const partes = (v) => Object.fromEntries(v.problemas.map((x) => [x.parte, x.itens])), ver = () => verificar(p, { exec });
  let v = ver();
  assert.deepEqual(Object.keys(partes(v)), ["ids", "arquivos", "nomes", "commits", "branches", "EWM"]);
  assert.ok(!partes(v).arquivos.some((x) => x.startsWith(".agents/")));
  assert.deepEqual([partes(v).branches, partes(v).EWM], [["origin/feature/FT-031-bloquear"], ["IB 612010 (EP-03)", "IB 4512 (FT-031)", "DEV 4600 (FT-031)"]]);
  assert.match(partes(v).commits.join(), /feat\(FT-031\): bloquear a conta/);

  // a equipe troca tudo no repositório, menos a marca do teste; o backlog já não tem o id antigo, e ela ainda aparece
  const troca = (t) => t.replace(/(?<![\w-])(FT-0310|FT-031|EP-03|AT-004|ATA-07)(?!\w)/gi, (x) => `pab-${x.toLowerCase()}`);
  for (const f of git(p, "ls-files").trim().split("\n")) {
    const c = fs.readFileSync(path.join(p, f), "utf8"), novo = f.replace(/(^|\/)(FT-031|EP-03|ATA-07)-/gi, (_, a, x) => `${a}pab-${x.toLowerCase()}-`).replace("adr/0007", "adr/pab-0007");
    if (!f.endsWith(".java") && !f.startsWith(".agents")) fs.writeFileSync(path.join(p, f), troca(c));
    if (novo !== f) { fs.mkdirSync(path.dirname(path.join(p, novo)), { recursive: true }); fs.renameSync(path.join(p, f), path.join(p, novo)); }
  }
  for (const d of [".kiro/specs/ft-031-bloquear-conta", ".sabia/planejamento/epicos/EP-03-bloqueio"]) fs.rmSync(path.join(p, d), { recursive: true });
  assert.ok(ver().problemas.some((x) => x.mensagem === "há alteração sem commit"));
  G("add", "-A"); G("commit", "-qm", "chore: ids com a sigla pab");
  assert.ok(ver().problemas.some((x) => /daqui e a do remoto estão diferentes/.test(x.mensagem)));
  // a reescrita do histórico (aqui, um commit só) e a limpeza das branches
  const arvore = G("commit-tree", "HEAD^{tree}", "-m", "feat(pab-ft-031): bloquear a conta").trim();
  G("update-ref", "refs/heads/develop", arvore); G("push", "-qf", "origin", "develop"); G("push", "-q", "origin", ":feature/FT-031-bloquear");
  v = ver();
  assert.deepEqual([Object.keys(partes(v)), partes(v).arquivos], [["arquivos", "EWM"], ["src/test/BloqueioTest.java (1)"]]);
  w("src/test/BloqueioTest.java", '@DisplayName("pab-ft-031 CT-01 bloqueia") class T {}\n'); G("commit", "-qam", "test: marcas"); G("push", "-q", "origin", "develop");

  // sem a resposta da sa-elm a chave não vira; com um título antigo, também não
  const antes = { ...s.ctx }, saida = [], rodar = async (...a) => { saida.length = 0; return s.main(["migracao", "verificar", ...a, "--projeto", p]); }, cfg = () => JSON.parse(fs.readFileSync(path.join(p, ".sabia/config/agentes.json"), "utf8"));
  Object.assign(s.ctx, { exec: (c, a, o = {}) => spawnSync(c, a, { encoding: "utf8", ...o }), log: (x) => saida.push(x) });
  try {
    assert.deepEqual([await rodar("--gravar"), cfg().ids_com_sigla], [1, false]);
    assert.match(saida.join("\n"), /✗ EWM: 3 título\(s\) do EWM sem conferir[\s\S]*DEV 4600 \(pab-ft-031\)[\s\S]*a chave ids_com_sigla continua false/);
    const t = { 612010: "[pab-ep-03] Bloqueio", 4512: "[FT-031] Bloquear", 4600: "[DEV] pab-ft-031 Bloquear" };
    w(TITULOS_EWM, { titulos: t });
    assert.deepEqual([await rodar("--json"), JSON.parse(saida[0]).problemas], [1, [{ parte: "EWM", mensagem: "1 título(s) do EWM com id sem a sigla", itens: ["IB 4512: [FT-031] Bloquear"] }]]);
    w(TITULOS_EWM, { titulos: { ...t, 4512: "[pab-ft-031] Bloquear" } });
    assert.deepEqual([await rodar(), cfg().ids_com_sigla], [0, false]);  // sem --gravar, só relata
    assert.match(saida.join("\n"), /tudo com a sigla pab[\s\S]*--gravar/);
    const resto = { ...cfg(), ids_com_sigla: true };
    assert.deepEqual([await rodar("--gravar"), cfg()], [0, resto]);
    assert.deepEqual([await rodar("--gravar"), saida.join()], [0, "a migração já terminou: ids_com_sigla é true"]);
  } finally { Object.assign(s.ctx, antes); }
});
