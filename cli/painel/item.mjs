// As rotas da página do item (`/item/<id>`): a página, os dados, os arquivos dos protótipos, o xterm.js e o terminal, que abre o
// agente do próximo passo. Só lê o projeto; o que grava segue pelo `/acao` do quadro. Os dados saem de `item/dados.mjs`, a página
// de `item/pagina.mjs` e o que ela faz no navegador está em `navegador/item.mjs`.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { equipeDoCli } from "../projeto/equipes.mjs";
import { ID_ITEM } from "../projeto/ids.mjs";
import { COMANDOS, ESCOLHER_MODO, ligarTerminal, MODO_PADRAO, MODOS } from "./terminal.mjs";
import { podeGravar } from "../projeto/quem.mjs";
import { arquivoDoPrototipo } from "./item/arquivos.mjs";
import { itemDoProjeto } from "./item/dados.mjs";
import { paginaItem } from "./item/pagina.mjs";

const exigir = createRequire(import.meta.url);
/** Os arquivos do xterm.js que a página do item serve (sem CDN), achados pelo `main` de cada pacote. */
function arquivoDoXterm(nome) {
  const alvo = { "xterm.js": ["@xterm/xterm", "lib/xterm.js", "text/javascript; charset=utf-8"], "xterm.css": ["@xterm/xterm", "css/xterm.css", "text/css; charset=utf-8"], "addon-fit.js": ["@xterm/addon-fit", "lib/addon-fit.js", "text/javascript; charset=utf-8"] }[nome];
  if (!alvo) return null;
  const main = exigir.resolve(alvo[0]), raiz = main.slice(0, main.lastIndexOf(`${path.sep}lib${path.sep}`));
  return { corpo: fs.readFileSync(path.join(raiz, ...alvo[1].split("/"))), tipo: alvo[2] };
}

const erro = (codigo, mensagem) => Object.assign(new Error(mensagem), { codigo });

/** As rotas do item no servidor do quadro: GET /item/<id> (a página), /item/<id>/dados.json (com `?verificar=1` a
 *  detecção do node-pty é refeita), /vendor/* (o xterm.js), POST /terminal/abrir e /terminal/encerrar, e o Upgrade de
 *  /terminal/ws. Pela rede a página só mostra: sem terminal, e o POST é recusado por quem serve. `terminal` leva as
 *  opções do `ligarTerminal`. Com várias equipes, `usuarioDe(sigla)` e `baseDe(sigla)` dão quem está na equipe do item e o
 *  prefixo dos endereços dela. */
export function ligarItem({ projeto = ".", exec, agora, usuario = null, usuarioDe = () => usuario, baseDe = () => "", terminal = {} } = {}) {
  const term = ligarTerminal({ projeto, exec, ...terminal });
  const dados = async (id, { local = true, forcar = false } = {}) => {
    if (!ID_ITEM.test(id ?? "")) return null;
    const pty = local ? await term.detectar(forcar) : null;
    const sigla = equipeDoCli(path.resolve(projeto), { id, ...(exec ? { exec } : {}) })?.sigla ?? null, quem = usuarioDe(sigla);
    const d = itemDoProjeto({ projeto, id, exec, agora: agora ?? new Date(), usuario: quem, local, terminal: pty && { ...pty }, clis: local ? term.clis() : [], sessao: local ? term.sessaoDe(id) : null,
      gravacao: { usuario: quem, ...podeGravar(projeto, exec, quem, sigla) } });
    return d && { ...d, base: baseDe(sigla) };
  };
  return {
    terminal: term, dados,
    /** Detecta o node-pty já na subida, sem segurar o servidor. */
    aquecer() { term.detectar().catch(() => {}); },
    /** GET: devolve { codigo, corpo, tipo } ou nulo (não é rota do item). */
    async get(url, { local, token }) {
      const u = new URL(url, "http://x"), partes = u.pathname.split("/").filter(Boolean).map(decodeURIComponent);
      if (partes[0] === "vendor" && partes.length === 2) { const a = arquivoDoXterm(partes[1]); return a ? { codigo: 200, ...a } : null; }
      if (partes[0] !== "item" || !partes[1] || partes.length > 3) return null;
      const d = await dados(partes[1], { local, forcar: local && u.searchParams.get("verificar") === "1" });
      if (!d) return { codigo: 404, corpo: "item não encontrado", tipo: "text/plain; charset=utf-8" };
      if (partes[2] === "dados.json") return { codigo: 200, corpo: JSON.stringify(d, null, 2), tipo: "application/json; charset=utf-8" };
      if (partes[2] === "arquivo") { const a = arquivoDoPrototipo(projeto, d.prototipos, u.searchParams.get("c") ?? ""); return a ? { codigo: 200, ...a } : { codigo: 404, corpo: "arquivo não encontrado", tipo: "text/plain; charset=utf-8" }; }
      return partes.length === 2 ? { codigo: 200, corpo: paginaItem(d, token), tipo: "text/html; charset=utf-8" } : null;
    },
    /** POST do terminal (quem serve já conferiu o token, a origem e que o pedido é local). O comando sai do estado
     *  do item: o pedido só diz o item, o caso, a CLI e o modo, e a conta de quem pode é refeita aqui. */
    async post(caminho, corpo) {
      const id = corpo?.id;
      if (caminho === "/terminal/encerrar") { if (!ID_ITEM.test(id ?? "")) throw erro(400, "id inválido"); return term.encerrar(id); }
      if (caminho !== "/terminal/abrir") throw erro(404, "não encontrado");
      const d = await dados(id, { local: true });
      if (!d) throw erro(404, "item não encontrado");
      if (corpo.anexar === true) return term.anexar(id);
      const p = [d.passo, ...d.passo.alternativas].find((x) => x.caso === corpo.caso);
      if (!p || !p.fluxo) throw erro(400, "passo desconhecido para este item");
      if (!p.dispara.ok) throw erro(409, p.dispara.texto ?? "o passo não pode ser disparado");
      if (!p.clis.includes(corpo.cli)) throw erro(400, "CLI indisponível para este passo");
      if (corpo.modo != null && !MODOS.includes(corpo.modo)) throw erro(400, "modo desconhecido");
      const modo = ESCOLHER_MODO && corpo.modo ? corpo.modo : MODO_PADRAO[corpo.cli];
      if (!Object.hasOwn(COMANDOS[corpo.cli].modos, modo)) throw erro(400, "modo desconhecido");
      return term.abrir({ id, cli: corpo.cli, modo, agente: p.agente, prompt: p.prompt, fluxo: p.fluxo, cols: corpo.cols, rows: corpo.rows });
    },
    upgrade: (req, socket, head, porta) => term.upgrade(req, socket, head, porta),
    fechar: () => term.fechar(),
  };
}
