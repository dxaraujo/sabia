// node --test   (nesta pasta) — a migração do Sabiá 2 para o 3 no `sabia atualizar` (F06).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { cfgComEquipe, levantamento, moverAdrs, orientacao } from "./migracao.mjs";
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
  for (const ruim of ["", "pa", "ft", "pabxyz"]) assert.throws(() => cfgComEquipe(SABIA2, ruim), /sigla/, ruim);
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
  for (const x of ["# Migração para o Sabiá 3 — a sigla `pab`", "| FT-031 | pab-ft-031 |", "`git push --force-with-lease`", "vire `ids_com_sigla` para `true`", "| `docs/adr/0007-banco-de-filas.md` | `docs/adr/pab-0007-banco-de-filas.md` |"])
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
