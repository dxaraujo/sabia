// O terminal da página do item: a tabela de comandos por CLI e modo, a detecção do node-pty (que o Sabiá não instala),
// as sessões (uma por item) e o WebSocket que liga a página ao PTY. Só para quem abriu o quadro na própria máquina:
// o comando sai sempre do servidor, do estado do item, nunca de um texto que o cliente manda.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";

const LOCAIS = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];
const exigir = createRequire(import.meta.url);

// ---------- os comandos ----------

/** Os modos de abertura de uma CLI. Depois da comparação no terminal da página, as duas abrem com TUI e o seletor saiu
 *  (ESCOLHER_MODO = false); o modo simples fica na tabela para quem quiser voltar a comparar (ESCOLHER_MODO = true). */
export const MODOS = ["tui", "simples"];
export const MODO_PADRAO = { kiro: "tui", opencode: "tui" };
export const ESCOLHER_MODO = false;

// o opencode desktop (macOS) traz o CLI dentro do app, fora do PATH
const OPENCODE_APP = "/Applications/OpenCode.app/Contents/Resources/opencode-cli";

/** A tabela de comandos por CLI e modo: `modos.<modo>(agente, prompt)` devolve { args, env }. O Kiro precisa do
 *  motor V3 (com o V2 os agentes do Sabiá não abrem). A TUI do opencode não tem `--agent`: o agente vai pelo
 *  `default_agent` da configuração em linha, que só vale com `--standalone`. O Kiro abre com `--trust-workspace`: a
 *  pasta do projeto é confiada só nesta abertura, sem a pergunta "Trust this workspace?" no terminal da página. Nada
 *  de `--trust-tools` nem `--trust-all-tools`: as permissões das ferramentas são as do agente. */
export const COMANDOS = {
  kiro: {
    nome: "Kiro", binarios: ["kiro-cli"], agente: (a) => `.kiro/agents/${a}.json`,
    modos: {
      tui: (a, p) => ({ args: ["chat", "--tui", "--agent-engine", "v3", "--trust-workspace", "--agent", a, p] }),
      simples: (a, p) => ({ args: ["chat", "--agent-engine", "v3", "--trust-workspace", "--agent", a, p] }),
    },
  },
  opencode: {
    nome: "opencode", binarios: ["opencode", OPENCODE_APP], agente: (a) => `.opencode/agents/${a}.md`,
    modos: {
      tui: (a, p) => ({ args: ["--standalone", "--prompt", p], env: { OPENCODE_CONFIG_CONTENT: JSON.stringify({ default_agent: a }) } }),
      simples: (a, p) => ({ args: ["mini", "--agent", a, "--prompt", p] }),
    },
  },
};

const aspas = (x) => (/^[\w./:=@-]+$/.test(x) ? x : `"${x.replace(/(["\\$`])/g, "\\$1")}"`);
const aspasEnv = (x) => `'${x.replace(/'/g, "'\\''")}'`;

/** O comando de um passo numa CLI e num modo: { arquivo, args, env, mostra }. `mostra` é o texto para a pessoa ler
 *  ou copiar; o servidor roda sempre `arquivo` e `args` em lista, sem shell. */
export function comandoDe({ cli, modo, agente, prompt, arquivo = null }) {
  const c = COMANDOS[cli];
  if (!c) throw new Error(`CLI desconhecida: ${cli}`);
  const m = modo ?? MODO_PADRAO[cli];
  if (!Object.hasOwn(c.modos, m)) throw new Error(`modo desconhecido: ${modo}`);
  if (!/^sa-[a-z]+$/.test(agente ?? "")) throw new Error("agente inválido");
  if (!/^[\p{L}\p{N} !-]+$/u.test(prompt ?? "")) throw new Error("prompt inválido");
  const { args, env = {} } = c.modos[m](agente, prompt), bin = arquivo ?? c.binarios[0];
  const mostra = [...Object.entries(env).map(([k, v]) => `${k}=${aspasEnv(v)}`), path.basename(bin), ...args.map(aspas)].join(" ");
  return { arquivo: bin, args, env, mostra, modo: m };
}

