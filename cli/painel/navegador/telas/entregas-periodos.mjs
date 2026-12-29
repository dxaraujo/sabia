// Cada sprint (no kanban, cada semana) da tela Entregas: o histórico da review junto com os números dela, e o desenho.
import { BASE, DOC, curta, dia, ehKanban, elo, emDias, md, metricas, pl } from "./dados.mjs";
import { SETA, esc } from "../texto.mjs";

export const UM_PERIODO = ehKanban ? "semana" : "sprint";
const trabalhosFeitos = ({ vazao }) => vazao.desenvolvimento + vazao.atendimento + vazao["especificação"] + (vazao["prototipação"] ?? 0);

/** Os períodos, do mais novo para o mais antigo: { chave, inicio, fim, meta, resultado, grupos (as entregas), numeros }. A sprint
 *  se acha pela chave e a semana, pelo início; a sprint aberta fica no quadro, e a semana sem trabalho não aparece. */
export function periodos() {
  const chaveDe = (s) => (ehKanban ? s.inicio : s.chave), porChave = new Map();
  for (const s of DOC.entregas || []) porChave.set(chaveDe(s), { chave: s.chave, inicio: s.inicio, fim: s.fim, meta: s.meta, resultado: s.resultado, grupos: s.grupos, numeros: null });
  for (const m of metricas ? metricas.sprints : []) {
    const periodo = porChave.get(chaveDe(m));
    if (periodo) periodo.numeros = m;
    else if (!m.aberta && (!ehKanban || trabalhosFeitos(m))) porChave.set(chaveDe(m), { chave: m.chave, inicio: m.inicio, fim: m.fim, meta: m.meta, resultado: m.meta_medida && m.meta_medida.resultado, grupos: [], numeros: m });
  }
  return [...porChave.entries()].sort(([a], [b]) => String(b).localeCompare(String(a))).map(([, p]) => p);
}

// ---------- as entregas ----------

/** A release da entrega: a do id dela ou a da primeira referência que tem release. */
export const releaseDa = (i) => [i.id, ...i.refs].filter(Boolean).map((r) => (DOC.release_de || {})[String(r).toLowerCase()]).find(Boolean) || "";

/** O que cada item concluído levou, por id. */
const temposDosItens = () => new Map((metricas ? metricas.sprints : []).flatMap((m) => m.entregas).filter((e) => !e.aberto && e.lead_time != null).map((e) => [e.id, e]));
/** O tempo do item, do primeiro início à conclusão, com os dias de cada trabalho na dica. */
function tempo(i, tempos) {
  const e = [i.id, ...i.refs].map((x) => tempos.get(x)).find(Boolean);
  if (!e) return "";
  const porTrabalho = ["especificação", "prototipação", "desenvolvimento", "atendimento"].filter((t) => e.dias[t] != null).map((t) => `${t}: ${emDias(e.dias[t])}`);
  return `<em title="${esc([e.tamanho && `tamanho ${e.tamanho}`, ...porTrabalho].filter(Boolean).join(" · "))}">${e.lead_time < 1 ? "no dia" : emDias(e.lead_time)}</em>`;
}

/** Novidade e correção: o título do que mudou, a frase e as referências; atendimento e épico: o id e o título. */
function entrega(i, tempos) {
  const refs = i.refs.length ? ` <small>${i.refs.map((r) => elo(r)).join(" · ")}</small>` : "";
  const texto = i.frase || i.refs.length ? `<b>${md(i.titulo)}</b>${i.frase ? ` — ${md(i.frase)}` : ""}${refs}` : `${i.id ? `${elo(i.id)} · ` : ""}${md(i.titulo)}${i.nota ? ` <small>${md(i.nota)}</small>` : ""}`;
  return `<li data-r="${esc(releaseDa(i))}">${tempo(i, tempos)}${texto}</li>`;
}

const SELOS = [[/^Novidades/i, "nov"], [/^Corre/i, "cor"], [/^Atendimentos/i, "ate"], [/^Épicos/i, "epi"]];
const seloDo = (titulo) => (SELOS.find(([padrao]) => padrao.test(titulo)) || [0, "nov"])[1];
const grupo = (gr, tempos) => `<h3><span class="selo" data-p="${seloDo(gr.titulo)}">${esc(gr.titulo)}</span></h3><ul data-g="${esc(gr.titulo)}">${gr.itens.map((i) => entrega(i, tempos)).join("")}</ul>`;

// ---------- os números ----------

