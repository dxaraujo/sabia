// node --test   (nesta pasta) — as precedências, o caminho crítico conferido à mão, a distribuição e o cronograma.md.
import assert from "node:assert/strict";
import { test } from "node:test";
import { baseDe, cargaDeRevisao, duracoesDe, escreverCronograma, fimEmDias, lerCronograma, mudancasDe, planejadoNoDia, planejar, planoDoBurnup } from "./cronograma.mjs";
import { preencherDependes } from "../atualizacao/roadmap.mjs";
import { caminhoCritico, dependeDasReleases, redeDe, setasDe } from "./rede.mjs";
import { lerDepende } from "../projeto/backlog.mjs";

const it = (id, tamanho = "M", depende = "", o = {}) => ({ id, titulo: id, tipo: "fatia", status: "aceita", tamanho, pai: null, release: "R1", depende: lerDepende(depende), ...o });
const D = { P: 1, M: 2, G: 3 }, dias = (x) => D[x.tamanho] ?? 2;

test("caminho crítico: o caso feito à mão", () => {
  // A(3) → B(2) → D(3) = 8 dias; A → C(1) → D tem 1 dia de folga em C; E(2) solto tem 6 de folga; o concluído vale 0
  const xs = [it("Z", "G", "", { status: "concluida" }), it("A", "G", "Z"), it("B", "M", "A"), it("C", "P", "A"), it("D", "G", "B, C"), it("E")];
  const c = caminhoCritico(xs, redeDe(xs), dias);
  assert.equal(c.total, 8);
  assert.deepEqual(c.caminho, ["A", "B", "D"]);
  assert.deepEqual([...c.itens].map(([id, x]) => [id, x.folga, x.critico, x.segura]), [["A", 0, true, 3], ["B", 0, true, 1], ["C", 1, false, 1], ["D", 0, true, 0], ["E", 6, false, 0]]);
  // sem precedência entre abertos não há caminho crítico
  const s = [it("A", "G"), it("B")];
  assert.deepEqual([caminhoCritico(s, redeDe(s), dias).caminho, caminhoCritico(s, redeDe(s), dias).itens.get("A").critico], [[], false]);
  // terça 22/12 + 8 dias úteis, contando o próprio dia: quinta 31/12
  assert.equal(fimEmDias("2026-12-22", 8), "2026-12-31");
});

test("rede: o ciclo, o id que não existe e a sustentação são recusados; o épico vale pelas fatias dele", () => {
  const erros = (...xs) => redeDe(xs).erros.map((e) => e.texto);
  assert.deepEqual(erros(it("A", "M", "C"), it("B", "M", "A"), it("C", "M", "B")), ["ciclo: A espera C espera B espera A"]);
  assert.deepEqual(erros(it("A", "M", "X, A")), ["A depende de X, que não está no backlog", "A depende dele mesmo"]);
  assert.match(erros(it("A", "M", "S"), it("S", "M", "", { tipo: "sustentação" }))[0], /só fatia, bug e épico/);
  const ep = (id, dep = "", o = {}) => it(id, null, dep, { tipo: "épico", status: "fatiado", ...o });
  // E2 espera E1: cada fatia do E2 espera as duas do E1; a cancelada sai
  const r = redeDe([ep("E1"), ep("E2", "e1"), it("A", "M", "", { pai: "E1", status: "concluida" }), it("B", "M", "", { pai: "E1" }), it("K", "M", "", { pai: "E1", status: "cancelada" }), it("C", "M", "", { pai: "E2" })]);
  assert.deepEqual([r.erros, r.deps.get("C"), r.espera.get("C"), r.espera.get("E2")], [[], ["A", "B"], ["E1"], ["E1"]]);
  assert.match(erros(ep("E1", "A"), it("A", "M", "", { pai: "E1" }))[0], /um épico e a fatia dele/);
  // ciclo que passa pelos épicos
  assert.match(erros(ep("E1", "E2"), ep("E2", "E1"), it("A", "M", "", { pai: "E1" }), it("B", "M", "", { pai: "E2" }))[0], /^ciclo: /);
  assert.match(redeDe([it("A", "M", "B"), it("B", "M", "", { status: "cancelada" })]).avisos[0], /B, que foi cancelado/);
});

// scrum: a sprint de 21/12 a 01/01 em curso com A; dali em diante, 2 por sprint
const ciclos = [{ chave: "2026/Sprint 02", inicio: "2026-12-21", fim: "2027-01-01", aberta: true, itens: [{ Item: "A", Trabalho: "desenvolvimento", iniciada_em: "2026-12-21", concluida_em: "" }] }], hoje = "2026-12-22";
const plano = (xs, o = {}) => planejar({ itens: xs, ciclos, hoje, releases: ["R1", "R2"], acordos: { vazao_inicial: 2 }, ...o });
const nomes = (p) => p.periodos.map((x) => x.itens);

