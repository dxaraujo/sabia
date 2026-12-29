// A página do item, montada no servidor. Cada parte está ao lado: o cabeçalho, as abas dos documentos, dos arquivos e da
// conversa, e a barra.
import { FORA_DA_EQUIPE } from "../../projeto/perfil.mjs";
import { dadosDaPagina, estilos, modulo, TEMA } from "../codigo.mjs";
import { AVE, BOTOES_DO_TEMA, esc } from "../html.mjs";
import { abaDaTimeline, abaDosComentarios } from "./abas-da-conversa.mjs";
import { abasDosArquivos } from "./abas-dos-arquivos.mjs";
import { abasDosDocumentos } from "./abas-dos-documentos.mjs";
import { barraDoItem } from "./barra.mjs";
import { cabecalhoDoItem } from "./cabecalho.mjs";
import { avatar, svg } from "./pecas.mjs";

const TERM = svg('<path d="m5 8 4 4-4 4M12 16h7"/>');

const MOTIVO_PTY = {
  "nao-encontrado": "O node-pty não foi achado nesta máquina (nem o @lydell/node-pty).", "falhou-ao-carregar": "O node-pty foi achado, mas não carregou.",
  "spawn-falhou": "O node-pty carregou, mas não conseguiu abrir um processo.", "sem-permissao": "O spawn-helper do node-pty não é executável, e o Sabiá não pôde corrigir.",
  "nao-verificado": "O terminal ainda não foi verificado.",
};

/** O que as partes da página dividem: os dados (`d`), o item (`c`), os ids do projeto, os nomes, o próximo passo e se o
 *  quadro grava. */
function contexto(d) {
  const nome = (u) => d.pessoas[u] ?? u, passo = d.passo;
  return { d, c: d.item, ids: new Set(d.ids), nome, av: (u) => avatar(u && (nome(u) || "–")), passo, temBotao: Boolean(passo.fluxo || passo.acao), comTerminal: d.local && d.terminal.disponivel, grava: d.gravacao?.ok === true };
}

/** A faixa das abas: o botão de cada uma, com a conta do que há nela. */
function botoesDasAbas(d, { textos, abaDoc }) {
  const abas = [["doc", abaDoc], ...textos.map((x) => [x.tipo, esc(x.nome)]), d.elm && ["elm", "Requisitos", d.elm.resumo.arquivos], d.spec && ["spec", "Spec", d.spec.arquivos.length],
    d.prototipos && ["prototipos", "Protótipos", d.prototipos.versoes.filter((v) => v.versao).length || "—"], ["comentarios", "Comentários", d.comentarios.length || "—"], ["timeline", "Timeline"]].filter(Boolean);
  return `<div class="seg" role="group" aria-label="Conteúdo do item">${abas.map(([id, rotulo, conta], k) => `<button type="button" data-aba="${id}" aria-pressed="${k === 0}">${rotulo}${conta != null ? `<b>${conta}</b>` : ""}</button>`).join("")}</div>`;
}

/** O terminal do item, recolhido até o próximo passo abrir uma sessão. Só na máquina de quem abriu o painel. */
const terminalDoItem = (d, comTerminal) => (!d.local ? "" : `<section class="term recolhido" id="term" aria-label="Terminal"${comTerminal ? "" : " hidden"}>
  <div class="term-cab">${TERM}<span class="ponto parado" id="term-ponto"></span><b id="term-cli"></b><span id="term-info">Terminal · nenhuma sessão deste item. O botão do próximo passo abre uma.</span><span class="esp">roda na sua máquina · o Sabiá não registra a sessão</span><button type="button" id="term-expandir" hidden>Expandir</button><button type="button" id="term-recolher" hidden>Recolher</button><button type="button" id="term-encerrar" hidden>Encerrar</button></div>
  <div class="term-tela" id="term-tela"></div>
</section>`);

/** Quem está no painel e com que papéis. */
function quemEsta({ usuario }) {
  if (!usuario) return esc(FORA_DA_EQUIPE.charAt(0).toUpperCase() + FORA_DA_EQUIPE.slice(1));
  const papeis = ["produto", "especificador", "desenvolvedor"].filter((k) => usuario[k]);
  return `No quadro como ${esc(usuario.nome ?? usuario.usuario)}${papeis.length ? ` (${papeis.join(", ")})` : ""}`;
}

