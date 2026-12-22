import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { escopoDe, gravarModo, metaDe, modoAMigrar, modoDe, tipoDe } from "./modo.mjs";

const projeto = (arquivos) => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "modo-"));
  for (const [f, t] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); }
  return raiz;
};
const P = ".sabia/planejamento";

test("modo e escopo: o gravado vale; sem o campo, scrum com sprint, kanban sem, e escopo aberto; os nomes antigos valem", () => {
  const a = projeto({ [`${P}/acordos.json`]: JSON.stringify({ modo: "kanban", escopo: "fechado" }) });
  assert.deepEqual(tipoDe(a, P), { modo: "kanban", escopo: "fechado", meta: null, prazo: null, burnup: true });
  const b = projeto({ [`${P}/acordos.json`]: "{}", [`${P}/sprints/2026/sprint-01.md`]: "# Sprint" });
  assert.deepEqual([modoDe(b, P), escopoDe(b, P)], ["scrum", "aberto"]);
  const c = projeto({ [`${P}/acordos.json`]: JSON.stringify({ modo: "scrumban", escopo: "definido", meta: " desligar o legado ", prazo: "2027-04-02" }) });
  assert.deepEqual(tipoDe(c, P), { modo: "scrum", escopo: "fechado", meta: "desligar o legado", prazo: "2027-04-02", burnup: false });
  assert.equal(modoDe(projeto({}), P), "kanban");
  // a meta e o prazo são só do escopo fechado, e a data que não existe não vale
  assert.deepEqual(metaDe({ escopo: "aberto", meta: "x", prazo: "2027-04-02" }), { meta: null, prazo: null });
  assert.deepEqual(metaDe({ escopo: "fechado", meta: "x", prazo: "2027-02-30" }), { meta: "x", prazo: null });
});

test("modoAMigrar: a equipe com sprint vira scrum, a sem sprint pergunta, a que já tem os dois fica; gravarModo mantém o resto e o CRLF", () => {
  const raiz = projeto({
    "a/acordos.json": JSON.stringify({ $schema: "x", wip: { "em-andamento": 2 } }), "a/sprints/2026/sprint-03.md": "#",
    "b/acordos.json": JSON.stringify({ wip: {} }),
    "c/acordos.json": JSON.stringify({ modo: "kanban", escopo: "aberto" }),
    "d/acordos.json": JSON.stringify({ modo: "kanban" }),
  });
  const eqs = ["a", "b", "c", "d", "e"].map((p) => ({ sigla: p + "aa", planejamento: p }));
  assert.deepEqual(modoAMigrar(raiz, eqs).map((m) => [m.sigla, m.modo, m.escopo, m.pergunta]),
    [["aaa", "scrum", "aberto", false], ["baa", null, "aberto", true], ["daa", "kanban", "aberto", false]]);
  fs.writeFileSync(path.join(raiz, "a/acordos.json"), '{\r\n  "$schema": "x",\r\n  "wip": {}\r\n}\r\n');
  gravarModo(raiz, "a/acordos.json", { modo: "scrum", escopo: "aberto" });
  const t = fs.readFileSync(path.join(raiz, "a/acordos.json"), "utf8");
  assert.ok(t.includes("\r\n"));
  assert.deepEqual(Object.keys(JSON.parse(t)), ["$schema", "modo", "escopo", "wip"]);
});
