// Testes das métricas (`sabia metricas`): a sprint, as entregas, o histórico da equipe e a seção ## Métricas.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { amostraDaPrevisao, entregasDaSprint, historicoDe, metricasDoProjeto, previsaoDe, secaoMetricas } from "./metricas.mjs";
import { sprintsDe } from "../projeto/ciclo.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-metricas-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const agora = new Date("2026-11-21T12:00:00Z");
const item = (id, tipo, status, tam) => `| ${id} | ${id} | ${tipo} | ${status} |  | ${tam} |  |  |  |  |  | 2026-10-01 |  |\n`;
const sprint = (nn, de, ate, cabecalho, linhas) => `# 2026/Sprint ${nn} · ${de} → ${ate}\n**Meta:** meta ${nn}\n${cabecalho}## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n${linhas.map((l) => `| ${l.join(" | ")} |\n`).join("")}## Review\n## Retro\n`;
function projeto(nome, comAcordos = true) {
  const p = path.join(raiz, nome), arquivos = {
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + item("pab-ft-001", "fatia", "concluida", "P") + item("pab-ft-002", "fatia", "concluida", "M") + item("pab-ft-003", "fatia", "concluida", "M") + item("pab-ft-004", "fatia", "em-andamento", "G") + item("pab-ft-005", "bug", "concluida", "P") + item("pab-at-001", "sustentação", "concluida", ""),
    ".sabia/planejamento/sprints/2026/sprint-01.md": sprint("01", "2026-10-26", "2026-11-06", "", [["pab-ft-001", "desenvolvimento", "ana", "", "2026-10-26", "2026-10-28"], ["pab-ft-002", "desenvolvimento", "ana", "", "2026-10-28", "2026-11-03"], ["pab-at-001", "atendimento", "bia", "", "2026-10-27", "2026-10-28"]]),
    ".sabia/planejamento/sprints/2026/sprint-02.md": sprint("02", "2026-11-09", "2026-11-20", "**Reserva de capacidade:** 2\n**Capacidade:** vazão prevista 3 · migrados 0 · sobra 3\n",
      [["pab-ft-003", "especificação", "bia", "", "2026-11-09", "2026-11-10"], ["pab-ft-003", "desenvolvimento", "ana", "", "2026-11-10", "2026-11-14"], ["pab-ft-005", "desenvolvimento", "ana", "", "2026-11-16", "2026-11-24"], ["pab-ft-004", "desenvolvimento", "bia", "", "2026-11-12", ""]]),
  };
  arquivos[".sabia/planejamento/acordos.json"] = JSON.stringify({ modo: "scrum", ...(comAcordos && { sle: { percentual: 85, dias: 5 }, reserva_capacidade_pct: 20 }) });
  for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), c); }
  return p;
}

test("métricas: a sprint com a vazão contra a prevista, as entregas com os dias de cada trabalho e a seção ## Métricas", () => {
  const p = projeto("sprint"), m = metricasDoProjeto({ projeto: p, agora });
  assert.deepEqual([m.versao, m.projeto, m.sprint.chave, m.sprint.capacidade, m.sprint.reserva], [1, "sprint", "2026/Sprint 02", { prevista: 3, migrados: 0, sobra: 3 }, 2]);
  assert.deepEqual(m.sprint.resumo.vazao, { planejavel: 3, desenvolvimento: 2, atendimento: 0, "especificação": 1, "prototipação": 0 });
  assert.deepEqual(m.sprint.entregas, [
    { id: "pab-ft-003", tipo: "fatia", tamanho: "M", dias: { "especificação": 1, "prototipação": null, desenvolvimento: 4, atendimento: null }, lead_time: 5, aberto: false, no_prazo: true },
    { id: "pab-ft-005", tipo: "bug", tamanho: "P", dias: { "especificação": null, "prototipação": null, desenvolvimento: 8, atendimento: null }, lead_time: 8, aberto: false, no_prazo: false },
  ]);  // a pab-ft-004, sem linha concluída, não é entrega
  assert.deepEqual(secaoMetricas(m), [
    "- Medida em: 2026-11-21",
    "- Conclusão: 3 de 4 linhas (75%) · no prazo 2 · depois 1 · em aberto 1",
    "- Vazão: 3 (prevista 3) · desenvolvimento 2 · especificação 1 · atendimento 0 (fora da vazão)",
    "- Lead time médio: desenvolvimento 6,5 dias (do primeiro início à conclusão do item) · atendimento —",
    "- SLE: 50% em até 5 dias (alvo 85%)",
    "- Reserva de capacidade: 0 de 2 itens",
    "",
    "| Entrega | Tipo | Tam. | Especificação (d) | Desenvolvimento (d) | Atendimento (d) | Lead time (d) | No prazo |",
    "|---|---|---|---|---|---|---|---|",
    "| pab-ft-003 | fatia | M | 1 | 4 |  | 5 | sim |",
    "| pab-ft-005 | bug | P |  | 8 |  | 8 | não |",
  ]);
  // a sprint pedida pela chave; sem capacidade no cabeçalho, sem a prevista; sem acordos, sem SLE; sem reserva, sem a linha
  const m1 = metricasDoProjeto({ projeto: projeto("antiga", false), agora, chave: "2026/Sprint 01" });
  assert.deepEqual(secaoMetricas(m1).slice(0, 4), ["- Medida em: 2026-11-21", "- Conclusão: 3 de 3 linhas (100%) · no prazo 3 · depois 0 · em aberto 0", "- Vazão: 2 · desenvolvimento 2 · especificação 0 · atendimento 1 (fora da vazão)", "- Lead time médio: desenvolvimento 4 dias (do primeiro início à conclusão do item) · atendimento 1 dia"]);
  assert.equal(secaoMetricas(m1)[4], "");
  assert.throws(() => metricasDoProjeto({ projeto: p, agora, chave: "2026/Sprint 09" }), /não há a sprint 2026\/Sprint 09/);
  // sem sprint e sem o campo modo, a equipe é kanban: só as métricas de fluxo, por semana
  const k = metricasDoProjeto({ projeto: raiz, agora });
  assert.deepEqual([k.modo, k.sprint, k.fluxo.periodos, k.fluxo.pouco], ["kanban", null, [], true]);
  assert.throws(() => metricasDoProjeto({ projeto: raiz, agora, chave: "2026/Sprint 01" }), /modo kanban: não há sprint/);
  assert.throws(() => secaoMetricas(k), /modo kanban/);
});

