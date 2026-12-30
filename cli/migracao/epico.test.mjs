import { test } from "node:test";
import assert from "node:assert/strict";
import { pitchDoEpico, prdDoEpico } from "./epico.mjs";

test("o pitch do épico: Problema, Esboço e Fora do escopo; a seção vazia não aparece", () => {
  assert.equal(pitchDoEpico({ id: "pab-ep-01", titulo: "Circulação", problema: "O empréstimo e a multa do balcão.", esboco: ["O leitor leva até 3 livros (EMP-01)"], fora: ["MUL-03: o relatório em papel acabou", "aquisição"] }),
    "# pab-ep-01 · Circulação\n\n## Problema\nO empréstimo e a multa do balcão.\n\n## Esboço da solução\n- O leitor leva até 3 livros (EMP-01)\n\n## Fora do escopo\n- MUL-03: o relatório em papel acabou\n- aquisição\n");
  assert.equal(pitchDoEpico({ id: "pab-ep-03", titulo: "Troca", esboco: ["O plano de volta"] }), "# pab-ep-03 · Troca\n\n## Esboço da solução\n- O plano de volta\n");
});

test("o PRD do épico: os objetivos pelos Critérios de paridade aceita, sem Atores", () => {
  assert.equal(prdDoEpico({ id: "pab-ep-01", titulo: "Circulação", problema: "O balcão.", paridade: { metrica: "divergência < 0,01%", janela: "30 dias", bloqueio: "divergência na multa" }, fora: ["aquisição"] }),
    "# pab-ep-01 · Circulação\n\n## Problema\nO balcão.\n\n## Objetivos e métricas\n- paridade aceita · divergência < 0,01%, na janela de 30 dias\n- paridade insuficiente bloqueia a troca · divergência na multa\n\n## Fora do escopo\n- aquisição\n");
  assert.equal(prdDoEpico({ id: "pab-ep-02", titulo: "Fundação", paridade: { metrica: "", janela: "", bloqueio: "" } }), "# pab-ep-02 · Fundação\n");
});