/** Os dados que o código do navegador usa: os diálogos, o leitor e o terminal. */
function dadosDoNavegador(d) {
  const c = d.item;
  return {
    id: c.id, base: d.base ?? "", tags: d.tags, titulo: c.titulo, motivo: c.motivo, passo: d.passo, clis: d.clis, modos: d.modos, transicoes: d.transicoes, epicos: d.epicos, trabalho: d.trabalho, pessoas: d.pessoas,
    colunas: d.colunas, grupo: d.grupo, usuario: d.usuario, hoje: d.gerado_em.slice(0, 10), sprint: d.sprint?.aberta ? d.sprint.chave : null,
    item: { id: c.id, titulo: c.titulo, tipo: c.tipo, status: c.status, motivo: c.motivo, pai: c.pai, relator: c.relator, responsavel: c.responsavel, mesclado: c.mesclado },
    terminal: d.terminal, pasta: d.pasta, local: d.local, motivos_pty: MOTIVO_PTY, plataforma: process.platform,
  };
}

/** A página do item: HTML montado no servidor, com os dados em <script id="dados"> para o pouco que roda no navegador
 *  (abas, o leitor, diálogos e o terminal). O conteúdo dos arquivos dos requisitos e da spec vai formatado aqui, num
 *  <template> por arquivo. O xterm.js só entra quando o terminal está disponível. */
export function paginaItem(d, token = "") {
  const x = contexto(d), { c, comTerminal } = x, term = d.terminal, documentos = abasDosDocumentos(x), { abaElm, abaSpec, abaProto, leitor } = abasDosArquivos(x);
  const gerado = new Date(d.gerado_em);
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="sabia-token" content="${esc(token)}">
<title>${esc(c.id)} · ${esc(c.titulo ?? "")}</title>
${TEMA}
${estilos("comum", "item")}
${comTerminal ? '<link rel="stylesheet" href="/vendor/xterm.css">' : ""}
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="ver">${esc(d.sabia)}</span>
  <span class="onde"><a href="${esc(d.base ?? "")}/">Quadro Kanban</a><span>${esc(d.projeto)}${d.base ? ` · ${esc(d.equipe.nome)}` : ""}</span></span>
  ${BOTOES_DO_TEMA}
</header>
${d.local ? "" : '<div class="faixa" role="status">Pela rede, a página só mostra. O terminal abre só para quem rodou <code>sabia painel</code>, na própria máquina.</div>'}
${d.pasta.na_base ? "" : `<div class="faixa branch" role="status" id="faixa-branch">A pasta do projeto está na branch <code>${esc(d.pasta.branch)}</code>: o quadro mostra o estado dela e só grava na <code>${esc(d.pasta.base)}</code>. Para voltar: <code>git switch ${esc(d.pasta.base)}</code>.</div>`}
${cabecalhoDoItem(x)}
<main class="item-corpo">
  <div class="item-principal">
    ${botoesDasAbas(d, documentos)}
    ${documentos.docs}
    ${abaElm}
    ${abaSpec}
    ${abaProto}
    ${abaDosComentarios(x)}
    ${abaDaTimeline(x)}
  </div>
  ${barraDoItem(x)}
</main>
${terminalDoItem(d, comTerminal)}
<footer class="rodape"><span>Gerado em ${gerado.toLocaleDateString("pt-BR")} ${gerado.toLocaleTimeString("pt-BR")}</span><span>Sabiá ${esc(d.sabia)}</span><span>${quemEsta(d)}</span>${comTerminal ? `<span>terminal: ${esc(term.pacote)} ${esc(term.versao ?? "")}</span>` : ""}</footer>
<dialog id="modal" aria-labelledby="modal-titulo"></dialog>
${leitor}
<div class="fora" id="fora" role="alert" hidden><h1>O quadro foi encerrado</h1><p>Rode <code>sabia painel</code> de novo para abrir.</p></div>
${dadosDaPagina(dadosDoNavegador(d))}
${comTerminal ? '<script src="/vendor/xterm.js"></script><script src="/vendor/addon-fit.js"></script>' : ""}
${modulo("item")}
</body>
</html>`;
}
