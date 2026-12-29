// O atualizar dos cenários: da lista da ficha para o .feature, o CT.csv do ELM para o de hoje e o CT-nn com três dígitos.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { cenariosEmGherkin, criterioDaHistoria, ctComTresDigitos, ctDeHoje } from "./cenarios.mjs";
import { lerFeature } from "../projeto/cenarios.mjs";

const PLAN = ".sabia/planejamento", PASTA = `${PLAN}/fatias/pab-ft-001-reservar`;
const HF = `---
type: História de Usuário
title: Reservar
---
**Critérios de aceite:**

**1. Reserva**

1.1 Dentro do limite

**Dado que** o leitor tem 2 reservas \\
**Quando** ele reserva \\
**Então** a reserva entra

---

1.2 Esquema do cenário: por perfil

**Dado que** estou logado como <perfil> \\
**Quando** reservo \\
**Então** o limite é <limite>

| perfil | limite |
|---|---|
| **Aluno** | 3 |
| **Professor** | 10 |
`;
const CT_ANTIGO = `\uFEFFTipo;Resumo;Responsável;Descrição
Caso de Teste;pab-ft-001 CT-01 - Dentro do limite;joao.lima;"OBJETIVO:
Reservar no limite. Conforme cenário 1.1 da HF-reserva-01 · REG-118 (CT-01)

PRÉ-CONDIÇÕES:
- leitor ativo

PASSOS:
1. reservar

RESULTADO ESPERADO:
- a reserva entra

MASSA DE TESTE:
- leitor fictício 0001

EVIDÊNCIA (pab-ft-001, 2026-11-07):
- a reserva entrou com o status ""ATIVA""
- MR: !42"
`;

function projeto() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-atualizar-cenarios-")), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); };
  por(`${PASTA}/pab-ft-001-reservar.json`, JSON.stringify({ id: "pab-ft-001", titulo: "Reservar", tipo: "fatia", pedido: "x", cenarios: [
    { numero: 1, titulo: "Dentro do limite", requisito: "HF-reserva-01 1.1" },
    { numero: 2, titulo: "Por perfil", requisito: "HF-reserva-01 1.2" },
    { numero: 3, titulo: "Fila cheia", dado: "a fila tem 5", quando: "ele reserva", entao: "aparece \"Fila cheia\"" },
    { numero: 4, titulo: "Sumiu", requisito: "HF-outra-09 2.1" }] }));
  por(`${PASTA}/requisitos/HF-reserva-01-reservar.md`, HF);
  por(`${PASTA}/CT.csv`, CT_ANTIGO);
  por(`${PLAN}/fatias/pab-ft-002-vazia/pab-ft-002-vazia.json`, JSON.stringify({ id: "pab-ft-002", titulo: "Vazia", tipo: "fatia", pedido: "x", cenarios: [] }));
  por("openspec/changes/pab-ft-001-reservar/specs/reserva/spec.md", "#### Scenario: CT-01 Dentro do limite\n- CT-012 fica, CT-1 vira CT-001, ABC-CT-01 não\n");
  por("src/ReservaTest.java", "// CT-01 no código do projeto fica\n");
  return raiz;
}

test("o critério da história: os passos sem as marcas, o 'Dado que' com o 'que', e a tabela do esquema nos Exemplos", () => {
  assert.deepEqual(criterioDaHistoria(HF, "1.1").passos, [{ palavra: "Dado", texto: "que o leitor tem 2 reservas" }, { palavra: "Quando", texto: "ele reserva" }, { palavra: "Então", texto: "a reserva entra" }]);
  assert.deepEqual(criterioDaHistoria(HF, "1.2").exemplos, { cab: ["perfil", "limite"], linhas: [["Aluno", "3"], ["Professor", "10"]] });
  assert.equal(criterioDaHistoria(HF, "3.1"), null);
  // sem <coluna> nos passos, a tabela é do último passo, e não Exemplos
  const semColuna = criterioDaHistoria("1.1 X\n\n**Dado que** existem os livros \\\n\n| título |\n|---|\n| A |\n", "1.1");
  assert.deepEqual([semColuna.exemplos, semColuna.passos[0].tabela], [null, [["título"], ["A"]]]);
});