/** As CLIs do projeto: as dos `alvos` do agentes.json (padrão: kiro), com o comando achado na máquina e os agentes do
 *  Sabiá que o projeto tem gerados para ela. → [{ id, nome, binario, comando, agentes }]. */
export function clisDoProjeto(raiz, exec) {
  let alvos = ["kiro"];
  try { const a = JSON.parse(fs.readFileSync(path.join(raiz, ".sabia/config/agentes.json"), "utf8")).alvos; if (Array.isArray(a)) alvos = a; } catch { /* sem agentes.json, o padrão */ }
  const tem = (cmd) => { try { const r = exec(cmd, ["--version"], { timeout: 10000 }); return !r.error && r.status === 0; } catch { return false; } };
  return alvos.filter((a) => Object.hasOwn(COMANDOS, a)).map((id) => {
    const c = COMANDOS[id], comando = c.binarios.find((b) => (path.isAbsolute(b) ? fs.existsSync(b) && tem(b) : tem(b))) ?? null;
    const agentes = ["sa-especificador", "sa-desenvolvedor"].filter((a) => fs.existsSync(path.join(raiz, c.agente(a))));
    return { id, nome: c.nome, binario: c.binarios[0], comando, agentes };
  });
}

// ---------- o node-pty ----------

const PACOTES = ["node-pty", "@lydell/node-pty"];
let raizGlobal;  // o `npm root -g` não muda com o quadro de pé
const cachePty = new Map();

function lugaresDoPty(projeto, exec, env) {
  if (raizGlobal === undefined) {
    raizGlobal = null;
    try { const r = exec(process.platform === "win32" ? "npm.cmd" : "npm", ["root", "-g"], { timeout: 15000 }); if (r.status === 0 && r.stdout.trim()) raizGlobal = r.stdout.trim(); } catch { /* sem npm */ }
    // o npm mascara trechos do caminho que parecem segredo (***): nesse caso vale o prefixo do próprio Node
    if (!raizGlobal || raizGlobal.includes("***") || !fs.existsSync(raizGlobal)) {
      const pelo = process.platform === "win32" ? path.join(path.dirname(process.execPath), "node_modules") : path.join(path.dirname(process.execPath), "..", "lib", "node_modules");
      raizGlobal = fs.existsSync(pelo) ? path.resolve(pelo) : raizGlobal;
    }
  }
  const daqui = path.join(path.dirname(fileURLToPath(import.meta.url)), "node_modules");
  return [[env.SABIA_NODE_PTY, "SABIA_NODE_PTY"], [path.join(path.resolve(projeto), "node_modules"), "projeto"], [raizGlobal, "global"], [daqui, "sabia"]].filter(([d]) => d);
}

/** Os candidatos, na ordem: `node-pty` em cada lugar, depois `@lydell/node-pty`. A SABIA_NODE_PTY pode apontar para a
 *  pasta do pacote ou para uma `node_modules`. Só a pasta do próprio pacote conta: cópia dentro de outro pacote, não. */
function candidatos(lugares) {
  const out = [];
  for (const pacote of PACOTES) for (const [dir, origem] of lugares) {
    for (const d of origem === "SABIA_NODE_PTY" ? [dir, path.join(dir, pacote)] : [path.join(dir, pacote)]) {
      let pj;
      try { pj = JSON.parse(fs.readFileSync(path.join(d, "package.json"), "utf8")); } catch { continue; }
      if (pj.name === pacote && !out.some((c) => c.dir === d)) out.push({ dir: d, origem, pacote, versao: pj.version ?? null, main: path.join(d, pj.main ?? "index.js") });
    }
  }
  return out;
}

/** O `spawn-helper` do node-pty (macOS e Linux): o npm instala sem o bit de execução quando bloqueia os scripts. */
function ajudanteDe(dir) {
  if (process.platform === "win32") return null;
  return [path.join(dir, "prebuilds", `${process.platform}-${process.arch}`, "spawn-helper"), path.join(dir, "build", "Release", "spawn-helper")].find((f) => fs.existsSync(f)) ?? null;
}

