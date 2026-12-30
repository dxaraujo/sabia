// Os cenários em Gherkin: o leitor e o escritor do .feature e o CT.csv.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { comCenarios, escreverCt, escreverFeature, featureDaFicha, lerFeature, nomeCt } from "./cenarios.mjs";
import { lerCsv } from "./texto.mjs";

const FEATURE = `# language: pt
@pab-ft-001
Funcionalidade: Analisar proposta de crédito
  Como analista, quero saber na hora.

  # um comentário não é passo
  @CT-001 @HF-credito-01:1.1
  Cenário: Proposta com dados válidos
    Dado que o cliente tem o CPF "111.444.777-35"
    E renda de R$ 8.000
    Quando a proposta é enviada
    Então o status fica "Aprovada"

  @CT-003 @REG-2101 @lento
  Esquema do Cenário: Renda no limite
    Dado renda de R$ <renda>
    Então o status fica "<status>"

    Exemplos:
      | renda | status    |
      | 1.411 | Aprovada  |
      | 1.410 | Rejeitada |

  Cenário: Sem a tag
    Dado algo
`;

test("o .feature em partes: a Funcionalidade, as tags, o CT pela tag, o requisito, os passos e os Exemplos; o cenário sem @CT fica com o número nulo", () => {
  const f = lerFeature(FEATURE);
  assert.deepEqual([f.funcionalidade, f.tags], ["Analisar proposta de crédito", ["@pab-ft-001"]]);
  assert.deepEqual(f.cenarios.map((c) => [c.numero, c.titulo, c.requisito, c.esquema, c.passos.length]), [[1, "Proposta com dados válidos", "HF-credito-01 1.1", false, 4], [3, "Renda no limite", "REG-2101", true, 2], [null, "Sem a tag", undefined, false, 1]]);
  assert.deepEqual(f.cenarios[0].passos[1], { palavra: "E", texto: "renda de R$ 8.000" });
  assert.deepEqual(f.cenarios[1].exemplos, { cab: ["renda", "status"], linhas: [["1.411", "Aprovada"], ["1.410", "Rejeitada"]] });
  assert.equal(nomeCt(7), "CT-007");
});

