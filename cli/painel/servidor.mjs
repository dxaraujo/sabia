// O servidor do painel (node:http, sem dependências): as páginas, os dados, o /vivo e a gravação, que só a própria página da
// própria máquina faz.
import { randomUUID } from "node:crypto";
import { arquivoDoPainel } from "./codigo.mjs";
import { daPropriaMaquina, daPropriaPagina, doProprioHost, escutar, lerCorpo, respostas, servidorHttp } from "./http.mjs";
import { paginaHtml } from "./quadro.mjs";

/** Servidor local: GET / (a página), /dados.json (o JSON cru), /relatorio (o relatório para a direção, `?desde=`), /vivo (o sinal de que o servidor segue de pé) e
 *  POST /acao (uma mudança do quadro, com o token que só a página conhece). `gerar` roda a cada carga, para a página
 *  mostrar o projeto de agora. A porta e o que volta são os do `escutar`, mais o `token`. Com várias equipes, `porEquipe(req)`
 *  diz de quem é o endereço: → { url (sem o prefixo da equipe), gerar, acao, rotas, relatorio }, { ir } (para onde mandar) ou
 *  { corpo } (a página pronta). */
export async function servirPainel(gerar, { porta, host = "127.0.0.1", acao, item, rotas, relatorio, porEquipe, parado = () => null, livre = false } = {}) {
  const token = randomUUID();
  const server = servidorHttp((req, res) => {
    const { fim, html, json } = respostas(res);
    const codigo = req.method === "GET" && arquivoDoPainel(req.url);
    if (codigo) return fim(200, codigo.corpo, codigo.tipo);
    // o projeto que saiu desta versão com o painel aberto (o git trouxe outra): nada se lê nem se grava
    const motivo = parado();
    if (motivo) return req.method === "GET" ? fim(409, `sabia painel: ${motivo}`) : json(409, { erro: motivo });
    const alvo = porEquipe?.(req);
    if (alvo?.ir) return fim(302, "", undefined, { location: alvo.ir });
    if (alvo?.corpo) return html(alvo.corpo);
    if (alvo) req.url = alvo.url;
    const { gerar: ler, acao: agir, rotas: outras, relatorio: rel } = alvo ?? { gerar, acao, rotas, relatorio };
    const local = daPropriaMaquina(req);
    // as outras páginas do painel (a review e a retrospectiva): quem atende devolve true
    if (outras?.(req, res, { local, token })) return;
    if (req.method === "POST" && req.url === "/acao") return gravar(req, json, local && agir);
    if (req.method === "POST" && req.url.startsWith("/terminal/")) return abrirTerminal(req, json, local);
    if (req.method !== "GET" && req.method !== "HEAD") return fim(405, "use GET");
    // a página do item e o xterm.js dela
    if (item && /^\/(item|vendor)\//.test(req.url))
      return void item.get(req.url, { local, token }).then((r) => (r ? fim(r.codigo, r.corpo, r.tipo, r.cabecalhos) : fim(404, "não encontrado")), (e) => fim(500, `sabia painel: ${e.message}`));
    // o relatório para a direção: qualquer pessoa gera, também pela rede (só lê)
    const pedido = new URL(req.url, "http://sabia");
    if (rel && pedido.pathname === "/relatorio") {
      const desde = pedido.searchParams.get("desde");
      if (desde && (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || Number.isNaN(Date.parse(desde)))) return fim(400, "desde é uma data: AAAA-MM-DD");
      return void rel(desde || null).then((corpo) => html(corpo), (e) => fim(500, `sabia painel: ${e.message}`));
    }
    if (req.url === "/vivo") { res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" }); return res.write(": vivo\n\n"); }
    try {
      if (req.url === "/dados.json") return json(200, doPedido(ler, local), 2);
      if (req.url === "/" || req.url === "/index.html") return html(paginaHtml(doPedido(ler, local), token));
    } catch (e) { return fim(500, `sabia painel: ${e.message}`); }
    return fim(404, "não encontrado");
  });
  // pela rede (--rede) o quadro só mostra: quem grava é quem o abriu, na máquina dela
  function doPedido(ler, local) {
    const st = ler();
    if (!local && st.quadro?.gravacao) st.quadro.gravacao = { ...st.quadro.gravacao, ok: false, motivo: "pela rede, o quadro só mostra" };
    return st;
  }
  const recusar = (json) => json(403, { erro: "pedido recusado" });
  function gravar(req, json, agir) {
    if (!agir || !daPropriaPagina(req, token)) return recusar(json);
    lerCorpo(req, (corpo) => { try { json(200, { ok: true, ...agir(JSON.parse(corpo)) }); } catch (e) { json(400, { erro: e.message }); } });
  }
  // abrir um processo pede mais: a Origem é obrigatória, e o Host tem de ser o deste servidor
  function abrirTerminal(req, json, local) {
    if (!item || !local || !req.headers.origin || !daPropriaPagina(req, token) || !doProprioHost(req, server.address().port)) return recusar(json);
    lerCorpo(req, (corpo) => Promise.resolve().then(() => item.post(req.url, JSON.parse(corpo))).then((r) => json(200, { ok: true, ...r }), (e) => json(e.codigo ?? 400, { erro: e.message })));
  }
  // o terminal do item chega por WebSocket; sem a página do item, nenhum Upgrade é aceito
  server.on("upgrade", (req, socket, head) => (item ? item.upgrade(req, socket, head, server.address().port) : socket.destroy()));
  const s = await escutar(server, { porta, host, livre });
  return { ...s, token, fechar: () => { item?.fechar(); s.fechar(); } };
}
