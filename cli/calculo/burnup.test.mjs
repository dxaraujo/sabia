import test from "node:test";
import assert from "node:assert/strict";
import { burnupDoProjeto, comCrescimento, crescimentoDe, releasesComPrazo } from "./burnup.mjs";
import { previsaoDe } from "./metricas.mjs";
import { periodosDoProjeto } from "./periodos.mjs";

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
  assert.deepEqual([b.unidade, b.total, b.feitos, b.falta, b.base, b.crescimento, b.atual, b.sem_fatias], ["sprint", 8, 5, 3, 8, 0, 3, ["k"]]);
  // 3 sprints até o prazo (27/12, 10/01 e 24/01), para 3 itens
  assert.equal(b.precisa, 1);
  assert.ok(b.previsao.p50 <= b.previsao.p85 && b.previsao.p85 <= b.previsao.p95);
  assert.ok(b.periodos.at(-1).fim >= "2027-01-24");
});

test("burn-up: sem prazo, sem histórico, com o prazo vencido, tudo feito e o backlog vazio", () => {
  const de = (o) => burnupDoProjeto({ itens: ITENS, ciclos: CICLOS, hoje: HOJE, prev: previsaoDe(CICLOS, ITENS, HOJE), ...o });
  assert.deepEqual([de({}).farol, de({}).corte, de({}).precisa], [null, null, null]);
  const novo = de({ ciclos: [CICLOS[0]], prev: previsaoDe([CICLOS[0]], ITENS, HOJE), prazo: "2027-03-01" });
  assert.deepEqual([novo.previsao, novo.farol, novo.media], [null, "cinza", null]);
  const v = de({ prazo: "2026-12-18" });
  assert.deepEqual([v.corte, v.precisa, v.farol], [null, null, "vermelho"]);
  const f = de({ itens: ITENS.filter((x) => x.status === "concluida"), prazo: "2027-03-01" });
  assert.deepEqual([f.pontos.at(-1).pct, f.falta, f.concluido_em, f.previsao], [100, 0, "2026-12-15", null]);
  // o projeto começou sem item: o plano inicial é o primeiro escopo que existiu, e não conta como item que entrou
  const tarde = de({ itens: [it("a", "fatia", "nova", "2026-11-18"), it("b", "bug", "nova", "2026-12-15")], prev: null });
  assert.deepEqual([tarde.base, tarde.escopo.mudancas.map((x) => x.id), tarde.pontos.map((p) => [p.escopo, p.entraram])], [1, ["b"], [[0, 0], [1, 0], [1, 0], [2, 1]]]);
  const z = de({ itens: [], prev: null });
  assert.deepEqual([z.total, z.pontos.at(-1).pct, z.concluido_em], [0, 0, null]);
});

test("burn-up por cenários: cada fatia vale os seus cenários que já entraram; o bug e a fatia sem cenário não mexem", () => {
  const em = (...ds) => ds.map((d) => ({ em: d })), N = "2026-11-02", E = "2026-12-15";
  // o cenário da especificação (12-15) entra no dia em que ela fecha; o da especificação aberta (null) ainda não
  const cenarios = new Map([["a", em(N, N)], ["b", em(N)], ["c", []], ["d", em(N, E)], ["f", em(N, E)], ["g", em(null)], ["h", em(N)], ["i", em(N)]]);
  const b = burnupDoProjeto({ itens: ITENS, ciclos: CICLOS, hoje: HOJE, prazo: "2027-01-24", prev: previsaoDe(CICLOS, ITENS, HOJE), cenarios });
  assert.deepEqual(b.pontos.map((p) => [p.em, p.feitos, p.escopo, p.entraram]), [["2026-11-15", 2, 7, 0], ["2026-11-29", 3, 7, 0], ["2026-12-13", 3, 6, -1], [HOJE, 5, 8, 2]]);
  assert.deepEqual([b.unidade_de_conta, b.total, b.feitos, b.falta], ["cenário", 8, 5, 3]);
  assert.equal(burnupDoProjeto({ itens: ITENS, ciclos: CICLOS, hoje: HOJE }).unidade_de_conta, undefined);
  assert.equal(crescimentoDe(ITENS, { em: "2026-11-15" }, HOJE, { cenarios }), 8 / 7 - 1);
});

