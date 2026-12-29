// A subaba Requisitos da tela Backlog (a pasta `requisitos/`): os totais são os filtros, e cada linha diz a situação e as fatias
// que alteraram o requisito, em ordem.
import { DOC, aberta, dia, elo, md, pl, situacao } from "./dados.mjs";
import { nada, ponto } from "./pecas.mjs";
import { esc } from "../texto.mjs";

/** Na ordem em que as linhas aparecem: o que está em curso primeiro, o que já terminou no fim. */
const SITUACOES = [
  { id: "em-desenvolvimento", filtro: "Em desenvolvimento", nome: "em desenvolvimento", cor: "atencao" },
  { id: "aprovado", filtro: "Falta implementar", nome: "falta implementar", cor: "em-curso" },
  { id: "em-analise", filtro: "Falta aprovar", nome: "falta aprovar", cor: "neutro" },
  { id: "implementado", filtro: "Implementados", nome: "implementado", cor: "ok" },
];
const SETA_DA_ORDEM = '<span class="seta" aria-hidden="true">→</span>';

function filtros({ linhas, fatias_sem: semRequisito, com_elm: comElm }) {
  const botao = (id, rotulo, conta, cor) => `<button type="button" class="filtro-d" data-req="${id}" aria-pressed="${aberta.requisitos === id}">${cor ? ponto(cor) : ""}${rotulo} ${conta}</button>`;
  return '<div class="filtros" role="group" aria-label="Filtrar requisitos"><input class="busca" type="search" data-filtra=".reqs-t tbody tr" placeholder="Buscar requisito ou fatia" aria-label="Buscar requisitos">'
    + SITUACOES.map((s) => botao(s.id, s.filtro, linhas.filter((l) => l.estado === s.id).length, s.cor)).join("")
    + (comElm ? botao("subir", "Falta subir ao ELM", linhas.filter((l) => l.subir).length) : "")
    + botao("sem", "Fatias sem requisito", semRequisito.length, "critico") + '<span class="conta" data-conta aria-live="polite"></span></div>';
}

/** As fatias que alteraram o requisito, com a data; as que mexem nele agora ficam no fim. */
function historico({ historico: passos, com }) {
  const todos = [...passos.filter((h) => !com.includes(h.item)), ...com.map((item) => ({ item }))];
  return todos.map((h) => `<span class="passo">${elo(h.item)} <small>${h.em ? dia(h.em) : "agora"}</small></span>`).join(SETA_DA_ORDEM) || "—";
}

function linhaDoRequisito(l) {
  const { nome, cor } = SITUACOES.find((s) => s.id === l.estado);
  const avisos = l.avisos.map((a) => `<small>${ponto("atencao")} ${md(a)}</small>`).join(""), espera = l.espera.map((e) => `<br><small>${elo(e)} espera para começar</small>`).join("");
  return `<tr data-sit="${l.estado}" data-subir="${l.subir}"><td class="id nw">${esc(l.id)}</td><td class="tit">${esc(l.titulo || "—")}${avisos}</td><td>${esc(l.versao || "—")}</td>`
    + `<td class="nw">${ponto(cor)}${nome}${l.subir ? ", falta subir ao ELM" : ""}${espera}</td><td>${historico(l)}<span class="so-busca">${esc(l.funcionalidade || "")}</span></td></tr>`;
}

const tabela = (colunas, linhas) => `<div class="bloco reqs-b"><table class="reqs-t"><thead><tr>${colunas.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${linhas.join("")}</tbody></table></div>`;

function fatiasSemRequisito(fatias) {
  if (!fatias.length) return nada("Toda fatia em aberto tem requisito ligado.");
  return tabela(["Fatia", "Título", "Situação"], fatias.map((f) => `<tr><td class="id nw">${elo(f.id)}</td><td class="tit">${esc(f.titulo || "—")}</td><td>${esc(situacao(f))}</td></tr>`));
}

function osRequisitos(linhas) {
  const emOrdem = SITUACOES.flatMap((s) => linhas.filter((l) => l.estado === s.id));
  if (!emOrdem.length) return nada("Nenhum requisito ainda: nascem com o PRD ou com a fatia, pela <code>sa-prd.prd</code> e pela <code>sa-especificar.elm</code>.");
  return tabela(["Requisito", "Título", "Versão", "Situação", "Fatias que alteraram, em ordem"], emOrdem.map(linhaDoRequisito));
}

export function subabaDosRequisitos() {
  const requisitos = DOC.requisitos;
  if (!requisitos) return nada("Os requisitos não puderam ser lidos: rode <code>npx sabia requisitos situacao</code>.");
  const fora = requisitos.fora ? `<p class="frase">${ponto("neutro")} ${pl(requisitos.fora, "documento de <code>docs/</code> parece requisito", "documentos de <code>docs/</code> parecem requisito")}. Para trazer, peça: “documente a funcionalidade …”.</p>` : "";
  return filtros(requisitos) + (aberta.requisitos === "sem" ? fatiasSemRequisito(requisitos.fatias_sem) : osRequisitos(requisitos.linhas)) + fora;
}
