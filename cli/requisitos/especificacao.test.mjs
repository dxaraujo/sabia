import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALVO_DA_SPEC, avisosDosArquivos, palavrasDaSpec } from "./especificacao.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";

let raiz;
before(() => { raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-especificacao-")); });
after(() => fs.rmSync(raiz, { recursive: true, force: true }));

const PLAN = ".sabia/planejamento";
const ficha = (id, afetados = [], aberto = []) => JSON.stringify({ id, titulo: "Item", tipo: "fatia", pedido: "x", artefatos_afetados: afetados.map((a) => { const [requisito, acao] = a.split(" "); return { requisito, acao }; }),
  em_aberto: aberto.map(([pergunta, para_quem, bloqueia]) => ({ pergunta, para_quem, bloqueia })) });
const elm = (mais) => `---\ntype: REG\ntitle: Limite\n${mais}\n---\ntexto\n`;
function projeto(nome, arquivos) {
  const p = path.join(raiz, nome);
  for (const [f, t] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); }
  return p;
}
const it = (id, status, trilha = null) => ({ id, tipo: "fatia", status, trilha });
const tipos = (m, id) => (m.get(id) ?? []).map((a) => a.tipo);

test("avisos: dois itens em aberto no mesmo requisito, dos dois lados; concluído, inclui e só um não avisam", () => {
  const p = projeto("mesmo", {
    [`${PLAN}/fatias/bib-ft-001-a/bib-ft-001-a.json`]: ficha("bib-ft-001", ["REG-2101 altera", "MSG-7 inclui"]),
    [`${PLAN}/fatias/bib-ft-002-b/bib-ft-002-b.json`]: ficha("bib-ft-002", ["REG-2101 exclui", "MSG-7 inclui"]),
    [`${PLAN}/fatias/bib-ft-003-c/bib-ft-003-c.json`]: ficha("bib-ft-003", ["REG-2101 altera"]),
  });
  const m = avisosDosArquivos(p, PLAN, [it("bib-ft-001", "aceita"), it("bib-ft-002", "em-andamento"), it("bib-ft-003", "concluida")]);
  assert.deepEqual(m.get("bib-ft-001"), [{ tipo: "mesmo-requisito", mensagem: "espera a bib-ft-002, que está com a REG-2101" }]);
  assert.deepEqual(tipos(m, "bib-ft-002"), ["mesmo-requisito"]);
  assert.equal(m.has("bib-ft-003"), false);
});

test("avisos: com ELM, o requisito sem aprovação; aprovado ou só excluído não avisa; sem ELM, só o que já tem arquivo", () => {
  const p = projeto("elm", {
    [`${PLAN}/fatias/bib-ft-001-a/bib-ft-001-a.json`]: ficha("bib-ft-001", ["REG-2101 altera", "REG-2102 altera", "REG-2103 inclui", "REG-2104 exclui"]),
    [`${PLAN}/fatias/bib-ft-001-a/requisitos/REG-2101-limite.md`]: elm("status: stable\nverified: {by: bia, at: 2026-10-10}"),
    [`${PLAN}/fatias/bib-ft-001-a/requisitos/REG-2102-prazo.md`]: elm("status: draft"),
  }), i = [it("bib-ft-001", "elegivel")];
  assert.deepEqual(avisosDosArquivos(p, PLAN, i, { comElm: true }).get("bib-ft-001"), [{ tipo: "requisito-sem-aprovacao", mensagem: "REG-2102, REG-2103 sem aprovação: precisa dela para subir ao ELM" }]);
  assert.deepEqual(avisosDosArquivos(p, PLAN, i).get("bib-ft-001"), [{ tipo: "requisito-sem-aprovacao", mensagem: "REG-2102 sem aprovação" }]);
  assert.equal(avisosDosArquivos(p, PLAN, [it("bib-ft-001", "aceita")], { comElm: true }).size, 0, "antes de elegível, ainda se especifica");
});

test("avisos: o protótipo que espera o cliente e o que ele pediu para ajustar", () => {
  const p = projeto("proto", { [`${PLAN}/fatias/bib-ft-001-a/bib-ft-001-a.json`]: ficha("bib-ft-001", [], [["aprovação do cliente da v2", "cliente"]]), [`${PLAN}/fatias/bib-ft-002-b/bib-ft-002-b.json`]: ficha("bib-ft-002", [], [["ajuste da v1: outro título · aguardando a v2", "bia"]]) });
  const m = avisosDosArquivos(p, PLAN, [it("bib-ft-001", "aceita"), it("bib-ft-002", "aceita")]);
  assert.deepEqual(["bib-ft-001", "bib-ft-002"].map((x) => m.get(x)[0].mensagem), ["a v2 do protótipo espera o cliente", "o cliente pediu ajuste na v1 do protótipo"]);
});

test("avisos: a pergunta em aberto da ficha e a pasta da spec acima do alvo da trilha, sem contar comentário nem protótipo", () => {
  const grande = "palavra ".repeat(ALVO_DA_SPEC.rapida);
  const p = projeto("spec", {
    [`${PLAN}/fatias/bib-ft-001-a/bib-ft-001-a.json`]: ficha("bib-ft-001", [], [["Vale no feriado?", "ana", "CT-01"], ["Cor?", "bia"]]),
    [`${PLAN}/fatias/bib-ft-002-b/bib-ft-002-b.json`]: ficha("bib-ft-002"),
    "openspec/changes/bib-ft-001-a/proposal.md": grande, "openspec/changes/bib-ft-001-a/specs/x/spec.md": "mais uma",
    "openspec/changes/bib-ft-002-b/proposal.md": `<!-- ${grande} -->\ncurto`, ".sabia/planejamento/fatias/bib-ft-002-b/prototipos/v1/leia.md": grande,
  });
  const m = avisosDosArquivos(p, PLAN, [it("bib-ft-001", "em-andamento", "rapida"), it("bib-ft-002", "em-andamento", "rapida")]);
  assert.deepEqual(m.get("bib-ft-001").map((a) => a.mensagem), ["pergunta em aberto para ana: Vale no feriado?", "a spec com a pesquisa tem 1.202 palavras (o alvo é 1.200): veja o que está repetido"]);
  assert.equal(m.has("bib-ft-002"), false);
  assert.equal(palavrasDaSpec(path.join(p, "openspec/changes/bib-ft-002-b")), 1);
  assert.deepEqual(tipos(avisosDosArquivos(p, PLAN, [it("bib-ft-001", "em-andamento", "completo")]), "bib-ft-001"), ["pergunta-em-aberto"]);
});

test("avisos: chegam ao cartão pelo sabia status, sempre como atenção", () => {
  const p = projeto("status", {
    [`${PLAN}/backlog.md`]: "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n| bib-ft-001 | A | fatia | elegivel | | P | | | ana | | | | 2026-11-01 | |\n",
    [`${PLAN}/fatias/bib-ft-001-a/bib-ft-001-a.json`]: ficha("bib-ft-001", [], [["Vale no feriado?", "ana", "merge"]]),
  });
  const c = statusDoProjeto({ projeto: p, exec: () => ({ status: 1, stdout: "" }), agora: new Date("2026-11-10T12:00:00Z") }).quadro.itens.find((x) => x.id === "bib-ft-001");
  assert.deepEqual(c.avisos.filter((a) => a.tipo === "pergunta-em-aberto"), [{ tipo: "pergunta-em-aberto", nivel: "atencao", mensagem: "pergunta em aberto para ana: Vale no feriado?" }]);
});

test("avisos: a pesquisa da pasta da fatia conta no alvo da spec; a da outra fatia, não", () => {
  const metade = "palavra ".repeat(ALVO_DA_SPEC.rapida / 2);
  const p = projeto("pesquisa", {
    [`${PLAN}/fatias/bib-ft-001-a/bib-ft-001-a.json`]: ficha("bib-ft-001"),
    [`${PLAN}/fatias/bib-ft-001-a/research.md`]: `${metade}<!-- ${metade} -->\numa`,
    [`${PLAN}/fatias/bib-ft-002-b/bib-ft-002-b.json`]: ficha("bib-ft-002"),
    [`${PLAN}/fatias/bib-ft-002-b/research.md`]: metade,
    "openspec/changes/bib-ft-001-a/proposal.md": metade, "openspec/changes/bib-ft-002-b/proposal.md": "curto",
  });
  const m = avisosDosArquivos(p, PLAN, [it("bib-ft-001", "em-andamento", "rapida"), it("bib-ft-002", "em-andamento", "rapida")]);
  // 600 da proposta + 601 da pesquisa (o comentário não conta) passam de 1.200
  assert.deepEqual(m.get("bib-ft-001").map((a) => a.mensagem), ["a spec com a pesquisa tem 1.201 palavras (o alvo é 1.200): veja o que está repetido"]);
  assert.equal(m.has("bib-ft-002"), false);
});
