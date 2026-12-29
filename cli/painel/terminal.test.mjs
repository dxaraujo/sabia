// node --test   (nesta pasta)
// O terminal da página do item (terminal.mjs): os comandos por CLI e modo, a detecção do node-pty e, pelo servidor do
// quadro, as sessões e o WebSocket — com um PTY de mentira: nenhum teste abre o Kiro nem o opencode.
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import WebSocket from "ws";
import { abrirPainel as abrirQuadro } from "./painel.mjs";
import { COMANDOS, ESCOLHER_MODO, MODOS, MODO_PADRAO, clisDoProjeto, comandoDe, detectarPty } from "./terminal.mjs";

let raiz;
before(() => { raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-term-")); delete process.env.GITLAB_API_URL; delete process.env.GITLAB_API_TOKEN; });
after(() => fs.rmSync(raiz, { recursive: true, force: true }));

function escrever(base, arquivos) {
  for (const [f, conteudo] of Object.entries(arquivos)) {
    fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true });
    fs.writeFileSync(path.join(base, f), typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo));
  }
  return base;
}

test("comandos: a tabela por CLI e modo, em lista e sem shell; o que não é da tabela é recusado", () => {
  const c = (cli, modo) => comandoDe({ cli, modo, agente: "sa-desenvolvedor", prompt: "retoma a pab-ft-031" });
  assert.deepEqual(c("kiro", "tui").args, ["chat", "--tui", "--agent-engine", "v3", "--trust-workspace", "--agent", "sa-desenvolvedor", "retoma a pab-ft-031"]);
  assert.deepEqual(c("kiro", "simples").args, ["chat", "--agent-engine", "v3", "--trust-workspace", "--agent", "sa-desenvolvedor", "retoma a pab-ft-031"]);
  assert.deepEqual(c("opencode", "simples").args, ["mini", "--agent", "sa-desenvolvedor", "--prompt", "retoma a pab-ft-031"]);
  assert.deepEqual(c("opencode", "tui").args, ["--standalone", "--prompt", "retoma a pab-ft-031"]);
  assert.deepEqual(c("opencode", "tui").env, { OPENCODE_CONFIG_CONTENT: '{"default_agent":"sa-desenvolvedor"}' });
  assert.equal(c("kiro", "tui").arquivo, "kiro-cli");
  assert.equal(c("kiro", "tui").mostra, 'kiro-cli chat --tui --agent-engine v3 --trust-workspace --agent sa-desenvolvedor "retoma a pab-ft-031"');
  assert.equal(c("opencode", "tui").mostra, `OPENCODE_CONFIG_CONTENT='{"default_agent":"sa-desenvolvedor"}' opencode --standalone --prompt "retoma a pab-ft-031"`);
  assert.equal(comandoDe({ cli: "opencode", modo: "simples", agente: "sa-especificador", prompt: "triar a pab-ft-038", arquivo: "/Applications/OpenCode.app/Contents/Resources/opencode-cli" }).arquivo, "/Applications/OpenCode.app/Contents/Resources/opencode-cli");
  // sem modo, vale o padrão da CLI (TUI nas duas); nenhuma linha libera as permissões do agente: o Kiro só confia na pasta
  assert.equal(comandoDe({ cli: "kiro", agente: "sa-desenvolvedor", prompt: "pab-ft-031" }).modo, MODO_PADRAO.kiro);
  assert.deepEqual([MODO_PADRAO, ESCOLHER_MODO], [{ kiro: "tui", opencode: "tui" }, false]);
  for (const cli of Object.keys(COMANDOS)) for (const m of MODOS) assert.ok(!c(cli, m).args.some((a) => a !== "--trust-workspace" && /trust|auto/.test(a)), `${cli} ${m}`);
  for (const m of MODOS) assert.ok(c("kiro", m).args.includes("--trust-workspace"), m);
  assert.deepEqual(Object.keys(MODO_PADRAO).sort(), Object.keys(COMANDOS).sort());
  assert.equal(typeof ESCOLHER_MODO, "boolean");
  assert.throws(() => c("bash", "tui"), /CLI desconhecida/);
  assert.throws(() => c("kiro", "constructor"), /modo desconhecido/);
  assert.throws(() => comandoDe({ cli: "kiro", modo: "tui", agente: "sa-desenvolvedor; rm -rf /", prompt: "x" }), /agente inválido/);
  for (const ruim of ["pab-ft-031; rm -rf /", "$(id)", "`id`", "a\nb", "--trust-all-tools", ""]) if (!/^[\p{L}\p{N} !-]+$/u.test(ruim)) assert.throws(() => comandoDe({ cli: "kiro", modo: "tui", agente: "sa-desenvolvedor", prompt: ruim }), /prompt inválido/);
});

