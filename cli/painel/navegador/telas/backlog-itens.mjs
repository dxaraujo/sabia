// A subaba Itens da tela Backlog: uma linha por item, com os documentos dele e os filtros.
import { DOC, Q, elo, naFila, paraItem, pl, situacao } from "./dados.mjs";
import { VAZIO, bloco, nada, ponto } from "./pecas.mjs";
import { TERMINAL } from "../../../projeto/backlog.mjs";
import { esc } from "../texto.mjs";

const ORDEM_DOS_DOCUMENTOS = ["Pitch", "PRD", "Registro", "Ficha", "Plano", "Status"];
const urgente = (c) => c.prioridade === "crítica";

/** O documento que existe leva à página do item; o que falta para a etapa aparece apagado. */
function documentosDe(c, doIndice) {
  const nomes = [...doIndice.docs, ...doIndice.falta].sort((a, b) => ORDEM_DOS_DOCUMENTOS.indexOf(a) - ORDEM_DOS_DOCUMENTOS.indexOf(b));
  const chips = nomes.map((d) => (doIndice.docs.includes(d) ? `<a class="chip" href="${paraItem(c.id)}">${esc(d)}</a>` : `<span class="chip sem-doc" title="ainda não existe">${esc(d)}</span>`));
  if (doIndice.fatias) chips.push(`<a class="chip" href="${paraItem(c.id)}">Fatias (${doIndice.fatias})</a>`);
  return chips.join("");
}

/** A situação no quadro e, do épico, o que já foi decidido nos documentos dele. */
function situacaoComDecisao(c, { prd_aprovado: prdAprovado, decisao }) {
  const decidido = prdAprovado ? "PRD aprovado" : decisao && c.status !== "cancelada" ? `pitch: ${esc(decisao)}` : "";
  return [esc(situacao(c)), decidido].filter(Boolean).join(" · ");
}

function linha(c, doIndice = { docs: [], falta: [] }) {
  const fila = naFila(c), tags = c.tags || [], celulas = [
    ["id", `<span class="t"></span>${elo(c.id)}`],
    ["tit", esc(c.titulo || "sem título")],
    ["", urgente(c) ? '<span class="selo urg">urgente</span>' : ""],
    ["", c.tamanho ? esc(c.tamanho) : VAZIO],
    ["nw", c.responsavel ? esc(c.responsavel) : VAZIO],
    ["", documentosDe(c, doIndice) || VAZIO],
    ["nw", c.release ? esc(c.release) : VAZIO],
    ["", tags.map((x) => `<span class="chip tag-b">${esc(x)}</span>`).join("") || VAZIO],
    ["nw", situacaoComDecisao(c, doIndice)],
    ["nw", fila == null ? "" : `<span class="idade${fila > 30 ? " velho" : ""}">${pl(fila, "dia", "dias")}</span>`],
  ];
  return `<tr data-tipo="${esc(c.tipo)}" data-tags="${esc(tags.join(" "))}" data-aberto="${!TERMINAL.has(c.status)}" data-urgente="${urgente(c)}">${celulas.map(([classe, html]) => `<td${classe ? ` class="${classe}"` : ""}>${html}</td>`).join("")}</tr>`;
}

/** A busca (como a das regras) e os botões de situação e de tipo, que somam. */
function filtros() {
  const urgentes = Q.itens.filter((c) => !TERMINAL.has(c.status) && urgente(c)), tipos = [...new Set(Q.itens.map((c) => c.tipo).filter(Boolean))];
  const botao = (filtro, rotulo, marca = "") => `<button type="button" class="filtro-d" data-f="${filtro}" aria-pressed="false">${marca}${rotulo}</button>`;
  return '<div class="filtros"><input class="busca" type="search" data-filtra=".indice-t tbody tr" placeholder="Filtrar por id, título ou responsável · tag:&lt;tag&gt;" aria-label="Filtrar itens">'
    + botao("aberto", "Abertos") + botao("fechado", "Concluídos e cancelados") + (urgentes.length ? botao("urgente", `Urgentes ${urgentes.length}`, ponto("critico")) : "")
    + tipos.map((t) => botao(`tipo:${t}`, esc(t), `<span class="t" data-tipo="${esc(t)}"></span>`)).join("") + '<span class="conta" data-conta></span></div>';
}

export function subabaDosItens() {
  const doIndice = new Map(DOC.indice.itens.map((x) => [x.id, x]));
  const tabela = () => `<table class="indice-t"><thead><tr>${["Item", "Título", "Prior.", "Tam.", "Responsável", "Documentos", "Release", "Tags", "Situação", "Na fila"].map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${Q.itens.map((c) => linha(c, doIndice.get(c.id))).join("")}</tbody></table>`;
  return (Q.itens.length ? filtros() : "")
    + bloco("Itens do backlog", pl(Q.itens.length, "item", "itens"), "na ordem do <code>backlog.md</code> (a ordem é a prioridade) · o link abre a página do item", Q.itens.length ? tabela() : nada("O backlog ainda não tem item."));
}