test("planejar: a vazão, as precedências, a ordem das releases e quem segura mais trabalho", () => {
  const xs = [it("A", "M", "", { status: "em-andamento" }), it("F", "M", "", { release: "R2" }), it("B"), it("C", "M", "B"), it("D", "G", "C"), it("E")];
  const p = plano(xs);
  assert.deepEqual(p.erros, []);
  // B e C primeiro (seguram D); D e E depois; F, da R2, no fim
  assert.deepEqual(nomes(p), [["A"], ["B", "C"], ["D", "E"], ["F"]]);
  assert.deepEqual([p.periodos[1].inicio, p.fim, p.manda, p.critico.caminho], ["2027-01-04", "2027-02-12", "capacidade", ["B", "C", "D"]]);
  // o item da R2 que a R1 espera vem com ela
  assert.deepEqual(nomes(plano([it("F", "M", "", { release: "R2" }), it("H", "M", "", { release: "R2" }), it("A", "M", "", { status: "em-andamento" }), it("B"), it("C", "M", "H")]))[1], ["H", "B"]);
  // 1,5 por sprint: uma, duas, uma, duas
  assert.deepEqual(nomes(plano([it("A", "M", "", { status: "em-andamento" }), ..."BCDEFG".split("").map((x) => it(x))], { acordos: { vazao_inicial: 1.5 } })).map((x) => x.length), [1, 1, 2, 1, 2]);
});

test("planejar: a precedência manda no fim quando a sequência não cabe, e o item maior que a sprint", () => {
  // quatro itens de 6 dias em sequência, com vazão de sobra: um por sprint de 10 dias
  const p = plano([it("A", "M", "", { status: "em-andamento" }), it("B", "G"), it("C", "G", "B"), it("D", "G", "C")], { acordos: { vazao_inicial: 9, dias_por_tamanho: { P: 1, M: 2, G: 6 } } });
  assert.deepEqual([nomes(p), p.manda], [[["A"], ["B"], ["C"], ["D"]], "precedência"]);
  const g = plano([it("A", "M", "", { status: "em-andamento" }), it("B", "G")], { acordos: { vazao_inicial: 9, dias_por_tamanho: { G: 14 } } });
  assert.deepEqual(nomes(g), [["A"], ["B"]]);
  assert.deepEqual(plano([it("B")], { acordos: {} }).erros, ["sem vazão medida: grave a `vazao_inicial` (itens por sprint ou semana) no acordos.json"]);
  assert.match(plano([it("A", "M", "B"), it("B", "M", "A")]).erros[0], /^ciclo/);
  assert.match(plano([it("B", null)]).avisos[0], /sem tamanho, conta como M: B/);
});

test("duração: a do acordo até haver histórico, depois a medida, em dias úteis", () => {
  const o = { acordos: { dias_por_tamanho: { M: 4 } }, medidas: { M: { itens: 3, mediana: 7 }, G: { itens: 2, mediana: 14 } } };
  assert.deepEqual(duracoesDe(o), { P: 1, M: 4, G: 3 });
  assert.deepEqual(duracoesDe({ ...o, pouco: false }), { P: 1, M: 5, G: 3 });
});

test("cronograma.md: grava, lê de volta, diz o que mudou e dá o planejado do burn-up", () => {
  const xs = [it("A", "M", "", { status: "em-andamento" }), it("B"), it("C", "M", "B"), it("D")], p = plano(xs), texto = escreverCronograma(p.periodos, baseDe(p, { hoje, feitos: 1 })), c = lerCronograma(texto);
  assert.match(texto, /^\*\*Linha de base:\*\* 2026-12-22 · 5 itens · fim 2027-01-29$/m);
  assert.deepEqual(c.periodos.map((x) => [x.nome, x.itens]), [["2026/Sprint 02", ["A"]], ["2027/Sprint 01", ["B", "C"]], ["2027/Sprint 02", ["D"]]]);
  assert.deepEqual(c.base.serie.map((s) => s.ate), [2, 4, 5]);
  assert.deepEqual(mudancasDe(c, p), []);
  assert.deepEqual(mudancasDe(c, plano([...xs, it("E", "G", "", { release: "R1", depende: [] })].map((x) => (x.id === "D" ? { ...x, depende: ["C"] } : x)))).map((x) => [x.id, x.de]), [["E", null]]);
  assert.equal(escreverCronograma(c.periodos, c.base), texto);
  const pl = planoDoBurnup("2026-12-21", { base: c.base, prazo: "2027-03-01" });
  assert.deepEqual([planejadoNoDia(pl, "2026-12-01"), planejadoNoDia(pl, "2027-01-15"), planejadoNoDia(pl, "2027-06-01")], [0, 80, 100]);
  assert.equal(planejadoNoDia(planoDoBurnup("2026-01-01", { prazo: "2026-01-11" }), "2026-01-06"), 50);
  assert.equal(planoDoBurnup("2026-01-01"), null);
});

