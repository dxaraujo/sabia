// `sabia painel`: o comando único das páginas do time. Um servidor só, numa porta só: o quadro Kanban (com as telas
// do projeto — Equipe, Acordos, Entregas, Roadmap, Métricas, Lições aprendidas, Backlog e Projeto — e a página de cada item) em `/`, a review em `/review/` e a
// retrospectiva em `/retrospectiva/`. As duas cerimônias nascem paradas: só começam no botão Iniciar, de quem abriu o
// painel, na máquina dele; as sprints passadas abrem sem isso, só para leitura.
import { usuarioDaMaquina, podeGravar, executar, transicoesDe } from "./acoes.mjs";
import { ligarCerimonia } from "./cerimonia.mjs";
import { documentosDoProjeto } from "./documentos.mjs";
import { telasDe } from "./telas.mjs";
import { ligarItem } from "./item.mjs";
import { linksDaRede, servirQuadro } from "./kanban.mjs";
import { statusDoProjeto } from "./status.mjs";

/** O comando: confere o projeto (sem backlog, falha antes de servir), sobe o servidor, escreve a URL no log e
 *  devolve { url, urls, fechar, fechou, token, item, cerimonias }; quem chama decide quando aguardar o fechamento (o
 *  comando espera o sinal). `terminal` são as opções do `ligarTerminal` (para o teste). */
export async function abrirPainel({ projeto = ".", exec, log = console.log, porta, rede = false, host, agora, terminal, equipe = null } = {}) {
  // quem está no painel: o usuário do git da máquina, se é da equipe; sem ele, o quadro só mostra
  const usuario = usuarioDaMaquina(projeto, exec, equipe);
  const gerar = () => {
    const st = statusDoProjeto({ projeto, exec, agora, usuario, equipe });
    st.quadro.gravacao = { usuario, ...podeGravar(projeto, exec, usuario, equipe) };
    // as ações sem agente de cada item (id → [{ tipo, rotulo, ok, motivo }]), sondadas com a regra de quem grava; só
    // quando o quadro grava
    if (st.quadro.gravacao.ok) {
      const mesclados = Object.fromEntries(st.quadro.itens.filter((c) => c.mesclado).map((c) => [c.id, c.mesclado])), memo = {};
      st.quadro.transicoes = Object.fromEntries(st.quadro.itens.map((c) => [c.id, transicoesDe(projeto, c, { usuario, agora, mesclados, memo, equipe })]).filter(([, t]) => t.length));
    }
    // as telas de documentação (equipe, acordos, entregas, regras): lidas a cada carga, como o quadro
    st.documentos = documentosDoProjeto(projeto, st.quadro.itens, { agora, equipe });
    return st;
  };
  gerar();
  // a página do item (/item/<id>) e o terminal dela
  const item = ligarItem({ projeto, exec, agora, usuario, terminal });
  const cerimonias = ["review", "retrospective"].map((modo) => ligarCerimonia({ projeto, modo, exec, agora, usuario, equipe, telas: () => telasDe(gerar().documentos) }));
  const rotas = (req, res, quem) => {
    const url = new URL(req.url, "http://sabia"), c = cerimonias.find((x) => url.pathname === `/${x.caminho}` || url.pathname.startsWith(`/${x.caminho}/`));
    if (!c) return false;
    // sem a barra no fim, os caminhos relativos da página (acao, vivo) iriam para a raiz
    if (url.pathname === `/${c.caminho}`) { res.writeHead(302, { location: `/${c.caminho}/${url.search}` }); res.end(); return true; }
    url.pathname = url.pathname.slice(c.caminho.length + 1);
    c.tratar(req, res, url, quem);
    return true;
  };
  const q = await servirQuadro(gerar, { porta: Number.parseInt(porta, 10) || 0, host: host ?? (rede ? "0.0.0.0" : undefined), acao: (a) => executar(projeto, a, { exec, usuario, agora, equipe }), item, rotas, livre: porta === 0 });
  q.item = item;
  q.cerimonias = Object.fromEntries(cerimonias.map((c) => [c.modo, c]));
  // a URL sozinha na linha: o terminal a torna clicável; com OSC 8, também onde ele não detecta o link
  const link = (u) => (process.stdout.isTTY ? `\x1b]8;;${u}\x1b\\${u}\x1b]8;;\x1b\\` : u);
  // na rede, o link de cada endereço da máquina, para o time abrir
  const daRede = q.host === "0.0.0.0" ? linksDaRede(q.porta, exec) : { urls: [], dica: null };
  q.urls = daRede.urls;
  log(`Painel do projeto ${gerar().projeto}: o quadro Kanban, a review e a retrospectiva (Ctrl+C encerra):\n\n  ${link(q.url)}\n${q.urls.map((u) => `  ${link(u)}  (para o time, na rede: o quadro só mostra)\n`).join("")}${daRede.dica ? `\n  ${daRede.dica}\n` : ""}`);
  return q;
}