/** As frases do período: a meta, o que terminou, o tempo, o combinado e o atendimento. No kanban, só o tempo e o combinado. */
function frases({ resultado }, m) {
  const r = m.resumo, tempoMedio = r.lead_medio.desenvolvimento, sle = DOC.acordos && DOC.acordos.valores.sle;
  const daSprint = (vale, texto) => (!ehKanban && vale ? texto() : "");
  return [
    daSprint(resultado, () => `Meta <b class="${resultado === "atingida" ? "ok" : "nok"}">${esc(resultado)}</b>`),
    daSprint(r.linhas, () => `Terminou <b>${r.concluidas} de ${r.linhas}</b> ${r.linhas === 1 ? "trabalho" : "trabalhos"}`),
    tempoMedio != null ? `Tempo médio de um item <b>${emDias(tempoMedio)}</b>` : "",
    r.sle ? `Dentro do combinado${sle && sle.dias != null ? ` (até ${pl(sle.dias, "dia", "dias")})` : ""} <b>${r.sle.dentro} de ${r.sle.medidos}</b>` : "",
    daSprint(m.reserva != null, () => `Atendimento <b${r.atendimento.linhas > m.reserva ? ' class="nok"' : ""}>${r.atendimento.linhas} de ${m.reserva}</b> ${m.reserva === 1 ? "reservado" : "reservados"}`),
  ].filter(Boolean);
}

/** A barra dos trabalhos feitos, na proporção do período que mais fez (`maior`). */
function pilha(m, maior) {
  if (!m || !trabalhosFeitos(m)) return "";
  const v = m.vazao, parte = (classe, q, nome) => (q ? `<i class="${classe}" style="flex:${q}" title="${nome}: ${q}"></i>` : "");
  return `<span class="pilha" style="width:${Math.round(100 * trabalhosFeitos(m) / maior)}%">${parte("p", v.desenvolvimento, "desenvolvimento")}`
    + `${parte("a", v["especificação"] + (v["prototipação"] ?? 0), v["prototipação"] ? "especificação e protótipo" : "especificação")}${parte("d", v.atendimento, "atendimento")}</span>`;
}

/** Os trabalhos planejáveis feitos e, no scrum, os previstos, com a conta aberta na dica. */
function contaDosTrabalhos(m) {
  if (!m) return '<span class="q"></span>';
  const v = m.vazao, conta = `desenvolvimento ${v.desenvolvimento} + especificação ${v["especificação"]}${v["prototipação"] ? ` + protótipo ${v["prototipação"]}` : ""} · atendimento ${v.atendimento} fora da conta`;
  return `<span class="q" title="${conta}"><b>${v.planejavel}</b>${!ehKanban && m.prevista != null ? ` de ${m.prevista}` : ""}</span>`;
}

// ---------- o período ----------

function metaDo({ meta, resultado }) {
  if (!meta) return "";
  const marca = resultado ? `<span class="ponto ${resultado === "atingida" ? "ok" : "critico"}" role="img" aria-label="meta ${esc(resultado)}" title="Meta ${esc(resultado)}"></span>` : "";
  return `${marca}<span>${md(meta)}</span>`;
}

function linksDasCerimonias({ chave }) {
  if (ehKanban) return "";
  const link = (pagina, texto) => `<a href="${BASE}/${pagina}/?sprint=${encodeURIComponent(chave)}">${texto}</a>`;
  return `<p class="elos">${link("review", "Review desta sprint")} · ${link("retrospectiva", "Retrospectiva desta sprint")}</p>`;
}

/** O desenho de cada período da lista; o mais novo vem aberto. */
export function desenhoDosPeriodos(lista) {
  const tempos = temposDosItens(), maior = Math.max(1, ...lista.map((p) => (p.numeros ? trabalhosFeitos(p.numeros) : 0)));
  return lista.map((p, k) => {
    const m = p.numeros, datas = p.inicio && p.fim ? `${dia(p.inicio)} → ${dia(p.fim)}` : "", nums = m ? frases(p, m) : [];
    const cabecalho = ehKanban ? `<h2>${esc(datas || p.chave)}</h2>` : `<h2>${esc(curta(p.chave))}</h2><span class="n">${datas}</span>`;
    return `<details class="bloco ent${ehKanban ? " sem-meta" : ""}"${k ? "" : " open"}><summary>${SETA}${cabecalho}<span class="mt">${metaDo(p)}</span><span class="vb">${pilha(m, maior)}</span>${contaDosTrabalhos(m)}</summary>`
      + `<div class="rola">${nums.length ? `<p class="nums">${nums.map((x) => `<span>${x}</span>`).join("")}</p>` : ""}`
      + `<div class="notas">${p.grupos.map((gr) => grupo(gr, tempos)).join("") || `<p class="geral">Nenhuma entrega registrada nesta ${UM_PERIODO}.</p>`}${linksDasCerimonias(p)}</div></div></details>`;
  });
}
