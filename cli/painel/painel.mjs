// `sabia painel`: o comando único das páginas do time. Um servidor só, numa porta só: o quadro Kanban (com as telas
// do projeto — Entregas, Roadmap, Equipe, Backlog, Lições aprendidas, Acordos e Projeto — e a página de cada item) em `/`, a review em `/review/` e a
// retrospectiva em `/retrospectiva/`. As duas cerimônias nascem paradas: só começam no botão Iniciar, de quem abriu o
// painel, na máquina dele; a equipe no modo kanban não tem nenhuma das duas; as sprints passadas abrem sem isso, só para leitura. Com várias equipes, tudo isso é de uma
// equipe por vez, em `/<sigla>/…` (o seletor do topo troca); `/item/<id>` acha a equipe pela sigla do id. O roadmap de
// todas as equipes, com os indicadores, é o Acompanhamento (acompanhamento.mjs), em `/acompanhamento/`: a opção "Todas as
// equipes" do seletor, a mesma página do `sabia roadmap`.
import path from "node:path";
import { equipeAtiva, equipesDe } from "../projeto/equipes.mjs";
import { foraDaVersao } from "../projeto/framework.mjs";
import { ROTA, dadosDoAcompanhamento, paginaDoAcompanhamento } from "./acompanhamento.mjs";
import { painelDaEquipe } from "./da-equipe.mjs";
import { paginaEscolha } from "./escolha.mjs";
import { esc } from "./html.mjs";
import { linkNoTerminal, linksDaRede } from "./http.mjs";
import { ligarItem } from "./item.mjs";
import { servirPainel } from "./servidor.mjs";

/** Os endereços que não são de uma equipe; a sigla igual a uma rota (`item`, `vivo`, `acao`, `review`) ganha outro prefixo. */
const DE_TODAS = new Set(["item", "vendor", "terminal", "vivo"]), ROTAS = new Set([...DE_TODAS, "acao", "review"]);
const prefixoDe = (sigla) => `/${ROTAS.has(sigla) ? `equipe-${sigla}` : sigla}`;

/** De que equipe é o endereço, com várias (o `porEquipe` do `servirPainel`): o prefixo dela; sem ele, o que é de todas (o item,
 *  o terminal) segue, e o resto vai à `ativa` ou, sem ela, à página da escolha. */
const enderecoDaEquipe = ({ seletor, ativa, painel, todas, escolha }) => (req) => {
  const [, primeiro, resto] = req.url.match(/^\/([^/?]*)(.*)$/) ?? [null, "", ""], e = seletor.find((x) => x.base === `/${primeiro.toLowerCase()}`);
  if (e) return resto.startsWith("/") ? { ...painel(e.sigla), url: resto } : { ir: `${e.base}/${resto}` };
  // a página de todas as equipes, só leitura
  if (`/${primeiro}` === ROTA && req.method === "GET") return resto.startsWith("/") ? { corpo: todas() } : { ir: `${ROTA}/` };
  if (DE_TODAS.has(primeiro) || req.method !== "GET") return { url: req.url };
  // a escolha da página inicial: `/?equipe=<sigla>` leva ao endereço dela
  const pedida = new URL(req.url, "http://sabia").searchParams.get("equipe"), escolhida = pedida && seletor.find((x) => x.sigla === pedida.toLowerCase());
  if (!primeiro && escolhida) return { ir: `${escolhida.base}/` };
  return ativa ? { ir: prefixoDe(ativa) + (req.url.startsWith("/") ? req.url : "/") } : { corpo: escolha() };
};

/** Com várias equipes, a do --equipe (a sigla errada falha antes de servir) ou, sem ele, nenhuma: a página inicial pergunta,
 *  com a do perfil marcada (`sugerida`). */
function equipeDoPainel({ projeto, exec, equipe, varias }) {
  if (!varias) return { ativa: equipe, sugerida: null };
  if (equipe) return { ativa: equipeAtiva({ raiz: projeto, exec, equipe }).equipe.sigla, sugerida: null };
  try { return { ativa: null, sugerida: equipeAtiva({ raiz: projeto, exec }).equipe?.sigla ?? null }; } catch { return { ativa: null, sugerida: null }; /* perfil ilegível: nada marcado */ }
}