test("métricas: o histórico pelas sprints — a vazão de cada uma, a média das fechadas e a duração por tamanho", () => {
  const p = projeto("historico"), h = metricasDoProjeto({ projeto: p, agora }).historico;
  assert.deepEqual(h.sprints.map((s) => [s.chave, s.aberta, s.prevista, s.vazao.desenvolvimento, s.vazao.atendimento, s.lead_medio]), [["2026/Sprint 02", false, 3, 2, 0, 6.5], ["2026/Sprint 01", false, null, 2, 1, 4]]);
  assert.deepEqual(h.vazao_media, { sprints: ["2026/Sprint 02", "2026/Sprint 01"], planejavel: 2.5, "especificação": 0.5, "prototipação": 0, desenvolvimento: 2, atendimento: 0.5 });
  // o item inteiro, do primeiro início (especificação ou desenvolvimento) à conclusão: P 2 e 8 dias; M 6 e 5 (a pab-ft-003
  // começou na especificação, em 09/11) — mediana e percentil 85 pelo posto mais próximo
  assert.deepEqual(h.duracao_por_tamanho, { M: { itens: 2, mediana: 5, p85: 6 }, P: { itens: 2, mediana: 2, p85: 8 } });
  // a sprint aberta não entra na média
  const aberta = historicoDe(sprintsDe(p, "2026-11-15"), []);
  assert.deepEqual([aberta.vazao_media.sprints, aberta.duracao_por_tamanho], [["2026/Sprint 01"], {}]);
  assert.deepEqual(entregasDaSprint({ fim: "2026-11-20", itens: [] }, []), []);
});

test("métricas: o tempo em revisão vem da Execução do status.json da pasta da fatia dos itens concluídos", () => {
  const p = projeto("revisao"), por = (f, d) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), JSON.stringify(d)); };
  const status = (id, voltas, minutos) => ({ id, titulo: id, execucao: { tentativas: 1, minutos: 30, reprovacoes: 0, voltas_de_revisao: voltas, minutos_em_revisao: minutos } });
  por(".sabia/planejamento/fatias/pab-ft-001-a/status.json", status("pab-ft-001", 0, 60));
  por(".sabia/planejamento/fatias/pab-ft-002-b/status.json", status("pab-ft-002", 2, 180));
  // em andamento não conta; a da pasta antiga da spec não é lida
  por(".sabia/planejamento/fatias/pab-ft-004-d/status.json", status("pab-ft-004", 5, 600));
  por(".kiro/specs/pab-ft-003-c/status.json", status("pab-ft-003", 5, 600));
  assert.deepEqual(metricasDoProjeto({ projeto: p, agora }).fluxo.revisao, { itens: 2, p50_horas: 1, p85_horas: 3, voltas_media: 1, taxa_retrabalho: 50 });
  assert.equal(metricasDoProjeto({ projeto: projeto("sem-execucao"), agora }).fluxo.revisao, null);
});

test("previsão: cada entrega vale o `peso` dela na vazão (padrão 1)", () => {
  const sprint = (n, inicio, fim, aberta = false) => ({ chave: `2026/Sprint ${n}`, inicio, fim, aberta, itens: [] });
  const ciclos = [sprint(4, "2026-12-14", "2026-12-27", true), sprint(3, "2026-11-30", "2026-12-11"), sprint(2, "2026-11-16", "2026-11-27"), sprint(1, "2026-11-02", "2026-11-13")];
  const itens = [["a", "fatia", "2026-11-05"], ["b", "bug", "2026-11-20"], ["c", "fatia", "2026-11-21"], ["d", "fatia", "2026-12-03"]].map(([id, tipo, concluida_em]) => ({ id, tipo, concluida_em }));
  const peso = (x) => ({ a: 3, b: 0, c: 2, d: 5 })[x.id];
  assert.deepEqual(amostraDaPrevisao(ciclos, itens, "2026-12-21").amostras, [1, 2, 1]);
  assert.deepEqual(amostraDaPrevisao(ciclos, itens, "2026-12-21", { peso }).amostras, [3, 2, 5]);
  assert.deepEqual(previsaoDe(ciclos, itens, "2026-12-21", { peso }).amostras, [3, 2, 5]);
});