test("escrever e ler de novo dá o mesmo; o Esquema vem dos Exemplos, e a nota vira comentário", () => {
  const cenarios = [{ numero: 1, titulo: "A", tags: ["@HF-x-01:1.2"], nota: "copie da história", passos: [{ palavra: "Dado", texto: "x" }, { palavra: "Então", texto: "y | z" }] },
    { numero: 2, titulo: "B", passos: [{ palavra: "Quando", texto: "<a>" }], exemplos: { cab: ["a"], linhas: [["1"], ["2"]] } }];
  const t = escreverFeature({ id: "pab-ft-001", titulo: "T", cenarios });
  assert.match(t, /^# language: pt\n@pab-ft-001\nFuncionalidade: T\n\n  @CT-001 @HF-x-01:1\.2\n  Cenário: A\n    # copie da história\n    Dado x\n/);
  assert.match(t, /  @CT-002\n  Esquema do Cenário: B\n    Quando <a>\n\n    Exemplos:\n      \| a \|\n      \| 1 \|\n      \| 2 \|\n$/);
  assert.deepEqual(lerFeature(t).cenarios.map((c) => [c.numero, c.titulo, c.requisito, c.passos, c.exemplos]), [[1, "A", "HF-x-01 1.2", cenarios[0].passos, null], [2, "B", undefined, cenarios[1].passos, cenarios[1].exemplos]]);
});

test("a ficha lê os cenários do .feature ao lado; sem o arquivo, a lista vazia; sem o campo, nada muda", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-cenarios-")), pasta = ".sabia/planejamento/fatias/pab-ft-001-x", ficha = `${pasta}/pab-ft-001-x.json`;
  try {
    fs.mkdirSync(path.join(raiz, pasta), { recursive: true }); fs.writeFileSync(path.join(raiz, pasta, "pab-ft-001-x.feature"), FEATURE);
    const com = comCenarios(raiz, ficha, { id: "pab-ft-001", cenarios: "pab-ft-001-x.feature" });
    assert.deepEqual([com.feature, com.cenarios.length], [`${pasta}/pab-ft-001-x.feature`, 3]);
    assert.deepEqual([comCenarios(raiz, ficha, { id: "pab-ft-001", cenarios: "outro.feature" }).cenarios, comCenarios(raiz, ficha, { id: "pab-ft-001", cenarios: "outro.feature" }).semFeature], [[], "outro.feature"]);
    assert.equal(featureDaFicha(raiz, ficha, { id: "pab-ft-001", cenarios: "outro.feature" }).feature, null);
    assert.deepEqual(comCenarios(raiz, ficha, { id: "pab-ft-001" }), { id: "pab-ft-001" });
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("o CT.csv: o cabeçalho de hoje, uma coluna por informação, e o campo com ; ou aspas entre aspas", () => {
  const t = escreverCt([{ ct: "CT-001", cenario: "a; b", obtido: 'x "y"', resultado: "aceito" }]);
  assert.equal(t, 'ct;cenario;requisito;resultado;obtido;massa;mr;responsavel;data\nCT-001;"a; b";;aceito;"x ""y""";;;;\n');
  assert.deepEqual(lerCsv(t).linhas, [["CT-001", "a; b", "", "aceito", 'x "y"', "", "", "", ""]]);
});

test("o que o leitor não toma por cenário nem por passo: o texto entre \"\"\", a tabela do passo, a tag antes de Exemplos, o Fundo, a descrição; CRLF e BOM", () => {
  const t = "\uFEFF# language: pt\r\nCaracterística: X\r\n\r\n  Cenário de Fundo:\r\n    Dado o fundo\r\n\r\n  @CT-001\r\n  Cenário: A\r\n    E isto é descrição\r\n    Dado um texto\r\n      \"\"\"\r\n      E não é passo\r\n      \"\"\"\r\n    E uma tabela\r\n      | a | b\\|c |\r\n    * outro\r\n\r\n  @CT-002\r\n  Delineacao do Cenario: B\r\n    Dado <x>\r\n\r\n    @lento\r\n    Cenarios:\r\n      | x |\r\n      | 1 |\r\n\r\n  Cenário: C\r\n    Dado c\r\n";
  const f = lerFeature(t);
  assert.equal(f.funcionalidade, "X");
  assert.deepEqual(f.cenarios.map((c) => [c.numero, c.titulo, c.esquema, c.tags]), [[1, "A", false, ["@CT-001"]], [2, "B", true, ["@CT-002"]], [null, "C", false, []]]);
  assert.deepEqual(f.cenarios[0].passos, [{ palavra: "Dado", texto: "um texto", docString: "      E não é passo" }, { palavra: "E", texto: "uma tabela", tabela: [["a", "b|c"]] }, { palavra: "*", texto: "outro" }]);
  assert.deepEqual(f.cenarios[1].exemplos, { cab: ["x"], linhas: [["1"]] });
});

test("ler, escrever e ler de novo: o @CT não se repete, e a tabela e o texto do passo voltam", () => {
  const t = "# language: pt\n@pab-ft-001\nFuncionalidade: T\n\n  @CT-001 @HF-x-01:1.1\n  Cenário: A\n    Dado x\n      | a | b\\|c |\n    Então y\n      \"\"\"\n      z\n      \"\"\"\n";
  const um = lerFeature(t).cenarios, dois = lerFeature(escreverFeature({ id: "pab-ft-001", titulo: "T", cenarios: um })).cenarios;
  assert.deepEqual(dois, um);
  assert.deepEqual(um[0].cts, ["@CT-001"]);
});

test("os comentários do cenário são os logo acima dele; a linha em branco e o passo os cortam", () => {
  const t = "# BR-1\nFuncionalidade: T\n\n  # solto\n\n  # EMP-03\n  @x\n  # e este\n  Cenário: A\n    # do passo\n    Dado y\n  # de B\n  Cenário: B\n    Dado z\n\n  Cenário: C\n    Dado w\n";
  assert.deepEqual(lerFeature(t).cenarios.map((c) => c.comentarios), [["EMP-03", "e este"], ["de B"], []]);
});
