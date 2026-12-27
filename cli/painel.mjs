// `sabia painel`: o comando único das páginas do time. Um servidor só, numa porta só: o quadro Kanban (com as telas
// do projeto — Entregas, Roadmap, Equipe, Backlog, Lições aprendidas, Acordos e Projeto — e a página de cada item) em `/`, a review em `/review/` e a
// retrospectiva em `/retrospectiva/`. As duas cerimônias nascem paradas: só começam no botão Iniciar, de quem abriu o
// painel, na máquina dele; a equipe no modo kanban não tem nenhuma das duas; as sprints passadas abrem sem isso, só para leitura. Com várias equipes, tudo isso é de uma
// equipe por vez, em `/<sigla>/…` (o seletor do topo troca); `/item/<id>` acha a equipe pela sigla do id. O roadmap de
// todas as equipes, com os indicadores, é o Acompanhamento (acompanhamento.mjs), em `/acompanhamento/`: a opção "Todas as
// equipes" do seletor, a mesma página do `sabia roadmap`.
import { foraDaVersao } from "./framework.mjs";
import path from "node:path";
import { ROTA, dadosDoAcompanhamento, paginaDoAcompanhamento } from "./acompanhamento.mjs";
import { usuarioDaMaquina, podeGravar, executar, transicoesDe } from "./acoes.mjs";
import { ligarCerimonia } from "./cerimonia.mjs";
import { documentosDoProjeto } from "./documentos.mjs";
import { telasDe } from "./telas.mjs";
import { ligarItem } from "./item.mjs";
import { esc, linksDaRede, servirQuadro } from "./kanban.mjs";
import { statusDoProjeto } from "./status.mjs";
import { equipeAtiva, equipesDe, planDe } from "./equipes.mjs";
import { modoDe } from "./modo.mjs";

/** Os endereços que não são de uma equipe; a sigla igual a uma rota (`item`, `vivo`, `acao`, `review`) ganha outro prefixo. */
const DE_TODAS = new Set(["item", "vendor", "terminal", "vivo"]), ROTAS = new Set([...DE_TODAS, "acao", "review"]);

/** Sem o --equipe, o painel não escolhe: a página inicial pergunta de qual equipe é o quadro, com a ativa do perfil já
 *  marcada. O formulário vai a `/?equipe=<sigla>`, que leva ao endereço dela (sem JavaScript). */
const paginaEscolha = (equipes, projeto, sugerida) => `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Equipes · ${esc(projeto)}</title>
<style>:root{color-scheme:light dark}body{max-width:560px;margin:15vh auto 0;padding:0 20px;font:400 16px/24px system-ui,sans-serif}h1{font-size:24px}
form{display:flex;flex-wrap:wrap;align-items:end;gap:8px 12px}label{display:grid;gap:4px;font-weight:500}select,button{height:36px;padding:0 10px;font:inherit;border-radius:6px}select{min-width:260px}button{cursor:pointer}</style></head>
<body><h1>De qual equipe?</h1><p>O projeto ${esc(projeto)} tem várias equipes: o quadro, as abas e os documentos são de uma por vez. Para abrir direto numa, use <code>sabia painel --equipe &lt;sigla&gt;</code>.</p>
<form method="get" action="/"><label>Equipe <select name="equipe" autofocus>${equipes.map((e) => `<option value="${esc(e.sigla)}"${e.sigla === sugerida ? " selected" : ""}>${esc(e.nome)} (${esc(e.sigla)})</option>`).join("")}</select></label><button type="submit">Abrir</button></form></body></html>`;

/** O comando: confere o projeto (sem backlog, falha antes de servir), sobe o servidor, escreve a URL no log e
 *  devolve { url, urls, fechar, fechou, token, item, cerimonias }; quem chama decide quando aguardar o fechamento (o
 *  comando espera o sinal). `terminal` são as opções do `ligarTerminal` (para o teste). */
