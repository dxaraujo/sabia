import test from "node:test";
import assert from "node:assert/strict";
import { burnupDoProjeto, periodosDoProjeto, releasesComPrazo } from "./burnup.mjs";
import { previsaoDe } from "./metricas.mjs";

const sprint = (nn, inicio, fim, aberta = false) => ({ chave: `2026/Sprint ${nn}`, inicio, fim, aberta, itens: [] });
const CICLOS = [sprint("26", "2026-12-14", "2026-12-27", true), sprint("25", "2026-11-30", "2026-12-11"), sprint("24", "2026-11-16", "2026-11-27"), sprint("23", "2026-11-02", "2026-11-13")];
const it = (id, tipo, status, entrou_em, concluida_em = "", motivo = "") => ({ id, tipo, status, entrou_em, concluida_em, motivo });
// 8 no início; o bug entra na 2ª sprint; um item cancelado na 3ª; 5 feitos
const ITENS = [it("a", "fatia", "concluida", "2026-11-02", "2026-11-10"), it("b", "fatia", "concluida", "2026-11-02", "2026-11-28"), it("c", "fatia", "concluida", "2026-11-02", "2026-12-01"),
  it("d", "fatia", "concluida", "2026-11-02", "2026-12-15"), it("e", "bug", "concluida", "2026-11-20", "2026-11-25"), it("f", "fatia", "aceita", "2026-11-02"), it("g", "fatia", "nova", "2026-11-02"), it("h", "fatia", "nova", "2026-11-02"),
  it("i", "fatia", "cancelada", "2026-11-02", "", "sem valor · desde 2026-12-02"), it("j", "sustentação", "concluida", "2026-11-02", "2026-11-03"), it("k", "épico", "a-moldar", "2026-11-02")];
const HOJE = "2026-12-21";

test("períodos: as sprints com as datas delas, sem perder o intervalo entre duas; as futuras no mesmo passo e a numeração por ano", () => {
  const p = periodosDoProjeto(CICLOS, [], HOJE, "2027-01-20");
  assert.deepEqual(p.map((x) => [x.nome, x.inicio, x.fim]), [["S23", "2026-11-02", "2026-11-15"], ["S24", "2026-11-16", "2026-11-29"], ["S25", "2026-11-30", "2026-12-13"], ["S26", "2026-12-14", "2026-12-27"],
    ["S27", "2026-12-28", "2027-01-10"], ["S01", "2027-01-11", "2027-01-24"]]);
  // sem sprint nenhuma ainda, e no kanban, as semanas de segunda a domingo
  assert.equal(periodosDoProjeto([], [], HOJE, HOJE)[0].inicio, HOJE);
  assert.deepEqual(periodosDoProjeto([{ kanban: true, itens: [{ iniciada_em: "2026-12-10" }] }], [], HOJE, HOJE).map((x) => [x.nome, x.inicio, x.fim]), [["07/12", "2026-12-07", "2026-12-13"], ["14/12", "2026-12-14", "2026-12-20"], ["21/12", "2026-12-21", "2026-12-27"]]);
});

test("burn-up: cada ponto com o escopo do dia; o bug entra, o cancelado sai e a sustentação não conta", () => {
  const b = burnupDoProjeto({ itens: ITENS, ciclos: CICLOS, hoje: HOJE, prazo: "2027-01-24", prev: previsaoDe(CICLOS, ITENS, HOJE) });
  assert.deepEqual(b.pontos.map((p) => [p.em, p.feitos, p.escopo, p.pct, p.entraram]), [["2026-11-15", 1, 8, 12.5, 0], ["2026-11-29", 3, 9, 33.3, 1], ["2026-12-13", 4, 8, 50, -1], [HOJE, 5, 8, 62.5, 0]]);
  assert.deepEqual([b.unidade, b.total, b.feitos, b.falta, b.base, b.depois, b.atual, b.sem_fatias], ["sprint", 8, 5, 3, 8, 0, 3, ["k"]]);
  // 3 sprints até o prazo (27/12, 10/01 e 24/01), para 3 itens
  assert.deepEqual([b.ate_prazo.periodos, b.precisa], [3, 1]);
  assert.ok(b.previsao.p50 <= b.previsao.p85 && b.previsao.p85 <= b.previsao.p95);
  assert.ok(b.periodos.at(-1).fim >= "2027-01-24");
});

test("burn-up: sem prazo, sem histórico, com o prazo vencido, tudo feito e o backlog vazio", () => {
  const de = (o) => burnupDoProjeto({ itens: ITENS, ciclos: CICLOS, hoje: HOJE, prev: previsaoDe(CICLOS, ITENS, HOJE), ...o });
  assert.deepEqual([de({}).farol, de({}).ate_prazo, de({}).precisa], [null, null, null]);
  const novo = de({ ciclos: [CICLOS[0]], prev: previsaoDe([CICLOS[0]], ITENS, HOJE), prazo: "2027-03-01" });
  assert.deepEqual([novo.previsao, novo.farol, novo.media], [null, "cinza", null]);
  const v = de({ prazo: "2026-12-18" });
  assert.deepEqual([v.ate_prazo.periodos, v.ate_prazo.itens, v.precisa, v.farol], [0, 0, null, "vermelho"]);
  const f = de({ itens: ITENS.filter((x) => x.status === "concluida"), prazo: "2027-03-01" });
  assert.deepEqual([f.pontos.at(-1).pct, f.falta, f.concluido_em, f.previsao], [100, 0, "2026-12-15", null]);
  // o projeto começou sem item: o plano inicial é o primeiro escopo que existiu, e não conta como item que entrou
  const tarde = de({ itens: [it("a", "fatia", "nova", "2026-11-18"), it("b", "bug", "nova", "2026-12-15")], prev: null });
  assert.deepEqual([tarde.base, tarde.depois, tarde.pontos.map((p) => [p.escopo, p.entraram])], [1, 1, [[0, 0], [1, 0], [1, 0], [2, 1]]]);
  const z = de({ itens: [], prev: null });
  assert.deepEqual([z.total, z.pontos.at(-1).pct, z.concluido_em], [0, 0, null]);
});

test("releases com prazo (escopo aberto): só a aberta, com o Fim e sem épico por dividir", () => {
  const prev = previsaoDe(CICLOS, ITENS, HOJE), p = { p50: "2027-01-10", p85: "2027-01-24", unidades: 2, farol: "verde" };
  const r = (release, o) => ({ release, objetivos: [], fim: "2027-02-01", concluida_em: null, previsao: p, itens: [{ tipo: "fatia", status: "concluida" }, { tipo: "épico", concluidas: 3 }], ...o });
  const c = releasesComPrazo({ releases: [r("R1", { concluida_em: "2026-12-01" }), r("R2"), r("R3", { fim: null, previsao: null }), r("R4", { itens: [{ tipo: "épico", estimado: true }] })] }, prev);
  assert.deepEqual(c.map((x) => [x.release, x.feitos, x.falta, x.total, x.periodos]), [["R2", 4, 2, 6, 3]]);
  assert.deepEqual(releasesComPrazo({ releases: [r("R2")] }, null), []);
});