test("CLIs do projeto: os alvos do agentes.json, com o comando achado e os agentes gerados", () => {
  const proj = escrever(path.join(raiz, "clis"), { ".sabia/config/agentes.json": { alvos: ["kiro", "opencode", "outra"] }, ".kiro/agents/sa-desenvolvedor.json": "{}", ".opencode/agents/sa-especificador.md": "x" });
  const exec = (cmd) => ({ status: cmd === "kiro-cli" ? 0 : 1, stdout: "" });
  assert.deepEqual(clisDoProjeto(proj, exec), [
    { id: "kiro", nome: "Kiro", binario: "kiro-cli", comando: "kiro-cli", agentes: ["sa-desenvolvedor"] },
    { id: "opencode", nome: "opencode", binario: "opencode", comando: null, agentes: ["sa-especificador"] },
  ]);
  assert.deepEqual(clisDoProjeto(escrever(path.join(raiz, "clis2"), { "x.txt": "" }), exec).map((c) => c.id), ["kiro"]);  // sem agentes.json, o padrão
});

// um node-pty de mentira numa pasta: um pacote CommonJS com `spawn`
const PTY_BOM = "exports.spawn = () => { let d, e; setTimeout(() => { d && d('ok'); e && e({ exitCode: 0 }); }, 5); return { onData(f) { d = f; }, onExit(f) { e = f; }, kill() {} }; };";
const pacote = (dir, nome, corpo, extra = {}) => escrever(path.join(dir, nome), { "package.json": { name: nome, version: "9.9.9", main: "index.js" }, "index.js": corpo, ...extra });

test("node-pty: a procura em ordem, o primeiro que funciona vale, e o Sabiá não instala nada", async () => {
  const exec = () => ({ status: 1, stdout: "" });
  const a = path.join(raiz, "pty-a"), b = path.join(raiz, "pty-b");
  fs.mkdirSync(a, { recursive: true }); fs.mkdirSync(b, { recursive: true });
  const lugares = [[a, "projeto"], [b, "global"]];
  let r = await detectarPty({ projeto: a, exec, env: {}, lugares, forcar: true });
  assert.deepEqual([r.disponivel, r.motivo, r.de_onde], [false, "nao-encontrado", null]);
  // instalado com o quadro de pé: a falha vale 5 s; o "Verificar de novo" (forcar) confere na hora
  pacote(b, "@lydell/node-pty", PTY_BOM);
  assert.equal((await detectarPty({ projeto: a, exec, env: {}, lugares })).disponivel, false);
  r = await detectarPty({ projeto: a, exec, env: {}, lugares, forcar: true });
  assert.deepEqual([r.disponivel, r.pacote, r.origem, r.versao, r.de_onde], [true, "@lydell/node-pty", "global", "9.9.9", path.join(b, "@lydell/node-pty")]);
  assert.equal(typeof r.modulo.spawn, "function");
  assert.ok(!("modulo" in JSON.parse(JSON.stringify(r))));  // o módulo não vai para a página
  // o node-pty vem antes do @lydell/node-pty; o que não carrega ou não abre processo é pulado
  pacote(a, "node-pty", "throw new Error('binário de outra plataforma');");
  r = await detectarPty({ projeto: a, exec, env: {}, lugares, forcar: true });
  assert.deepEqual([r.disponivel, r.pacote], [true, "@lydell/node-pty"]);
  fs.rmSync(path.join(b, "@lydell"), { recursive: true });
  r = await detectarPty({ projeto: a, exec, env: {}, lugares, forcar: true });
  assert.deepEqual([r.disponivel, r.motivo, r.pacote], [false, "falhou-ao-carregar", "node-pty"]);
  assert.match(r.detalhe, /binário de outra plataforma/);
  pacote(b, "node-pty", "exports.spawn = () => { throw new Error('posix_spawnp failed.'); };");
  fs.rmSync(path.join(a, "node-pty"), { recursive: true });
  r = await detectarPty({ projeto: a, exec, env: {}, lugares, forcar: true });
  assert.deepEqual([r.disponivel, r.motivo, r.detalhe], [false, "spawn-falhou", "posix_spawnp failed."]);
  // cópia dentro de outro pacote não conta; a SABIA_NODE_PTY aponta para a pasta do pacote ou para uma node_modules
  const c = path.join(raiz, "pty-c");
  pacote(path.join(c, "outro", "node_modules"), "node-pty", PTY_BOM);
  assert.equal((await detectarPty({ projeto: c, exec, env: {}, lugares: [[c, "global"]], forcar: true })).motivo, "nao-encontrado");
  const d = pacote(path.join(raiz, "pty-d"), "node-pty", PTY_BOM);
  assert.equal((await detectarPty({ projeto: c, exec, env: {}, lugares: [[d, "SABIA_NODE_PTY"]], forcar: true })).de_onde, d);
  assert.equal((await detectarPty({ projeto: c, exec, env: {}, lugares: [[path.dirname(d), "SABIA_NODE_PTY"]], forcar: true })).de_onde, d);
});

