// Testes das telas de documentação do `sabia painel`: o que `documentos.mjs` lê dos arquivos do projeto.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { documentosDoProjeto, entregasDoHistorico, regrasAprendidas } from "./documentos.mjs";
import { paginaHtml } from "./kanban.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-documentos-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const agora = new Date("2026-11-21T12:00:00Z");
function projeto(nome, arquivos) {
  const p = path.join(raiz, nome);
  for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), c); }
  return p;
}

test("documentos: o histórico de entregas em sprints, com a meta, o resultado e os grupos", () => {
  const s = entregasDoHistorico("# Histórico de entregas\n\n## 2026/Sprint 03 · 2026-11-09 → 2026-11-20\n\n**Meta:** o cliente consulta o extrato — atingida\n\n### Novidades\n\n- **Bloqueio de conta** — bloqueia sozinha · FT-031 · MR !42\n\n### Atendimentos\n\n- AT-012 · Extrair contas\n\n"
    + "## 2026/Sprint 02 · 2026-10-26 → 2026-11-06\n\n**Meta:** preparar\n");
  assert.deepEqual(s.map((x) => [x.chave, x.inicio, x.fim, x.meta, x.resultado, x.grupos.map((g) => `${g.titulo}:${g.itens.length}`).join()]),
    [["2026/Sprint 03", "2026-11-09", "2026-11-20", "o cliente consulta o extrato", "atingida", "Novidades:1,Atendimentos:1"], ["2026/Sprint 02", "2026-10-26", "2026-11-06", "preparar", null, ""]]);
  assert.equal(s[0].grupos[0].itens[0], "**Bloqueio de conta** — bloqueia sozinha · FT-031 · MR !42");
  assert.deepEqual(entregasDoHistorico("# Histórico de entregas\n"), []);
});

test("documentos: as regras aprendidas com a origem e a data; a linha sem elas ainda é regra", () => {
  assert.deepEqual(regrasAprendidas("# P\n\n## Regras aprendidas\n\n- Filtrar antes de paginar · origem FT-031 · 2026-11-20\n- Regra solta\n\n## Outra\n- não é regra\n"),
    [{ regra: "Filtrar antes de paginar", origem: "FT-031", desde: "2026-11-20" }, { regra: "Regra solta", origem: null, desde: null }]);
});

test("documentos: cada tela só existe com o arquivo dela; a equipe, os acordos com o medido na sprint atual e as lições à espera", () => {
  const vazio = documentosDoProjeto(projeto("vazio", { "x.txt": "" }), [], { agora });
  assert.deepEqual([vazio.equipe, vazio.acordos, vazio.entregas, vazio.regras, vazio.sprint], [null, null, null, null, null]);
  const p = projeto("cheio", {
    ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Ana Souza", usuario: "ana", desenvolvedor: true, horas_semana: 40, ausencias: [{ inicio: "2026-11-18", fim: "2026-11-19" }, { inicio: "errada" }] }, { nome: "Eva", usuario: "eva", ativo: false }] }),
    ".sabia/planejamento/acordos.json": JSON.stringify({ timebox_semanas: 2, sle: { percentual: 85, dias: 5 }, reserva_capacidade_pct: 20, tamanhos: { P: "horas", M: "≈ 1 dia" } }),
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n| FT-001 | Extrato | fatia | concluida |  | M | ana |  |  |  |  | 2026-11-09 | 2026-11-12 |\n",
    ".sabia/planejamento/sprints/2026/sprint-02.md": "# 2026/Sprint 02 · 2026-11-09 → 2026-11-20\n## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| FT-001 | desenvolvimento | ana | | 2026-11-10 | 2026-11-12 |\n",
    ".sabia/planejamento/historico-de-entregas.md": "# Histórico de entregas\n",
    ".sabia/sabia.md": "# P\n## Regras aprendidas\n- Já é regra · origem FT-000 · 2026-11-06\n",
    ".kiro/specs/ft-001-extrato/status.md": "# FT-001\n## Lições aprendidas\n| Lição | Regra proposta |\n|---|---|\n| O filtro vinha depois | Filtrar antes de paginar |\n| Repetida | Já é regra |\n",
  });
  const d = documentosDoProjeto(p, [{ id: "FT-001", status: "concluida" }], { agora });
  assert.deepEqual(d.sprint, { chave: "2026/Sprint 02", inicio: "2026-11-09", fim: "2026-11-20" });
  assert.deepEqual(d.equipe.map((m) => [m.usuario, m.ativo, m.desenvolvedor, m.produto, m.horas_semana, m.ausencias.length]), [["ana", true, true, false, 40, 1], ["eva", false, false, false, null, 0]]);
  assert.deepEqual([d.acordos.valores.timebox_semanas, d.acordos.medido.sle, d.acordos.duracao_por_tamanho], [2, { dias: 5, alvo: 85, medidos: 1, dentro: 1, pct: 100 }, { M: { itens: 1, mediana: 2, p85: 2 } }]);
  assert.deepEqual(d.entregas, []);
  // a lição que já é regra não espera retrospectiva
  assert.deepEqual(d.regras, { regras: [{ regra: "Já é regra", origem: "FT-000", desde: "2026-11-06" }], licoes: [{ origem: "FT-001", texto: "Filtrar antes de paginar", detalhe: "O filtro vinha depois" }] });
  // a página leva os documentos no JSON e o cliente das telas; a sprint fica na barra do quadro
  const html = paginaHtml({ sabia: "0", projeto: "cheio", quadro: { config: { arquivo: "k.json" } }, documentos: d });
  assert.match(html, /<html lang="pt-BR" data-sobria="sobria-sabia" data-tela="quadro">/);
  assert.match(html, /<div class="lista" id="telas"><\/div>/);
  assert.match(html, /function telasCliente\(\)/);
});