export async function abrirPainel({ projeto = ".", exec, log = console.log, porta, rede = false, host, agora, terminal, equipe = null } = {}) {
  const fora = foraDaVersao(path.resolve(projeto));
  if (fora) throw new Error(fora);
  const equipes = equipesDe(path.resolve(projeto)), varias = equipes.length > 1;
  // com várias, abre na do --equipe (a sigla errada falha antes de servir); sem ele, a página inicial pergunta, com a
  // ativa do perfil marcada
  const ativa = varias && equipe ? equipeAtiva({ raiz: projeto, exec, equipe }).equipe.sigla : varias ? null : equipe;
  let sugerida = null;
  if (varias && !ativa) try { sugerida = equipeAtiva({ raiz: projeto, exec }).equipe?.sigla ?? null; } catch { /* perfil ilegível: nada marcado */ }
  const baseDe = (sigla) => (varias && sigla ? `/${ROTAS.has(sigla) ? `equipe-${sigla}` : sigla}` : "");
  const seletor = varias ? equipes.map((e) => ({ sigla: e.sigla, nome: e.nome, base: baseDe(e.sigla) })) : [];
  // o painel de uma equipe, montado quando alguém o abre (as cerimônias dela ficam na memória)
  const paineis = new Map(), da = (sigla) => paineis.get(sigla) ?? paineis.set(sigla, painelDa(sigla)).get(sigla);
  function painelDa(equipe) {
    // quem está no painel: o usuario do perfil desta máquina, se é da equipe; sem ele, o quadro só mostra
    const usuario = usuarioDaMaquina(projeto, exec, equipe), base = baseDe(equipe);
    const gerar = () => {
      const st = statusDoProjeto({ projeto, exec, agora, usuario, equipe });
      if (varias) st.painel = { base, equipes: seletor };
      st.quadro.gravacao = { usuario, ...podeGravar(projeto, exec, usuario, equipe) };
      // as ações sem agente de cada item (id → [{ tipo, rotulo, ok, motivo }]), sondadas com a regra de quem grava; só
      // quando o quadro grava
      if (st.quadro.gravacao.ok) {
        const mesclados = Object.fromEntries(st.quadro.itens.filter((c) => c.mesclado).map((c) => [c.id, c.mesclado])), memo = {};
        st.quadro.transicoes = Object.fromEntries(st.quadro.itens.map((c) => [c.id, transicoesDe(projeto, c, { usuario, agora, mesclados, memo, equipe })]).filter(([, t]) => t.length));
      }
      // as telas de documentação (equipe, acordos, entregas, regras): lidas a cada carga, como o quadro
      st.documentos = documentosDoProjeto(projeto, st.quadro.itens, { agora, equipe, exec });
      return st;
    };
    // no modo kanban não há review nem retrospectiva: o endereço delas leva ao quadro
    const kanban = modoDe(path.resolve(projeto), planDe(projeto, { equipe })) === "kanban";
    const cerimonias = kanban ? [] : ["review", "retrospective"].map((modo) => ligarCerimonia({ projeto, modo, exec, agora, usuario, equipe, base, telas: () => telasDe(gerar().documentos) }));
    const rotas = (req, res, quem) => {
      const url = new URL(req.url, "http://sabia"), c = cerimonias.find((x) => url.pathname === `/${x.caminho}` || url.pathname.startsWith(`/${x.caminho}/`));
      if (!c && kanban && /^\/(review|retrospectiva)(\/|$)/.test(url.pathname)) { res.writeHead(302, { location: `${base}/` }); res.end(); return true; }
      if (!c) return false;
      // sem a barra no fim, os caminhos relativos da página (acao, vivo) iriam para a raiz
      if (url.pathname === `/${c.caminho}`) { res.writeHead(302, { location: `${base}/${c.caminho}/${url.search}` }); res.end(); return true; }
      url.pathname = url.pathname.slice(c.caminho.length + 1);
      c.tratar(req, res, url, quem);
      return true;
    };
    return { gerar, usuario, kanban, cerimonias, rotas, acao: (a) => executar(projeto, a, { exec, usuario, agora, equipe }) };
  }
  const deTodas = () => { try { return paginaDoAcompanhamento(dadosDoAcompanhamento({ projeto, exec, agora: agora ?? new Date() }), { seletor }); } catch (e) { return `<!doctype html><meta charset="utf-8"><p>sabia painel: ${esc(e.message)}</p>`; } };
  // de que equipe é o endereço: o prefixo dela; sem ele, o que é de todas (o item, o terminal) segue, e o resto vai à ativa
  const porEquipe = (req) => {
    const [, primeiro, resto] = req.url.match(/^\/([^/?]*)(.*)$/) ?? [null, "", ""], e = seletor.find((x) => x.base === `/${primeiro.toLowerCase()}`);
    if (e) return resto.startsWith("/") ? { ...da(e.sigla), url: resto } : { ir: `${e.base}/${resto}` };
    // a página de todas as equipes, só leitura
    if (`/${primeiro}` === ROTA && req.method === "GET") return resto.startsWith("/") ? { corpo: deTodas() } : { ir: `${ROTA}/` };
    if (DE_TODAS.has(primeiro) || req.method !== "GET") return { url: req.url };
    // a escolha da página inicial: `/?equipe=<sigla>` leva ao endereço dela
    const pedida = new URL(req.url, "http://sabia").searchParams.get("equipe"), escolha = pedida && seletor.find((x) => x.sigla === pedida.toLowerCase());
    if (!primeiro && escolha) return { ir: `${escolha.base}/` };
    return ativa ? { ir: baseDe(ativa) + (req.url.startsWith("/") ? req.url : "/") } : { corpo: paginaEscolha(seletor, path.basename(path.resolve(projeto)), sugerida) };
  };
  if (ativa || !varias) da(ativa).gerar();
  // a página do item (/item/<id>) e o terminal dela
  const item = ligarItem({ projeto, exec, agora, usuarioDe: (sigla) => da(varias ? sigla : ativa).usuario, baseDe, terminal });
  const unica = varias ? {} : da(ativa);
  const q = await servirQuadro(unica.gerar, { porta: Number.parseInt(porta, 10) || 0, host: host ?? (rede ? "0.0.0.0" : undefined), acao: unica.acao, item, rotas: unica.rotas, porEquipe: varias ? porEquipe : undefined, parado: () => foraDaVersao(path.resolve(projeto)), livre: porta === 0 });
  q.item = item;
  q.cerimonias = ativa || !varias ? Object.fromEntries(da(ativa).cerimonias.map((c) => [c.modo, c])) : {};
  // a URL sozinha na linha: o terminal a torna clicável; com OSC 8, também onde ele não detecta o link
  const link = (u) => (process.stdout.isTTY ? `\x1b]8;;${u}\x1b\\${u}\x1b]8;;\x1b\\` : u);
  // na rede, o link de cada endereço da máquina, para o time abrir
  const daRede = q.host === "0.0.0.0" ? linksDaRede(q.porta, exec) : { urls: [], dica: null };
  q.urls = daRede.urls;
  // com o --equipe, o link já é o da equipe; sem ele, o da escolha
  const naEquipe = (u) => (varias && ativa ? new URL(`${baseDe(ativa)}/`, u).href : u);
  const qual = varias ? (ativa ? ` da equipe ${ativa}` : " (escolha a equipe na página)") : "";
  log(`Painel do projeto ${path.basename(path.resolve(projeto))}${qual}: o quadro Kanban${(ativa || !varias) && da(ativa).kanban ? " e as telas do projeto" : ", a review e a retrospectiva"} (Ctrl+C encerra):\n\n  ${link(naEquipe(q.url))}\n${q.urls.map((u) => `  ${link(naEquipe(u))}  (para o time, na rede: o quadro só mostra)\n`).join("")}${daRede.dica ? `\n  ${daRede.dica}\n` : ""}`);
  return q;
}