test("node-pty: o spawn-helper sem o bit de execução ganha o chmod, e só ele", { skip: process.platform === "win32" }, async () => {
  const dir = path.join(raiz, "pty-h"), rel = `prebuilds/${process.platform}-${process.arch}/spawn-helper`;
  const p = pacote(dir, "node-pty", PTY_BOM, { [rel]: "#!/bin/sh\n", "prebuilds/outro": "x" });
  fs.chmodSync(path.join(p, rel), 0o644); fs.chmodSync(path.join(p, "prebuilds/outro"), 0o644);
  const r = await detectarPty({ projeto: dir, exec: () => ({ status: 1, stdout: "" }), env: {}, lugares: [[dir, "global"]], forcar: true });
  assert.equal(r.disponivel, true);
  assert.equal(fs.statSync(path.join(p, rel)).mode & 0o777, 0o755);
  assert.equal(fs.statSync(path.join(p, "prebuilds/outro")).mode & 0o777, 0o644);
  // o que deu certo fica guardado enquanto o pacote não muda: tirar o bit refaz a conta
  fs.chmodSync(path.join(p, rel), 0o644);
  await detectarPty({ projeto: dir, exec: () => ({ status: 1, stdout: "" }), env: {}, lugares: [[dir, "global"]] });
  assert.equal(fs.statSync(path.join(p, rel)).mode & 0o777, 0o755);
});

// ---------- pelo servidor do quadro ----------

const BACKLOG = "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
  + "| pab-ft-036 | Total no rodapé | fatia | elegivel | | P | | | bia | | | | 2026-11-20 | |\n"
  + "| pab-ft-038 | Exportar em PDF | fatia | nova | | | | | bia | | | | 2026-11-30 | |\n"
  + "| pab-ft-030 | Calcular | fatia | concluida | | M | caio | | bia | | | | 2026-10-28 | 2026-11-18 |\n";