function provar(pty) {
  return new Promise((resolve) => {
    let saida = "", p;
    try { p = pty.spawn(process.execPath, ["-e", "process.stdout.write('ok')"], { name: "xterm-256color", cols: 80, rows: 24, cwd: os.tmpdir(), env: process.env }); }
    catch (e) { return resolve({ ok: false, detalhe: e.message }); }
    const t = setTimeout(() => { try { p.kill(); } catch { /* já saiu */ } resolve({ ok: false, detalhe: "o processo de teste não respondeu em 3 s" }); }, 3000);
    t.unref?.();
    p.onData((d) => { saida += d; });
    p.onExit(() => { clearTimeout(t); resolve(saida.includes("ok") ? { ok: true } : { ok: false, detalhe: "o processo de teste não escreveu a saída" }); });
  });
}

/** Procura um node-pty que funcione: o primeiro candidato que passa na prova (abrir um processo num PTY) vale. O
 *  Sabiá não instala nada; a única coisa que faz é dar o bit de execução ao `spawn-helper` do pacote da pessoa.
 *  → { disponivel, motivo, detalhe, de_onde, origem, versao, pacote, comando_chmod } e, sem enumerar, `modulo`.
 *  O que deu certo fica em cache enquanto o pacote não muda; a falha, 5 s (ou até o `forcar`). `lugares` troca as
 *  pastas da procura ([[pasta, origem]]), para o teste. */
export async function detectarPty({ projeto = ".", exec, env = process.env, forcar = false, lugares = null } = {}) {
  const chaveGeral = `${path.resolve(projeto)}|${env.SABIA_NODE_PTY ?? ""}`, agora = Date.now();
  const assinatura = (c) => { const a = ajudanteDe(c.dir); let s = ""; try { s += fs.statSync(path.join(c.dir, "package.json")).mtimeMs; if (a) { const st = fs.statSync(a); s += `|${st.mode}|${st.uid}`; } } catch { /* sumiu */ } return s; };
  const guardado = cachePty.get(chaveGeral);
  if (guardado && !forcar) {
    if (guardado.pub.disponivel ? fs.existsSync(guardado.cand.dir) && assinatura(guardado.cand) === guardado.assinatura : agora - guardado.em < 5000) return guardado.pub;
  }
  const publico = (o, modulo = null) => Object.defineProperty({ disponivel: false, motivo: null, detalhe: null, de_onde: null, origem: null, versao: null, pacote: null, comando_chmod: null, ...o }, "modulo", { value: modulo, enumerable: false });
  let falha = null;
  for (const c of candidatos(lugares ?? lugaresDoPty(projeto, exec, env))) {
    const base = { de_onde: c.dir, origem: c.origem, versao: c.versao, pacote: c.pacote }, ajudante = ajudanteDe(c.dir);
    let sem = null;
    if (ajudante) try { fs.accessSync(ajudante, fs.constants.X_OK); } catch {
      try { fs.chmodSync(ajudante, 0o755); } catch (e) { sem = { ...base, motivo: "sem-permissao", detalhe: `o spawn-helper não é executável (${e.code ?? e.message})`, comando_chmod: `sudo chmod +x ${ajudante}` }; }
    }
    if (sem) { falha ??= sem; continue; }
    let modulo;
    try { modulo = exigir(c.main); } catch (e) { falha ??= { ...base, motivo: "falhou-ao-carregar", detalhe: String(e.message).split("\n")[0] }; continue; }
    const prova = await provar(modulo);
    if (prova.ok) {
      const pub = publico({ ...base, disponivel: true }, modulo);
      cachePty.set(chaveGeral, { pub, cand: c, assinatura: assinatura(c), em: agora });
      return pub;
    }
    falha ??= { ...base, motivo: "spawn-falhou", detalhe: prova.detalhe, comando_chmod: ajudante ? `chmod +x ${ajudante}` : null };
  }
  const pub = publico(falha ?? { motivo: "nao-encontrado" });
  cachePty.set(chaveGeral, { pub, cand: null, assinatura: null, em: agora });
  return pub;
}

// ---------- as sessões e o WebSocket ----------

const MAX_SESSOES = 4, MAX_BUFFER = 256 * 1024, MAX_ENTRADA = 64 * 1024, VALE_BILHETE = 30000;
const entre = (x, min, max, padrao) => (Number.isFinite(+x) ? Math.min(max, Math.max(min, Math.trunc(+x))) : padrao);

