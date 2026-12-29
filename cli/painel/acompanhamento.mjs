// O Acompanhamento: a página gerencial de todas as equipes, no `sabia roadmap` e na opção "Todas as equipes" do seletor
// do painel. Só lê: o backlog, o `roadmap.md`, os acordos e o trabalho de cada equipe na branch base dela, no remoto
// (`roadmapCompleto`). Um cartão por projeto, com o avanço no mês, na quinzena ou na semana, a previsão, as entregas e os
// avisos, e no fim o Gantt das releases (`navegador/gantt.mjs`), um grupo por equipe. O cálculo está no gerencial.mjs. O servidor
// do `sabia roadmap` não tem ação nenhuma: cada carga lê de novo (o fetch do remoto vale por um minuto).
import path from "node:path";
import { TEMA, arquivoDoPainel, dadosDaPagina, estilos, modulo } from "./codigo.mjs";
import { remotoDoProjeto, roadmapCompleto } from "../situacao/remoto.mjs";
import { AVE, BOTOES_DO_TEMA, esc } from "./html.mjs";
import { escutar, linkNoTerminal, linksDaRede, respostas, servidorHttp } from "./http.mjs";


/** Os dados da página: o `roadmapCompleto` com o nome do projeto; a equipe sem nome (o projeto de uma equipe só)
 *  leva o do projeto. */
export function dadosDoAcompanhamento({ projeto = ".", exec, agora = new Date() } = {}) {
  const raiz = path.resolve(projeto), nome = path.basename(raiz), r = roadmapCompleto(raiz, remotoDoProjeto(raiz, exec), { hoje: agora.toISOString().slice(0, 10) });
  for (const e of r.equipes) e.nome ??= nome;
  return { versao: 1, projeto: nome, gerado_em: agora.toISOString(), ...r };
}

/** A página: HTML único com o JSON embutido. `seletor`, no painel: [{ sigla, nome, base }], para trocar de equipe e para
 *  o nome de cada uma levar ao painel dela. */
export function paginaDoAcompanhamento(dados, { seletor = [] } = {}) {
  const base = new Map(seletor.map((e) => [e.sigla, e.base])), qual = { ...dados, equipes: dados.equipes.map((e) => (base.has(e.sigla) ? { ...e, href: `${base.get(e.sigla)}/` } : e)) };
  return `<!doctype html>
<html lang="pt-BR" data-sobria="sobria-sabia">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Acompanhamento · ${esc(dados.projeto)}</title>
${TEMA}
${estilos("comum", "telas", "gantt", "acompanhamento")}
</head>
<body>
<header class="top">
  <span class="brand">${AVE}<span>Sabiá</span></span>
  <span class="onde">Acompanhamento<span>${esc(dados.projeto)}</span></span>
  ${seletor.length ? `<label class="campo">Equipe <select id="equipe-sel" autocomplete="off">${seletor.map((e) => `<option value="${esc(e.base)}">${esc(e.nome)} (${esc(e.sigla)})</option>`).join("")}<option value="${ROTA}" selected>Todas as equipes</option></select></label>` : ""}
  ${BOTOES_DO_TEMA}
</header>
<main><section class="tela" aria-label="Acompanhamento">
  <header class="cab-tela"><h1>Acompanhamento</h1><p class="resumo"><b>${dados.equipes.length} ${dados.equipes.length === 1 ? "projeto" : "projetos"}</b> · situação em ${esc(dados.hoje.split("-").reverse().join("/"))}</p><details class="fonte-btn"><summary>De onde vem · só leitura</summary><dl><dt>Fonte</dt><dd>o <code>backlog.md</code>, o <code>roadmap.md</code>, os acordos e o trabalho de cada equipe, na branch base dela no remoto</dd><dt>Quem altera</dt><dd>cada equipe, no painel e nos fluxos dela</dd><dt>Nota</dt><dd>A previsão do período anterior é recalculada com o que havia naquela data.</dd></dl></details></header>
  <div class="a-barra"><div class="seg" role="group" aria-label="Período"><button type="button" data-jan="mes" aria-pressed="true">Mês</button><button type="button" data-jan="quinzena" aria-pressed="false">Quinzena</button><button type="button" data-jan="semana" aria-pressed="false">Semana</button></div><span id="periodo"></span></div>
  <div id="avisos"></div>
  <div id="indicadores"></div>
  <div id="gantt"></div>
</section></main>
${dadosDaPagina(qual)}
${modulo("acompanhamento")}
</body>
</html>`;
}

/** O endereço da página no painel (o do seletor, na opção "Todas as equipes"). */
export const ROTA = "/acompanhamento";

/** O comando: sobe o servidor (só GET: `/` e `/dados.json`), escreve o link no log e devolve { url, urls, porta,
 *  host, fechar, fechou }. A porta é a do `escutar`; porta 0, uma livre (os testes). */
export async function abrirAcompanhamento({ projeto = ".", exec, log = console.log, porta, rede = false, host, agora } = {}) {
  host ??= rede ? "0.0.0.0" : "127.0.0.1";
  const ler = () => dadosDoAcompanhamento({ projeto, exec, agora: agora ?? new Date() });
  const server = servidorHttp((req, res) => {
    const { fim, html, json } = respostas(res);
    if (req.method !== "GET" && req.method !== "HEAD") return fim(405, "só leitura: use GET");
    const codigo = arquivoDoPainel(req.url);
    if (codigo) return fim(200, codigo.corpo, codigo.tipo);
    const url = new URL(req.url, "http://sabia").pathname;
    try {
      if (url === "/dados.json") return json(200, ler(), 2);
      if (url === "/" || url === "/index.html") return html(paginaDoAcompanhamento(ler()));
    } catch (e) { return fim(500, `sabia roadmap: ${e.message}`); }
    return fim(404, "não encontrado");
  });
  const s = await escutar(server, { porta: Number.parseInt(porta, 10), host, livre: porta === 0 });
  const daRede = host === "0.0.0.0" ? linksDaRede(s.porta, exec) : { urls: [], dica: null };
  log(`Acompanhamento do projeto ${path.basename(path.resolve(projeto))}, só leitura (Ctrl+C encerra):\n\n  ${linkNoTerminal(s.url)}\n${daRede.urls.map((u) => `  ${linkNoTerminal(u)}  (na rede)\n`).join("")}${daRede.dica ? `\n  ${daRede.dica}\n` : ""}`);
  return { ...s, urls: daRede.urls };
}