test("setas entre releases: saem do Depende de do roadmap.md, sem a que outra sequência já diz; os itens só avisam", () => {
  const r = (id, release, dep = "") => it(id, "M", dep, { release }), s = (xs, rs = []) => setasDe(xs, redeDe(xs), rs);
  const R = (release, depende = [], dentro_de = null) => ({ release, depende, dentro_de }), seq = [R("R1"), R("R2", ["R1"]), R("R3", ["R2", "R1"])];
  const a = s([r("A", "R1"), r("B", "R2", "A"), r("C", "R3", "B, A")], seq);
  assert.deepEqual([a.avisos, a.setas], [[], [{ de: "R1", para: "R2", itens: [["A", "B"]] }, { de: "R2", para: "R3", itens: [["B", "C"]] }]]);
  // o arquivo não diz: sem seta, e o aviso diz o que escrever; o da release vale para a sub-release
  const n = s([r("A", "R1"), r("B", "R2", "A")], [R("R1"), R("R2")]);
  assert.deepEqual([n.setas, n.avisos], [[], ["R2: pelos itens, espera R1 (B espera A), e o roadmap.md não diz. Preencha o Depende de da release"]]);
  assert.deepEqual(s([r("A", "R1"), r("B", "R2.1", "A")], [R("R1"), R("R2", ["R1"]), R("R2.1", [], "R2")]).avisos, []);
  // o arquivo antigo, sem nenhum Depende de: o atualizar o preenche uma vez só
  const velho = "# Roadmap\n\n## R1\n\n| Campo | Valor |\n|---|---|\n| Objetivos | o |\n\n## R2\n\n| Campo | Valor |\n|---|---|\n| Objetivos | p |\n| Fim | |\n", xs = [r("A", "R1"), r("B", "R2", "A")];
  assert.match(preencherDependes(velho, [R("R1"), R("R2")], xs).texto, /\| Objetivos \| p \|\n\| Depende de \| R1 \|\n\| Fim/);
  assert.equal(preencherDependes(velho, seq, xs), null);
  assert.deepEqual([...dependeDasReleases(["R1", "R2", "R3"], [["R1", "R2"], ["R2", "R3"], ["R1", "R3"], ["R3", "R1"]])], [["R1", []], ["R2", ["R1"]], ["R3", ["R2"]]]);
  const c = s([r("A", "R2"), r("B", "R3", "A"), r("C", "R3"), r("D", "R2", "C")], [R("R2"), R("R3", ["R2"])]);
  assert.deepEqual([c.setas.length, c.avisos], [1, ["R2 tem item que espera a R3, contra a ordem das releases: D espera C"]]);
  assert.deepEqual(s([], [R("R1", ["R2"]), R("R2", ["R1"])]).avisos, ["R1 e R2 esperam uma pela outra no roadmap.md"]);
  const d = s([], [{ release: "R1" }, { release: "R2", depende: ["r1", "R9"] }]);
  assert.deepEqual([d.setas, d.avisos], [[{ de: "R1", para: "R2", itens: [] }], ["R2: Depende de R9, que não existe no roadmap.md"]]);
});

test("a carga de revisão: a reforçada pesa 2, a capacidade é dos desenvolvedores ativos com o campo, vezes as semanas", () => {
  const periodos = [{ nome: "Sprint 01", itens: ["A", "B"] }, { nome: "Sprint 02", itens: ["C", "D", "E"] }], pesoDe = (id) => (id === "C" ? 2 : 1);
  const membros = [{ desenvolvedor: true, ativo: true, revisoes_semana: 1 }, { desenvolvedor: true, ativo: true, revisoes_semana: 1 }, { desenvolvedor: true, ativo: false, revisoes_semana: 9 }, { desenvolvedor: false, ativo: true, revisoes_semana: 9 }, { desenvolvedor: true, ativo: true }];
  assert.deepEqual(cargaDeRevisao({ periodos, pesoDe, membros, semanas: 1 }), [{ periodo: "Sprint 01", carga: 2, capacidade: 2, acima: false }, { periodo: "Sprint 02", carga: 4, capacidade: 2, acima: true }]);
  assert.deepEqual(cargaDeRevisao({ periodos, pesoDe, membros, semanas: 2 }).map((x) => x.acima), [false, false]);
  assert.equal(cargaDeRevisao({ periodos, pesoDe, membros: [{ desenvolvedor: true, ativo: true }], semanas: 1 }), null);
});