test("o CT.csv do ELM vira o de hoje; o de hoje fica", () => {
  const t = ctDeHoje(CT_ANTIGO);
  assert.equal(t, 'ct;cenario;requisito;resultado;obtido;massa;mr;responsavel;data\nCT-001;Dentro do limite;HF-reserva-01 1.1 · REG-118;aceito;"a reserva entrou com o status ""ATIVA""";leitor fictício 0001;!42;joao.lima;2026-11-07\n');
  assert.equal(ctDeHoje(t), null);
});

test("a ficha leva os cenários ao .feature: o da história com os passos dela, o sem achar com a nota e o aviso; a lista vazia some; de novo, nada muda", () => {
  const raiz = projeto(), le = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
  try {
    const r = cenariosEmGherkin(raiz, PLAN);
    assert.deepEqual([r.fichas, r.cts], [["pab-ft-001", "pab-ft-002"], [`${PASTA}/CT.csv`]]);
    assert.deepEqual(r.avisos, [`${PASTA}/pab-ft-001-reservar.feature: CT-004 só citavam a história, que não foi achada; copie os passos dela`]);
    assert.equal(JSON.parse(le(`${PASTA}/pab-ft-001-reservar.json`)).cenarios, "pab-ft-001-reservar.feature");
    assert.equal("cenarios" in JSON.parse(le(`${PLAN}/fatias/pab-ft-002-vazia/pab-ft-002-vazia.json`)), false);
    const f = lerFeature(le(`${PASTA}/pab-ft-001-reservar.feature`)).cenarios;
    assert.deepEqual(f.map((c) => [c.numero, c.requisito, c.passos.length, Boolean(c.exemplos)]), [[1, "HF-reserva-01 1.1", 3, false], [2, "HF-reserva-01 1.2", 3, true], [3, undefined, 3, false], [4, "HF-outra-09 2.1", 1, false]]);
    assert.match(le(`${PASTA}/pab-ft-001-reservar.feature`), /  @CT-003\n  Cenário: Fila cheia\n    Dado a fila tem 5\n    Quando ele reserva\n    Então aparece "Fila cheia"\n/);
    assert.match(le(`${PASTA}/CT.csv`), /^ct;cenario;/);
    const antes = le(`${PASTA}/pab-ft-001-reservar.feature`), de_novo = cenariosEmGherkin(raiz, PLAN);
    assert.deepEqual([de_novo.fichas, de_novo.cts, de_novo.avisos, le(`${PASTA}/pab-ft-001-reservar.feature`)], [[], [], [], antes]);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("CT-nn com três dígitos no planejamento e nas specs, e o código do projeto fica; de novo, nada muda", () => {
  const raiz = projeto(), le = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
  try {
    for (const f of [".sabia/local/nota.md", ".sabia/toolkits/java/skills/teste/SKILL.md", ".sabia/config/nota.md"]) { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), "CT-01 local\n"); }
    assert.deepEqual(ctComTresDigitos(raiz).sort(), [`${PASTA}/CT.csv`, "openspec/changes/pab-ft-001-reservar/specs/reserva/spec.md"]);
    assert.equal(le("openspec/changes/pab-ft-001-reservar/specs/reserva/spec.md"), "#### Scenario: CT-001 Dentro do limite\n- CT-012 fica, CT-001 vira CT-001, ABC-CT-01 não\n");
    assert.deepEqual([le("src/ReservaTest.java"), le(".sabia/local/nota.md"), le(".sabia/toolkits/java/skills/teste/SKILL.md"), le(".sabia/config/nota.md")], ["// CT-01 no código do projeto fica\n", "CT-01 local\n", "CT-01 local\n", "CT-01 local\n"]);
    assert.deepEqual(ctComTresDigitos(raiz), []);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});
