// Em que raia cada item aparece, o que o filtro deixa passar e o que se pode fazer com o item.
import { NO_GRUPO, col } from "./colunas.mjs";
import { ehKanban, Q, sprints, desligados, filtroRel, filtroTags, grava, nome, ver } from "./estado.mjs";
import { TERMINAL } from "../../../projeto/backlog.mjs";

// a release da sub-release do card: marcar a release no filtro vale os itens de todas as sub-releases dela
const PAI_REL = new Map((Q.releases ?? []).filter((x) => x.dentro_de).map((x) => [x.release, x.dentro_de]));
export const paiDe = (r) => (r ? PAI_REL.get(r) ?? null : null);
const naAtual = new Set((sprints[0]?.itens ?? []).filter((l) => !ehKanban || !l.concluida_em).map((l) => l.id));
export const linhasDe = (c, sp = sprints[ver.sprint]) => (sp?.itens ?? []).filter((l) => l.id === c.id);
export const passa = (c) => !desligados.has(c.tipo ?? "") && (!ver.soAvisos || c.avisos.length) && (!filtroTags.size || (c.tags ?? []).some((x) => filtroTags.has(x))) && (!filtroRel.size || filtroRel.has(c.release ?? "") || filtroRel.has(paiDe(c.release)))
  && (!ver.texto || [c.id, c.titulo, c.responsavel, nome(c.responsavel), ...(c.tags ?? [])].join(" ").toLowerCase().includes(ver.texto));
// o backlog: o item que não terminou, não começou e não está na sprint aberta
export const noBacklog = (c) => !TERMINAL.has(c.status) && !naAtual.has(c.id) && !NO_GRUPO.has(c.coluna);
// a raia do card na sprint escolhida: o item dela fica na coluna da situação; o resto do backlog, na raia Backlog.
// Na sprint aberta entra também o que está em andamento fora dela (com o aviso). Sem sprint, vale a situação.
// O épico não tem raia no quadro das fatias: ele anda na vista Épicos, pelo status. O que entra aqui é a tarefa dele no
// ciclo escolhido (o pitch, o PRD, o protótipo): em curso, na raia da especificação; terminada, na Concluída.
const raiaDoEpico = (c) => {
  if (ver.vista === "epicos") return c.coluna;
  const ls = linhasDe(c), abertas = ls.filter((l) => !l.concluida_em);
  return !ls.length ? null : c.coluna === "impedida" || c.coluna === "cancelada" ? c.coluna : !abertas.length ? "concluida"
    : abertas.some((l) => l.trabalho === "prototipação" && l.iniciada_em) && col("em-prototipacao") ? "em-prototipacao" : "especificando";
};
export const raia = (c) => (c.tipo === "épico" ? raiaDoEpico(c) : ver.vista === "epicos" ? null : ehKanban || !sprints.length || linhasDe(c).length || (ver.sprint === 0 && NO_GRUPO.has(c.coluna)) ? c.coluna : noBacklog(c) ? "backlog" : null);
// as ações do card: as que o servidor sondou para o item (`transicoes`, a mesma regra de quem grava) e que valem agora
export const transDe = (c) => (Q.transicoes?.[c.id] ?? []);
export function acoesDe(c) {
  if (!grava || (ver.sprint !== 0 && ver.vista !== "epicos")) return [];
  return transDe(c).filter((t) => t.ok).map((t) => [t.tipo, t.rotulo]);
}