const EQUIPE = { membros: [{ nome: "Bia Lima", usuario: "bia", especificador: true }, { nome: "Caio Reis", usuario: "caio", desenvolvedor: true }] };
const projeto = (nome) => escrever(path.join(raiz, nome), { ".sabia/planejamento/backlog.md": BACKLOG, ".sabia/planejamento/equipe.json": EQUIPE, ".sabia/config/agentes.json": { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], alvos: ["kiro", "opencode"] } });
const execDe = (email) => (cmd, args) => {
  if (cmd !== "git") return { status: 1, stdout: "" };
  const a = args.slice(2);
  if (a[0] === "config") return { status: 0, stdout: (a[1] === "user.email" ? email : "") + "\n" };
  if (a[0] === "rev-parse" && a[1] === "--abbrev-ref") return { status: 0, stdout: "develop\n" };
  if (a[0] === "status") return { status: 0, stdout: "" };
  return { status: 1, stdout: "" };
};
function ptyFalso() {
  const procs = [];
  const modulo = { spawn(arquivo, args, opts) {
    const p = { arquivo, args, opts, escritos: [], tam: null, morto: null, onData(f) { p.dados = f; }, onExit(f) { p.sai = f; }, write(d) { p.escritos.push(d); }, resize(c, r) { p.tam = [c, r]; },
      kill(s) { if (p.morto) return; p.morto = s ?? true; setTimeout(() => p.sai?.({ exitCode: 0, signal: 1 }), 5); } };
    procs.push(p); return p;
  } };
  return { procs, detectar: () => Object.defineProperty({ disponivel: true, motivo: null, pacote: "node-pty", versao: "0", de_onde: "/x", origem: "global" }, "modulo", { value: modulo }) };
}
const CLIS = [{ id: "kiro", nome: "Kiro", binario: "kiro-cli", comando: "kiro-cli", agentes: ["sa-especificador", "sa-desenvolvedor"] }, { id: "opencode", nome: "opencode", binario: "opencode", comando: "/x/opencode", agentes: ["sa-especificador", "sa-desenvolvedor"] }];
// cada quadro numa porta própria: o fetch guarda a conexão da porta, e um POST não é refeito numa conexão que o servidor anterior fechou
const portaLivre = () => new Promise((r) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
async function quadro(nome, { email = "caio@x", relogio } = {}) {
  const pty = ptyFalso(), proj = projeto(nome), porta = await portaLivre();
  escrever(proj, { ".sabia/local/perfil.json": { usuario: email.split("@")[0], equipes: ["pab"], ativa: "pab", autonomia: "IA supervisionada" } });
  const q = await abrirQuadro({ projeto: proj, exec: execDe(email), log: () => {}, porta, agora: new Date("2026-12-02T12:00:00Z"), terminal: { detectar: pty.detectar, clis: CLIS, ...(relogio ? { agora: relogio } : {}) } });
  const post = async (rota, corpo, cab = { "x-sabia-token": q.token, origin: q.url.slice(0, -1) }) => { const r = await fetch(q.url.slice(0, -1) + rota, { method: "POST", headers: { "content-type": "application/json", ...cab }, body: JSON.stringify(corpo) }); return [r.status, await r.json()]; };
  return { q, pty, proj, post, origem: q.url.slice(0, -1) };
}
const ligar = (q, bilhete, opcoes = {}) => new Promise((resolve) => {
  const ws = new WebSocket(`ws://127.0.0.1:${q.porta}/terminal/ws?b=${bilhete}`, { origin: `http://127.0.0.1:${q.porta}`, ...opcoes }), msgs = [];
  ws.on("message", (d, bin) => msgs.push(bin ? d : JSON.parse(d.toString())));
  ws.on("open", () => resolve({ ws, msgs, codigo: 101 }));
  ws.on("unexpected-response", (_, res) => resolve({ ws, msgs, codigo: res.statusCode }));
  ws.on("error", () => resolve({ ws, msgs, codigo: 0 }));
});
const ate = async (cond, ms = 2000) => { const t0 = Date.now(); while (!(await cond())) { if (Date.now() - t0 > ms) throw new Error("não aconteceu a tempo"); await new Promise((r) => setTimeout(r, 5)); } };

test("terminal: o comando sai do estado do item — o pedido só diz o caso, a CLI e o modo, e a conta de quem pode é refeita", async () => {
  const { q, pty, proj, post } = await quadro("t-abrir");
  try {
    // sem o token da página, nada; id fora do backlog e caso que não é do item, recusados
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro" }, {}))[0], 403);
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro" }, { "x-sabia-token": q.token, origin: "http://outro.exemplo" }))[0], 403);
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro" }, { "x-sabia-token": q.token }))[0], 403);  // sem Origem
    // DNS rebinding: a página de fora leria o token e mandaria a Origem igual ao Host, mas o Host não é o deste servidor
    const rebind = await new Promise((resolve) => { const r = http.request({ host: "127.0.0.1", port: q.porta, path: "/terminal/abrir", method: "POST", headers: { host: `outro.exemplo:${q.porta}`, origin: `http://outro.exemplo:${q.porta}`, "x-sabia-token": q.token, "content-type": "application/json" } }, (res) => { res.resume(); resolve(res.statusCode); }); r.end(JSON.stringify({ id: "pab-ft-036", caso: "puxar", cli: "kiro" })); });
    assert.equal(rebind, 403);
    assert.deepEqual(await post("/terminal/abrir", { id: "pab-ft-999", caso: "puxar", cli: "kiro" }), [404, { erro: "item não encontrado" }]);
    assert.deepEqual(await post("/terminal/abrir", { id: "../x", caso: "puxar", cli: "kiro" }), [404, { erro: "item não encontrado" }]);
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-036", caso: "triar", cli: "kiro" }))[0], 400);
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-030", caso: "terminal", cli: "kiro" }))[0], 400);  // item encerrado não tem passo
    for (const cli of ["bash", "constructor", undefined]) assert.deepEqual(await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli }), [400, { erro: "CLI indisponível para este passo" }], cli);
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro", modo: "root" }))[0], 400);
    assert.equal((await post("/terminal/outra", { id: "pab-ft-036" }))[0], 404);
    assert.equal(pty.procs.length, 0);
    // um campo de comando no pedido não vale nada: o que roda é o da tabela, para o passo do item; sem o seletor, o modo
    // pedido também não vale: abre no padrão da CLI
    const [st, r] = await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro", modo: "simples", cols: 9999, rows: 1, comando: "rm -rf /", prompt: "outra coisa", agente: "root" });
    assert.equal(st, 200);
    assert.equal(r.comando, 'kiro-cli chat --tui --agent-engine v3 --trust-workspace --agent sa-desenvolvedor "pegar a pab-ft-036"');
    assert.match(r.bilhete, /^[0-9a-f-]{36}$/);
    const p = pty.procs[0];
    assert.deepEqual([p.arquivo, p.args], ["kiro-cli", ["chat", "--tui", "--agent-engine", "v3", "--trust-workspace", "--agent", "sa-desenvolvedor", "pegar a pab-ft-036"]]);
    assert.deepEqual([p.opts.cwd, p.opts.cols, p.opts.rows, p.opts.env.TERM, p.opts.env.COLORTERM], [path.resolve(proj), 400, 5, "xterm-256color", "truecolor"]);
    // o item já tem sessão: abrir de novo devolve a mesma, sem outro processo; a página diz a sessão
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "opencode" }))[1].reanexou, true);
    assert.equal(pty.procs.length, 1);
    assert.equal((await (await fetch(q.url + "item/pab-ft-036/dados.json")).json()).terminal.sessao.ativa, true);
    // o opencode usa o comando achado na máquina e leva o agente pela configuração em linha
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-038", caso: "consultar", cli: "opencode", modo: "tui" }))[0], 200);
    assert.deepEqual([pty.procs[1].arquivo, pty.procs[1].args, pty.procs[1].opts.env.OPENCODE_CONFIG_CONTENT], ["/x/opencode", ["--standalone", "--prompt", "pab-ft-038"], '{"default_agent":"sa-desenvolvedor"}']);
    assert.deepEqual(await post("/terminal/abrir", { id: "pab-ft-030", anexar: true }), [404, { erro: "o item não tem terminal aberto" }]);
  } finally { q.fechar(); await q.fechou; }
});