/** O terminal do quadro. `detectar` e `comando` são pontos de troca para o teste e para a conferência (um PTY de
 *  mentira; um comando inofensivo no lugar do agente): só quem chama o `abrirQuadro` em código os alcança, nunca um
 *  pedido da página. → { detectar, clis, abrir, anexar, encerrar, sessaoDe, upgrade, fechar }. */
export function ligarTerminal({ projeto = ".", exec, env = process.env, detectar = null, comando = comandoDe, clis = null, agora = () => Date.now() } = {}) {
  const raiz = path.resolve(projeto), sessoes = new Map(), bilhetes = new Map();
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2 * MAX_ENTRADA });
  let clisEm = 0, clisVal = null;

  const publica = (s) => s && { ativa: !s.saiu, cli: s.cli, modo: s.modo, agente: s.agente, fluxo: s.fluxo, comando: s.mostra, iniciada_em: s.iniciada_em, saiu: s.saiu };
  const paraTodos = (s, dado, binario) => { for (const ws of s.clientes) if (ws.readyState === 1) ws.send(dado, { binary: binario }); };
  const bilhete = (s) => {
    for (const [b, x] of bilhetes) if (x.expira < agora()) bilhetes.delete(b);
    const b = randomUUID();
    bilhetes.set(b, { id: s.id, sid: s.sid, expira: agora() + VALE_BILHETE });
    return b;
  };
  // a sessão que terminou só fica enquanto uma página a mostra: sem ninguém, sai, e a volta ao item começa limpa (sem
  // reanexar a saída de um agente que já acabou)
  const descartar = (s) => { if (s.saiu && !s.clientes.size && sessoes.get(s.id) === s) sessoes.delete(s.id); };
  const matar = (s) => {
    if (s.saiu) return;
    try { s.proc.kill(process.platform === "win32" ? undefined : "SIGHUP"); } catch { /* já saiu */ }
    const t = setTimeout(() => { if (!s.saiu) try { s.proc.kill("SIGKILL"); } catch { /* já saiu */ } }, 3000);
    t.unref?.();
  };

  return {
    detectar: (forcar = false) => (detectar ? Promise.resolve(detectar(forcar)) : detectarPty({ projeto: raiz, exec, env, forcar })),
    /** As CLIs do projeto, com a procura dos comandos guardada por 30 s. */
    clis() {
      if (clis) return clis;
      if (!clisVal || agora() - clisEm > 30000) { clisVal = clisDoProjeto(raiz, exec); clisEm = agora(); }
      return clisVal;
    },
    sessaoDe: (id) => publica(sessoes.get(id)),
    /** Abre a sessão do item (ou devolve a que está viva) e um bilhete de uso único para o WebSocket. */
    async abrir({ id, cli, modo, agente, prompt, fluxo, cols, rows }) {
      const viva = sessoes.get(id);
      if (viva && !viva.saiu) return { sessao: publica(viva), bilhete: bilhete(viva), comando: viva.mostra, reanexou: true };
      if ([...sessoes.values()].filter((s) => !s.saiu).length >= MAX_SESSOES) throw Object.assign(new Error(`já há ${MAX_SESSOES} terminais abertos: encerre um`), { codigo: 409 });
      const pty = await this.detectar();
      if (!pty.disponivel || !pty.modulo) throw Object.assign(new Error("o terminal não está disponível"), { codigo: 409 });
      const c = this.clis().find((x) => x.id === cli);
      const cmd = comando({ cli, modo, agente, prompt, arquivo: c?.comando ?? null });
      const proc = pty.modulo.spawn(cmd.arquivo, cmd.args, { name: "xterm-256color", cols: entre(cols, 20, 400, 100), rows: entre(rows, 5, 200, 24), cwd: raiz,
        env: { ...env, TERM: "xterm-256color", COLORTERM: "truecolor", ...cmd.env } });
      if (viva) for (const ws of viva.clientes) ws.close(1000, "a sessão deu lugar a outra");
      const s = { id, sid: randomUUID(), proc, cli, modo: cmd.modo ?? modo ?? null, agente, fluxo, mostra: cmd.mostra, iniciada_em: new Date(agora()).toISOString(), buffer: [], tam: 0, clientes: new Set(), saiu: null };
      sessoes.set(id, s);
      proc.onData((d) => {
        const b = Buffer.isBuffer(d) ? d : Buffer.from(d, "utf8");
        s.buffer.push(b); s.tam += b.length;
        while (s.tam > MAX_BUFFER && s.buffer.length > 1) s.tam -= s.buffer.shift().length;
        paraTodos(s, b, true);
      });
      proc.onExit(({ exitCode, signal }) => {
        s.saiu = { codigo: exitCode ?? null, sinal: signal || null };
        paraTodos(s, JSON.stringify({ t: "saiu", ...s.saiu }), false);
        descartar(s);
      });
      return { sessao: publica(s), bilhete: bilhete(s), comando: s.mostra, reanexou: false };
    },
    /** Um bilhete para a sessão que o item já tem (a página recarregada volta ao mesmo terminal). */
    anexar(id) {
      const s = sessoes.get(id);
      if (!s) throw Object.assign(new Error("o item não tem terminal aberto"), { codigo: 404 });
      return { sessao: publica(s), bilhete: bilhete(s), comando: s.mostra, reanexou: true };
    },
    encerrar(id) {
      const s = sessoes.get(id);
      if (s) matar(s);
      return { sessao: publica(s) ?? null };
    },
    /** O Upgrade do WebSocket: só da própria máquina, com a Origem e o Host deste servidor e um bilhete válido. */
    upgrade(req, socket, head, porta) {
      const recusa = (codigo, texto) => { socket.write(`HTTP/1.1 ${codigo} ${texto}\r\nConnection: close\r\n\r\n`); socket.destroy(); };
      let url;
      try { url = new URL(req.url, "http://x"); } catch { return recusa(400, "Bad Request"); }
      if (url.pathname !== "/terminal/ws") return recusa(404, "Not Found");
      const hosts = [`127.0.0.1:${porta}`, `localhost:${porta}`, `[::1]:${porta}`], host = req.headers.host, origem = req.headers.origin;
      if (!LOCAIS.includes(req.socket.remoteAddress) || !hosts.includes(host) || !origem || origem !== `http://${host}`) return recusa(403, "Forbidden");
      const b = bilhetes.get(url.searchParams.get("b") ?? "");
      bilhetes.delete(url.searchParams.get("b") ?? "");
      const s = b && b.expira >= agora() ? sessoes.get(b.id) : null;
      if (!s || s.sid !== b.sid) return recusa(403, "Forbidden");
      wss.handleUpgrade(req, socket, head, (ws) => {
        s.clientes.add(ws);
        ws.send(JSON.stringify({ t: "inicio", ...publica(s) }));
        if (s.buffer.length) ws.send(Buffer.concat(s.buffer), { binary: true });
        if (s.saiu) ws.send(JSON.stringify({ t: "saiu", ...s.saiu }));
        ws.on("message", (dado, binario) => {
          if (binario || s.saiu) return;
          let m;
          try { m = JSON.parse(dado.toString("utf8")); } catch { return; }
          if (m?.t === "e" && typeof m.d === "string" && m.d.length <= MAX_ENTRADA) s.proc.write(m.d);
          else if (m?.t === "r") try { s.proc.resize(entre(m.cols, 20, 400, 100), entre(m.rows, 5, 200, 24)); } catch { /* o processo já saiu */ }
          else if (m?.t === "fim") matar(s);
        });
        ws.on("close", () => { s.clientes.delete(ws); descartar(s); });
        ws.on("error", () => { s.clientes.delete(ws); descartar(s); });
      });
    },
    /** Encerra tudo: os processos e os sockets (o `closeAllConnections` do http não fecha os que viraram WebSocket). */
    fechar() {
      for (const s of sessoes.values()) {
        if (!s.saiu) try { s.proc.kill(process.platform === "win32" ? undefined : "SIGHUP"); } catch { /* já saiu */ }
        s.clientes.clear();
      }
      for (const ws of wss.clients) ws.terminate();  // também os de uma sessão que já deu lugar a outra
      bilhetes.clear();
      wss.close();
    },
  };
}
