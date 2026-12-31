// node --test   (nesta pasta) — as contas da fatia da migração: o tamanho pelos cenários, a verificação e a tag de origem.
import assert from "node:assert/strict";
import { test } from "node:test";
import { lerFeature } from "../projeto/cenarios.mjs";
import { entradaDoCenario, epicoNumerado, featureDaFatia, pesoDosCenarios, tagDeOrigem, tamanhoPorCenarios, tituloDePrefixo, verificacaoDe } from "./fatias.mjs";

const feature = (n, extra = "") => lerFeature(`# language: pt\nFuncionalidade: Empréstimo\n${Array.from({ length: n }, (_, k) => `  Cenário: c${k + 1}\n    Dado algo\n    Então outro\n`).join("")}${extra}`).cenarios;

test("tamanho: P até 5 cenários, M de 6 a 12, G acima de 12, ou G com decisão aberta ou integração", () => {
  assert.deepEqual([0, 5, 6, 12, 13].map((n) => tamanhoPorCenarios(feature(n))), ["P", "P", "M", "M", "G"]);
  assert.deepEqual([tamanhoPorCenarios(feature(2), { aberta: true }), tamanhoPorCenarios(feature(2), { integracao: true })], ["G", "G"]);
});

test("tamanho: o Esquema do Cenário vale 1, com quantos exemplos tiver; o cenário-meta (@meta) não conta", () => {
  const esquema = "  Esquema do Cenário: o limite\n    Dado <n> livros\n    Então <r>\n    Exemplos:\n      | n | r |\n      | 1 | sim |\n      | 4 | não |\n      | 5 | não |\n";
  const meta = "  @meta\n  Cenário: o teste falha se o empréstimo sem limite voltar\n    Dado algo\n    Então outro\n";
  const c = feature(5, esquema + meta);
  assert.deepEqual([c.length, tamanhoPorCenarios(c)], [7, "M"]);
  assert.equal(tamanhoPorCenarios(feature(5, meta)), "P");
});

test("o peso dos cenários: sem o @meta; o Esquema do Cenário vale 1", () => {
  const meta = "  @meta\n  Cenário: o teste falha se voltar\n    Dado algo\n    Então outro\n";
  assert.deepEqual([pesoDosCenarios(feature(3, meta)), pesoDosCenarios([])], [3, 0]);
});

test("a entrada do cenário: o de parity_tests/ com a fatia; o da especificação quando ela fecha; sem ela, com a fatia", () => {
  const paridade = { tags: ["@CT-001", "@paridade:emp.feature:o_limite"] }, escrito = { tags: ["@CT-002"] };
  const fatia = { entrou_em: "2026-01-05" }, fechada = { concluida_em: "2026-02-10" }, aberta = { status: "em andamento" };
  assert.deepEqual([paridade, escrito].map((c) => entradaDoCenario(c, { fatia, especificacao: fechada })), ["2026-01-05", "2026-02-10"]);
  assert.deepEqual([entradaDoCenario(escrito, { fatia, especificacao: aberta }), entradaDoCenario(escrito, { fatia })], [null, "2026-01-05"]);
  assert.equal(entradaDoCenario(paridade, { fatia: {}, especificacao: fechada }), "0000");
});

test("verificação: reforçada na G, na de paridade e com integração; senão, padrão", () => {
  assert.deepEqual([
    verificacaoDe({ tamanho: "P", tipo_fatia: "implementação" }), verificacaoDe({ tamanho: "M" }), verificacaoDe({ tamanho: "G", tipo_fatia: "implementação" }),
    verificacaoDe({ tamanho: "P", tipo_fatia: "paridade" }), verificacaoDe({ tamanho: "M", tipo_fatia: "fundação", integracao: true }),
  ], ["padrão", "padrão", "reforçada", "reforçada", "reforçada"]);
});

test("tag de origem: o caminho em parity_tests/ e o título com espaço, `:` e `@` trocados por `_`", () => {
  assert.equal(tagDeOrigem("01-limite.feature", "o quarto livro é recusado"), "@paridade:01-limite.feature:o_quarto_livro_é_recusado");
  assert.equal(tagDeOrigem("emprestimo/02-multa.feature", " multa: R$ 2 @dia "), "@paridade:emprestimo/02-multa.feature:multa__R$_2__dia");
  // a tag sai inteira na leitura do Gherkin, sem espaço que a parta
  const t = tagDeOrigem("01-limite.feature", "a: b @c d");
  assert.deepEqual(lerFeature(`Funcionalidade: x\n  ${t}\n  Cenário: y\n    Dado z\n`).cenarios[0].tags, [t]);
});

test("o título da fatia feito do prefixo das regras: cita o id ou o prefixo dele, na caixa dele; o comportamento passa", () => {
  const ids = ["EMP-01", "EMP-02", "EMP-NEG-01", "MUL-01", "emprestimo/R3", "BR-MIGRAR-001"];
  for (const t of ["Regras EMP", "F1 · EMP-01..03", "EMP e MUL", "Regras EMP-NEG", "Cobrir BR-MIGRAR-001", "Regras de MUL"]) assert.ok(tituloDePrefixo(t, ids), t);
  for (const t of ["Empréstimo bloqueado para quem tem multa em aberto", "Regras do empréstimo", "Emp", "Multa por atraso", "Regras XYZ"]) assert.ok(!tituloDePrefixo(t, ids), t);
});

test("o épico numerado: o número de sequência na frente ou no fim; o nome sem número passa", () => {
  for (const t of ["Empréstimo 2", "Empréstimo 1", "1. Empréstimo", "2) Multa", "E1 - Empréstimo", "Épico 3", "épico 3: Multa", "Parte 2: Multa", "Empréstimo (2)", "Empréstimo - parte 2"]) assert.ok(epicoNumerado(t), t);
  for (const t of ["Empréstimo", "Circulação", "Troca", "Migração para o Java 2021", "Emprestar"]) assert.ok(!epicoNumerado(t), t);
});

test("o .feature da fatia: os cenários de parity_tests/ inteiros, com @CT-001… em ordem, as tags de regra, a do id da unit e a de origem", () => {
  const lidos = lerFeature("# language: pt\nFuncionalidade: Limite\n\n  @CT-007 @BR-MIGRAR-001\n  Cenário: o quarto livro é recusado\n    Dado três livros\n    | livro |\n    | A |\n    Então recusa\n\n  @meta\n  Esquema do Cenário: o dia <d>\n    Dado <d>\n\n    Exemplos:\n      | d |\n      | 1 |\n").cenarios;
  const texto = featureDaFatia({ id: "pab-ft-1", titulo: "Emprestar até o limite", cenarios: lidos.map((c, k) => ({ ...c, caminho: "01-limite.feature", regras: k ? [] : ["EMP-01", "emp-01", "BR-MIGRAR-001"] })) });
  const f = lerFeature(texto);
  assert.deepEqual(f.cenarios.map((c) => [c.numero, c.titulo, c.tags]), [
    [1, "o quarto livro é recusado", ["@CT-001", "@BR-MIGRAR-001", "@EMP-01", "@paridade:01-limite.feature:o_quarto_livro_é_recusado"]],
    [2, "o dia <d>", ["@CT-002", "@meta", "@paridade:01-limite.feature:o_dia_<d>"]],
  ]);
  assert.deepEqual([f.cenarios[0].passos, f.cenarios[1].exemplos, f.funcionalidade], [lidos[0].passos, lidos[1].exemplos, "Emprestar até o limite"]);
});
