// As páginas da cerimônia: a de antes de começar e a da cerimônia.
import path from "node:path";
import { dadosDaPagina, estilos, modulo, TEMA } from "../codigo.mjs";
import { AVE, BOTOES_DO_TEMA, esc } from "../html.mjs";
import { MODOS } from "./etapas.mjs";
import { mensagemPadrao } from "./publicar.mjs";

/** A página, com os dados da cerimônia e o estado em <script id="dados">. `local` diz se quem
 *  pediu a página está na máquina do servidor: só ela vê o botão Publicar e é o apresentador, que libera as etapas e,
 *  na retrospectiva, agrupa os pontos e responde o Sim ou Não das lições; na review, só ele registra. */
export function paginaCerimonia(dados, estado, token = "", { local = false, telas = [], base = "" } = {}) {
  // a sprint passada não tem apresentador: ninguém registra nem publica
  if (dados.leitura) local = false;
  const arquivo = path.basename(dados.sprint.arquivo), retro = dados.modo === "retrospective", embutido = { ...dados, arquivo, apresentador: local, estado,
    // repriorizar o backlog (review) é de quem apresenta, com produto no equipe.json e o commit possível
    repriorizar: local && dados.publicar.ok && !!dados.publicar.usuario?.produto,
    sem_repriorizar: dados.leitura ? "a repriorização que a review desta sprint publicou" : !local ? "só quem apresenta reprioriza" : !dados.publicar.ok ? `sem commit (${dados.publicar.motivo})` : "a ordem do backlog é de quem tem produto no equipe.json" };
  const publica = local && dados.publicar.ok;
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia" data-tela="quadro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="sabia-token" content="${esc(token)}">
<title>${esc(dados.titulo)} · ${esc(dados.sprint.chave)} · ${esc(dados.projeto)}</title>
${TEMA}
${estilos("comum", "telas", "cerimonia")}
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="ver">${esc(dados.sabia)}</span>
  <span class="onde">${esc(dados.titulo)} · ${esc(dados.sprint.chave)}<span>${esc(dados.projeto)}${base ? ` · ${esc(dados.equipe)}` : ""}</span></span>
  <label class="campo">Sprint <select id="sprint"></select></label>
  ${BOTOES_DO_TEMA}
</header>
${abasDoPainel(dados.modo, telas, base)}
<div class="ciclo" id="ciclo"></div>
<div class="barra">
  <form class="entrar" id="quem"></form>
  <datalist id="equipe"></datalist>
  ${dados.votos ? `<label class="campo">Ordem <select id="ordem"><option value="votos">mais votados</option><option value="chegada">ordem de chegada</option></select></label>
  <span class="conta" id="total"></span>` : ""}
  <p id="aviso" role="status"></p>
  <div class="config">
    <p id="gravacao">${dados.leitura ? `Sprint passada: o <code>${esc(arquivo)}</code> não muda por aqui` : `O <code>${esc(arquivo)}</code> só muda ao publicar`}<span id="pendente" hidden> · há mudanças não publicadas</span>${publica ? "" : local ? ` · sem commit: ${esc(dados.publicar.motivo)}` : ""}</p>
    ${local ? `<button type="button" class="btn pri" id="publicar">${publica ? "Publicar" : `Gravar no ${esc(arquivo)}`}</button>` : ""}
  </div>
</div>
<nav class="etapas" id="etapas" aria-label="Etapas da ${esc(dados.titulo.toLowerCase())}"></nav>
<main class="mesa"><div class="lista" id="lista"></div></main>
<footer class="rodape"><span id="gerado"></span><span>${esc(dados.sprint.arquivo)}</span><span>Sabiá ${esc(dados.sabia)}</span></footer>
<dialog id="modal" aria-labelledby="modal-titulo"><form method="dialog" id="form-publicar">
  <h2 id="modal-titulo">Publicar a ${esc(dados.titulo.toLowerCase())}</h2>
  <p class="sub">Grava a seção <code>## ${esc(dados.secao)}</code> do <code>${esc(arquivo)}</code> como está na página e faz o commit e o push na branch base.</p>
  <label>Mensagem do commit<input type="text" id="mensagem" maxlength="300" value="${esc(mensagemPadrao(dados))}" autocomplete="off"></label>
  <p class="erro" id="erro-publicar" role="alert" hidden></p>
  <div class="botoes"><button type="button" class="btn" id="cancelar">Cancelar</button><button type="submit" class="btn pri" id="confirmar">Publicar</button></div>
</form></dialog>
<dialog id="modal-etapa" aria-labelledby="etapa-titulo"><form method="dialog" id="form-etapa">
  <h2 id="etapa-titulo"></h2>
  <p class="sub" id="etapa-sub"></p>
  <p class="nota">Não dá para voltar à etapa anterior.</p>
  <p class="erro" role="alert" hidden></p>
  <div class="botoes"><button type="button" class="btn" data-fechar>Cancelar</button><button type="submit" class="btn pri" id="etapa-ok"></button></div>
</form></dialog>
<dialog id="modal-item" aria-labelledby="item-titulo"><form method="dialog" id="form-item">
  <h2 id="item-titulo"></h2>
  <p class="sub" id="item-sub"></p>
  <label><span id="item-rotulo">Texto</span><input type="text" id="item-texto" maxlength="280" autocomplete="off"></label>
  <label id="item-dono-l">Dono<select id="item-dono"></select></label>
  <p class="erro" role="alert" hidden></p>
  <div class="botoes"><button type="button" class="btn" data-fechar>Cancelar</button><button type="submit" class="btn pri">Gravar</button></div>
</form></dialog>
${retro ? `<dialog id="modal-grupo" aria-labelledby="grupo-h"><form method="dialog" id="form-grupo">
  <h2 id="grupo-h"></h2>
  <p class="sub">Os pontos viram um item só, com o título que você escolher: é nele que o time vota.</p>
  <label>Título a partir de um dos pontos<select id="grupo-combo"></select></label>
  <label id="grupo-titulo-l">Título do grupo<input type="text" id="grupo-titulo" maxlength="280" autocomplete="off"></label>
  <fieldset id="grupo-membros"></fieldset>
  <p class="erro" role="alert" hidden></p>
  <div class="botoes"><button type="button" class="btn" data-fechar>Cancelar</button><button type="submit" class="btn pri">Gravar o grupo</button></div>
</form></dialog>` : ""}
<div class="fora" id="fora" role="alert" hidden><h1>A cerimônia foi encerrada</h1><p>Rode <code>sabia painel</code> de novo para abrir.</p></div>
${dadosDaPagina(embutido)}
${modulo("cerimonia")}
</body>
</html>`;
}

/** As abas do painel nas páginas da cerimônia: o quadro e as telas dele (`telas`, `[id, nome]`) e, por último, a
 *  cerimônia aberta, que não é aba do quadro: abre pelo ⋯ da sprint. */
const abasDoPainel = (modo, telas = [], base = "") => `<nav class="abas" aria-label="Telas"><a href="${esc(base)}/">Quadro</a>${telas.map(([id, nome]) => `<a href="${esc(base)}/#${esc(id)}">${esc(nome)}</a>`).join("")}<i></i><a href="${esc(base)}/${MODOS[modo].caminho}/" aria-current="page">${MODOS[modo].titulo}</a></nav>`;

/** A página de antes de começar: a cerimônia só começa no botão, de quem abriu o painel, na máquina dele. As sprints
 *  passadas abrem daqui, só para leitura. `erro` é o que impede (sem sprint, por exemplo). */
export function paginaInicio({ modo, dados = null, erro = null, local = false, token = "", sabia = "", projeto = "", telas = [], base = "" }) {
  const m = MODOS[modo], passadas = (dados?.sprints ?? []).filter((s) => s.chave !== dados.atual);
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia" data-tela="quadro">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="sabia-token" content="${esc(token)}">
<title>${esc(m.titulo)} · ${esc(dados?.projeto ?? projeto)}</title>
${TEMA}
${estilos("comum", "telas", "inicio")}
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="ver">${esc(dados?.sabia ?? sabia)}</span>
  <span class="onde">${esc(m.titulo)}${dados ? ` · ${esc(dados.sprint.chave)}` : ""}<span>${esc(dados?.projeto ?? projeto)}${base && dados ? ` · ${esc(dados.equipe)}` : ""}</span></span>
</header>
${abasDoPainel(modo, telas, base)}
<main class="inicio">
  <h1>${esc(m.titulo)}${dados ? ` da ${esc(dados.sprint.chave)}` : ""}</h1>
  ${erro ? `<p class="erro" role="alert">${esc(erro)}</p>` : local
    ? `<p>A ${esc(m.titulo.toLowerCase())} ainda não começou. Ao iniciar, quem abrir esta página entra nela; o <code>${esc(path.basename(dados.sprint.arquivo))}</code> só muda no Publicar.</p>
  <button type="button" class="btn pri" id="iniciar">Iniciar a ${esc(m.titulo.toLowerCase())}</button><p id="falha" class="erro" role="alert" hidden></p>`
    : `<p>A ${esc(m.titulo.toLowerCase())} ainda não começou: quem abriu o painel inicia, na máquina dele. Esta página entra sozinha quando começar.</p>`}
  ${passadas.length ? `<p>Sprints passadas, só para leitura:</p><ul>${passadas.map((s) => `<li><a href="./?sprint=${encodeURIComponent(s.chave)}">${esc(s.chave)}</a></li>`).join("")}</ul>` : ""}
</main>
${modulo("inicio", erro ? "" : " data-espera")}
</body>
</html>`;
}
