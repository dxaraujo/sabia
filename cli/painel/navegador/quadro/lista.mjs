// A vista Lista: a tabela do backlog e uma por sprint.
import { bandeira, chipsDe, nivelDe, ponto } from "./cartao.mjs";
import { col } from "./colunas.mjs";
import { ehKanban, Q, sprints, nome } from "./estado.mjs";
import { noBacklog, passa } from "./raias.mjs";
import { SETA, dataBr, esc } from "../texto.mjs";

// a lista: a tabela do backlog e uma por sprint (da aberta para a primeira). Na sprint, uma linha por tarefa, com o
// início, o fim e o lead time daquele trabalho; no backlog, uma por item
function tabela(titulo, sub, linhas, sp, aberta) {
  const dt = (d) => (d ? dataBr(d) : ""), avisos = (c) => { const nv = nivelDe(c); return nv ? ponto(nv) + esc(c.avisos.map((a) => a.mensagem).join("; ")) : ""; };
  const comum = (c) => `<td class="id"><a class="id" href="/item/${encodeURIComponent(c.id)}">${esc(c.id)}</a></td><td class="tit">${esc(c.titulo ?? "sem título")}</td><td class="nw" data-tipo="${esc(c.tipo)}"><span class="t"></span>${esc(c.tipo ?? "")} ${bandeira(c)}`
    + `</td><td class="nw">${esc(col(c.coluna)?.nome ?? c.coluna)}</td><td class="col-tags">${chipsDe(c)}</td>`;
  const linha = sp
    ? ({ c, l }) => `<tr>${comum(c)}<td class="nw">${esc(l.trabalho ?? "")}</td><td class="nw">${esc(l.responsavel ? nome(l.responsavel) : "")}</td><td class="nw">${dt(l.iniciada_em)}`
      + `</td><td class="nw">${dt(l.concluida_em)}</td><td class="nw">${l.lead_time_dias != null ? `${l.lead_time_dias} d` : ""}</td><td>${avisos(c)}</td></tr>`
    : ({ c }) => `<tr>${comum(c)}<td class="nw">${esc(c.responsavel ? nome(c.responsavel) : "")}</td><td>${esc(c.tamanho ?? "")}</td><td class="nw">${dt(c.entrou_em)}</td><td>`
      + `${esc(c.motivo?.texto ?? "")}</td><td>${avisos(c)}</td></tr>`;
  const cab = sp ? "<th>Trabalho</th><th>Responsável</th><th>Início</th><th>Fim</th><th>Lead time</th>" : "<th>Responsável</th><th>Tamanho</th><th>Entrou em</th><th>Motivo</th>";
  return `<details class="bloco"${aberta ? " open" : ""}><summary>${SETA}<h2>${esc(titulo)}</h2><span>${esc(sub)}</span></summary>`
    + `${linhas.length ? `<div class="rola"><table><thead><tr><th>Item</th><th>Título</th><th>Tipo</th><th>Situação</th><th class="col-tags">Tags</th>${cab}<th>Avisos</th></tr></thead><tbody>`
      + `${linhas.map(linha).join("")}</tbody></table></div>` : '<p class="nada">Nenhum item</p>'}</details>`;
}
const itens = (n) => n + (n === 1 ? " item" : " itens");
export function lista() {
  const doBacklog = Q.itens.filter((c) => noBacklog(c) && passa(c)).map((c) => ({ c })), porId = Object.fromEntries(Q.itens.map((c) => [c.id, c]));
  if (ehKanban) {
    const ls = (sprints[0]?.itens ?? []).map((l) => ({ c: porId[l.id], l })).filter((x) => x.c && passa(x.c));
    return tabela("Backlog", itens(doBacklog.length), doBacklog, null, true) + tabela("Kanban", ls.length + (ls.length === 1 ? " tarefa" : " tarefas") + ", as concluídas inclusive", ls, sprints[0], true);
  }
  return tabela("Backlog", itens(doBacklog.length), doBacklog, null, true) + sprints.map((sp, i) => {
    const ls = sp.itens.map((l) => ({ c: porId[l.id], l })).filter((x) => x.c && passa(x.c));
    return tabela(sp.chave, `${dataBr(sp.inicio)} → ${dataBr(sp.fim)} · ${ls.length}${ls.length === 1 ? " tarefa" : " tarefas"}`, ls, sp, i === 0);
  }).join("");
}
