// node --test   (nesta pasta) — as contas da fatia da migração: o tamanho pelos cenários, a verificação e a tag de origem.
import assert from "node:assert/strict";
import { test } from "node:test";
import { lerFeature } from "../projeto/cenarios.mjs";
import { tagDeOrigem, tamanhoPorCenarios, verificacaoDe } from "./fatias.mjs";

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
