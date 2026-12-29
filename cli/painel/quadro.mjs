// `sabia painel`: o quadro Kanban do projeto numa página local. A página desenha só o que a `sabia status` gera
// (a seção `quadro`: colunas, cards, WIP e alertas); o tema é o do site (paletas Sóbria - Sabiá e Sabiá, modo
// claro/escuro). Quem reordena, renomeia ou oculta colunas na página copia o JSON para o `.sabia/config/kanban.json` do projeto.
// O que ela faz no navegador está em `navegador/quadro.mjs`; quem a serve é o `servidor.mjs`.
import { dadosDaPagina, estilos, modulo, TEMA } from "./codigo.mjs";
import { AVE, BOTOES_DO_TEMA, esc } from "./html.mjs";

/** O tipo do projeto no topo: "Scrum · Escopo fechado · prazo 02/04/2027". */
const tipoNoTopo = ({ modo, escopo, prazo }) => (modo && escopo ? `<a class="tipo-p" href="#projeto" title="O que isso significa">${modo === "kanban" ? "Kanban" : "Scrum"} · Escopo ${esc(escopo)}${prazo ? `<span>· prazo ${prazo.split("-").reverse().join("/")}</span>` : ""}</a>` : "");

/** A página, com o JSON da `sabia status` embutido. Com `documentos` nele (`conferencia/documentos.mjs`), as abas levam às telas de
 *  documentação (`navegador/telas.mjs`); a sprint é filtro só do quadro. */
export function paginaHtml(status, token = "") {
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia" data-tela="quadro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="sabia-token" content="${esc(token)}">
<title>Quadro · ${esc(status.projeto)}</title>
${TEMA}
${estilos("comum", "telas", "gantt", "grafo", "quadro")}
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="ver">${esc(status.sabia)}</span>
  <span class="onde" id="onde">Quadro Kanban<span>${esc(status.projeto)}</span></span>
  ${status.painel?.equipes.length ? `<label class="campo">Equipe <select id="equipe-sel" autocomplete="off">${status.painel.equipes.map((e) => `<option value="${esc(e.base)}"${e.base === status.painel.base ? " selected" : ""}>${esc(e.nome)} (${esc(e.sigla)})</option>`).join("")}<option value="/acompanhamento">Todas as equipes</option></select></label>` : ""}
  ${tipoNoTopo(status)}
  ${BOTOES_DO_TEMA}
</header>
<nav class="abas" id="abas" aria-label="Telas" hidden></nav>
<div class="ciclo" id="ciclo"></div>
<div class="barra">
  <label class="campo">Sprint <select id="sprint"></select></label>
  <button type="button" class="btn" id="sprint-mais" popovertarget="sprint-menu" aria-label="Review e retrospectiva da sprint" title="Review e retrospectiva da sprint" hidden>⋯</button>
  <div id="sprint-menu" popover role="menu" aria-label="Cerimônias da sprint"></div>
  <div class="seg" id="vista" role="group" aria-label="Vista"><button type="button" data-v="quadro">Quadro</button><button type="button" data-v="epicos">Épicos</button><button type="button" data-v="lista">Lista</button></div>
  <div class="chips" id="tipos" role="group" aria-label="Tipos de item"></div>
  <label class="chk" title="Mostrar ou esconder as tags e a release nos cards (os filtros valem do mesmo jeito)"><input type="checkbox" id="ver-tags">Tags</label>
  <button type="button" class="btn" id="tags-btn" popovertarget="tags-menu" aria-label="Filtrar por tag">Tags ▾</button>
  <div id="tags-menu" popover aria-label="Filtrar por tag"></div>
  <button type="button" class="btn" id="rel-btn" popovertarget="rel-menu" aria-label="Filtrar por release">Release ▾</button>
  <div id="rel-menu" popover aria-label="Filtrar por release"></div>
  <input class="busca" id="busca" type="search" placeholder="Filtrar por id, título, responsável ou tag" aria-label="Filtrar por id, título, responsável ou tag">
  <div class="config">
    <p id="gravacao"></p>
    <p id="rascunho" role="status" hidden>Colunas alteradas só neste navegador: grave o JSON em <code>${esc(status.quadro.config.arquivo)}</code></p>
    <button type="button" class="btn" id="descartar" hidden>Descartar</button>
    <button type="button" class="btn" id="ocultas-btn" popovertarget="ocultas" hidden></button>
    <div id="ocultas" popover></div>
    <button type="button" class="btn pri" id="copiar" hidden title="Copia a configuração das colunas (ordem, nomes, ocultas e cores) para gravar em ${esc(status.quadro.config.arquivo)}">Copiar JSON</button>
    <button type="button" class="btn pri" id="novo" hidden>+ Novo item</button>
  </div>
</div>
<main class="mesa"><div class="quadro" id="quadro"></div><div class="lista" id="lista" hidden></div><div class="lista" id="telas"></div></main>
<footer class="rodape"><span id="gerado"></span><span>Sabiá ${esc(status.sabia)}</span></footer>
<div id="menu" popover></div>
<div id="cores-menu" popover role="menu" aria-label="Cor da raia"></div>
<dialog id="modal" aria-labelledby="modal-titulo"></dialog>
<div class="fora" id="fora" role="alert" hidden><h1>O quadro foi encerrado</h1><p>Rode <code>sabia painel</code> de novo para abrir.</p></div>
${dadosDaPagina(status)}
${modulo("quadro")}
${status.documentos ? modulo("telas") : ""}
</body>
</html>`;
}
