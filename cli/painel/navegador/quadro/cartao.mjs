// O desenho do card e das peças dele.
import { D } from "../comum.mjs";
import { arranjo, col } from "./colunas.mjs";
import { Q, filtroTags, grava, nome, produto, ver } from "./estado.mjs";
import { acoesDe, linhasDe, paiDe, raia } from "./raias.mjs";
import { dataBr, esc, svg } from "../texto.mjs";

export const PONTOS = svg('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>');
const BALAO = svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>');
const NIVEL = { critico: "Crítico", atencao: "Atenção" };
export const ponto = (nivel) => `<span class="ponto ${nivel}" role="img" aria-label="${NIVEL[nivel]}"></span>`;
export const nivelDe = (c) => (c.avisos.some((a) => a.nivel === "critico") ? "critico" : c.avisos.length ? "atencao" : null);
// o nome da situação de quem ainda não começou (Nova, Aceita, Elegível), para o card do Product Backlog
const SITU = Q.situacoes ?? {};
// a release do card, numa bandeirinha discreta: cheia na release em curso e nas concluídas, vazada nas que vêm depois. As
// datas são as do roadmap calculado, quando a página o tem (no escopo fechado o arquivo não as guarda)
const RELEASE = new Map([...(Q.releases ?? []), ...(D.documentos?.roadmap?.releases ?? []).flatMap((r) => [r, ...(r.subs ?? [])])].map((r) => [r.release, r]));
export const bandeira = (c) => {
  const r = c.release && RELEASE.get(c.release);
  if (!r) return "";
  const q = r.concluida_em ? `concluída em ${dataBr(r.concluida_em)}` : r.inicio && r.fim ? `${dataBr(r.inicio)} a ${dataBr(r.fim)}` : "sem datas", d = paiDe(c.release);
  return `<span class="rel-b${r.concluida_em ? " ok" : r.marca === "em curso" ? " ag" : ""}" title="${esc([`Release ${c.release}`, d ? `dentro de ${d}` : "", q, ...(r.objetivos ?? [])].filter(Boolean).join(" · "))}"><svg width="9" height="11" viewBox="0 0 9 11" aria-hidden="true"><path d="M1 1v9.5"/><path class="p" d="M1 1.2h7L6 3.7l2 2.5H1z"/></svg>${esc(c.release)}</span>`;
};
export const chipsDe = (c) => { const ts = c.tags ?? []; return ts.length ? `<div class="tags-c">${ts.slice(0, 3).map((x) => `<button type="button" class="tag${filtroTags.has(x) ? " ligada" : ""}" data-tag="${esc(x)}" title="Filtrar por ${esc(x)}">${esc(x)}</button>`).join("")}`
  + `${ts.length > 3 ? `<span class="tag mais" title="${esc(ts.slice(3).join(", "))}">+${ts.length - 3}</span>` : ""}</div>` : ""; };