test("escopo: o que entrou e saiu desde a linha de base, com quem e por quê, e o crescimento na previsão", () => {
  const base = { em: "2026-11-16", itens: 8, fim: "2027-01-22", serie: [{ nome: "S1", fim: "2027-01-22", ate: 8 }] };
  const itens = [...ITENS.filter((x) => x.id !== "i"), { ...it("m", "fatia", "nova", "2026-12-01"), "título": "Exportar", obs: "origem a · cadastro por bia em 2026-12-01", pai: "k" }, { ...it("n", "fatia", "nova", "2026-12-05"), relator: "rui", pai: "k" },
    { ...it("i", "fatia", "cancelada", "2026-11-02", "", "sem valor · desde 2026-12-02"), obs: "cancelamento por ana em 2026-12-02" }, it("o", "fatia", "cancelada", "2026-11-20", "", "duplicada de a · desde 2026-11-30")];
  const de = (o) => burnupDoProjeto({ itens, ciclos: CICLOS, hoje: HOJE, prazo: "2027-01-24", prev: previsaoDe(CICLOS, itens, HOJE), base, ...o }), b = de({});
  assert.deepEqual([b.escopo.desde, b.escopo.antes], ["2026-11-16", 8]);
  assert.deepEqual(b.escopo.mudancas.map((x) => [x.em, x.id, x.entrou, x.quem, x.origem ?? x.pai ?? x.motivo]), [["2026-12-05", "n", true, "rui", "k"], ["2026-12-02", "i", false, "ana", "sem valor"], ["2026-12-01", "m", true, "bia", "a"],
    ["2026-11-30", "o", false, null, "duplicada de a"], ["2026-11-20", "e", true, null, null], ["2026-11-20", "o", true, null, null]]);
  // 8 na linha de base, 10 hoje: 25% a mais, também no que falta
  assert.equal(b.crescimento, 0.25);
  assert.deepEqual([crescimentoDe(itens, null, HOJE), crescimentoDe(itens, base, base.em), crescimentoDe(itens.filter((x) => !["m", "n", "e"].includes(x.id)), base, HOJE)], [0, 0, 0]);
  assert.deepEqual([comCrescimento(8, 0.25), comCrescimento(1, 0.25), comCrescimento(5, 0)], [10, 1, 5]);
  assert.ok(b.previsao.p85 >= de({ base: null }).previsao.p85);
});

test("corte: os últimos do backlog que podem sair, só quando a previsão passa do prazo", () => {
  const abertos = [it("p", "fatia", "nova", "2026-11-02"), it("q", "fatia", "aceita", "2026-11-02"), { ...it("r", "fatia", "nova", "2026-11-02"), prioridade: "crítica" }, it("s", "fatia", "nova", "2026-11-02"), it("t", "fatia", "em-andamento", "2026-11-02"), { ...it("u", "fatia", "nova", "2026-11-02"), "depende de": "s" }];
  const itens = [...ITENS.filter((x) => x.status === "concluida"), ...abertos], prev = { ...previsaoDe(CICLOS, itens, HOJE), mc: { periodos: (n) => ({ p50: n, p85: n, p95: n }) } };
  const de = (prazo, piso) => burnupDoProjeto({ itens, ciclos: CICLOS, hoje: HOJE, prazo, prev, ...(piso ? { piso } : {}) }).corte, ids = (c) => c && [c.itens.map((x) => x.id), c.basta];
  // um item por sprint: até 07/02 cabem 4 dos 6. O urgente e o em andamento ficam, e o "s" só sai depois de quem o espera
  assert.deepEqual(ids(de("2027-02-07")), [["s", "u"], true]);
  assert.equal(de("2027-12-31"), null);
  assert.deepEqual(ids(de("2027-01-10")), [["p", "q", "s", "u"], true]);
  // nem tirando todos os que podem sair, ou com a sequência que passa do prazo sozinha
  assert.deepEqual(ids(de("2026-12-27")), [["p", "q", "s", "u"], false]);
  assert.equal(de("2027-02-07", () => "2027-05-01").basta, false);
  // por cenários: até 07/02 cabem 4 cenários, e o p e o q valem 2 cada: só cabem dois dos seis abertos (o urgente e o em andamento)
  const cenarios = new Map(itens.map((x) => [x.id, Array.from({ length: ["p", "q"].includes(x.id) ? 2 : 1 }, () => ({ em: "2026-11-02" }))]));
  assert.deepEqual(ids(burnupDoProjeto({ itens, ciclos: CICLOS, hoje: HOJE, prazo: "2027-02-07", prev, cenarios }).corte), [["p", "q", "s", "u"], true]);
});

test("releases com prazo (escopo aberto): só a aberta, com o Fim e com previsão", () => {
  const prev = previsaoDe(CICLOS, ITENS, HOJE), p = { p50: "2027-01-10", p85: "2027-01-24", unidades: 2, farol: "verde" };
  const r = (release, o) => ({ release, objetivos: [], fim: "2027-02-01", concluida_em: null, previsao: p, total: 6, feitos: 4, itens: [], ...o });
  const c = releasesComPrazo({ releases: [r("R1", { concluida_em: "2026-12-01" }), r("R2"), r("R3", { fim: null, previsao: null }), r("R4", { previsao: null })] }, prev);
  assert.deepEqual(c.map((x) => [x.release, x.feitos, x.falta, x.total, x.periodos]), [["R2", 4, 2, 6, 3]]);
  assert.deepEqual(releasesComPrazo({ releases: [r("R2")] }, null), []);
});
