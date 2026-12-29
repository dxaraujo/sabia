// O ciclo de trabalho da equipe: as sprints do Scrum ou o quadro contínuo do Kanban, com as tarefas de cada item.
import fs from "node:fs";
import path from "node:path";
import { planDe } from "./equipes.mjs";
import { modoDe } from "./modo.mjs";
import { tabela } from "./tabela.mjs";
import { lerTexto } from "./texto.mjs";

/** As sprints da equipe (`plan`, a pasta de planejamento dela), da mais nova para a mais antiga; a primeira é a aberta
 *  (a de maior chave). */
export function sprintsDe(raiz, hoje, plan = planDe(raiz)) {
  const dir = path.join(raiz, plan, "sprints");
  if (!fs.existsSync(dir)) return [];
  const chave = (f) => f.split("/").slice(-2).join("/");
  // o caminho sempre com `/`: no Windows a leitura recursiva devolve `2026\sprint-01.md`
  return fs.readdirSync(dir, { recursive: true }).map((f) => String(f).split(path.sep).join("/")).filter((f) => /(^|\/)sprint-\d+\.md$/.test(f)).sort((a, b) => chave(b).localeCompare(chave(a), "en", { numeric: true }))
    .map((f) => lerSprint(lerTexto(path.join(dir, f)), `${plan}/sprints/${f}`, hoje)).filter(Boolean);
}

/** Um `sprint-<nn>.md`: o cabeçalho (chave, datas, meta, reserva, capacidade) e as linhas; sem o cabeçalho, nulo. */
export function lerSprint(texto, arquivo, hoje) {
  const c = texto.match(/^# (\d{4}\/Sprint \d+) · (\d{4}-\d{2}-\d{2}) → (\d{4}-\d{2}-\d{2})/m);
  if (!c) return null;
  const reserva = texto.match(/^\*\*Reserva de capacidade:\*\* (\d+)/m);
  // o previsto no planejamento: `**Capacidade:** vazão prevista <n> · migrados <n> · sobra <n>`
  const cap = texto.match(/^\*\*Capacidade:\*\* vazão prevista (\d+) · migrados (\d+) · sobra (\d+)/m);
  return { chave: c[1], inicio: c[2], fim: c[3], meta: texto.match(/^\*\*Meta:\*\* (.*)$/m)?.[1] ?? null, reserva: reserva ? +reserva[1] : null, capacidade: cap ? { prevista: +cap[1], migrados: +cap[2], sobra: +cap[3] } : null, aberta: hoje <= c[3], itens: tabela(texto, "Item"),
    arquivo };
}

/** O `kanban.md` vazio, como o template sa-planejamento/kanban.md o cria: quem grava a primeira tarefa o cria assim. */
export const KANBAN_VAZIO = "# Kanban\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n";

/** O `<planejamento>/kanban.md` da equipe no modo kanban, como um ciclo sempre aberto e sem datas (o mesmo formato
 *  de linha da sprint): { chave: "Kanban", kanban: true, aberta: true, itens, arquivo }. Sem o arquivo, sem itens. */
export function lerKanban(texto, arquivo) {
  return { chave: "Kanban", kanban: true, inicio: null, fim: null, meta: null, reserva: null, capacidade: null, aberta: true, itens: texto == null ? [] : tabela(texto, "Item"), arquivo };
}

/** O trabalho da equipe, pelo modo dela: no `scrum`, as sprints (`sprintsDe`); no `kanban`, um ciclo só, o
 *  `kanban.md` (`lerKanban`). O primeiro é sempre onde se grava a tarefa. */
export function trabalhoDe(raiz, hoje, plan = planDe(raiz)) {
  if (modoDe(raiz, plan) === "scrum") return sprintsDe(raiz, hoje, plan);
  const arquivo = `${plan}/kanban.md`;
  let texto = null; try { texto = lerTexto(path.join(raiz, arquivo)); } catch { /* sem o arquivo: nasce na primeira tarefa */ }
  return [lerKanban(texto, arquivo)];
}
