// Os dados das telas e o jeito de escrevê-los: os números, os prazos, a situação e o link do item.
import { $, D } from "../comum.mjs";
import { ID_FONTE } from "../../../projeto/ids.mjs";
import { dataBr, esc } from "../texto.mjs";
import { diasEntre } from "../../../projeto/datas.mjs";

export const Q = D.quadro;
export const DOC = D.documentos;
export const BASE = D.painel?.base ?? "";
export const caixa = $("#telas");
/** O que está aberto: o título da tela, a ata e a subaba do Backlog, o filtro dos requisitos e a vista do Roadmap. */
export const aberta = { titulo: "", ata: null, subaba: "itens", requisitos: null, roadmap: (() => { try { return localStorage.getItem("sabia-roadmap") === "quadro" ? "quadro" : "gantt"; } catch { return "gantt"; } })() };

export const sprintAtual = DOC.sprint, metricas = DOC.metricas, ehKanban = DOC.modo === "kanban";
// o item que o backlog conhece ganha o link para a página dele
const CARD = new Map(Q.itens.map((c) => [c.id, c]));
export const paraItem = (id) => `/item/${encodeURIComponent(id)}`;
export const elo = (id, cls, texto) => (CARD.has(id) ? `<a${cls ? ` class="${cls}"` : ""} href="${paraItem(id)}">${esc(texto || id)}</a>` : esc(texto || id));
// o texto do .md numa linha: escapado, com o **negrito**, o `código` e os ids de item
export const md = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(new RegExp(`\\b${ID_FONTE}\\b(?![^<]*<\\/code>)`, "g"), (m) => elo(m, "item"));
export const dia = (d) => dataBr(d).slice(0, 5);
export const n = (x) => (x == null ? "—" : String(x).replace(".", ","));
export const pl = (q, um, muitos) => `${n(q)} ${q === 1 ? um : muitos}`, emDias = (x) => (x == null ? "—" : pl(x, "dia", "dias"));
// a situação do item como o quadro a chama: o nome da raia ou, sem raia, a situação
export const situacao = (c) => (Q.situacoes || {})[c.status] || (Q.colunas.find((x) => x.id === c.coluna) || {}).nome || (c.status || "").replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase());
// a chave da sprint sem o ano, quando todas são do mesmo
const umAno = new Set((metricas ? metricas.sprints : []).map((s) => s.chave.slice(0, 4))).size <= 1;
export const curta = (c) => (umAno ? c.replace(/^\d{4}\//, "") : c);
export const naFila = (c) => (c.entrou_em && !["concluida", "cancelada"].includes(c.status) ? diasEntre(c.entrou_em, DOC.hoje) : null);
