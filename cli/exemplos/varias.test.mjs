// node --test   (nesta pasta) — o quinto exemplo: as quatro equipes no mesmo repositório e o Acompanhamento delas.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { after, before, test } from "node:test";
import { dadosDoAcompanhamento } from "../painel/acompanhamento.mjs";
import { gerarExemplos } from "../exemplos.mjs";

const HOJE = "2026-12-21", pasta = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-varias-")), raiz = path.join(pasta, "varias-equipes");
const exec = (cmd, a, o = {}) => (cmd === "git" ? spawnSync(cmd, a, { encoding: "utf8", ...o }) : { status: 1, stdout: "", stderr: "" });
before(() => { gerarExemplos(pasta, { hoje: HOJE }); });
after(() => fs.rmSync(pasta, { recursive: true, force: true }));

test("várias equipes: os quatro tipos lidos do remoto, com quem espera outra equipe e quem já pode voltar", () => {
  const { equipes } = dadosDoAcompanhamento({ projeto: raiz, exec, agora: new Date(`${HOJE}T12:00:00Z`) });
  assert.deepEqual(equipes.map((e) => [e.sigla, e.modo, e.escopo, e.atualizada]), [["frn", "scrum", "fechado", true], ["cob", "kanban", "aberto", true], ["ouv", "scrum", "aberto", true], ["fol", "kanban", "fechado", true]]);
  assert.deepEqual(equipes.map((e) => [e.parados.por_outra, e.parados.liberados]), [[1, 0], [0, 1], [0, 0], [0, 0]]);
  for (const e of equipes) {
    const a = e.acompanhamento, fechado = e.escopo === "fechado";
    assert.ok(a.feitos > 0 && a.janelas.mes.feitos > 0 && e.roadmap.releases.length, e.sigla);
    // só o escopo fechado tem percentual do projeto, planejado e previsão, agora e na data anterior
    for (const x of [a.pct, a.plan, a.previsao?.p85, a.janelas.mes.p85]) assert.equal(x != null, fechado, e.sigla);
    if (fechado) assert.ok(a.janelas.mes.pct < a.pct && a.curva.at(-1).pct === a.pct);
  }
  assert.equal(exec("git", ["-C", raiz, "status", "--porcelain"]).stdout, "");
});

test("várias equipes: o que a branch de cada item traga fica no planejamento da equipe do id", () => {
  const git = (...a) => exec("git", ["-C", raiz, ...a]).stdout.trim();
  const fora = git("for-each-ref", "--format=%(refname:short)", "refs/heads").split("\n").filter((b) => /-ft-/.test(b)).flatMap((b) => {
    return git("ls-tree", "-r", "--name-only", b).split("\n").map((f) => [f, f.match(/\/fatias\/([a-z0-9]+)-[^/]+\/status\.json$/)?.[1]])
      .filter(([f, sigla]) => sigla && !f.startsWith(`.sabia/planejamento/${sigla}/`)).map(([f]) => `${b}: ${f}`);
  });
  assert.deepEqual(fora, []);
});