test("terminal: quem não pode disparar o passo é recusado no servidor, não só no botão", async () => {
  const { q, pty, post } = await quadro("t-papel", { email: "bia@x" });  // a Bia é especificadora: não puxa para desenvolvimento
  try {
    const [st, r] = await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro" });
    assert.equal(st, 409);
    assert.match(r.erro, /não é desenvolvedor/);
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-038", caso: "triar", cli: "kiro" }))[0], 200);  // triar cabe a ela
    assert.deepEqual(pty.procs.map((p) => p.args.at(-1)), ["triar a pab-ft-038"]);
  } finally { q.fechar(); await q.fechou; }
});

test("terminal: o WebSocket só abre com a Origem e o Host do servidor e um bilhete válido, de uso único", async () => {
  let hora = Date.now();
  const { q, pty, post } = await quadro("t-ws", { relogio: () => hora });
  try {
    const bilhete = async () => (await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro" }))[1].bilhete;
    assert.equal((await ligar(q, await bilhete(), { origin: undefined })).codigo, 403);            // sem Origem
    assert.equal((await ligar(q, await bilhete(), { origin: "http://outro.exemplo" })).codigo, 403);  // Origem de fora
    assert.equal((await ligar(q, await bilhete(), { headers: { host: `outro.exemplo:${q.porta}` }, origin: `http://outro.exemplo:${q.porta}` })).codigo, 403);  // DNS rebinding
    assert.equal((await ligar(q, "inventado")).codigo, 403);
    const velho = await bilhete();
    hora += 31000;
    assert.equal((await ligar(q, velho)).codigo, 403);  // vencido em 30 s
    assert.notEqual((await new Promise((r) => { const w = new WebSocket(`ws://127.0.0.1:${q.porta}/outra`, { origin: `http://127.0.0.1:${q.porta}` }); w.on("unexpected-response", (_, res) => r(res.statusCode)); w.on("open", () => r(101)); w.on("error", () => r(0)); })), 101);
    // o bilhete bom abre, e só uma vez
    const b = await bilhete(), p = pty.procs[0];
    p.dados("antes de ligar\r\n");
    const c = await ligar(q, b);
    assert.equal(c.codigo, 101);
    assert.equal((await ligar(q, b)).codigo, 403);
    await ate(() => c.msgs.length >= 2);
    assert.deepEqual([c.msgs[0].t, c.msgs[0].ativa, c.msgs[0].cli, c.msgs[0].agente], ["inicio", true, "kiro", "sa-desenvolvedor"]);
    assert.equal(c.msgs[1].toString(), "antes de ligar\r\n");  // quem liga depois recebe o que já saiu
    p.dados("saída nova");
    await ate(() => c.msgs.length >= 3);
    assert.equal(c.msgs[2].toString(), "saída nova");
    // a entrada, o tamanho (dentro dos limites) e o que não é do protocolo
    c.ws.send(JSON.stringify({ t: "e", d: "ls\r" }));
    c.ws.send(JSON.stringify({ t: "r", cols: 100000, rows: -3 }));
    c.ws.send("isto não é JSON");
    c.ws.send(JSON.stringify({ t: "e", d: "x".repeat(70000) }));
    c.ws.send(JSON.stringify({ t: "outro", d: "nada" }));
    c.ws.send(Buffer.from("binário"), { binary: true });
    await ate(() => p.tam);
    assert.deepEqual([p.escritos, p.tam], [["ls\r"], [400, 5]]);
    // encerrar: o processo recebe o sinal, e a página fica sabendo
    c.ws.send(JSON.stringify({ t: "fim" }));
    await ate(() => c.msgs.some((m) => m.t === "saiu"));
    assert.ok(p.morto);
    assert.equal((await (await fetch(q.url + "item/pab-ft-036/dados.json")).json()).terminal.sessao.ativa, false);
    // a página sai do item: a sessão encerrada vai embora, e a volta ao item não reanexa a saída do agente que acabou
    c.ws.close();
    await ate(async () => !(await (await fetch(q.url + "item/pab-ft-036/dados.json")).json()).terminal.sessao);
    assert.deepEqual(await post("/terminal/abrir", { id: "pab-ft-036", anexar: true }), [404, { erro: "o item não tem terminal aberto" }]);
    // a sessão encerrada dá lugar a outra
    assert.equal((await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro" }))[1].reanexou, false);
    assert.equal(pty.procs.length, 2);
  } finally { q.fechar(); await q.fechou; }
});

test("terminal: fechar o quadro encerra os processos e desliga os sockets; no máximo quatro sessões", async () => {
  const { q, pty, post } = await quadro("t-fechar");
  const b = (await post("/terminal/abrir", { id: "pab-ft-036", caso: "puxar", cli: "kiro" }))[1].bilhete;
  const c = await ligar(q, b);
  let fechou = false;
  c.ws.on("close", () => { fechou = true; });
  assert.deepEqual(await post("/terminal/encerrar", { id: "x" }), [400, { erro: "id inválido" }]);
  q.fechar(); await q.fechou;
  await ate(() => fechou);
  assert.ok(pty.procs[0].morto);
  // o limite: a quinta sessão viva é recusada
  const { ligarTerminal } = await import("./terminal.mjs");
  const outro = ptyFalso(), t = ligarTerminal({ projeto: raiz, exec: () => ({ status: 1, stdout: "" }), detectar: outro.detectar, clis: CLIS });
  for (const n of [1, 2, 3, 4]) await t.abrir({ id: `pab-ft-00${n}`, cli: "kiro", modo: "tui", agente: "sa-desenvolvedor", prompt: `pab-ft-00${n}`, fluxo: "sa-status.item" });
  await assert.rejects(t.abrir({ id: "pab-ft-005", cli: "kiro", modo: "tui", agente: "sa-desenvolvedor", prompt: "pab-ft-005", fluxo: "sa-status.item" }), /já há 4 terminais/);
  t.encerrar("pab-ft-001");
  await ate(() => !t.sessaoDe("pab-ft-001"));  // encerrada e sem página que a mostre: sai da lista
  await t.abrir({ id: "pab-ft-005", cli: "kiro", modo: "tui", agente: "sa-desenvolvedor", prompt: "pab-ft-005", fluxo: "sa-status.item" });
  t.fechar();
});

test("terminal: pela rede a página só mostra — sem terminal, e o pedido de abrir é recusado", async (t) => {
  const ip = Object.values(os.networkInterfaces()).flat().find((i) => i && i.family === "IPv4" && !i.internal)?.address;
  if (!ip) return t.skip("a máquina não tem endereço de rede");
  const pty = ptyFalso(), proj = projeto("t-rede");
  const q = await abrirQuadro({ projeto: proj, exec: execDe("caio@x"), log: () => {}, rede: true, agora: new Date("2026-12-02T12:00:00Z"), terminal: { detectar: pty.detectar, clis: CLIS } });
  try {
    const url = `http://${ip}:${q.porta}`;
    const d = await (await fetch(`${url}/item/pab-ft-036/dados.json`)).json();
    assert.deepEqual([d.local, d.terminal.disponivel, d.terminal.motivo, d.passo.dispara.ok, d.passo.dispara.motivo, d.clis], [false, false, "rede", false, "rede", []]);
    const html = await (await fetch(`${url}/item/pab-ft-036`)).text();
    assert.match(html, /Pela rede, a página só mostra/);
    assert.ok(!html.includes("/vendor/xterm.js") && !html.includes('id="term"'));
    const r = await fetch(`${url}/terminal/abrir`, { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": q.token, origin: url }, body: JSON.stringify({ id: "pab-ft-036", caso: "puxar", cli: "kiro" }) });
    assert.equal(r.status, 403);
    assert.equal((await ligar({ porta: q.porta }, "x", { origin: `http://${ip}:${q.porta}`, headers: { host: `${ip}:${q.porta}` } })).codigo, 403);
    assert.equal(pty.procs.length, 0);
    // na própria máquina, o mesmo servidor segue com o terminal
    assert.equal((await (await fetch(`${q.url}item/pab-ft-036/dados.json`)).json()).terminal.disponivel, true);
  } finally { q.fechar(); await q.fechou; }
});

test("terminal: um PTY de verdade, quando a máquina tem o node-pty", async (t) => {
  const { spawnSync } = await import("node:child_process");
  const exec = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: "utf8", ...o });
  const pty = await detectarPty({ projeto: raiz, exec, env: process.env });
  if (!pty.disponivel) return t.skip(`sem node-pty nesta máquina (${pty.motivo})`);
  const { ligarTerminal } = await import("./terminal.mjs");
  const term = ligarTerminal({ projeto: raiz, exec, comando: () => ({ arquivo: process.execPath, args: ["-e", "console.log('ola do pty', process.stdout.columns)"], env: {}, mostra: "node", modo: "simples" }), clis: CLIS });
  try {
    await term.abrir({ id: "pab-ft-001", cli: "kiro", modo: "simples", agente: "sa-desenvolvedor", prompt: "pab-ft-001", fluxo: "sa-status.item", cols: 77, rows: 20 });
    assert.equal(term.sessaoDe("pab-ft-001").ativa, true);
    await ate(() => !term.sessaoDe("pab-ft-001"), 8000);  // o processo saiu e ninguém olhava: a sessão foi descartada
  } finally { term.fechar(); }
});