export function cartao(c, situ) {
  const acs = acoesDe(c), arrasta = acs.length || (grava && produto && ver.sprint === 0 && raia(c) === "backlog");
  const nv = nivelDe(c), r = c.responsavel, ini = r ? nome(r).split(/[.\s_-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") : "–";
  const d = [];
  if (c.tamanho) d.push(`tamanho ${esc(c.tamanho)}`);
  if (c.idade_dias != null) d.push(`idade ${c.idade_dias} d`);
  if (c.lead_time_dias != null) d.push(`lead time ${c.lead_time_dias} d`);
  const mv = c.motivo;
  if (mv?.por) d.push(`por ${esc(mv.por)}`);
  if (c.impedida_dias != null) d.push(`impedida há ${c.impedida_dias} d`);
  else if (mv?.desde) d.push(`desde ${dataBr(mv.desde)}`);
  if (mv?.ate) d.push(`até ${dataBr(mv.ate)}`);
  if (mv?.de) d.push(`antes: ${esc(mv.de === "em-andamento" ? arranjo.cfg.grupo : col(mv.de)?.nome ?? mv.de)}`);
  // um MR por repositório: quantos já entraram e o link de cada um
  if (c.mrs?.length > 1) d.push(`MRs ${c.mrs.filter((x) => x.estado === "mesclado").length}/${c.mrs.length}: ${c.mrs.map((x) => {
    const t = esc(x.repositorio) + (x.iid ? ` !${x.iid}` : " —"), e = esc(x.estado ?? "sem MR");
    return (/^https?:/.test(x.url ?? "") ? `<a href="${esc(x.url)}" target="_blank" rel="noopener" title="${e}">${t}</a>` : `<span title="${e}">${t}</span>`) + (x.estado === "mesclado" ? ' <span aria-hidden="true">✓</span><span class="sr"> mesclado</span>' : "");
  }).join(", ")}`);
  else if (c.mr) d.push(/^https?:/.test(c.mr.url) ? `<a href="${esc(c.mr.url)}" target="_blank" rel="noopener">MR ${c.mrs?.length ? `${esc(c.mrs[0].repositorio)} ` : ""}${c.mr.iid ? `!${c.mr.iid}` : "aberto"}</a>` : `MR ${esc(c.mr.url)}`);
  if (c.espera?.length) d.push(`espera ${c.espera.map((x) => `<a href="/item/${encodeURIComponent(x)}">${esc(x)}</a>`).join(", ")}`);
  // as tarefas da especificação em curso: a raia mostra uma; aqui, quais são e com quem
  const esp = linhasDe(c).filter((l) => ["especificação", "prototipação"].includes(l.trabalho) && l.iniciada_em && !l.concluida_em);
  if (esp.length > 1 || (esp.length && c.tipo === "épico")) d.push(esp.map((l) => esc(l.trabalho) + (l.responsavel ? ` com ${esc(nome(l.responsavel))}` : "")).join(" e "));
  if (c.pai) d.push(`pai ${esc(c.pai)}`);
  if (c.ib) d.push(`IB ${esc(c.ib)}`);
  if (c.trilha) d.push(esc(c.trilha));
  if (c.autonomia) d.push(esc(c.autonomia));
  for (const l of linhasDe(c)) if (l.tarefas) d.push(esc(l.tarefas));
  return `<article class="cartao" data-card="${esc(c.id)}" data-tipo="${esc(c.tipo)}"${arrasta ? ' draggable="true"' : ""}><div class="chapeu"><a class="id" href="/item/${encodeURIComponent(c.id)}" title="Abrir o item">${esc(c.id)}</a><span class="tipo">${esc(c.tipo ?? "sem tipo")}</span>${bandeira(c)}`
    + `${c.comentarios ? `<a class="com-n" href="/item/${encodeURIComponent(c.id)}" title="${c.comentarios}${c.comentarios === 1 ? " comentário" : " comentários"}">${BALAO}<span>${c.comentarios}</span><span class="sr"> ${c.comentarios === 1 ? "comentário" : "comentários"}</span></a>` : ""}${nv ? ponto(nv) : ""}`
    + `${acs.length ? `<button type="button" class="card-btn" data-card-menu="${esc(c.id)}" aria-label="Ações de ${esc(c.id)}">${PONTOS}</button>` : ""}</div>`
    + `<div class="corpo"><h3>${c.titulo ? esc(c.titulo) : '<span class="semtitulo">sem título</span>'}</h3>`
    + (mv?.texto ? `<p class="motivo">${esc(mv.texto)}</p>` : "")
    + `<div class="quem${r ? "" : " sem"}"><i aria-hidden="true">${esc(ini)}</i><span${r ? ` title="${esc(r)}"` : ""}>${esc(r ? nome(r) : "sem responsável")}</span>`
    + `${situ ? `<span class="situ">${esc(((r) => SITU[r] ?? col(r)?.nome ?? r)(c.tipo === "épico" ? raia(c) : c.coluna))}</span>` : ""}</div>`
    + chipsDe(c)
    + (d.length ? `<p class="dados">${d.join(" · ")}</p>` : "")
    + (c.avisos.length ? `<ul class="avisos">${c.avisos.map((a) => `<li>${ponto(a.nivel)}<span>${esc(a.mensagem)}</span></li>`).join("")}</ul>` : "")
    + "</div></article>";
}