/** O que o comando escreve: a URL sozinha na linha (também o terminal que não entende o link a torna clicável) e, na rede, o
 *  link de cada endereço da máquina, para o time abrir. `prefixo` é o da equipe do --equipe. */
function anunciar(log, { nome, prefixo, qual, soKanban, url, urls, dica }) {
  const link = (u) => linkNoTerminal(prefixo ? new URL(`${prefixo}/`, u).href : u);
  log([`Painel do projeto ${nome}${qual}: o quadro Kanban${soKanban ? " e as telas do projeto" : ", a review e a retrospectiva"} (Ctrl+C encerra):\n\n`, `  ${link(url)}\n`,
    ...urls.map((u) => `  ${link(u)}  (para o time, na rede: o quadro só mostra)\n`), dica ? `\n  ${dica}\n` : ""].join(""));
}

/** O comando: confere o projeto (sem backlog, falha antes de servir), sobe o servidor, escreve a URL no log e
 *  devolve { url, urls, fechar, fechou, token, item, cerimonias }; quem chama decide quando aguardar o fechamento (o
 *  comando espera o sinal). `terminal` são as opções do `ligarTerminal` (para o teste). */
export async function abrirPainel({ projeto = ".", exec, log = console.log, porta, rede = false, host, agora, terminal, equipe = null } = {}) {
  const raiz = path.resolve(projeto), nome = path.basename(raiz), fora = foraDaVersao(raiz);
  if (fora) throw new Error(fora);
  const equipes = equipesDe(raiz), varias = equipes.length > 1, { ativa, sugerida } = equipeDoPainel({ projeto, exec, equipe, varias });
  const baseDe = (sigla) => (varias && sigla ? prefixoDe(sigla) : ""), seletor = varias ? equipes.map((e) => ({ sigla: e.sigla, nome: e.nome, base: baseDe(e.sigla) })) : [];
  // o painel de uma equipe é montado quando alguém o abre, e fica na memória, com as cerimônias dela
  const paineis = new Map(), painel = (sigla) => { if (!paineis.has(sigla)) paineis.set(sigla, painelDaEquipe({ projeto, exec, agora, equipe: sigla, base: baseDe(sigla), seletor })); return paineis.get(sigla); };
  const todas = () => { try { return paginaDoAcompanhamento(dadosDoAcompanhamento({ projeto, exec, agora: agora ?? new Date() }), { seletor }); } catch (e) { return `<!doctype html><meta charset="utf-8"><p>sabia painel: ${esc(e.message)}</p>`; } };
  const aberto = ativa || !varias ? painel(ativa) : null;
  aberto?.gerar();
  // a página do item (/item/<id>) e o terminal dela
  const item = ligarItem({ projeto, exec, agora, usuarioDe: (sigla) => painel(varias ? sigla : ativa).usuario, baseDe, terminal });
  const conteudo = varias ? { porEquipe: enderecoDaEquipe({ seletor, ativa, painel, todas, escolha: () => paginaEscolha(seletor, nome, sugerida) }) } : { acao: aberto.acao, rotas: aberto.rotas, relatorio: aberto.relatorio };
  const q = await servirPainel(aberto?.gerar, { ...conteudo, item, porta: Number.parseInt(porta, 10) || 0, host: host ?? (rede ? "0.0.0.0" : undefined), parado: () => foraDaVersao(raiz), livre: porta === 0 });
  const { urls, dica } = q.host === "0.0.0.0" ? linksDaRede(q.porta, exec) : { urls: [], dica: null };
  anunciar(log, { nome, prefixo: baseDe(ativa), qual: varias ? (ativa ? ` da equipe ${ativa}` : " (escolha a equipe na página)") : "", soKanban: aberto?.kanban, url: q.url, urls, dica });
  return Object.assign(q, { item, urls, cerimonias: Object.fromEntries((aberto?.cerimonias ?? []).map((c) => [c.modo, c])) });
}
