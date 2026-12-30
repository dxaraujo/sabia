// node --test   (nesta pasta)
import { gravarInventario, hashes, lerInventario, resumoDe } from "./instalacao/copias.mjs";
import { completarColunas } from "./atualizacao/planejamento.mjs";
import { acertarExemplos } from "./atualizacao/projeto.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, test } from "node:test";
import { lerArgs } from "./comandos/argumentos.mjs";
import { atualizar } from "./comandos/atualizar.mjs";
import { Cancelado, ctx } from "./comandos/contexto.mjs";
import { desinstalar } from "./comandos/desinstalar.mjs";
import { OPENCODE_APP, comandoOpencode, detectarAlvos } from "./comandos/ferramentas.mjs";
import { separarRef } from "./comandos/fontes.mjs";
import { instalar } from "./comandos/instalar.mjs";
import { planoMcp } from "./comandos/mcps.mjs";
import { banner } from "./comandos/passaro.mjs";
import { casaGlob, lerTarefa, rota, rotaFluxo, rotaMapa } from "./comandos/rota.mjs";
import { baixarToolkit } from "./comandos/toolkits/guardados.mjs";
import { atualizarToolkits, instalarToolkits, listarToolkits, menuToolkits, removerToolkits } from "./comandos/toolkits/index.mjs";
import { comSustentacao } from "./comandos/toolkits/sabia-md.mjs";
import { validarToolkit } from "./comandos/toolkits/validar.mjs";
import { conferirVersao } from "./comandos/versao.mjs";
import { main } from "./sabia.mjs";
import { frameworkDoProjeto, lerInstalacao } from "./projeto/framework.mjs";
import { statusDoProjeto } from "./situacao/status.mjs";
import { abrirPainel as abrirQuadro } from "./painel/painel.mjs";
import { executar } from "./acoes/executar.mjs";
import { preparar } from "./acoes/catalogo.mjs";
import { trabalhoNaSprint } from "./projeto/backlog.mjs";
import { SEM_PERFIL } from "./projeto/perfil.mjs";
import { editarTabela } from "./projeto/tabela.mjs";
import { podeGravar, usuarioDaMaquina } from "./projeto/quem.mjs";

let raiz, home, chamadas, respostas, saida, escolhas, logs;

function escrever(base, arquivos) {
  for (const [f, conteudo] of Object.entries(arquivos)) {
    fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true });
    fs.writeFileSync(path.join(base, f), typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo));
  }
  return base;
}

function framework(nome, versao, skills = ["sabia", "sa-setup", "sa-desenvolver"], mcps = { elm: "mcp-elm@latest" }) {
  return escrever(path.join(raiz, nome), {
    "plugin.json": { name: "sabia", version: versao },
    "mcp.json": { mcpServers: Object.fromEntries(Object.entries(mcps).map(([n, pacote]) => [n, { type: "stdio", command: "uvx", args: [pacote], env: { UV_SYSTEM_CERTS: "true" } }])) },
    ...Object.fromEntries(skills.map((k) => [`skills/${k}/SKILL.md`, `${k} ${versao}`])),
  });
}

beforeEach(() => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-teste-"));
  home = path.join(raiz, "home");
  fs.mkdirSync(home);
  process.env.HOME = process.env.USERPROFILE = home;
  process.env.SABIA_INDICE_PADRAO = "";  // sem rede: o índice público entra só no teste dele
  chamadas = [];
  respostas = [];  // as respostas de escolher e confirmar, em ordem; sem resposta: o que vem marcado e o padrão
  saida = [];
  escolhas = [];
  logs = [];
  ctx.log = (x) => logs.push(String(x));
  ctx.interativo = true;
  ctx.escolher = async (p) => {
    escolhas.push(p);
    return respostas.length ? respostas.shift() : p.multi ? p.opcoes.filter((o) => o.marcado).map((o) => o.valor) : p.opcoes[0].valor;
  };
  ctx.conferirVersao = () => {};  // os frameworks de mentira têm versões próprias
  ctx.escolherUm = async (p) => { escolhas.push(p); return respostas.length ? respostas.shift() : p.opcoes.at(-1).valor; };
  ctx.perguntar = async (texto) => { saida.push(`? ${texto}`); return respostas.length ? respostas.shift() : ""; };
  ctx.confirmar = async (texto, padrao) => { saida.push(`? ${texto}`); return respostas.length ? respostas.shift() : padrao; };
  ctx.tela = { ...Object.fromEntries(["abrir", "fechar", "passo", "ok", "aviso", "cancelar"].map((k) => [k, (t) => saida.push(String(t))])),
    nota: (t, titulo) => saida.push(`[${titulo}]\n${t}`), marca: (simbolo, t) => saida.push(`${simbolo} ${t}`),
    esperar: (t, fn, fim) => { const r = fn(); saida.push(fim(r)); return r; } };
  ctx.exec = (cmd, args) => {
    chamadas.push([cmd, ...args].join(" "));
    return { status: 0, stdout: "", stderr: "" };
  };
});

afterEach(() => fs.rmSync(raiz, { recursive: true, force: true }));

// o projeto onde o Sabiá é instalado (as skills em .agents/skills/); skillGlobal é a pasta da instalação antiga
const P = () => path.join(raiz, "proj");
const projeto = (arquivos = {}) => { fs.mkdirSync(P(), { recursive: true }); return escrever(P(), arquivos); };
const skill = (nome) => path.join(P(), ".agents/skills", nome, "SKILL.md");
const skillGlobal = (nome) => path.join(home, ".config/opencode/skills", nome, "SKILL.md");
const lerJ = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const kiroMcp = () => lerJ(path.join(P(), ".kiro/settings/mcp.json")).mcpServers;
const ELM = { UV_SYSTEM_CERTS: "true" };

test("instala no projeto para o opencode e o Kiro: nada do framework no projeto, as skills em .agents/skills, os MCPs de cada ferramenta e o registro", async () => {
  const proj = projeto();
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode,kiro" });
  assert.equal(fs.readFileSync(skill("sa-setup"), "utf8"), "sa-setup 1.1.0");
  assert.ok(!fs.existsSync(path.join(proj, ".sabia/framework")));
  const inst = lerInstalacao(proj);
  assert.equal(inst.versao, "1.1.0");
  assert.deepEqual(inst.alvos, ["opencode", "kiro"]);
  assert.deepEqual(Object.keys(inst.skills), [".agents/skills/sa-desenvolver", ".agents/skills/sa-setup", ".agents/skills/sabia"]);
  assert.match(inst.skills[".agents/skills/sa-setup"], /^[0-9a-f]{64}$/);  // um hash por skill: o registro vai para o git
  assert.deepEqual(inst.mcp, { opencode: ["elm"], kiro: ["elm"] });
  assert.deepEqual(kiroMcp(), { elm: { command: "uvx", args: ["mcp-elm@latest"], env: ELM } });
  assert.deepEqual(lerJ(path.join(proj, "opencode.json")), { $schema: "https://opencode.ai/config.json",
    mcp: { servers: { elm: { type: "local", command: ["uvx", "mcp-elm@latest"], environment: ELM } } } });
  // nada na pasta do usuário: nem skill, nem power, nem MCP global
  assert.ok(!fs.existsSync(skillGlobal("sa-setup")) && !chamadas.some((c) => /^(opencode mcp|kiro-cli powers)/.test(c)));
  await assert.rejects(atualizar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "cursor" }), /ferramenta desconhecida: cursor \(use kiro, opencode\)/);
  assert.deepEqual(lerInstalacao(proj).alvos, ["opencode", "kiro"]);
});

test("MCPs: o que a pessoa acrescentou fica; a versão do framework entra; o JSONC com comentário só troca a versão, o resto vira aviso", async () => {
  const jsonc = '{\n  // meus MCPs\n  "mcp": {\n    "meu": { "type": "local", "command": ["x"] },\n'
    + '    "elm": { "type": "local", "command": ["uvx", "mcp-elm@4.0.1"], "environment": { "UV_SYSTEM_CERTS": "true", "ELM_USER": "eu" } }\n  }\n}\n';
  const proj = projeto({ "opencode.jsonc": jsonc,
    ".kiro/settings/mcp.json": { mcpServers: { elm: { command: "uvx", args: ["mcp-elm@4.0.1"], env: { ELM_USER: "eu" }, disabled: false }, meu: { command: "y" } } } });
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0", undefined, { elm: "mcp-elm@4.0.2" }), alvo: "kiro,opencode" });
  const resumo = saida.find((x) => x.startsWith("[Resumo]"));
  assert.match(resumo, /\nkiro +MCP elm: mcp-elm@4\.0\.1 → mcp-elm@4\.0\.2 · \.kiro\/settings\/mcp\.json\nopencode +MCP elm: mcp-elm@4\.0\.1 → mcp-elm@4\.0\.2 · opencode\.jsonc/);
  assert.deepEqual(kiroMcp(), { elm: { command: "uvx", args: ["mcp-elm@4.0.2"], env: { ELM_USER: "eu", ...ELM }, disabled: false }, meu: { command: "y" } });
  assert.equal(fs.readFileSync(path.join(proj, "opencode.jsonc"), "utf8"), jsonc.replace("mcp-elm@4.0.1", "mcp-elm@4.0.2"));
  // o MCP que já existia não é do Sabiá: não sai na desinstalação
  assert.deepEqual(lerInstalacao(proj).mcp, { kiro: [], opencode: [] });
  // um MCP novo no JSONC com comentário: o arquivo não muda, e o aviso diz o que acertar
  saida = [];
  await atualizar({ projeto: proj, fonte: framework("fw2", "1.2.0", undefined, { elm: "mcp-elm@4.0.2", gitlabpr: "mcp-gitlabpr@2.2.0" }) });
  assert.ok(saida.some((x) => /opencode\.jsonc tem comentários e o Sabiá não o reescreve — acerte à mão: MCP gitlabpr \(mcp-gitlabpr@2\.2\.0\)/.test(x)));
  assert.equal(fs.readFileSync(path.join(proj, "opencode.jsonc"), "utf8"), jsonc.replace("mcp-elm@4.0.1", "mcp-elm@4.0.2"));
  assert.deepEqual(kiroMcp().gitlabpr, { command: "uvx", args: ["mcp-gitlabpr@2.2.0"], env: ELM });
  assert.deepEqual(lerInstalacao(proj).mcp, { kiro: ["gitlabpr"], opencode: [] });
});

test("MCPs: o opencode.json da V1 passa ao formato da V2; o com comentários só avisa; desinstalar tira do arquivo ainda na V1", async () => {
  const local = (x, mais = {}) => ({ type: "local", command: [x], ...mais });
  const proj = projeto({ "opencode.json": { model: "a/b", mcp: { elm: { type: "local", command: ["uvx", "mcp-elm@4.0.1"], enabled: true },
    ligado: local("l", { enabled: true }), parado: local("p", { enabled: false, timeout: 9000 }), dobro: local("v1"), so: { enabled: false },
    web: { type: "remote", url: "https://x", oauth: { clientId: "c", scope: "s" } }, timeout: { startup: 5 }, servers: { dobro: local("v2"), misto: local("m", { enabled: false }) } } } });
  const fw = framework("fw", "1.1.0", undefined, { elm: "mcp-elm@4.0.2" });
  await instalar({ projeto: proj, fonte: fw, alvo: "opencode" });
  assert.match(saida.find((x) => x.startsWith("[Resumo]")), /\nopencode +no formato da V2 do opencode · opencode\.json\n +MCP elm: mcp-elm@4\.0\.1 → mcp-elm@4\.0\.2/);
  const oc = lerJ(path.join(proj, "opencode.json"));
  assert.equal(oc.model, "a/b");
  assert.deepEqual(oc.mcp, { so: { enabled: false }, timeout: { startup: 5 }, servers: {
    elm: { type: "local", command: ["uvx", "mcp-elm@4.0.2"], environment: ELM }, ligado: local("l"),
    parado: local("p", { timeout: { catalog: 9000, execution: 9000 }, disabled: true }), dobro: local("v2"),
    web: { type: "remote", url: "https://x", oauth: { client_id: "c", scope: "s" } }, misto: local("m", { disabled: true }) } });
  saida = [];
  await atualizar({ projeto: proj, fonte: fw });
  assert.ok(!saida.some((x) => /formato da V2/.test(x)));  // já convertido: nada a fazer
  // com comentários: não é reescrito, e a dica não vira mudança
  const jsonc = '{\n  // meus\n  "mcp": { "elm": { "type": "local", "command": ["uvx", "mcp-elm@4.0.2"], "environment": { "UV_SYSTEM_CERTS": "true" } } }\n}\n';
  fs.rmSync(path.join(proj, "opencode.json"));
  escrever(proj, { "opencode.jsonc": jsonc });
  const [m] = [planoMcp(proj, "opencode", { elm: { command: "uvx", args: ["mcp-elm@4.0.2"], env: ELM } })];
  assert.equal(m.texto, null);
  assert.equal(m.aviso, null);
  assert.match(m.dica, /opencode\.jsonc está no formato da V1 do opencode e tem comentários/);
  // desinstalar não converte: só tira o que é do Sabiá
  fs.rmSync(path.join(proj, "opencode.jsonc"));
  escrever(proj, { "opencode.json": { mcp: { elm: local("e"), meu: local("x", { enabled: true }) } } });
  const d = planoMcp(proj, "opencode", {}, { criados: ["elm"], tirarTudo: true });
  assert.deepEqual(JSON.parse(d.texto).mcp, { meu: local("x", { enabled: true }) });
});

test("MCPs: a lista que a pessoa escreveu numa linha continua numa linha; o diff mostra só o que o Sabiá mudou", async () => {
  const kiro = '{\n  "mcpServers": {\n    "sqlcl": {\n      "command": "sql",\n      "args": ["-mcp"]\n    }\n  }\n}\n';
  const proj = projeto({ ".kiro/settings/mcp.json": kiro });
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "kiro", sim: true });
  const texto = fs.readFileSync(path.join(proj, ".kiro/settings/mcp.json"), "utf8");
  assert.ok(texto.includes('"args": ["-mcp"]'), texto);
  assert.ok(texto.includes('"args": [\n        "mcp-elm@latest"\n      ]'), texto);  // o que o Sabiá acrescenta sai no formato padrão
});

test("atualizar leva a nova versão dos MCPs ao Kiro e ao opencode; a alterada à mão fica com ✎, salvo --forcar; sem mudança, já na última versão", async () => {
  const proj = projeto();
  await assert.rejects(atualizar({ projeto: proj }), /o Sabiá não está neste projeto — na raiz, use: npx sabia instalar/);
  await instalar({ projeto: proj, fonte: framework("fw1", "1.1.0", undefined, { elm: "mcp-elm@4.0.2", gitlabpr: "mcp-gitlabpr@2.1.0" }), alvo: "kiro,opencode" });
  fs.writeFileSync(skill("sa-desenvolver"), "mexi");
  saida = [];
  await atualizar({ projeto: proj, fonte: framework("fw2", "1.2.0", undefined, { elm: "mcp-elm@4.0.2", gitlabpr: "mcp-gitlabpr@2.2.0" }) });
  const resumo = saida.find((x) => x.startsWith("[Resumo]"));
  assert.match(resumo, /framework +1\.1\.0 → 1\.2\.0/);
  assert.match(resumo, /\n +✎ \.agents\/skills\/sa-desenvolver alterada à mão — mantida \(--forcar sobrescreve\)/);
  assert.match(resumo, /\nkiro +MCP gitlabpr: mcp-gitlabpr@2\.1\.0 → mcp-gitlabpr@2\.2\.0 · \.kiro\/settings\/mcp\.json\nopencode +MCP gitlabpr: mcp-gitlabpr@2\.1\.0 → mcp-gitlabpr@2\.2\.0 · opencode\.json/);
  assert.deepEqual(kiroMcp().gitlabpr.args, ["mcp-gitlabpr@2.2.0"]);
  assert.deepEqual(lerJ(path.join(proj, "opencode.json")).mcp.servers.gitlabpr.command, ["uvx", "mcp-gitlabpr@2.2.0"]);
  assert.equal(fs.readFileSync(skill("sa-setup"), "utf8"), "sa-setup 1.2.0");
  assert.equal(fs.readFileSync(skill("sa-desenvolver"), "utf8"), "mexi");
  assert.equal(lerInstalacao(proj).versao, "1.2.0");
  assert.ok(saida.includes("? Atualizar?"));

  respostas = [false];  // "não" no confirm: nada muda
  await assert.rejects(atualizar({ projeto: proj, fonte: framework("fw3", "1.3.0", ["sabia", "sa-setup"]) }), Cancelado);
  assert.equal(lerInstalacao(proj).versao, "1.2.0");
  // a skill que saiu do framework sai do projeto, menos a alterada à mão; o MCP que saiu, se o Sabiá o criou, também
  await atualizar({ projeto: proj, fonte: path.join(raiz, "fw3") });
  assert.equal(fs.readFileSync(skill("sa-desenvolver"), "utf8"), "mexi");
  assert.ok(".agents/skills/sa-desenvolver" in lerInstalacao(proj).skills);
  assert.deepEqual(Object.keys(kiroMcp()), ["elm"]);
  saida = [];
  await atualizar({ projeto: proj, fonte: framework("fw3b", "1.3.0", ["sabia", "sa-setup"]) });  // o mesmo conteúdo
  assert.ok(saida.some((x) => x.startsWith("já na última versão (1.3.0)")) && !saida.includes("? Atualizar?"));
  await atualizar({ projeto: proj, fonte: framework("fw4", "1.4.0", ["sabia", "sa-setup"]), forcar: true });
  assert.ok(!fs.existsSync(skill("sa-desenvolver")));
  assert.ok(!(".agents/skills/sa-desenvolver" in lerInstalacao(proj).skills));
});

test("skill de fluxo é compilada com os links do projeto: os passos gerados entram no registro e o passo editado à mão é detectado", async () => {
  const fw = framework("fw", "2.0.0");
  escrever(fw, {
    "skills/sa-desenvolver/SKILL.md": "---\nname: sa-desenvolver\nmetadata:\n  version: \"2.0.0\"\n---\n# sa-desenvolver\n",
    "fluxo/travas.json": { travas: {} },
    "fluxo/sa-desenvolver/codificar/codificar.md": '---\n{"fluxo": "codificar", "dono": "sa-x", "passos": [{"id": "tarefa"}]}\n---\n# Codificar\n',
    "fluxo/sa-desenvolver/codificar/passos/tarefa.md": '---\n{"resumo": "Uma tarefa."}\n---\n## Entrada\n\n## Faça\n\nCiclo.\n\n## Saída\n',
  });
  const proj = projeto();
  await instalar({ projeto: proj, fonte: fw, alvo: "opencode" });
  const dir = path.join(proj, ".agents/skills/sa-desenvolver");
  const md = fs.readFileSync(path.join(dir, "SKILL.md"), "utf8");
  assert.match(md, /## Fluxo codificar/);
  assert.match(md, /\]\(references\/codificar\/tarefa\.md\)/);  // padrão Agent Skills: relativo à raiz da skill
  const inst = lerInstalacao(proj);
  assert.equal(inst.skills[".agents/skills/sa-desenvolver"], resumoDe(hashes(dir)));
  assert.equal(inst.compilador, JSON.parse(fs.readFileSync(new URL("./package.json", import.meta.url), "utf8")).version);
  fs.appendFileSync(path.join(dir, "references/codificar/tarefa.md"), "editado\n");
  escrever(fw, { "fluxo/sa-desenvolver/codificar/passos/tarefa.md": '---\n{"resumo": "Uma tarefa."}\n---\n## Entrada\n\n## Faça\n\nCiclo novo.\n\n## Saída\n' });
  await atualizar({ projeto: proj });  // instalado de uma pasta: atualiza de lá; o passo editado à mão fica
  assert.match(fs.readFileSync(path.join(dir, "references/codificar/tarefa.md"), "utf8"), /editado/);
});

test("skill que já existe no projeto e não é do Sabiá é recusada; fora da raiz do repositório, também", async () => {
  const proj = projeto({ ".agents/skills/sa-setup/SKILL.md": "de outra pessoa" });
  await assert.rejects(instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode" }), /\.agents\/skills\/sa-setup já existe e não foi instalada pelo Sabiá \(use --forcar/);
  assert.equal(fs.readFileSync(skill("sa-setup"), "utf8"), "de outra pessoa");
  assert.ok(!lerInstalacao(proj));
  ctx.exec = (cmd, args) => ({ status: 0, stdout: cmd === "git" && args[0] === "rev-parse" ? raiz + "\n" : "", stderr: "" });
  await assert.rejects(instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode", forcar: true }), /rode na raiz do repositório/);
});

test("ferramentas: o Kiro e o opencode do projeto (.kiro/, .opencode/, opencode.json) ou da máquina", () => {
  ctx.exec = (cmd) => ({ status: 1, stdout: "", stderr: "", error: new Error(`${cmd}: ENOENT`) });
  const proj = projeto();
  assert.deepEqual(detectarAlvos(proj), []);
  escrever(proj, { ".kiro/steering/x.md": "x", "opencode.json": "{}" });
  assert.deepEqual(detectarAlvos(proj), ["kiro", "opencode"]);
  escrever(home, { ".kiro/powers/installed.json": { installedPowers: [] } });
  const vazio = path.join(raiz, "vazio");
  fs.mkdirSync(vazio);
  assert.deepEqual(detectarAlvos(vazio), ["kiro"]);  // a ~/.kiro da IDE
});

test("desinstalar: -a tira só os MCPs daquela ferramenta; sem -a, as skills, a cópia do framework, o registro e só os MCPs que o Sabiá criou", async () => {
  const proj = projeto({ "opencode.json": { mcp: { meu: { type: "local", command: ["x"] } } } });
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode,kiro" });
  escrever(proj, { ".agents/skills/minha/SKILL.md": "minha" });
  await desinstalar({ projeto: proj, alvo: "kiro", sim: true });
  assert.deepEqual(kiroMcp(), {});
  assert.deepEqual(lerInstalacao(proj).alvos, ["opencode"]);
  assert.ok(fs.existsSync(skill("sa-setup")));
  saida = [];
  await assert.rejects(desinstalar({ projeto: proj }), Cancelado);  // destrutivo: o padrão do confirm é N
  assert.ok(fs.existsSync(skill("sa-setup")));
  assert.match(saida.find((x) => x.startsWith("[Sai]")), /✗ 3 skills em \.agents\/skills\/\n✗ opencode: MCP elm\n✗ \.sabia\/instalacao\.json/);
  await desinstalar({ projeto: proj, sim: true });
  assert.ok(!fs.existsSync(skill("sa-setup")) && fs.existsSync(skill("minha")));
  assert.deepEqual(lerJ(path.join(proj, "opencode.json")).mcp, { servers: { meu: { type: "local", command: ["x"] } } });
  assert.ok(!lerInstalacao(proj));
  saida = [];
  await desinstalar({ projeto: proj, sim: true });
  assert.ok(saida.includes("nada a desinstalar: o Sabiá não está neste projeto"));
});

test("o Sabiá antigo na pasta do usuário: com -y só avisa; no terminal, o atualizar pergunta e tira", async () => {
  const oc = path.join(home, ".config/opencode/opencode.json");
  escrever(home, { ".config/opencode/skills/sa-setup/SKILL.md": "sa-setup 1.0.0", ".config/opencode/skills/sa-prd/SKILL.md": "mudada", ".config/opencode/opencode.json": { mcp: { servers: { elm: {}, meu: {} } } } });
  const hash = hashes(path.dirname(skillGlobal("sa-setup")));
  gravarInventario({ versao: 1, framework: { versao: "1.0.0" }, toolkits: {}, alvos: { kiro: { power: "sabia" },
    opencode: { copias: { "~/.config/opencode/skills/sa-setup": hash, "~/.config/opencode/skills/sa-prd": hash }, mcp: ["elm"] } } });
  const proj = projeto(), fonte = framework("fw", "1.1.0");
  await instalar({ projeto: proj, fonte, alvo: "opencode", sim: true });
  assert.ok(saida.some((x) => /Há um Sabiá antigo na pasta do usuário \(kiro, opencode\).*rode npx sabia atualizar no terminal, sem o -y/.test(x)), String(saida));
  assert.ok(fs.existsSync(skillGlobal("sa-setup")));
  const antes = [ctx.interativo, ctx.confirmar], perguntas = [];
  ctx.interativo = true; ctx.confirmar = async (t) => { perguntas.push(t); return true; };
  try { await atualizar({ projeto: proj, fonte }); } finally { [ctx.interativo, ctx.confirmar] = antes; }
  assert.match(perguntas.at(-1), /Tirar\? O projeto que ainda está no Sabiá 2 precisa dele/);
  assert.deepEqual([fs.existsSync(skillGlobal("sa-setup")), fs.existsSync(skillGlobal("sa-prd")), fs.existsSync(skill("sa-setup"))], [false, true, true]);
  assert.deepEqual(lerJ(oc).mcp.servers, { meu: {} });
  assert.ok(chamadas.includes("kiro-cli powers uninstall sabia"));
  // a skill mudada à mão fica, e com ela o registro
  assert.ok(saida.some((x) => /skill mudada à mão, fica: ~\/\.config\/opencode\/skills\/sa-prd/.test(x)));
  assert.deepEqual(Object.keys(lerInventario().alvos), ["opencode"]);
});

test("o framework do projeto é o que vem com o CLI da versão instalada, sem cópia no projeto; de outra versão, diz qual usar", () => {
  const versao = JSON.parse(fs.readFileSync(path.join(REPO, "plugin.json"), "utf8")).version;
  const proj = projeto({ ".sabia/instalacao.json": { versao, alvos: ["opencode"], skills: {}, mcp: {} } });
  const fw = frameworkDoProjeto(proj);
  assert.equal(fw, REPO);
  assert.ok(!fs.existsSync(path.join(proj, ".sabia/framework")));
  escrever(proj, { ".sabia/instalacao.json": { versao: "0.0.1", alvos: [], skills: {}, mcp: {} } });
  assert.throws(() => frameworkDoProjeto(proj), /formato do Sabiá 0\.0\.1, .* rode npx sabia atualizar/);
  escrever(proj, { ".sabia/instalacao.json": { versao: "99.0.0", alvos: [], skills: {}, mcp: {} } });
  assert.throws(() => frameworkDoProjeto(proj), /mais novo que este .* npx sabia@99\.0\.0/);
  assert.throws(() => frameworkDoProjeto(path.join(raiz, "nada")), /o Sabiá não está neste projeto .* npx sabia instalar/);
});

test("separa a ref sem confundir com git@host:", () => {
  assert.deepEqual(separarRef("batch-alfa@1.0.0"), ["batch-alfa", "1.0.0"]);
  assert.deepEqual(separarRef("git@gitlab.x:grupo/sub/tk.git@v2"), ["git@gitlab.x:grupo/sub/tk.git", "v2"]);
  assert.deepEqual(separarRef("git@gitlab.x:grupo/tk.git"), ["git@gitlab.x:grupo/tk.git", null]);
  assert.deepEqual(separarRef("https://github.com/a/b.git"), ["https://github.com/a/b.git", null]);
});

function toolkit(base, mudar = {}) {
  return escrever(base, {
    "skills/batch/SKILL.md": "batch",
    "agentes/job.md": "job",
    "toolkit.json": { nome: "batch-alfa", versao: "1.0.0", descricao: "toolkit fictício", autor: { nome: "Ana Exemplo", area: "Equipe Alfa" },
      "tipos-de-projeto": ["batch"],
      skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor"], passo: { passo: "sa-desenvolver.codificar.tarefa", para: "job" } }], ...mudar },
  });
}

/** Roda `fn` dentro de um projeto novo, com o gerador trocado por um que só registra a chamada. */
async function emProjeto(fn, cfg = {}, nome = "projeto") {
  const proj = escrever(path.join(raiz, nome), { ".sabia/config/agentes.json": { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], ...cfg } });
  const cwd = process.cwd(), gerar = ctx.gerarAgentes;
  ctx.gerarAgentes = (o) => { chamadas.push(JSON.stringify(o)); return { avisos: [], tabelaTipos: [] }; };
  process.chdir(proj);
  try { return await fn(proj); } finally { process.chdir(cwd); ctx.gerarAgentes = gerar; }
}
const cfgDe = (proj) => JSON.parse(fs.readFileSync(path.join(proj, ".sabia/config/agentes.json"), "utf8"));
const indiceDe = (entradas) => escrever(path.join(raiz, `indice-${Math.random().toString(36).slice(2)}`), { "index.json": { nome: "idx", toolkits: entradas } });

test("valida o toolkit: nome, caminhos presos à pasta e referências", () => {
  assert.deepEqual(validarToolkit(toolkit(path.join(raiz, "ok")), "batch-alfa"), []);
  const erros = (mudar, nome) => validarToolkit(toolkit(path.join(raiz, Math.random().toString(36).slice(2)), mudar), nome).join("\n");
  assert.match(erros({}, "outro"), /≠ outro/);
  assert.match(erros({ nome: "sa-batch" }), /nome inválido/);
  assert.match(erros({ skills: [{ caminho: "../fora/SKILL.md", papeis: ["desenvolvedor"] }] }), /fora da pasta/);
  assert.match(erros({ skills: [{ caminho: "skills/nao/SKILL.md", papeis: ["desenvolvedor"] }] }), /não existe/);
  assert.match(erros({ customiza: { toolkit: "batch-alfa" } }), /customiza/);
  assert.equal(erros({ customiza: { toolkit: "spring-alfa", versao: "1.0.0" } }), "");
  assert.match(erros({ autor: undefined }), /falta o campo autor/);
  assert.match(erros({ autor: { nome: "Ana" } }), /autor: precisa de nome e area/);
});

test("valida o toolkit: a skill com description acima de 1024 caracteres é recusada, com o caminho e a linha", () => {
  const pasta = toolkit(path.join(raiz, "longa"));
  fs.writeFileSync(path.join(pasta, "skills/batch/SKILL.md"), `---\nname: batch\ndescription: ${"x".repeat(1030)}\n---\n# Batch\n`);
  assert.deepEqual(validarToolkit(pasta), ["skill skills/batch/SKILL.md:3: description com 1030 caracteres: o limite é 1024 (o Kiro e o opencode pulam a skill)"]);
  fs.writeFileSync(path.join(pasta, "skills/batch/SKILL.md"), `---\nname: batch\ndescription: >\n  ${"x".repeat(1024)}\n---\n`);
  assert.deepEqual(validarToolkit(pasta), []);
});

test("sabia skills validar: confere as pastas de skills do projeto e sai com 1 quando alguma passa do limite", async () => {
  const proj = escrever(path.join(raiz, "proj-skills"), {
    ".agents/skills/boa/SKILL.md": "---\nname: boa\ndescription: curta\n---\n",
    ".opencode/skills/longa/SKILL.md": `---\nname: longa\ndescription: "${"y".repeat(1500)}"\n---\n`,
  });
  assert.equal(await main(["skills", "validar", "--projeto", proj]), 1);
  assert.match(logs.join("\n"), /✗ \.opencode\/skills\/longa\/SKILL\.md:3: description com 1500 caracteres/);
  logs.length = 0;
  assert.equal(await main(["skills", "validar", ".agents/skills", "--projeto", proj]), 0);
  assert.match(logs.join("\n"), /✓ toda description cabe em 1024 caracteres \(\.agents\/skills\)/);
  logs.length = 0;
  assert.equal(await main(["skills", "validar", "--json", "--projeto", proj]), 1);
  const j = JSON.parse(logs.join("\n"));
  assert.equal(j.limite, 1024);
  assert.deepEqual(j.erros.map((x) => [x.arquivo, x.caracteres]), [[".opencode/skills/longa/SKILL.md", 1500]]);
});

test("customização: cópia modificada da base, listada abaixo dela e recusada no projeto que já usa a base", async () => {
  const indice = escrever(path.join(raiz, "indice-c"), {
    "index.json": { nome: "idx", toolkits: [
      { nome: "batch-alfa-casa", versao: "1.1.0", fonte: { caminho: "./casa" } }, { nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./base" } }] },
  });
  toolkit(path.join(indice, "base"));
  toolkit(path.join(indice, "casa"), { nome: "batch-alfa-casa", versao: "1.1.0",
    customiza: { toolkit: "batch-alfa", versao: "1.0.0", mudancas: ["customizações feitas pela casa", "writers da casa"] } });
  // sem nada baixado, a relação vem da entrada do índice
  const ix = path.join(indice, "index.json"), m = JSON.parse(fs.readFileSync(ix, "utf8"));
  m.toolkits[0].customiza = { toolkit: "batch-alfa", versao: "1.0.0" };
  m.toolkits[0].autor = { nome: "Bia Exemplo", area: "Casa" };
  fs.writeFileSync(ix, JSON.stringify(m));
  assert.deepEqual(listarToolkits({ indice }).map((l) => [l[0], l[1], l[5]]), [["batch-alfa", "—", ""], ["↳ batch-alfa-casa", "Bia Exemplo (Casa)", "customiza batch-alfa 1.0.0"]]);
  await emProjeto(async () => {
    await instalarToolkits(["batch-alfa"], { indice, sim: true });
    await assert.rejects(instalarToolkits(["batch-alfa-casa"], { indice, sim: true }), /batch-alfa-casa e batch-alfa são versões do mesmo toolkit/);
  });
  await baixarToolkit("batch-alfa-casa", { indice });  // em outro projeto pode ser a casa: na máquina convivem
  const linhas = listarToolkits({ indice });
  assert.deepEqual(linhas.map((l) => l[0]), ["batch-alfa", "↳ batch-alfa-casa"]);
  assert.match(linhas[1][5], /^customiza batch-alfa 1\.0\.0: customizações feitas pela casa; …/);
  assert.equal(linhas[0][1], "Ana Exemplo (Equipe Alfa)");  // do toolkit baixado
});

test("toolkit no projeto: instalar baixa para o cache, copia para o projeto, liga e regenera; atualizar troca a versão sem desfazer escolhas; remover limpa", async () => {
  const dois = { skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor", "especificador"], passo: { passo: "sa-desenvolver.codificar.tarefa", para: "job" } }] };
  const fonte = toolkit(path.join(raiz, "fonte/batch-alfa"), dois);
  const indice = escrever(path.join(raiz, "indice"), { "index.json": { nome: "idx", toolkits: [{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "../fonte/batch-alfa".replace("../fonte/", "./") } }] } });
  fs.cpSync(fonte, path.join(indice, "batch-alfa"), { recursive: true });
  const v1 = path.join(home, ".sabia/toolkits/batch-alfa/1.0.0"), v2 = path.join(home, ".sabia/toolkits/batch-alfa/1.1.0");
  const id = (v, c = "skills/batch/SKILL.md") => `skill://.agents/${c}`;
  await emProjeto(async (proj) => {
    await instalarToolkits(["batch-alfa"], { indice, sim: true });
    assert.ok(fs.existsSync(path.join(v1, "toolkit.json")));
    assert.equal(JSON.parse(fs.readFileSync(path.join(v1, ".origem.json"), "utf8")).indice, indice);
    // a cópia no projeto, que vai para o git: o manifesto (e o que mais houver fora de skills/) e as skills em .agents/skills/
    const noProj = (f) => fs.existsSync(path.join(proj, f));
    assert.ok(noProj(".sabia/toolkits/batch-alfa/toolkit.json") && noProj(".sabia/toolkits/batch-alfa/.origem.json") && noProj(".sabia/toolkits/batch-alfa/agentes/job.md"));
    assert.ok(noProj(".agents/skills/batch/SKILL.md") && !noProj(".sabia/toolkits/batch-alfa/skills"));
    let c = cfgDe(proj);
    assert.equal(c.toolkits["batch-alfa"].pasta, ".sabia/toolkits/batch-alfa");
    assert.deepEqual(c.passos, [{ toolkit: "batch-alfa", skill: "skills/batch/SKILL.md" }]);
    assert.deepEqual(c.agentes["sa-desenvolvedor"].skills, [id("1.0.0")]);
    assert.match(chamadas.at(-1), /"gravar":true/);
    assert.deepEqual(listarToolkits({ indice }).map((l) => [l[0], l[2], l[3], l[4]]), [["batch-alfa", "1.0.0", "1.0.0", "1.0.0"]]);
    assert.deepEqual(lerInventario().toolkits["batch-alfa"].versoes["1.0.0"].projetos, [fs.realpathSync(proj)]);

    saida = [];
    await instalarToolkits(["batch-alfa"], { indice, sim: true });
    assert.ok(saida.includes("batch-alfa 1.0.0 já está neste projeto") && saida.includes("Nada a instalar."));
    saida = [];
    await atualizarToolkits([], { indice });
    assert.ok(saida.includes("batch-alfa já na última versão (1.0.0)") && !saida.some((x) => x.startsWith("?")));
    await assert.rejects(atualizarToolkits(["outro"], { indice }), /outro não está neste projeto — use: sabia toolkits instalar outro/);

    // a pessoa tirou a skill do especificador; a versão nova traz outra skill (do pesquisador: os dois) e não pode devolver a que saiu
    c.agentes["sa-especificador"].skills = [];
    fs.writeFileSync(path.join(proj, ".sabia/config/agentes.json"), JSON.stringify(c));
    toolkit(path.join(indice, "batch-alfa"), { versao: "1.1.0", skills: [...dois.skills, { caminho: "skills/nova/SKILL.md", papeis: ["pesquisador"] }] });
    escrever(path.join(indice, "batch-alfa"), { "skills/nova/SKILL.md": "nova" });
    fs.writeFileSync(path.join(indice, "index.json"), JSON.stringify({ nome: "idx", toolkits: [{ nome: "batch-alfa", versao: "1.1.0", fonte: { caminho: "./batch-alfa" } }] }));
    await atualizarToolkits([], { indice });  // uma tabela e um confirm (padrão S)
    assert.match(saida.find((x) => x.startsWith("[Atualizar]")), /batch-alfa {2}1\.0\.0 → 1\.1\.0/);
    c = cfgDe(proj);
    assert.equal(c.toolkits["batch-alfa"].versao, "1.1.0");
    assert.deepEqual(c.agentes["sa-desenvolvedor"].skills, [id("1.1.0"), id("1.1.0", "skills/nova/SKILL.md")]);
    assert.deepEqual(c.agentes["sa-especificador"].skills, [id("1.1.0", "skills/nova/SKILL.md")]);
    assert.ok(fs.existsSync(path.join(v2, "toolkit.json")) && !fs.existsSync(v1));  // ninguém mais usa a 1.0.0
    assert.ok(fs.existsSync(path.join(proj, ".agents/skills/nova/SKILL.md")));
    assert.equal(JSON.parse(fs.readFileSync(path.join(proj, ".sabia/toolkits/batch-alfa/toolkit.json"), "utf8")).versao, "1.1.0");

    await assert.rejects(removerToolkits(["batch-alfa"], { indice }), Cancelado);  // destrutivo: padrão N
    assert.ok(fs.existsSync(v2));
    respostas = [true];
    await removerToolkits(["batch-alfa"], {});
    c = cfgDe(proj);
    assert.deepEqual([c.toolkits, c.passos, c.agentes["sa-desenvolvedor"].skills], [{}, [], []]);
    assert.ok(!fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa")));
    assert.ok(!fs.existsSync(path.join(proj, ".sabia/toolkits/batch-alfa")) && !fs.existsSync(path.join(proj, ".agents/skills/batch")) && !fs.existsSync(path.join(proj, ".agents/skills/nova")));
    assert.deepEqual(lerInventario().toolkits, {});
  });
});

test("toolkits que trazem a mesma skill dividem a cópia em .agents/skills/; a skill do projeto nunca é sobrescrita", async () => {
  const indice = indiceDe([{ nome: "ecc-a", versao: "1.0.0", fonte: { caminho: "./a" } }, { nome: "ecc-b", versao: "1.0.0", fonte: { caminho: "./b" } },
    { nome: "ecc-c", versao: "1.0.0", fonte: { caminho: "./c" } }]);
  const comum = { caminho: "skills/comum/SKILL.md", papeis: ["desenvolvedor"] };
  for (const [n, p, so] of [["ecc-a", "a", "sa"], ["ecc-b", "b", "sb"], ["ecc-c", "c", "minha"]]) {
    toolkit(path.join(indice, p), { nome: n, skills: [comum, { caminho: `skills/${so}/SKILL.md`, papeis: ["especificador"] }] });
    escrever(path.join(indice, p), { "skills/comum/SKILL.md": "comum", [`skills/${so}/SKILL.md`]: so });
  }
  await emProjeto(async (proj) => {
    const tem = (s) => fs.existsSync(path.join(proj, ".agents/skills", s, "SKILL.md"));
    await instalarToolkits(["ecc-a", "ecc-b"], { indice, sim: true });
    assert.ok(tem("comum") && tem("sa") && tem("sb"));
    assert.deepEqual(cfgDe(proj).agentes["sa-desenvolvedor"].skills, ["skill://.agents/skills/comum/SKILL.md"]);
    await removerToolkits(["ecc-a"], { sim: true });
    assert.ok(tem("comum") && !tem("sa") && tem("sb"));  // a comum fica: o ecc-b ainda a traz
    assert.deepEqual(cfgDe(proj).agentes["sa-desenvolvedor"].skills, ["skill://.agents/skills/comum/SKILL.md"]);
    await removerToolkits(["ecc-b"], { sim: true });
    assert.ok(!tem("comum") && !tem("sb"));
    assert.deepEqual(cfgDe(proj).agentes["sa-desenvolvedor"].skills, []);
    // a skill que o projeto já tem, de toolkit nenhum: recusa antes de mexer em qualquer coisa
    escrever(proj, { ".agents/skills/minha/SKILL.md": "do projeto" });
    await assert.rejects(instalarToolkits(["ecc-c"], { indice, sim: true }), /\.agents\/skills\/minha já existe neste projeto e não é de toolkit/);
    assert.ok(!tem("comum") && fs.readFileSync(path.join(proj, ".agents/skills/minha/SKILL.md"), "utf8") === "do projeto");
  });
});

test("pasta_skills por-alvo: a cópia na pasta de cada ferramenta; trocada a pasta na setup, o instalar sem nome refaz a cópia", async () => {
  const indice = indiceDe([{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }]);
  toolkit(path.join(indice, "batch-alfa"));
  await emProjeto(async (proj) => {
    const tem = (p) => fs.existsSync(path.join(proj, p, "batch/SKILL.md"));
    await instalarToolkits(["batch-alfa"], { indice, sim: true });
    assert.ok(tem(".kiro/skills") && tem(".opencode/skills") && !tem(".agents/skills"));
    assert.deepEqual(cfgDe(proj).agentes["sa-desenvolvedor"].skills, ["skill://.kiro/skills/batch/SKILL.md"]);
    // a setup passou para .agents/skills
    const c = cfgDe(proj); delete c.pasta_skills;
    fs.writeFileSync(path.join(proj, ".sabia/config/agentes.json"), JSON.stringify(c));
    await instalarToolkits([], { indice, sim: true });
    assert.ok(!tem(".kiro/skills") && !tem(".opencode/skills") && tem(".agents/skills"));
    assert.deepEqual(cfgDe(proj).agentes["sa-desenvolvedor"].skills, ["skill://.agents/skills/batch/SKILL.md"]);
    await removerToolkits(["batch-alfa"], { sim: true });
    assert.ok(!tem(".agents/skills") && !fs.existsSync(path.join(proj, ".sabia/toolkits/batch-alfa")));
  }, { alvos: ["opencode", "kiro"], pasta_skills: "por-alvo" });
});

test("toolkit em dois projetos: cada um na sua versão, e a pasta só sai quando ninguém mais a usa", async () => {
  const indice = indiceDe([{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./v1" } }, { nome: "batch-alfa", versao: "2.0.0", fonte: { caminho: "./v2" } }]);
  toolkit(path.join(indice, "v1"));
  toolkit(path.join(indice, "v2"), { versao: "2.0.0" });
  const pasta = (v) => path.join(home, ".sabia/toolkits/batch-alfa", v, "toolkit.json");
  await emProjeto(async (a) => {
    await instalarToolkits(["batch-alfa@1.0.0"], { indice, sim: true });
    assert.equal(cfgDe(a).toolkits["batch-alfa"].versao, "1.0.0");
    await emProjeto(async (b) => {
      await instalarToolkits(["batch-alfa"], { indice, sim: true });  // sem versão: a maior do índice
      assert.equal(cfgDe(b).toolkits["batch-alfa"].versao, "2.0.0");
      assert.ok(fs.existsSync(pasta("1.0.0")) && fs.existsSync(pasta("2.0.0")));
      assert.deepEqual(listarToolkits({ indice }).map((l) => [l[0], l[2], l[3]]), [["batch-alfa", "2.0.0", "1.0.0, 2.0.0"]]);  // uma linha, a mais nova
      // versão fixada que difere troca neste projeto, e a do outro fica
      await instalarToolkits(["batch-alfa@1.0.0"], { indice, sim: true });
      assert.equal(cfgDe(b).toolkits["batch-alfa"].versao, "1.0.0");
      assert.ok(fs.existsSync(pasta("1.0.0")) && !fs.existsSync(pasta("2.0.0")));
      await removerToolkits(["batch-alfa"], { sim: true });
      assert.ok(fs.existsSync(pasta("1.0.0")));  // o projeto a ainda usa
    }, {}, "projeto-b");
    await removerToolkits(["batch-alfa"], { sim: true });
    assert.ok(!fs.existsSync(pasta("1.0.0")));
  });
});

test("toolkit: quem clona já tem tudo (a cópia vem com o git); o opencode lê .agents/skills/; fora de um projeto só baixa", async () => {
  const indice = indiceDe([{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }]);
  toolkit(path.join(indice, "batch-alfa"));
  await assert.rejects(atualizarToolkits([], { indice }), /rode na raiz do projeto/);
  await instalarToolkits(["batch-alfa"], { indice, sim: true });
  assert.ok(fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/toolkit.json")));
  assert.match(saida.at(-1), /na raiz do projeto: sabia toolkits instalar batch-alfa/);
  await emProjeto(async (proj) => {
    await instalarToolkits(["batch-alfa"], { indice, sim: true });
    const copia = path.join(proj, ".opencode/skills/batch/SKILL.md");
    assert.ok(!fs.existsSync(copia) && fs.existsSync(path.join(proj, ".agents/skills/batch/SKILL.md")));  // o opencode lê .agents/skills/ sozinho
    assert.ok(!fs.existsSync(skillGlobal("batch")));  // nada global: outro projeto pode estar em outra versão
    // o clone: a máquina não tem o toolkit no cache, e nada falta — a cópia está no projeto
    const c = cfgDe(proj);
    fs.rmSync(path.join(home, ".sabia/toolkits"), { recursive: true });
    const inv = lerInventario(); inv.toolkits = {}; gravarInventario(inv);
    saida = [];
    await instalarToolkits([], { indice, sim: true });
    assert.ok(saida.includes("Os toolkits deste projeto já estão nele (batch-alfa): vêm com o git."));
    assert.ok(!fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa")));
    assert.deepEqual(cfgDe(proj).toolkits, c.toolkits);
    await removerToolkits(["batch-alfa"], { sim: true });
    assert.ok(!fs.existsSync(path.join(proj, ".agents/skills/batch")));
  }, { alvos: ["opencode"] });
  // fora de um projeto, remover avisa quem ainda usa
  await baixarToolkit("batch-alfa", { indice });
  await emProjeto(async () => { await instalarToolkits(["batch-alfa"], { indice, sim: true }); });
  saida = [];
  await removerToolkits(["batch-alfa@1.0.0"], { sim: true });
  assert.ok(saida.some((x) => /batch-alfa 1\.0\.0 ainda é usado por:/.test(x)));
  assert.ok(!fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa")));
});

test("toolkit já registrado no inventário sem a lista de versões continua instalável", async () => {
  const indice = indiceDe([{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }]);
  toolkit(path.join(indice, "batch-alfa"));
  const inv = lerInventario(); inv.toolkits["batch-alfa"] = { versao: "0.9.0" }; gravarInventario(inv);
  assert.deepEqual(await baixarToolkit("batch-alfa", { indice }), { nome: "batch-alfa", versao: "1.0.0" });
  assert.ok(lerInventario().toolkits["batch-alfa"].versoes["1.0.0"]);
});

test("detecção do toolkit: basta um dos termos em `contem`", async () => {
  const indice = indiceDe([{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }]);
  toolkit(path.join(indice, "batch-alfa"), { deteccao: { arquivos: ["pom.xml"], contem: ["<java.version>", "spring-boot"] } });
  const aviso = "batch-alfa: a detecção do toolkit não casou com este projeto";
  await emProjeto(async (proj) => {
    escrever(proj, { "pom.xml": "<artifactId>spring-boot</artifactId>" });
    await instalarToolkits(["batch-alfa"], { indice, sim: true });
    assert.ok(!saida.includes(aviso));
  });
  await emProjeto(async (proj) => {
    escrever(proj, { "pom.xml": "<outra/>" });
    await instalarToolkits(["batch-alfa"], { indice, sim: true });
    assert.ok(saida.includes(aviso));
  }, {}, "projeto-d");
});

test("remover a última versão não apaga o que mais houver na pasta do toolkit", async () => {
  const indice = indiceDe([{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }]);
  toolkit(path.join(indice, "batch-alfa"));
  escrever(path.join(home, ".sabia/toolkits/batch-alfa"), { "outra/coisa.md": "fica" });
  await baixarToolkit("batch-alfa", { indice });
  await removerToolkits(["batch-alfa"], { sim: true });
  assert.ok(!fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0")));
  assert.equal(fs.readFileSync(path.join(home, ".sabia/toolkits/batch-alfa/outra/coisa.md"), "utf8"), "fica");
  assert.ok(!lerInventario().toolkits["batch-alfa"]);
});

test("toolkit sem acesso ao índice: usa a maior versão baixada e avisa; recusado continua recusado", async () => {
  const indice = indiceDe([{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }]);
  toolkit(path.join(indice, "batch-alfa"));
  await baixarToolkit("batch-alfa", { indice });
  await emProjeto(async (proj) => {
    await instalarToolkits(["batch-alfa"], { indice: path.join(raiz, "nao-existe"), sim: true });
    assert.ok(saida.some((x) => /sem acesso ao índice; usando a 1\.0\.0/.test(x)));
    assert.equal(cfgDe(proj).toolkits["batch-alfa"].versao, "1.0.0");
  });
});

test("o passo do toolkit pelo id: só em passo do Sabiá com gancho de desvio", () => {
  const fm = (d) => `---\n${JSON.stringify(d)}\n---\n`;
  const repo = escrever(path.join(raiz, "fw-gancho"), {
    "fluxo/sa-desenvolver/codificar/codificar.md": fm({ fluxo: "codificar", dono: "sa-desenvolvedor", passos: [{ id: "tarefa", desvio: true }, { id: "validar" }] }) + "# Codificar\n",
    "fluxo/sa-desenvolver/codificar/passos/tarefa.md": fm({ resumo: "t" }), "fluxo/sa-desenvolver/codificar/passos/validar.md": fm({ resumo: "v" }) });
  const comPasso = (passo) => ({ skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor"], passo: { passo, para: "job de batch" } }] });
  assert.deepEqual(validarToolkit(toolkit(path.join(raiz, "ok"), comPasso("sa-desenvolver.codificar.tarefa")), "batch-alfa", repo), []);
  assert.match(validarToolkit(toolkit(path.join(raiz, "a"), comPasso("sa-desenvolver.codificar.validar")), null, repo).join(), /não aceita desvio/);
  assert.match(validarToolkit(toolkit(path.join(raiz, "b"), comPasso("sa-desenvolver.codificar.nada")), null, repo).join(), /não existe/);
  assert.deepEqual(validarToolkit(toolkit(path.join(raiz, "c"), comPasso("sa-desenvolver.codificar.nada"))), []);  // sem framework: fica para a setup
  // passo sem o id (passo.papel) é recusado, com ou sem o framework
  const semId = { skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor"], passo: { papel: "desenvolvedor", para: "job de batch" } }] };
  for (const fw of [repo, null]) assert.match(validarToolkit(toolkit(path.join(raiz, `p-${!!fw}`), semId), null, fw).join(), /passo de skills\/batch\/SKILL\.md: use o id do passo \(passo\.passo\)/);
});

test("toolkit numa subpasta de um repositório git: #subpasta, @ref lida do commit e ref inexistente recusada", async () => {
  ctx.exec = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: "utf8", ...o });
  const mono = path.join(raiz, "mono");
  toolkit(path.join(mono, "batch-alfa"));
  const g = (...a) => assert.equal(spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: mono }).status, 0);
  g("init", "-q"); g("add", "."); g("commit", "-qm", "v1"); g("tag", "v1");
  fs.writeFileSync(path.join(mono, "batch-alfa/skills/batch/SKILL.md"), "árvore suja");  // fora do commit
  const origem = () => JSON.parse(fs.readFileSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/.origem.json"), "utf8"));
  const lido = () => fs.readFileSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/skills/batch/SKILL.md"), "utf8");
  await baixarToolkit(`${mono}@v1#batch-alfa`, {});
  assert.equal(lido(), "batch");
  assert.equal(origem().subpasta, "batch-alfa");
  assert.match(origem().sha, /^[0-9a-f]{40}$/);
  // o ignorado pelo .gitignore (node_modules, configuração local) não vem; o arquivo novo não ignorado vem
  fs.writeFileSync(path.join(mono, ".gitignore"), "node_modules/\n*.local.json\n");
  escrever(path.join(mono, "batch-alfa"), { "node_modules/x/index.js": "x", "config.local.json": "{}", "notas-novas.md": "novo" });
  await baixarToolkit(path.join(mono, "batch-alfa"), {});  // sem @ref: a árvore de trabalho, com o sha do HEAD
  assert.equal(lido(), "árvore suja");
  const v1 = path.join(home, ".sabia/toolkits/batch-alfa/1.0.0");
  assert.deepEqual([fs.existsSync(path.join(v1, "node_modules")), fs.existsSync(path.join(v1, "config.local.json")), fs.existsSync(path.join(v1, "notas-novas.md"))], [false, false, true]);
  assert.match(origem().sha, /^[0-9a-f]{40}$/);
  await assert.rejects(baixarToolkit(`${path.join(mono, "batch-alfa")}@nao-existe`, {}), /nao-existe/);
  // o mesmo conteúdo de outra fonte: nada é copiado, mas a origem passa a ser a nova
  const indice = escrever(path.join(raiz, "indice"), { "index.json": { nome: "idx", toolkits: [{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }] } });
  fs.cpSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0"), path.join(indice, "batch-alfa"), { recursive: true, filter: (f) => !f.endsWith(".origem.json") });
  await baixarToolkit("batch-alfa", { indice });
  assert.equal(origem().indice, indice);
});

test("receita: skills_de traz as skills listadas do repositório de origem, presas ao sha; nada além delas", async () => {
  ctx.exec = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: "utf8", ...o });
  const ecc = escrever(path.join(raiz, "ecc"), { "skills/spring/SKILL.md": "spring", "skills/spring/references/a.md": "a", "skills/outra/SKILL.md": "outra", "README.md": "x" });
  const g = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: ecc, encoding: "utf8" });
  g("init", "-q"); g("add", "."); g("commit", "-qm", "v2"); g("tag", "-a", "v2", "-m", "v2");
  const commit = g("rev-parse", "v2^{commit}").stdout.trim();
  const receita = (mudar = {}) => escrever(path.join(raiz, `receita-${Math.random().toString(36).slice(2)}`), {
    "toolkit.json": { nome: "ecc-spring", versao: "1.0.0", descricao: "receita", autor: { nome: "Ana Exemplo", area: "Equipe Alfa" }, "tipos-de-projeto": ["backend"],
      skills_de: { url: ecc, ref: "v2", sha: commit }, skills: [{ caminho: "skills/spring/SKILL.md", papeis: ["desenvolvedor"] }], ...mudar } });
  await baixarToolkit(receita(), {});
  const v = path.join(home, ".sabia/toolkits/ecc-spring/1.0.0");
  assert.equal(fs.readFileSync(path.join(v, "skills/spring/references/a.md"), "utf8"), "a");
  assert.deepEqual([fs.existsSync(path.join(v, "skills/outra")), fs.existsSync(path.join(v, "README.md"))], [false, false]);
  // o sha é o do commit: o do objeto da tag anotada, outro commit ou sem sha, recusado
  const tagObj = g("rev-parse", "v2").stdout.trim();
  await assert.rejects(baixarToolkit(receita({ skills_de: { url: ecc, ref: "v2", sha: tagObj } }), {}), /sha/);
  await assert.rejects(baixarToolkit(receita({ skills_de: { url: ecc, ref: "v2" } }), {}), /url, ref e o sha/);
  await assert.rejects(baixarToolkit(receita({ skills: [{ caminho: "../fora/SKILL.md", papeis: ["desenvolvedor"] }] }), {}), /fora da pasta/);
  await assert.rejects(baixarToolkit(receita({ skills: [{ caminho: "skills/nao/SKILL.md", papeis: ["desenvolvedor"] }] }), {}), /não tem skills\/nao\/SKILL\.md/);
  // no projeto: as skills da receita copiadas para .agents/skills/, com as references; quem clona não busca nada
  fs.rmSync(path.join(home, ".sabia/toolkits"), { recursive: true });
  const r = receita();
  await emProjeto(async (proj) => {
    await instalarToolkits([r], { sim: true });
    assert.equal(fs.readFileSync(path.join(proj, ".agents/skills/spring/references/a.md"), "utf8"), "a");
    assert.ok(!fs.existsSync(path.join(proj, ".agents/skills/outra")));
    fs.rmSync(path.join(home, ".sabia/toolkits"), { recursive: true });
    saida = [];
    await instalarToolkits([], { sim: true });
    assert.ok(saida.includes("Os toolkits deste projeto já estão nele (ecc-spring): vêm com o git."));
  });
});

test("receita com subpasta: as skills de um repositório com vários toolkits, com o agente e os arquivos dentro da skill", async () => {
  ctx.exec = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: "utf8", ...o });
  const conteudo = escrever(path.join(raiz, "conteudo"), {
    "batch/skills/batch/SKILL.md": "batch", "batch/skills/batch/agents/job.md": "job", "batch/skills/batch/references/fluxo.md": "fluxo",
    "outro/skills/batch/SKILL.md": "do outro toolkit" });
  const g = (...a) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: conteudo, encoding: "utf8" });
  g("init", "-q"); g("add", "."); g("commit", "-qm", "c"); g("tag", "batch-1.0.0");
  const sha = g("rev-parse", "HEAD").stdout.trim();
  const receita = escrever(path.join(raiz, "receita-sub"), {
    "toolkit.json": { nome: "batch-alfa", versao: "1.0.0", descricao: "receita", autor: { nome: "Ana Exemplo", area: "Equipe Alfa" }, "tipos-de-projeto": ["batch"],
      skills_de: { url: conteudo, ref: "batch-1.0.0", sha, subpasta: "batch" },
      skills: [{ caminho: "skills/batch/SKILL.md", papeis: ["desenvolvedor"] }] } });
  await baixarToolkit(receita, {});
  const v = path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/skills/batch");
  assert.deepEqual(["SKILL.md", "agents/job.md", "references/fluxo.md"].map((f) => fs.readFileSync(path.join(v, f), "utf8")), ["batch", "job", "fluxo"]);
  // subpasta fora do repositório é recusada
  const m = JSON.parse(fs.readFileSync(path.join(receita, "toolkit.json"), "utf8"));
  m.skills_de.subpasta = "../fora"; fs.writeFileSync(path.join(receita, "toolkit.json"), JSON.stringify(m));
  await assert.rejects(baixarToolkit(receita, {}), /fora da pasta/);
});

test("toolkit inválido é recusado e nada é gravado", async () => {
  const pasta = toolkit(path.join(raiz, "ruim"), { nome: "sa-ruim" });
  await assert.rejects(baixarToolkit(pasta, {}), /toolkit recusado/);
  assert.ok(!fs.existsSync(path.join(home, ".sabia/toolkits")));
});

test("a versão do CLI é a do framework (o instalar baixa a tag sabia-<versão do CLI>)", () => {
  const ler = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8")).version;
  assert.equal(ler("./package.json"), ler("../plugin.json"));
});

/** main com o stderr capturado. */
async function rodar(argv) {
  const erros = [], antes = console.error;
  console.error = (x) => erros.push(String(x));
  try { return { codigo: await main(argv), erro: erros.join("\n") }; } finally { console.error = antes; }
}

test("instalar: a multisseleção traz as ferramentas desmarcadas, o resumo antes do confirm, e só então o disco muda", async () => {
  const proj = projeto();
  respostas = [["opencode"], true];
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), semMcp: true });
  const alvos = escolhas.find((p) => p.mensagem === "Para quais ferramentas?");
  assert.deepEqual(alvos.opcoes.map((o) => [o.valor, o.marcado]), [["kiro", false], ["opencode", false]]);
  assert.equal(alvos.minimo, 1);
  assert.deepEqual(lerInstalacao(proj).alvos, ["opencode"]);
  const i = saida.findIndex((x) => x.startsWith("[Resumo]")), fim = saida.findIndex((x) => x.startsWith("Sabiá 1.1.0 no projeto: 3 skills"));
  assert.ok(i >= 0 && i < saida.indexOf("? Instalar?") && saida.indexOf("? Instalar?") < fim);
  assert.match(saida[i], /framework +— → 1\.1\.0 .*\nskills +3 skills em \.agents\/skills\/ \(3 novas\)\nopencode +MCPs não mexidos \(--sem-mcp\)/);
  assert.ok(!fs.existsSync(path.join(proj, "opencode.json")));
});

test("instalar: com uma ferramenta detectada ainda pergunta; Esc ou não no confirm: cancelado, nada gravado", async () => {
  const proj = projeto();
  ctx.exec = (cmd, args) => { chamadas.push([cmd, ...args].join(" ")); return { status: cmd === "kiro-cli" ? 1 : 0, stdout: "", stderr: "" }; };
  respostas = [["opencode"], false];
  assert.equal((await rodar(["instalar", "--projeto", proj, "--fonte", framework("fw", "1.1.0")])).codigo, 0);
  const alvos = escolhas.find((p) => p.mensagem === "Para quais ferramentas?");
  assert.ok(alvos && alvos.opcoes.find((o) => o.valor === "kiro").dica.includes("não achado"));
  assert.ok(saida.includes("cancelado — nada foi alterado"));
  assert.ok(!fs.existsSync(path.join(proj, ".sabia")) && !fs.existsSync(skill("sa-setup")));
  ctx.escolher = async () => { throw new Cancelado(); };  // Esc na multisseleção
  ctx.exec = () => ({ status: 0, stdout: "", stderr: "" });
  assert.equal((await rodar(["instalar", "--projeto", proj, "--fonte", path.join(raiz, "fw")])).codigo, 0);
  assert.ok(!fs.existsSync(path.join(proj, ".sabia")));
});

test("opencode desktop: sem o comando no PATH, usa o CLI que vem no app", async () => {
  const app = OPENCODE_APP;
  if (!fs.existsSync(app)) return;  // só na máquina com o app
  ctx.exec = (cmd, args) => { chamadas.push([cmd, ...args].join(" ")); return { status: cmd === "opencode" ? 1 : 0, stdout: "", stderr: "" }; };
  assert.equal(comandoOpencode(), app);
  assert.ok(detectarAlvos(projeto()).includes("opencode"));
});

test("sem terminal: sem -y, a pergunta necessária vira saída 1 com a flag; com -y, as detectadas e sem perguntas", async () => {
  ctx.interativo = false;
  const fw = framework("fw", "1.1.0"), proj = projeto();
  let r = await rodar(["instalar", "--projeto", proj, "--fonte", fw]);
  assert.equal(r.codigo, 1);
  // a dica repete as flags da pessoa; o erro vem antes de qualquer gravação
  assert.equal(r.erro, `sabia: preciso escolher as ferramentas e não há terminal — use: sabia instalar --projeto ${proj} --fonte ${fw} -a opencode -y`);
  r = await rodar(["instalar", "--projeto", proj, "--fonte", fw, "-a", "opencode", "--sem-mcp"]);
  assert.equal(r.codigo, 1);
  assert.equal(r.erro, `sabia: preciso confirmar e não há terminal — use: sabia instalar --projeto ${proj} --fonte ${fw} -a opencode --sem-mcp -y`);
  assert.ok(!fs.existsSync(path.join(proj, ".sabia")));
  assert.equal((await rodar(["instalar", "--projeto", proj, "--fonte", fw, "-y", "--sem-mcp"])).codigo, 0);
  assert.deepEqual(lerInstalacao(proj).alvos, ["kiro", "opencode"]);
  assert.ok(!escolhas.length && !saida.some((x) => x.startsWith("?")));
  // escolher o toolkit sem terminal: erro com o comando; nada instalado: só o aviso
  r = await rodar(["toolkits", "instalar"]);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /diga o toolkit — use: sabia toolkits instalar <nome> -y/);
  assert.equal((await rodar(["toolkits", "remover"])).codigo, 0);
  assert.ok(saida.includes("nenhum toolkit na máquina"));
});

test("instalar: a skill alterada à mão aparece com ✎ no resumo e fica; --forcar sobrescreve", async () => {
  const fw = framework("fw", "1.1.0"), proj = projeto();
  await instalar({ projeto: proj, fonte: fw, alvo: "opencode", semMcp: true });
  fs.writeFileSync(skill("sa-setup"), "mexi");
  saida = [];
  await atualizar({ projeto: proj, fonte: framework("fw2", "1.2.0", ["sabia", "sa-setup"]), semMcp: true });
  assert.match(saida.find((x) => x.startsWith("[Resumo]")), /\n +✎ \.agents\/skills\/sa-setup alterada à mão — mantida \(--forcar sobrescreve\)/);
  assert.equal(fs.readFileSync(skill("sa-setup"), "utf8"), "mexi");
  await atualizar({ projeto: proj, fonte: framework("fw3", "1.3.0", ["sabia", "sa-setup"]), semMcp: true, forcar: true });
  assert.equal(fs.readFileSync(skill("sa-setup"), "utf8"), "sa-setup 1.3.0");
});

test("toolkits: sem subcomando e sem terminal lista; apelidos ls, i, rm e toolkit; idempotente; --json; o baixar saiu", async () => {
  const indice = escrever(path.join(raiz, "indice"), {
    "index.json": { nome: "idx", toolkits: [{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" }, descricao: "jobs" }] },
  });
  toolkit(path.join(indice, "batch-alfa"));
  const baixado = path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/toolkit.json");
  ctx.interativo = false;  // sem terminal, o sabia toolkits é a lista; no terminal, o menu (teste próprio)
  assert.equal((await rodar(["toolkits", "--indice", indice])).codigo, 0);
  ctx.interativo = true;
  assert.match(logs.at(-1), /^TOOLKIT +AUTOR +MAIS RECENTE +NO PROJETO[\s\S]*\nbatch-alfa +— +1\.0\.0 +— +jobs$/);
  assert.equal((await rodar(["toolkit", "ls", "--indice", indice])).codigo, 0);
  assert.equal(logs.at(-1), logs.at(-2));
  // sem nome, fora de projeto: a multisseleção do índice sem os instalados
  respostas = [["batch-alfa"], true];
  assert.equal((await rodar(["toolkits", "i", "--indice", indice])).codigo, 0);
  assert.deepEqual(escolhas[0].opcoes.map((o) => [o.valor, o.dica]), [["batch-alfa", "1.0.0  jobs"]]);
  assert.ok(fs.existsSync(baixado));
  saida = [];
  assert.equal((await rodar(["toolkits", "instalar", "batch-alfa", "-y", "--indice", indice])).codigo, 0);
  assert.ok(saida.includes("batch-alfa 1.0.0 já está na máquina") && !saida.some((x) => x.startsWith("?")));
  assert.equal((await rodar(["toolkits", "listar", "--json", "--indice", indice])).codigo, 0);
  assert.deepEqual(JSON.parse(logs.at(-1)), [{ nome: "batch-alfa", autor: "Ana Exemplo (Equipe Alfa)", mais_recente: "1.0.0",
    projeto: null, descricao: "jobs", customiza: null, tipos_de_projeto: ["batch"], detectado: null }]);
  // no projeto, a detecção da entrada do índice diz se casa, sem baixar nada
  const idx2 = indiceDe([{ nome: "web-beta", versao: "2.0.0", descricao: "web", "tipos-de-projeto": ["frontend"], deteccao: { arquivos: ["package.json"], contem: ['"react"'] },
    fonte: { caminho: "./web-beta" } }, { nome: "batch-gama", versao: "1.0.0", deteccao: { arquivos: ["pom.xml"] }, fonte: { caminho: "./batch-gama" } }]);
  await emProjeto(async (proj) => {
    fs.writeFileSync(path.join(proj, "package.json"), '{"dependencies":{"react":"19"}}');
    assert.equal((await rodar(["toolkits", "listar", "--json", "--indice", idx2])).codigo, 0);
    assert.deepEqual(JSON.parse(logs.at(-1)).filter((x) => x.mais_recente).map((x) => [x.nome, x.tipos_de_projeto, x.detectado]), [["web-beta", ["frontend"], true], ["batch-gama", null, false]]);
  });
  // remover sem nome: a multisseleção dos instalados e o confirm (padrão N)
  respostas = [["batch-alfa"]];
  assert.equal((await rodar(["toolkits", "rm"])).codigo, 0);
  assert.ok(saida.includes("cancelado — nada foi alterado") && fs.existsSync(baixado));
  assert.equal((await rodar(["toolkits", "rm", "batch-alfa", "-y"])).codigo, 0);
  assert.ok(!fs.existsSync(baixado));
  saida = [];
  assert.equal((await rodar(["toolkits", "remover", "batch-alfa", "-y"])).codigo, 0);
  assert.ok(saida.includes("batch-alfa não está na máquina"));
  const r = await rodar(["toolkits", "baixar", "batch-alfa"]);
  assert.equal(r.codigo, 1);
  assert.equal(r.erro, 'sabia: comando desconhecido "toolkits baixar" — veja sabia -h');
});

test("sabia.md: a Sustentação volta às categorias fixas e guarda os exemplos da equipe", () => {
  const modelo = fs.readFileSync(new URL("../skills/sa-setup/assets/steering/sabia.md", import.meta.url), "utf8");
  // a tabela antiga: descrição editada, uma categoria a menos, uma inventada, um exemplo do modelo sem preencher e um texto depois
  const antigo = "# P\n\n## Sustentação\n\nTexto velho.\n\n| Categoria | Descrição | Exemplo |\n|---|---|---|\n| `AT` | só chamado | segunda via \\| boleto |\n| `BD` | banco | <…> |\n| `XX` | outra | y |\n| `EX` | apoio | — |\n\nNota da equipe.\n\n## ELM\n\nx\n";
  // o nome antigo da coluna é a atualização que troca
  const p = projeto({ ".sabia/sabia.md": antigo });
  assert.deepEqual([acertarExemplos(p), acertarExemplos(p)], [true, false]);
  const novo = comSustentacao(fs.readFileSync(path.join(p, ".sabia/sabia.md"), "utf8"), modelo);
  assert.match(novo, /^\| Categoria \| Descrição \| Exemplos do projeto \|$/m);
  assert.deepEqual([...novo.matchAll(/^\| `(\w\w)` \|/gm)].map((m) => m[1]), ["AT", "IM", "BD", "IN", "OP", "EX"]);
  assert.match(novo, /^\| `AT` \| atendimento: .* \| segunda via \\\| boleto \|$/m);
  assert.match(novo, /^\| `BD` \| banco de dados: .* \| — \|$/m);
  assert.ok(!/só chamado|Texto velho|`XX`|\| --- \|/.test(novo));
  assert.match(novo, /\n\nNota da equipe\.\n\n## ELM\n\nx\n$/);
  assert.equal(comSustentacao(novo, modelo), novo);  // de novo, nada muda
  assert.equal(comSustentacao("# P\n\n## ELM\n", modelo), "# P\n\n## ELM\n");  // sem a seção, fica como está
  assert.match(comSustentacao("## Sustentação\n\n| Categoria | Exemplos do projeto |\n|---|---|\n| `OP` | reprocessar |", modelo), /\| `OP` \| operação: .* \| reprocessar \|\n/);  // a última seção
});

test("toolkits no projeto: instalar liga pelo manifesto, escreve o sabia.md e volta atrás se o gerador recusa", async () => {
  const indice = indiceDe([{ nome: "alfa", versao: "1.2.0", fonte: { caminho: "./alfa" } }]);
  toolkit(path.join(indice, "alfa"), { nome: "alfa", versao: "1.2.0", skills: [
    { caminho: "skills/job/SKILL.md", papeis: ["desenvolvedor", "revisor"], passo: { passo: "sa-desenvolver.codificar.tarefa", para: "criar job" } },
    { caminho: "skills/teste/SKILL.md", papeis: ["verificador"] }] });
  escrever(path.join(indice, "alfa"), { "skills/job/SKILL.md": "job", "skills/teste/SKILL.md": "teste" });
  await emProjeto(async (proj) => {
    escrever(proj, { ".sabia/sabia.md": "## Equipes\n\nIntro.\n\nSegundo parágrafo.\n\n| velha |\n\n## Desvios de toolkit\n\nIntro.\n\nNenhum.\n\n## Tipos com skill de toolkit\n\nIntro.\n\nNenhum.\n\n## Regras aprendidas\n\n- r\n" });
    ctx.gerarAgentes = () => ({ avisos: ["olhe isto"], tabelaTipos: ["| Tipo |", "|---|", "| `REG` |"] });
    await instalarToolkits(["alfa"], { indice, sim: true });
    const c = cfgDe(proj);
    assert.equal(c.toolkits.alfa.pasta, ".sabia/toolkits/alfa");
    // o projeto guarda a fonte do toolkit, não o endereço do índice
    assert.equal(c.toolkits.alfa.fonte.indice, true);
    assert.equal(c.toolkits.alfa.fonte.url, path.join(indice, "alfa"));
    assert.ok(!JSON.stringify(c.toolkits).includes(`"${indice}"`));
    // desenvolvedor, revisor e verificador vão ao sa-desenvolvedor
    assert.deepEqual(c.passos, [{ toolkit: "alfa", skill: "skills/job/SKILL.md" }]);
    assert.deepEqual(c.agentes["sa-desenvolvedor"].skills, ["skill://.agents/skills/job/SKILL.md", "skill://.agents/skills/teste/SKILL.md"]);
    assert.deepEqual(Object.keys(c.agentes), ["sa-desenvolvedor"]);
    const md = fs.readFileSync(path.join(proj, ".sabia/sabia.md"), "utf8");
    // a tabela Desvios de toolkit sem a coluna Agente, e nunca "undefined" numa célula
    assert.match(md, /Intro\.\n\n\| Passo \| Toolkit \| Para \| Skill \|\n\|---\|---\|---\|---\|\n\| `sa-desenvolver\.codificar\.tarefa` \| `alfa` 1\.2\.0 \| criar job \| `job` \|\n\n## Tipos/);
    assert.ok(!md.includes("undefined"));
    // a introdução de dois parágrafos fica inteira: só a tabela é trocada
    assert.match(md, /^## Equipes\n\nIntro\.\n\nSegundo parágrafo\.\n\n\| Sigla [^]*\| `pab` \| PAB \| `\.sabia\/planejamento` \| `main` \| `pab-ft-nnn` \|\n\n## Desvios/);
    assert.match(md, /\| `REG` \|\n\n## Regras aprendidas\n\n- r/);
    assert.ok(saida.includes("olhe isto"));
    const antes = fs.readFileSync(path.join(proj, ".sabia/config/agentes.json"), "utf8");
    ctx.gerarAgentes = () => { throw new Error("recusado"); };
    await assert.rejects(removerToolkits(["alfa"], { sim: true }), /restaurado:\nrecusado/);
    assert.equal(fs.readFileSync(path.join(proj, ".sabia/config/agentes.json"), "utf8"), antes);
    await assert.rejects(instalarToolkits(["beta"], { indice, sim: true }), /beta não está nos índices/);
    // o gerador recusa a instalação: a cópia no projeto também volta (aqui, a do alfa, que já estava)
    fs.writeFileSync(path.join(proj, ".agents/skills/job/SKILL.md"), "editada");
    const c0 = cfgDe(proj); delete c0.toolkits.alfa.versao; c0.toolkits.alfa.versao = "1.0.0";
    fs.writeFileSync(path.join(proj, ".sabia/config/agentes.json"), JSON.stringify(c0));
    await assert.rejects(instalarToolkits(["alfa@1.2.0"], { indice, sim: true }), /restaurado:\nrecusado/);
    assert.equal(fs.readFileSync(path.join(proj, ".agents/skills/job/SKILL.md"), "utf8"), "editada");
    fs.writeFileSync(path.join(proj, ".sabia/config/agentes.json"), antes);
    // removido o toolkit, as skills dele saem; o agente do próprio projeto fica
    escrever(proj, { ".kiro/agents/meu.json": "{}" });
    ctx.gerarAgentes = () => ({ avisos: [], tabelaTipos: [] });
    await removerToolkits(["alfa"], { sim: true });
    assert.ok(!cfgDe(proj).toolkits.alfa && !fs.existsSync(path.join(proj, ".agents/skills/job")));
    assert.ok(fs.existsSync(path.join(proj, ".kiro/agents/meu.json")));
  });
});

test("status: JSON estável com sprint, sem responsável, não iniciados, em andamento e MRs pelo GitLab", async () => {
  const proj = escrever(path.join(raiz, "st"), {
    ".sabia/planejamento/backlog.md": "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n"
      + "| pab-ft-001 | Um | fatia | elegivel |  | P |  |  | a |  |  |  |  |\n| pab-ft-002 | Dois | fatia | em-andamento |  | M | ana |  | a |  |  |  |  |\n| pab-ft-003 | Três | fatia | concluida |  | M | ana |  | a |  |  |  | 2026-11-02 |\n| pab-ft-004 | Quatro | fatia | em-andamento |  | M | bia |  | a |  |  |  |  |\n",
    ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", escopo: "aberto" }),
    ".sabia/planejamento/sprints/2026/sprint-02.md": "# 2026/Sprint 02 · 2026-11-01 → 2026-11-13\n\n**Meta:** Entregar\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | desenvolvimento | — | — | | |\n| pab-ft-002 | desenvolvimento | ana | — | 2026-11-01 | |\n| pab-ft-003 | desenvolvimento | — | — | | |\n| pab-ft-004 | desenvolvimento | bia | — | | |\n",
    ".sabia/planejamento/sprints/2026/sprint-01.md": "# 2026/Sprint 01 · 2026-10-01 → 2026-10-13\n",
    // o status.json das branches: o da pab-ft-002 tem Fase — (fica em em-andamento); o da pab-ft-004, pr-aberto (em-revisao, GitLab ou não)
    ".sabia/local/wt/pab-ft-002/.sabia/planejamento/fatias/pab-ft-002-duas/status.json": JSON.stringify({ id: "pab-ft-002", titulo: "Status" }),
    ".sabia/local/wt/pab-ft-004/.sabia/planejamento/fatias/pab-ft-004-quatro/status.json": JSON.stringify({ id: "pab-ft-004", titulo: "Status", fase: "pr-aberto", mr: { iid: 99, url: "https://gl.exemplo/time/app/-/merge_requests/99" } }),
  });
  const agora = new Date("2026-11-09T12:00:00Z");
  delete process.env.GITLAB_API_URL;
  let r = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora });
  assert.equal(r.versao, 4);
  assert.equal(r.projeto, "st");
  assert.match(r.sabia, /^\d+\.\d+\.\d+/);  // a versão do Sabiá que gerou
  assert.deepEqual(r.sprint, { chave: "2026/Sprint 02", inicio: "2026-11-01", fim: "2026-11-13", meta: "Entregar", reserva: null, aberta: true });
  assert.deepEqual(r.por_status, { elegivel: 1, "em-andamento": 2, concluida: 1 });
  assert.deepEqual(r.sem_responsavel, [{ id: "pab-ft-001", titulo: "Um", trabalho: "desenvolvimento", status: "elegivel" }]);
  assert.deepEqual(r.nao_iniciados, [{ id: "pab-ft-001", titulo: "Um", status: "elegivel" }]);
  assert.deepEqual(r.em_andamento, [
    { id: "pab-ft-002", titulo: "Dois", responsavel: "ana", iniciada_em: "2026-11-01", idade_dias: 8 },
    { id: "pab-ft-004", titulo: "Quatro", responsavel: "bia", iniciada_em: null, idade_dias: null }]);
  assert.deepEqual(r.mrs_aguardando, { disponivel: false, motivo: "defina GITLAB_API_URL e GITLAB_API_TOKEN", itens: [] });
  // o quadro: as colunas padrão do framework (os status do backlog e, no lugar do em-andamento, as fases) e um card
  // por item do backlog, na coluna dele; a pr-aberto da pab-ft-004 vem do status.json (o GitLab não está disponível)
  assert.deepEqual(r.quadro.config, { arquivo: ".sabia/config/kanban.json", do_projeto: false, erro: null });
  assert.equal(r.quadro.grupo, "Em andamento");
  assert.deepEqual([r.quadro.grupo_epico, r.quadro.cores, r.quadro.cores_padrao, r.quadro.situacoes], ["Épico", {}, { epico: "azul", especificacao: "azul", "em-andamento": "azul" }, { nova: "Nova", aceita: "Aceita", elegivel: "Elegível" }]);
  // o Product Backlog (fora da sprint) e, na sprint, a raia de cada situação: a de `nova` chama-se Sprint Backlog
  assert.deepEqual(r.quadro.colunas.map((c) => c.id), ["backlog", "nova", "a-moldar", "em-especificacao", "fatiado", "aceita", "especificando", "elegivel",
    "iniciada", "implementando", "revisando", "verificando", "pr-aberto", "retrabalho", "encerramento", "concluida", "impedida", "cancelada"]);
  assert.deepEqual(r.quadro.colunas.slice(0, 2).map((c) => c.nome), ["Product Backlog", "Sprint Backlog"]);
  assert.deepEqual(r.quadro.colunas.filter((c) => c.grupo === "epico").map((c) => c.nome), ["A moldar", "Em especificação", "Fatiado"]);
  assert.deepEqual(r.quadro.colunas.filter((c) => c.grupo === "andamento").map((c) => c.nome), ["Iniciada", "Em desenvolvimento", "Revisão do agente", "Verificação do agente", "Aguardando aprovação do MR", "Retrabalho", "Aguardando encerramento"]);
  assert.equal(r.quadro.itens.length, 4);
  const c2 = r.quadro.itens.find((c) => c.id === "pab-ft-002");
  assert.equal(c2.status, "em-andamento");
  assert.equal(c2.coluna, "iniciada");  // Fase — no status.json
  assert.equal(c2.responsavel, "ana");
  assert.equal(c2.fase, null);
  assert.equal(c2.na_sprint, true);
  // as sprints, da aberta para a primeira, com as linhas de cada uma; os nomes vêm do equipe.json (aqui, sem ele)
  assert.deepEqual(r.quadro.sprints.map((x) => x.chave), ["2026/Sprint 02", "2026/Sprint 01"]);
  // cada linha é uma tarefa, com o início e o fim dela; a idade do item parte do início do trabalho principal
  assert.deepEqual(r.quadro.sprints[0].itens[1], { id: "pab-ft-002", trabalho: "desenvolvimento", responsavel: "ana", tarefas: null, iniciada_em: "2026-11-01", concluida_em: null, lead_time_dias: null });
  assert.equal(c2.iniciada_em, "2026-11-01");
  assert.equal(c2.idade_dias, 8);
  assert.deepEqual(r.quadro.pessoas, {});
  const c4 = r.quadro.itens.find((c) => c.id === "pab-ft-004");
  assert.equal(c4.coluna, "pr-aberto");  // Fase pr-aberto no status.json
  assert.deepEqual(c4.mr, { iid: 99, url: "https://gl.exemplo/time/app/-/merge_requests/99" });
  assert.deepEqual(r.quadro.itens.find((c) => c.id === "pab-ft-001").avisos, [{ tipo: "sem-responsavel", nivel: "atencao", mensagem: "sem responsável na sprint (desenvolvimento)" }]);
  assert.equal(r.quadro.itens.find((c) => c.id === "pab-ft-003").lead_time_dias, null);
  assert.deepEqual(r.quadro.wip, []);
  assert.deepEqual(r.quadro.alertas, []);
  // toolkit do agentes.json que não está nesta máquina vira alerta crítico
  fs.mkdirSync(path.join(proj, ".sabia/config"), { recursive: true });
  fs.writeFileSync(path.join(proj, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], toolkits: { java: { pasta: "~/.sabia/toolkits/java/9.9.9", versao: "9.9.9" } } }));
  assert.deepEqual(statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro.alertas,
    [{ tipo: "toolkit", nivel: "critico", mensagem: "toolkit java 9.9.9 sem a cópia no projeto: os agentes ficam sem as skills — peça ao agente \"trazer os toolkits para o projeto\" (ou rode sabia toolkits instalar no projeto)" }]);
  fs.rmSync(path.join(proj, ".sabia/config/agentes.json"));
  // sprint vencida: o estado continua, sem as listas da sprint
  r = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora: new Date("2026-12-01T00:00:00Z") });
  assert.equal(r.sprint.aberta, false);
  assert.deepEqual(r.sem_responsavel, []);
  assert.deepEqual(r.quadro.alertas, [{ tipo: "fim-do-ciclo", nivel: "atencao", mensagem: "sprint encerrada em 2026-11-13: 3 itens em aberto para a virada" }]);
  // o GitLab: o token vai pela entrada do curl, nunca nos argumentos
  process.env.GITLAB_API_URL = "https://gl.exemplo/"; process.env.GITLAB_API_TOKEN = "segredo";
  try {
    const vistos = [];
    const exec = (cmd, args, o = {}) => { vistos.push({ cmd, args, o });
      return cmd === "git" ? { status: 0, stdout: "git@gl.exemplo:time/app.git\n" } : { status: 0, stdout: JSON.stringify([{ iid: 7, title: "T", author: { username: "ana" }, source_branch: "pab-ft-002", web_url: "u", created_at: "c", updated_at: "2026-11-09T09:00:00Z", draft: false }]) }; };
    r = statusDoProjeto({ projeto: proj, exec, agora });
    assert.deepEqual(r.mrs_aguardando, { disponivel: true, motivo: null, itens: [{ iid: 7, titulo: "T", autor: "ana", branch: "pab-ft-002", url: "u", criado_em: "c", atualizado_em: "2026-11-09T09:00:00Z", rascunho: false }] });
    assert.ok(vistos[1].args.at(-1).startsWith("https://gl.exemplo/api/v4/projects/time%2Fapp/merge_requests"));
    assert.ok(!vistos[1].args.join(" ").includes("segredo") && vistos[1].o.input.includes("segredo"));
    // pab-ft-002 (Fase —): o MR aberto da branch a leva para pr-aberto; na pab-ft-004 o status.json manda
    assert.equal(r.quadro.itens.find((c) => c.id === "pab-ft-002").coluna, "pr-aberto");
    assert.deepEqual(r.quadro.itens.find((c) => c.id === "pab-ft-002").mr, { iid: 7, url: "u" });
    assert.equal(r.quadro.itens.find((c) => c.id === "pab-ft-004").coluna, "pr-aberto");
    assert.deepEqual(r.quadro.itens.find((c) => c.id === "pab-ft-002").avisos, []);
    // MR parado (atualizado há 2 dias) → o aviso do marco de um dia
    const execParado = (cmd, args, o = {}) => (cmd === "git" ? { status: 0, stdout: "git@gl.exemplo:time/app.git\n" }
      : { status: 0, stdout: JSON.stringify([{ iid: 7, title: "T", author: { username: "ana" }, source_branch: "pab-ft-002", web_url: "u", created_at: "c", updated_at: "2026-11-07T09:00:00Z", draft: false }]) });
    r = statusDoProjeto({ projeto: proj, exec: execParado, agora });
    assert.deepEqual(r.quadro.itens.find((c) => c.id === "pab-ft-002").avisos, [{ tipo: "mr-parado", nivel: "atencao", mensagem: "MR !7 parado: sem atualização há 2 dias" }]);
    r = statusDoProjeto({ projeto: proj, exec: (c) => (c === "git" ? { status: 0, stdout: "https://gl.exemplo/time/app.git" } : { status: 22, stderr: "401" }), agora });
    assert.deepEqual(r.mrs_aguardando, { disponivel: false, motivo: "GitLab: 401", itens: [] });
  } finally { delete process.env.GITLAB_API_URL; delete process.env.GITLAB_API_TOKEN; }
  assert.throws(() => statusDoProjeto({ projeto: raiz, exec: ctx.exec }), /backlog\.md não existe/);
});

test("status: quadro lê acordos (WIP/SLE), o status.json da branch, os avisos dos acordos e o kanban.json do projeto", async () => {
  const proj = escrever(path.join(raiz, "st-q"), {
    ".sabia/planejamento/backlog.md": "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n"
      + "| pab-ft-001 | Um | fatia | em-andamento |  | M | ana |  | a |  |  |  |  |  |\n"
      + "| pab-at-001 | Contas | sustentação | em-andamento |  |  |  |  | a |  |  |  |  |  |\n"
      + "| pab-ft-002 | Dois | bug | em-andamento | crítica | P | bia |  | a |  |  |  |  |  |\n"
      + "| pab-ft-003 | Três | fatia | impedida |  | P |  |  | a |  | fornecedor sem prazo · por externo: fornecedor · desde 2026-10-20 · até 2026-11-01 · de elegivel |  |  |  |\n"
      + "| pab-ft-005 | Cinco | bug | impedida |  | P | bia |  | a |  | ambiente fora · por externo: infra · desde 2026-11-08 · de em-andamento |  |  |  |\n"
      + "| pab-ep-02 | Outro | épico | impedido |  |  |  |  | a |  |  |  |  |  |\n"
      + "| pab-ft-004 | Quatro | fatia | nova |  |  |  |  | a |  |  | falta: qual tela · para ana |  |  |\n"
      + "| pab-ep-01 | Épico | épico | concluido |  |  |  |  | a |  |  |  |  | 2026-10-11 |\n",
    ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", timebox_semanas: 2, wip: { "em-andamento": 1, "em-revisao": 2 }, sle: { percentual: 85, dias: 5 } }),
    ".sabia/planejamento/sprints/2026/sprint-01.md": "# 2026/Sprint 01 · 2026-11-02 → 2026-11-13\n\n**Meta:** Entregar\n\n**Reserva de capacidade:** 0 itens (0%)\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | desenvolvimento | ana | — | 2026-10-20 | |\n| pab-at-001 | atendimento | — | — | | |\n| pab-ep-01 | especificação | bia | — | 2026-10-01 | 2026-10-11 |\n",
    // a worktree do item, com o status.json da spec: a Fase dá a coluna e o Em aberto que bloqueia vira aviso
    ".sabia/local/wt/pab-ft-001/.sabia/planejamento/fatias/pab-ft-001-um/status.json": JSON.stringify({ id: "pab-ft-001", titulo: "Status", trilha: "completo", autonomia: "IA supervisionada", fase: "retrabalho", mr: { iid: 12, url: "https://gl.exemplo/time/app/-/merge_requests/12" }, em_aberto: [{ pergunta: "Qual o limite?", para_quem: "P.O.", bloqueia: "MR" }, { pergunta: "E a cor?", para_quem: "P.O." }] }),
    // o loop da pab-ft-002 na IA autopilot, parado pelo teto de reprovações; o da pab-at-001 (fora da IA autopilot) não avisa
    ".sabia/local/loop-pab-ft-002.json": JSON.stringify({ id: "pab-ft-002", pasta: ".sabia/local/wt/pab-ft-002", branch: "pab-ft-002", status: "em-andamento", fase: "revisando",
      disjuntor: { tentativas: 3, horas: 4, reprovacoes: 2, paralelo: 1 }, fluxos: [{ fluxo: "sa-desenvolver.codificar", autonomia: "IA autopilot", tentativas: [{ n: 1, retomada: false, teto: "reprovacoes", passos: [
        { passo: "revisar", tarefa: null, fase: "revisando", subagente: "sa-revisar.revisar", inicio: "2026-11-09T08:00:00-03:00", fim: "2026-11-09T08:30:00-03:00", saida: null, fecho: "VEREDITO: REVISAR" }] }] }] }),
  });
  delete process.env.GITLAB_API_URL;
  const agora = new Date("2026-11-09T12:00:00Z");
  const r = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora });
  // o WIP conta só fatia e bug, pelas colunas de cada status: a pab-ft-002 em andamento mais a pab-ft-005, impedida que veio de
  // em-andamento (o impedido segue ocupando a capacidade), e a pab-ft-001 com o MR em revisão
  assert.deepEqual(r.quadro.wip, [
    { status: "em-andamento", nome: "Em andamento", colunas: ["iniciada", "implementando", "revisando", "verificando"], atual: 2, limite: 1 },
    { status: "em-revisao", nome: "MR em revisão", colunas: ["pr-aberto", "retrabalho"], atual: 1, limite: 2 }]);
  assert.deepEqual(r.quadro.sle, { percentual: 85, dias: 5 });
  assert.equal(r.sprint.reserva, 0);
  // os alertas do quadro: o WIP estourado e a reserva de capacidade (1 linha de atendimento contra 0)
  assert.deepEqual(r.quadro.alertas, [
    { tipo: "wip", nivel: "critico", mensagem: "WIP estourado em Em andamento: 2 de 1" },
    { tipo: "reserva", nivel: "atencao", mensagem: "reserva de capacidade estourada: 1 de 0 itens de atendimento" }]);
  const de = (id) => r.quadro.itens.find((c) => c.id === id), tipos = (id) => de(id).avisos.map((a) => `${a.nivel}:${a.tipo}`);
  const c1 = de("pab-ft-001");
  assert.equal(c1.coluna, "retrabalho");
  assert.equal(c1.fase, "retrabalho");
  assert.equal(c1.trilha, "completo");
  assert.equal(c1.autonomia, "IA supervisionada");
  assert.deepEqual(c1.mr, { iid: 12, url: "https://gl.exemplo/time/app/-/merge_requests/12" });
  assert.deepEqual(c1.avisos, [
    { tipo: "sle", nivel: "critico", mensagem: "idade 20 dias, acima do SLE de 5 dias" },
    { tipo: "bloqueio", nivel: "critico", mensagem: "em aberto bloqueia MR: Qual o limite? (para P.O.)" },
    { tipo: "retrabalho", nivel: "atencao", mensagem: "retrabalho: o dono retoma no mesmo MR" }]);
  // urgente (prioridade crítica), parado na IA autopilot (o loop) e em andamento fora da sprint
  assert.deepEqual(tipos("pab-ft-002"), ["critico:urgente", "critico:parado", "atencao:fora-da-sprint"]);
  assert.equal(de("pab-ft-002").avisos[1].mensagem, "parado em sa-desenvolver.codificar.revisar: teto de reprovações");
  assert.deepEqual([de("pab-ft-002").autonomia, de("pab-ft-002").loop], ["IA autopilot", { rodando: false, parado: true }]);
  assert.equal(de("pab-ft-001").loop, undefined);
  assert.equal(de("pab-ft-002").na_sprint, false);
  // impedida: a coluna motivo dá o que impede, quem, desde quando, até quando e o status anterior; acima do limite dos
  // acordos (7 dias, o padrão) o aviso é crítico, e a data "até" vencida avisa que pode liberar
  assert.equal(de("pab-ft-003").coluna, "impedida");
  assert.deepEqual(de("pab-ft-003").motivo, { texto: "fornecedor sem prazo", por: "externo: fornecedor", desde: "2026-10-20", ate: "2026-11-01", de: "elegivel" });
  assert.equal(de("pab-ft-003").impedida_dias, 20);
  assert.deepEqual(de("pab-ft-003").avisos, [
    { tipo: "impedimento", nivel: "critico", mensagem: "impedida há 20 dias: fornecedor sem prazo" },
    { tipo: "impedimento-vencido", nivel: "atencao", mensagem: "impedimento com a data vencida em 2026-11-01: pode ser liberado" }]);
  assert.deepEqual(tipos("pab-ft-005"), []);  // impedida há 1 dia: sem aviso
  assert.equal(de("pab-ft-005").motivo.de, "em-andamento");
  // o épico impedido cai na mesma coluna; sem a coluna motivo, o aviso
  assert.equal(de("pab-ep-02").coluna, "impedida");
  assert.deepEqual(tipos("pab-ep-02"), ["atencao:impedimento"]);
  assert.deepEqual(de("pab-ft-004").avisos, [{ tipo: "falta-informacao", nivel: "atencao", mensagem: "falta: qual tela" }]);
  const c2 = de("pab-at-001");
  assert.equal(c2.tipo, "sustentação");
  assert.equal(c2.coluna, "iniciada");
  assert.equal(c2.idade_dias, null);  // sem iniciada_em
  assert.deepEqual(tipos("pab-at-001"), ["atencao:sem-responsavel"]);
  // o épico concluido cai na coluna concluida, com o lead time
  assert.equal(de("pab-ep-01").coluna, "concluida");
  assert.equal(de("pab-ep-01").lead_time_dias, 10);
  assert.equal(r.quadro.sprints[0].itens.find((x) => x.id === "pab-ep-01").lead_time_dias, 10);  // o lead time da tarefa
  assert.equal(de("pab-ft-002").idade_dias, null);  // em andamento sem linha na sprint: a tarefa não tem data
  // o kanban.json do projeto: ordem, nome, oculta e cores; id desconhecido sai, a coluna que falta entra depois da que a antecede no padrão (sem ela, no fim) e as
  // de cada grupo (o em andamento e o épico) ficam juntas, na ordem em que o projeto as pôs. Das cores, só entra a da
  // lista, de raia que existe e fora do padrão
  escrever(proj, { ".sabia/config/kanban.json": JSON.stringify({ grupo: "Fazendo", grupo_epico: "Épicos", cores: { backlog: "cinza", epico: "azul", "em-andamento": "nenhuma", concluida: "roxo", inventada: "verde" }, colunas: [
    { id: "nova", nome: "Pronta" }, { id: "retrabalho" }, { id: "fatiado", oculta: true }, { id: "inventada", nome: "X" }, { id: "elegivel" }, { id: "implementando", nome: "Codando" }] }) });
  const q = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro;
  assert.deepEqual(q.config, { arquivo: ".sabia/config/kanban.json", do_projeto: true, erro: null });
  assert.deepEqual([q.grupo, q.grupo_epico, q.cores], ["Fazendo", "Épicos", { backlog: "cinza", "em-andamento": "nenhuma" }]);
  assert.deepEqual(q.colunas.map((c) => c.id), ["nova", "a-moldar", "em-especificacao", "fatiado", "retrabalho", "encerramento", "iniciada", "implementando", "revisando", "verificando", "pr-aberto",
    "concluida", "impedida", "cancelada", "aceita", "especificando", "elegivel", "backlog"]);
  assert.deepEqual(["nova", "retrabalho", "implementando"].map((id) => q.colunas.find((c) => c.id === id).nome), ["Pronta", "Retrabalho", "Codando"]);
  assert.equal(q.colunas.find((c) => c.id === "fatiado").oculta, true);
  // JSON inválido: o quadro usa o padrão e avisa
  escrever(proj, { ".sabia/config/kanban.json": "{ colunas: " });
  const ruim = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro;
  assert.equal(ruim.colunas[0].id, "backlog");
  // os nomes das pessoas pelo usuario do equipe.json
  escrever(proj, { ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Ana Souza", usuario: "ana" }] }) });
  assert.deepEqual(statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro.pessoas, { ana: "Ana Souza" });
  // a release de cada card, pela coluna do backlog, e a lista do filtro, pelo roadmap.md
  const B = path.join(proj, ".sabia/planejamento/backlog.md");
  fs.writeFileSync(B, completarColunas(fs.readFileSync(B, "utf8")).texto.replace(/^(\| pab-ep-01 \|(?:[^|]*\|){7}) *\|/m, "$1 R1 |"));
  escrever(proj, { ".sabia/planejamento/roadmap.md": "# Roadmap\n\n## R1\n\n| Campo | Valor |\n|---|---|\n| Objetivos | a |\n| Início | 2026-01-05 |\n| Fim | 2026-02-27 |\n| Concluída em | |\n" });
  const comRel = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro;
  assert.deepEqual(comRel.releases, [{ release: "R1", dentro_de: null, objetivos: ["a"], inicio: "2026-01-05", fim: "2026-02-27", concluida_em: null }]);
  assert.equal(comRel.itens.find((c) => c.id === "pab-ep-01").release, "R1");
  assert.equal(comRel.itens.find((c) => c.id === "pab-ft-002").release ?? null, comRel.itens.find((c) => c.id === "pab-ft-002").pai === "pab-ep-01" ? "R1" : null);
  fs.rmSync(path.join(proj, ".sabia/planejamento/roadmap.md"));
  assert.equal(ruim.alertas[0].tipo, "config");
  // sem acordos.json: WIP vazio e sem SLE
  // o limite do MR parado e do impedimento vem dos alertas; sem eles, o padrão
  assert.deepEqual(r.quadro.limites, { mr_parado_dias: 1, impedimento_dias: 7, publicacao_pendente_dias: 3 });
  escrever(proj, { ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", alertas: { mr_parado_dias: 3 } }) });
  assert.deepEqual(statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro.limites, { mr_parado_dias: 3, impedimento_dias: 7, publicacao_pendente_dias: 3 });
  // JSON inválido: sem WIP nem SLE, com o alerta
  escrever(proj, { ".sabia/planejamento/acordos.json": "{ wip: " });
  const semAcordos = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro;
  assert.deepEqual(semAcordos.wip, []);
  assert.equal(semAcordos.alertas.find((a) => a.tipo === "acordos").nivel, "critico");
  fs.rmSync(path.join(proj, ".sabia/planejamento/acordos.json"));
  const s2 = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora });
  assert.deepEqual(s2.quadro.wip, []);
  assert.equal(s2.quadro.sle, null);
  assert.ok(!s2.quadro.itens.find((c) => c.id === "pab-ft-001").avisos.some((a) => a.tipo === "sle"));
});

test("status: a spec na branch base, sem branch do item", async () => {
  // a spec pode viver na branch base (o projeto a grava nela até o merge), sem branch do item
  const proj = escrever(path.join(raiz, "st-fase"), {
    ".sabia/planejamento/backlog.md": "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n"
      + "| pab-ft-004 | Quatro | fatia | em-andamento |  | M | bia |  | a |  |  |  |  |\n",
    ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", escopo: "aberto" }),
    ".sabia/planejamento/sprints/2026/sprint-01.md": "# 2026/Sprint 01 · 2026-11-02 → 2026-11-13\n\n**Meta:** Entregar\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-004 | desenvolvimento | bia | — | | |\n",
  });
  const git = { "origin/HEAD": { status: 0, stdout: "origin/main\n" }, HEAD: { status: 0, stdout: "abc\n" } };
  const exec = (cmd, args = []) => {
    if (cmd !== "git") return { status: 1 };
    // ["-C", raiz, rev-parse|ls-tree|show, ...]: a branch do item não existe; a spec só está na base
    if (args[2] === "rev-parse") return git[args[5]] ?? { status: 1 };
    if (args[2] === "ls-tree") return /pab-ft-004/i.test(args[5] ?? "") ? { status: 1 } : { status: 0, stdout: ".sabia/planejamento/fatias/pab-ft-004-quatro/status.json\n" };
    if (args[2] === "show") return { status: 0, stdout: JSON.stringify({ id: "pab-ft-004", titulo: "Quatro", fase: "pr-aberto", mr: { iid: 215, url: "https://gl.exemplo/app/-/merge_requests/215" } }) };
    return { status: 1 };
  };
  delete process.env.GITLAB_API_URL;
  const r = statusDoProjeto({ projeto: proj, exec, agora: new Date("2026-11-09T12:00:00Z") });
  const c = r.quadro.itens.find((x) => x.id === "pab-ft-004");
  // a spec só chega à branch base pelo merge: Fase pr-aberto sem branch do item é MR mesclado, à espera da
  // sa-desenvolver.encerrar; sai do WIP e não vira concluída sozinho
  assert.equal(c.fase, "pr-aberto");
  assert.equal(c.status, "em-andamento");
  assert.equal(c.coluna, "encerramento");
  assert.deepEqual(c.mesclado, { iid: 215, url: "https://gl.exemplo/app/-/merge_requests/215", em: null, origem: "git" });
  assert.deepEqual(c.avisos.map((a) => a.mensagem), ["falta concluir o item: MR !215 mesclado (sa-desenvolver.encerrar)"]);
  assert.deepEqual(c.falta, ["concluir o item: MR !215 mesclado (sa-desenvolver.encerrar)"]);
  assert.deepEqual(c.mr, { iid: 215, url: "https://gl.exemplo/app/-/merge_requests/215" });
});

test("kanban: a página leva o tema, a versão e o JSON da sabia status; o servidor lê o projeto a cada carga e fecha", async () => {
  const proj = escrever(path.join(raiz, "st-k"), {
    ".sabia/planejamento/backlog.md": "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n"
      + "| pab-ft-001 | Um | fatia | em-andamento |  | M | ana |  | a |  |  |  |  |\n"
      + "| pab-ft-002 | Dois | fatia | elegivel |  | M |  |  | a |  |  |  |  |\n"
      + "| pab-ft-004 | Quatro | fatia | em-andamento |  | M | bia |  | a |  |  |  |  |\n"
      + "| pab-ep-01 | Epic | épico | em-especificacao |  |  | bia |  | a |  |  |  |  |\n"
      + "| pab-at-001 | Contas | sustentação | em-andamento |  |  |  |  | a |  |  |  |  |\n",
    ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", timebox_semanas: 2, wip: { "em-andamento": 1, "em-revisao": 2 }, sle: { percentual: 85, dias: 5 } }),
    ".sabia/planejamento/sprints/2026/sprint-02.md": "# 2026/Sprint 02 · 2026-11-09 → 2026-11-20\n\n**Meta:** Entregar\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | desenvolvimento | ana | — | 2026-11-08 | |\n| pab-ft-002 | desenvolvimento | — | — | | |\n| pab-ft-004 | desenvolvimento | bia | — | | |\n| pab-ep-01 | especificação | bia | — | | |\n| pab-at-001 | atendimento | — | — | | |\n",
    // a situação do pab-ft-001 vem do status.json da worktree (Fase implementando → Em desenvolvimento, ainda que haja MR aberto);
    // a pab-ft-004 não tem status.json: o MR aberto no GitLab a coloca em Em Revisão
    ".sabia/local/wt/pab-ft-001/.sabia/planejamento/fatias/pab-ft-001-um/status.json": JSON.stringify({ id: "pab-ft-001", titulo: "pab-ft-001", trilha: "completo", autonomia: "IA supervisionada", fase: "implementando", mr: { iid: 12, url: "https://gl.exemplo/time/app/-/merge_requests/12" } }),
  });
  const agora = new Date("2026-11-10T12:00:00Z");
  process.env.GITLAB_API_URL = "https://gl.exemplo/"; process.env.GITLAB_API_TOKEN = "segredo";
  let q;
  try {
    const exec = (cmd) => cmd === "git"
      ? { status: 0, stdout: "git@gl.exemplo:time/app.git\n" }
      : { status: 0, stdout: JSON.stringify([
        { iid: 12, title: "T", author: { username: "ana" }, source_branch: "pab-ft-001", web_url: "https://gl.exemplo/time/app/-/merge_requests/12", created_at: "2026-11-07T09:00:00Z", updated_at: "2026-11-08T09:00:00Z", draft: false },
        { iid: 13, title: "T2", author: { username: "bia" }, source_branch: "pab-ft-004", web_url: "https://gl.exemplo/time/app/-/merge_requests/13", created_at: "2026-11-10T08:00:00Z", updated_at: "2026-11-10T09:00:00Z", draft: false },
      ]) };
    q = await abrirQuadro({ projeto: proj, exec, log: (x) => logs.push(String(x)), agora });
    assert.match(logs.at(-1), /^Painel do projeto st-k: o quadro Kanban, a review e a retrospectiva \(Ctrl\+C encerra\):\n\n {2}http:\/\/127\.0\.0\.1:\d+\/\n$/);  // a URL sozinha na linha
    const html = await (await fetch(q.url)).text();
    assert.match(html, /<title>Quadro · st-k<\/title>/);
    assert.match(html, /data-sobria="sobria-sabia"/);
    assert.match(html, /<script src="\/_codigo\/painel\/navegador\/tema\.js"><\/script>[^]*<\/head>/);  // o claro/escuro, antes da primeira pintura
    assert.match(html, /<code>\.sabia\/config\/kanban\.json<\/code>/);  // onde gravar o JSON copiado
    // a página desenha no navegador só o JSON da `sabia status` embutido nela
    const embutido = JSON.parse(html.match(/<script id="dados" type="application\/json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(embutido.versao, 4);
    assert.ok(html.includes(`<span class="ver">${embutido.sabia}</span>`) && html.includes(`<span>Sabiá ${embutido.sabia}</span>`));  // a versão no topo e no rodapé
    assert.equal(embutido.quadro.itens.length, 5);
    assert.deepEqual(embutido.quadro.sprints.map((x) => `${x.chave} ${x.itens.length}`), ["2026/Sprint 02 5"]);  // o combo das sprints
    const de = (id) => embutido.quadro.itens.find((c) => c.id === id);
    assert.equal(de("pab-ft-001").coluna, "implementando");  // a Fase do status.json manda, mesmo com MR aberto
    assert.equal(de("pab-ft-004").coluna, "pr-aberto");  // sem status.json: o MR aberto no GitLab
    assert.equal(de("pab-at-001").coluna, "iniciada");
    assert.equal(de("pab-ep-01").coluna, "em-especificacao");
    assert.deepEqual(de("pab-ft-001").avisos, [{ tipo: "mr-parado", nivel: "atencao", mensagem: "MR !12 parado: sem atualização há 2 dias" }]);
    assert.deepEqual(embutido.quadro.wip.map((w) => `${w.status} ${w.atual}/${w.limite}`), ["em-andamento 1/1", "em-revisao 1/2"]);
    // os outros caminhos: o JSON cru, o 404 e o método
    const dados = await (await fetch(q.url + "dados.json")).json();
    // fora o que é do quadro (quem está nele e se pode gravar), é o mesmo JSON da `sabia status`
    assert.deepEqual(dados.quadro.gravacao, { usuario: null, ok: false, motivo: SEM_PERFIL });
    delete dados.quadro.gravacao;
    // e as telas de documentação: só as dos arquivos que o projeto tem (aqui, os acordos); a sprint é filtro do quadro, na barra dele
    assert.deepEqual([dados.documentos.equipe, dados.documentos.entregas, dados.documentos.regras, dados.documentos.acordos.valores.timebox_semanas, dados.documentos.sprint.chave], [null, null, null, 2, "2026/Sprint 02"]);
    assert.match(html, /<nav class="abas" id="abas" aria-label="Telas" hidden><\/nav>/);
    assert.match(html, /<div class="barra">\s*<label class="campo">Sprint <select id="sprint"><\/select><\/label>/);
    assert.doesNotMatch(html.slice(html.indexOf('<header class="top">'), html.indexOf("</header>")), /id="sprint"/);
    delete dados.documentos;
    assert.deepEqual(dados, statusDoProjeto({ projeto: proj, exec, agora }));
    // gravar exige o token da página: sem ele, o pedido é recusado
    assert.equal((await fetch(q.url + "acao", { method: "POST", body: "{}" })).status, 403);
    assert.equal((await fetch(q.url + "acao", { method: "POST", headers: { "x-sabia-token": q.token, origin: "http://outro.exemplo" }, body: "{}" })).status, 403);
    const recusa = await fetch(q.url + "acao", { method: "POST", headers: { "x-sabia-token": q.token }, body: JSON.stringify({ tipo: "impedir", id: "pab-ft-001", motivo: "x" }) });
    assert.equal(recusa.status, 400);  // com o token, a regra responde: sem o perfil, ninguém está no quadro
    assert.match((await recusa.json()).erro, /não tem o \.sabia\/local\/perfil\.json/);
    assert.equal((await fetch(q.url + "outro")).status, 404);
    assert.equal((await fetch(q.url, { method: "POST" })).status, 405);
    // cada carga lê o projeto de novo: o kanban.json gravado depois de o servidor subir já vale
    escrever(proj, { ".sabia/config/kanban.json": JSON.stringify({ colunas: [{ id: "concluida", nome: "Feito" }] }) });
    assert.deepEqual((await (await fetch(q.url + "dados.json")).json()).quadro.colunas[0], { id: "concluida", nome: "Feito", oculta: false, grupo: false });
    // o sinal de vida: a conexão fica aberta até o servidor fechar
    const vivo = await fetch(q.url + "vivo");
    assert.equal(vivo.headers.get("content-type"), "text/event-stream");
    q.fechar();
    await q.fechou;  // o evento close: o servidor parou de escutar
    await assert.rejects(fetch(q.url));
  } finally {
    if (q) { q.fechar(); await q.fechou; }  // se uma asserção falhar antes, fecha o mesmo — sem vazar o servidor
    delete process.env.GITLAB_API_URL; delete process.env.GITLAB_API_TOKEN;
  }
});

test("kanban que grava: impedir, liberar, cancelar, sprint ↔ backlog, concluir com as regras e a ordem", () => {
  const CAB = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n";
  const proj = escrever(path.join(raiz, "kb-acoes"), {
    ".sabia/planejamento/backlog.md": "# Backlog\n\n" + CAB
      + "| pab-ep-01 | Épico | épico | fatiado | | | | | a | | | | 2026-10-01 | |\n"
      + "| pab-ft-001 | Um | fatia | em-andamento | | M | ana | pab-ep-01 | a | | | | 2026-10-02 | |\n"
      + "| pab-ft-002 | Dois | fatia | elegivel | | P | | pab-ep-01 | a | | | | 2026-10-03 | |\n"
      + "| pab-ft-003 | Três | bug | aceita | | P | | | a | | | nota | 2026-10-04 | |\n"
      + "| pab-ft-004 | Quatro | fatia | | | | | | a | | | | 2026-10-05 | |\n",
    ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Ana Souza", usuario: "ana", produto: false, ativo: true }, { nome: "Bia Lima", usuario: "bia", produto: true, ativo: true }] }),
    ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", escopo: "aberto" }),
    ".sabia/planejamento/sprints/2026/sprint-01.md": "# 2026/Sprint 01 · 2026-11-02 → 2026-11-13\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | especificação | bia | | 2026-11-02 | 2026-11-03 |\n| pab-ft-001 | desenvolvimento | ana | DEV 77 | 2026-11-04 | |\n| pab-ft-002 | desenvolvimento | — | | | |\n\n## Review\n",
    ".sabia/sabia.md": "# Sabiá\n\n## Regras aprendidas\n\nUma por linha.\n\n<!-- Nenhuma regra ainda. -->\n\n## Outra\n",
    ".sabia/planejamento/fatias/pab-ft-001-um/status.json": JSON.stringify({ id: "pab-ft-001", titulo: "x" }), ".kiro/specs/pab-ft-001-um/tasks.md": "x\n",
  });
  const agora = new Date("2026-11-09T12:00:00Z"), ana = { usuario: "ana", produto: false }, bia = { usuario: "bia", produto: true };
  const bk = (m) => m.arquivos[".sabia/planejamento/backlog.md"], sp = (m) => m.arquivos[".sabia/planejamento/sprints/2026/sprint-01.md"];
  const linha = (texto, id) => texto.split("\n").find((l) => l.startsWith(`| ${id} |`));
  const aplicar = (m) => { for (const [c, t] of Object.entries(m.arquivos)) fs.writeFileSync(path.join(proj, c), t); };
  // só a linha que muda é reescrita
  const original = fs.readFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), "utf8");
  assert.equal(editarTabela(original, "id", () => {}), original);
  // quem pode: produto, ou o responsável da tarefa em curso
  assert.throws(() => preparar(proj, { tipo: "impedir", id: "pab-ft-002", motivo: "x" }, { usuario: ana, agora }), /de quem tem produto/);
  assert.throws(() => preparar(proj, { tipo: "impedir", id: "pab-ft-001", motivo: "x" }, { usuario: null, agora }), /equipe\.json/);
  assert.throws(() => preparar(proj, { tipo: "impedir", id: "pab-ft-001", motivo: " " }, { usuario: ana, agora }), /diga o motivo/);
  // impedir: o status, e o motivo com quem, desde, até e o status anterior; o texto da pessoa não quebra a tabela
  let m = preparar(proj, { tipo: "impedir", id: "pab-ft-001", motivo: "ambiente | fora\ndo ar", por: "externo: infra", ate: "2026-11-20" }, { usuario: ana, agora });
  assert.equal(linha(bk(m), "pab-ft-001"), "| pab-ft-001 | Um | fatia | impedida |  | M | ana | pab-ep-01 | a |  | ambiente fora do ar · por externo: infra · desde 2026-11-09 · até 2026-11-20 · de em-andamento |  | 2026-10-02 |  |");
  assert.equal(linha(bk(m), "pab-ft-002"), linha(original, "pab-ft-002"));  // as outras linhas ficam como estavam
  assert.equal(m.commit, "pab-ft-001 impedir");
  aplicar(m);
  // devolver o impedido ao backlog: as tarefas abertas saem da sprint, o rastro vai para a obs e o "de" acompanha
  m = preparar(proj, { tipo: "para-backlog", id: "pab-ft-001" }, { usuario: bia, agora });
  assert.ok(!sp(m).includes("| pab-ft-001 | desenvolvimento") && sp(m).includes("| pab-ft-001 | especificação | bia | | 2026-11-02 | 2026-11-03 |"));
  assert.match(linha(bk(m), "pab-ft-001"), /de elegivel \| saiu da 2026\/Sprint 01 em 2026-11-09 \(desenvolvimento · iniciada em 2026-11-04 · DEV 77\) \|/);
  assert.deepEqual(m.avisos, ["com ELM, cancele a tarefa do item pela sa-elm.finalizar"]);
  // liberar: volta ao status anterior, o motivo sai e o período fica na obs
  m = preparar(proj, { tipo: "liberar", id: "pab-ft-001" }, { usuario: ana, agora: new Date("2026-11-12T12:00:00Z") });
  assert.equal(linha(bk(m), "pab-ft-001"), "| pab-ft-001 | Um | fatia | em-andamento |  | M | ana | pab-ep-01 | a |  |  | impedida 2026-11-09 a 2026-11-12: ambiente fora do ar | 2026-10-02 |  |");
  aplicar(m);
  // cancelar um item em andamento: a pasta da spec e o que não é a ficha na pasta da fatia saem da branch base, e o aviso diz o que a
  // pessoa fecha à parte; com a spec na base, ela confirma, e a obs registra
  m = preparar(proj, { tipo: "cancelar", id: "pab-ft-001", motivo: "desistimos" }, { usuario: ana, agora });
  assert.deepEqual(m.remover, [path.join(".kiro/specs", "pab-ft-001-um"), path.join(".sabia/planejamento/fatias/pab-ft-001-um", "status.json")]);
  assert.match(m.avisos[0], /feche o MR/);
  assert.match(linha(bk(m), "pab-ft-001"), /desistimos · desde 2026-11-09 \| .*cancelamento por ana em 2026-11-09 · cancelada depois do merge \(a pasta da spec está na base: \.kiro\/specs\/pab-ft-001-um\): confirmado por ana em 2026-11-09 \|/);
  // concluir pelo quadro é só de desenvolvedor e só com o MR mesclado (os casos estão no acoes.test.mjs)
  assert.throws(() => preparar(proj, { tipo: "concluir", id: "pab-ft-001" }, { usuario: ana, agora }), /de quem é desenvolvedor/);
  assert.throws(() => preparar(proj, { tipo: "concluir", id: "pab-ft-001" }, { usuario: { ...ana, desenvolvedor: true }, agora, mesclados: {} }), /ainda não foi mesclado/);
  assert.throws(() => preparar(proj, { tipo: "voar", id: "pab-ft-001" }, { usuario: ana, agora }), /ação desconhecida/);
  // o item concluído com algo por fechar segue em Aguardando encerramento, e o card diz o que falta; sem pendência, vai a Concluída
  escrever(proj, { ".sabia/planejamento/backlog.md": fs.readFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), "utf8").replace("| pab-ft-001 | Um | fatia | em-andamento |", "| pab-ft-001 | Um | fatia | concluida |"),
    ".sabia/planejamento/fatias/pab-ft-001-um/status.json": JSON.stringify({ id: "pab-ft-001", fase: "pr-aberto", publicacao: "pendente", titulo: "x" }), ".sabia/local/wt/pab-ft-001/x": "x" });
  let fech = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro.itens.find((c) => c.id === "pab-ft-001");
  assert.equal(fech.coluna, "encerramento");
  assert.deepEqual(fech.falta, ["publicar no ELM (sa-elm.publicar)", "remover a worktree (sa-desenvolver.encerrar)"]);
  assert.deepEqual(fech.avisos.map((a) => a.mensagem), ["falta publicar no ELM (sa-elm.publicar)", "falta remover a worktree (sa-desenvolver.encerrar)"]);
  fs.rmSync(path.join(proj, ".sabia/local/wt"), { recursive: true });
  escrever(proj, { ".sabia/planejamento/fatias/pab-ft-001-um/status.json": JSON.stringify({ id: "pab-ft-001", publicacao: "publicada 2026-11-09", titulo: "x" }) });
  fech = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro.itens.find((c) => c.id === "pab-ft-001");
  assert.equal(fech.coluna, "concluida");
  assert.deepEqual(fech.avisos, []);
  // levar para a sprint (só produto) e devolver a que não começou
  assert.throws(() => preparar(proj, { tipo: "para-sprint", id: "pab-ft-003" }, { usuario: ana, agora }), /de quem tem produto/);
  m = preparar(proj, { tipo: "para-sprint", id: "pab-ft-003", responsavel: "ana" }, { usuario: bia, agora });
  assert.ok(sp(m).includes("| pab-ft-003 | especificação | ana |  |  |  |\n\n## Review"));  // aceita: a tarefa é de especificação
  assert.equal(m.commit, "2026/Sprint 01: reabastecimento");
  assert.throws(() => preparar(proj, { tipo: "para-sprint", id: "pab-ft-002" }, { usuario: bia, agora }), /já tem a tarefa de desenvolvimento/);
  // o que entra na sprint é o que o planejamento aceita; o item sem status vale como nova no quadro e não entra
  const semStatus = statusDoProjeto({ projeto: proj, exec: ctx.exec, agora }).quadro.itens.find((c) => c.id === "pab-ft-004");
  assert.equal(semStatus.coluna, "nova");
  assert.deepEqual(semStatus.avisos.map((a) => a.tipo), ["sem-status"]);
  assert.throws(() => preparar(proj, { tipo: "para-sprint", id: "pab-ft-004" }, { usuario: bia, agora }), /não entra na sprint/);
  assert.throws(() => preparar(proj, { tipo: "para-sprint", id: "pab-ep-01" }, { usuario: bia, agora }), /épico fatiado\) não entra na sprint/);
  assert.deepEqual([["fatia", "elegivel"], ["bug", "aceita"], ["fatia", "nova"], ["épico", "a-moldar"], ["épico", "em-especificacao"], ["épico", "fatiado"], ["sustentação", "nova"], ["sustentação", "em-andamento"], ["fatia", "em-andamento"], ["fatia", "impedida"]]
    .map(([tipo, status]) => trabalhoNaSprint({ tipo, status })), ["desenvolvimento", "especificação", null, "especificação", "especificação", null, "atendimento", "atendimento", null, null]);
  // cancelar a última fatia aberta: a pasta da spec sai e o épico fecha (havia uma concluída)
  m = preparar(proj, { tipo: "cancelar", id: "pab-ft-002", motivo: "fora do escopo" }, { usuario: bia, agora });
  assert.match(linha(bk(m), "pab-ft-002"), /\| cancelada \|.*\| fora do escopo · desde 2026-11-09 \|/);
  assert.match(linha(bk(m), "pab-ep-01"), /\| concluido \|.*\| 2026-11-09 \|$/);
  assert.deepEqual(m.remover, []);  // a pab-ft-002 não tem pasta de spec
  assert.throws(() => preparar(proj, { tipo: "cancelar", id: "pab-ft-001", motivo: "x" }, { usuario: bia, agora }), /pab-ft-001 está concluida/);
});

test("kanban que grava: a ordem do backlog, quem está no quadro e o commit com push", () => {
  const CAB = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n";
  const proj = escrever(path.join(raiz, "kb-git"), {
    ".sabia/planejamento/backlog.md": "# Backlog\n\n" + CAB + "| pab-ft-001 | Um | fatia | aceita | | | | | a | | | | | |\n| pab-ft-002 | Dois | fatia | aceita | | | | | a | | | | | |\n| pab-ft-003 | Três | fatia | aceita | | | | | a | | | | | |\n",
    ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Bia Lima", usuario: "bia.lima", produto: true, ativo: true }, { nome: "Saiu", usuario: "saiu", produto: true, ativo: false }] }),
    ".sabia/config/agentes.json": JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }] }),
  });
  const agora = new Date("2026-11-09T12:00:00Z"), bia = { usuario: "bia.lima", nome: "Bia Lima", produto: true, desenvolvedor: false, especificador: false };
  const ids = (t) => t.split("\n").filter((l) => /^\| pab-ft-/.test(l)).map((l) => l.slice(2, 12));
  const bk = (m) => m.arquivos[".sabia/planejamento/backlog.md"];
  assert.deepEqual(ids(bk(preparar(proj, { tipo: "ordenar", id: "pab-ft-003", antes: "pab-ft-001" }, { usuario: bia, agora }))), ["pab-ft-003", "pab-ft-001", "pab-ft-002"]);
  assert.deepEqual(ids(bk(preparar(proj, { tipo: "ordenar", id: "pab-ft-001", depois: "pab-ft-002" }, { usuario: bia, agora }))), ["pab-ft-002", "pab-ft-001", "pab-ft-003"]);
  assert.throws(() => preparar(proj, { tipo: "ordenar", id: "pab-ft-001", antes: "pab-ft-001" }, { usuario: bia, agora }), /não serve de referência/);
  // quem está no quadro: o usuario do perfil desta máquina, entre os ativos do equipe.json; sem o perfil, ninguém
  const cfg = () => () => ({ status: 1, stdout: "" }), perfil = (usuario) => escrever(proj, { ".sabia/local/perfil.json": JSON.stringify({ usuario, equipes: ["pab"], ativa: "pab", autonomia: "manual" }) });
  assert.equal(usuarioDaMaquina(proj), null);
  assert.equal(podeGravar(proj, cfg(), null).motivo, SEM_PERFIL);
  perfil("saiu");
  assert.equal(usuarioDaMaquina(proj), null);  // inativo não entra
  assert.equal(podeGravar(proj, cfg(), null).motivo, "o usuario do .sabia/local/perfil.json não está no equipe.json: saiu está nele com ativo: false");
  perfil("outra");
  assert.equal(podeGravar(proj, cfg(), null).motivo, "o usuario do .sabia/local/perfil.json não está no equipe.json: outra não está nele");
  perfil("bia.lima");
  assert.deepEqual(usuarioDaMaquina(proj), bia);
  // só grava na branch base, com a árvore limpa
  const git = (respostas, vistos = []) => (cmd, args) => { const a = args.slice(2); vistos.push(a.join(" ")); const r = respostas[a[0]]; return typeof r === "function" ? r(a) : r ?? { status: 0, stdout: "" }; };
  assert.deepEqual(podeGravar(proj, git({ "rev-parse": { status: 0, stdout: "pab-ft-001\n" } }), bia), { ok: false, motivo: "o projeto está na branch pab-ft-001; o quadro da equipe pab grava só na develop" });
  assert.equal(podeGravar(proj, git({ "rev-parse": { status: 0, stdout: "develop\n" }, status: { status: 0, stdout: " M x\n" } }), bia).ok, false);
  assert.equal(podeGravar(proj, git({ "rev-parse": { status: 0, stdout: "develop\n" } }), null).ok, false);
  // executar: pull, grava, add só dos arquivos da mudança, commit e push
  const antes = fs.readFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), "utf8"), base = { "rev-parse": { status: 0, stdout: "develop\n" } };
  let vistos = [];
  const r = executar(proj, { tipo: "ordenar", id: "pab-ft-003", antes: "pab-ft-001" }, { exec: git(base, vistos), usuario: bia, agora });
  assert.deepEqual(r, { commit: "backlog: ordem", avisos: [] });
  assert.deepEqual(vistos, ["rev-parse --abbrev-ref HEAD", "status --porcelain", "pull --rebase", "add -- .sabia/planejamento/backlog.md", "commit --quiet -m backlog: ordem", "push --quiet"]);
  assert.deepEqual(ids(fs.readFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), "utf8")), ["pab-ft-003", "pab-ft-001", "pab-ft-002"]);
  fs.writeFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), antes);
  // o commit falhou: os arquivos ficam alterados, e o erro diz; só o push falhou: o commit fica e o erro diz
  assert.throws(() => executar(proj, { tipo: "ordenar", id: "pab-ft-003", antes: "pab-ft-001" }, { exec: git({ ...base, commit: { status: 1, stderr: "hook recusou" } }), usuario: bia, agora }), /os arquivos foram alterados.*git commit: hook recusou/);
  assert.notEqual(fs.readFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), "utf8"), antes); fs.writeFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), antes);
  assert.throws(() => executar(proj, { tipo: "ordenar", id: "pab-ft-003", antes: "pab-ft-001" }, { exec: git({ ...base, push: { status: 1, stderr: "rejected" } }), usuario: bia, agora }), /ficou só nesta máquina; o push falhou: rejected/);
  assert.throws(() => executar(proj, { tipo: "ordenar", id: "pab-ft-003", antes: "pab-ft-001" }, { exec: git({ ...base, pull: { status: 1, stderr: "divergiu" } }, vistos = []), usuario: bia, agora }), /git pull --rebase: divergiu/);
  // o pull que não fecha (conflito) desfaz o rebase: a branch base fica como estava, e nada é gravado
  assert.deepEqual(vistos, ["rev-parse --abbrev-ref HEAD", "status --porcelain", "pull --rebase", "rebase --abort"]);
});

test("painel: a linha de comando — ajuda sem executar, o erro quando não há backlog, e os comandos antigos não existem mais", async () => {
  assert.equal((await rodar(["painel", "-h"])).codigo, 0);
  assert.match(logs.at(-1), /^uso:\n {2}sabia painel — as páginas do time num endereço só[\s\S]*\n    \[--projeto <pasta>\] \[--equipe <sigla>\] \[--porta <n>\]/);
  assert.equal((await rodar([])).codigo, 0);
  assert.match(logs.at(-1), /sabia painel/);
  // o menu só tem o que a pessoa chama; o que é dos agentes e do painel fica fora, e o -h dele continua
  assert.doesNotMatch(logs.at(-1), /sabia (requisitos|loop|gravar|entrada|reversa|status|metricas|tags|rota|skills|agentes|cronograma|projeto|equipe)/);
  for (const c of ["requisitos", "loop", "entrada", "rota"]) { assert.equal((await rodar([c, "-h"])).codigo, 0); assert.match(logs.at(-1), new RegExp(`^uso:\\n {2}sabia ${c}`)); }
  assert.doesNotMatch(logs.at(-1), /sabia (kanban|review|retrospective)/);
  for (const antigo of ["kanban", "review", "retrospective"]) assert.equal((await rodar([antigo, "--projeto", raiz])).codigo, 1);
  const sem = await rodar(["painel", "--projeto", raiz]);
  assert.equal(sem.codigo, 1);
  assert.match(sem.erro, /backlog\.md não existe/);
});

test("<cmd> -h mostra a ajuda do comando e nunca executa; -v a versão; as flags curtas", async () => {
  assert.equal((await rodar(["instalar", "-h"])).codigo, 0);
  assert.match(logs.at(-1), /^uso:\n {2}sabia instalar — na raiz do projeto: as skills compiladas em \.agents\/skills\/[\s\S]*-y, --sim/);
  assert.ok(!fs.existsSync(path.join(home, ".sabia")) && !chamadas.length);
  assert.equal((await rodar(["toolkits", "-h"])).codigo, 0);
  assert.equal(logs.at(-1).match(/^ {2}sabia toolkits/gm).length, 5);
  assert.equal((await rodar(["-v"])).codigo, 0);
  assert.equal(logs.at(-1), JSON.parse(fs.readFileSync(new URL("./package.json", import.meta.url), "utf8")).version);
  assert.equal((await rodar([])).codigo, 0);
  assert.match(logs.at(-1), /na raiz do projeto: npx sabia instalar$/);
  assert.deepEqual(lerArgs(["instalar", "-a", "kiro", "-t", "x,y", "-y"]), { posicionais: ["instalar"], opcoes: { alvo: "kiro", toolkits: "x,y", sim: true } });
  assert.throws(() => lerArgs(["instalar", "-a", "-y"]), /--alvo precisa de um valor/);
  assert.deepEqual(lerArgs(["requisitos", "novo", "--fonte", "a", "--fonte", "b"]).opcoes, { fonte: "b", fontes: ["a", "b"] });
});

test("banner: o sabiá colorido ao lado do nome; sem cores, só o nome", () => {
  const sem = banner({ cores: false });
  assert.ok(!sem.includes("\x1b") && sem.includes("███████╗ █████╗"));
  for (const bits24 of [true, false]) {
    const com = banner({ cores: true, bits24 }).split("\n").slice(1);
    assert.equal(com.length, 9);
    assert.ok(com[0].includes(bits24 ? "\x1b[38;2;" : "\x1b[38;5;"));
    // o nome começa na mesma coluna em todas as linhas, depois do sabiá
    const nome = sem.split("\n").slice(1), limpo = com.map((l) => [...l.replace(/\x1b\[[0-9;]*m/g, "")]);
    assert.equal(new Set(nome.map((n, i) => limpo[i].length - [...n].length)).size, 1);
  }
});

test("linha de comando: ajuda e comando desconhecido", async () => {
  assert.equal(await main(["--ajuda"]), 0);
  assert.equal(await main(["voar"]), 1);
  assert.deepEqual(lerArgs(["toolkits", "instalar", "x", "--alvo", "opencode", "--sem-mcp"]),
    { posicionais: ["toolkits", "instalar", "x"], opcoes: { alvo: "opencode", semMcp: true } });
  assert.deepEqual(lerArgs(["rota", "--mapa", "--fluxo", "sa-x.f", "--projeto", "p"]),
    { posicionais: ["rota"], opcoes: { mapa: true, fluxo: "sa-x.f", projeto: "p" } });
  assert.equal(await main(["rota"]), 1);  // sem arquivo, --fluxo nem --mapa: a ajuda
});

// framework mínimo com fluxo, um toolkit com passo.passo e arquivos, e um projeto com override
function cenarioRota() {
  const mestre = (d) => `---\n${JSON.stringify(d)}\n---\n# ${d.fluxo}\n`;
  const fw = escrever(path.join(raiz, "fw-rota"), {
    "plugin.json": { name: "sabia", version: "2.0.0" },
    "fluxo/travas.json": { travas: { "sim-da-pessoa": { curto: "sim", texto: "sim" }, "toolkit-sem-commit": { curto: "sem commit", texto: "sem commit" }, "revisao-independente": { curto: "outro revisa", texto: "outro revisa" } } },
    "fluxo/sa-desenvolver/codificar/codificar.md": mestre({ fluxo: "codificar", dono: "sa-desenvolvedor", travas_gerais: ["sim-da-pessoa"], passos: [
      { id: "tarefa", desvio: true, travas: ["toolkit-sem-commit"], saidas: { "ainda há tarefa: não marcada": "tarefa" } },
      { id: "revisar", chama: "sa-revisar.revisar", travas: ["revisao-independente"], saidas: { REVISAR: "tarefa" } },
      { id: "rito", removivel: true },
      { id: "pr", saidas: { "PR aberto": "→ sa-revisar.hitl", "sem GATE": "fim" } }] }),
    "fluxo/sa-revisar/revisar/revisar.md": mestre({ fluxo: "revisar", dono: "subagente", passos: [{ id: "ler" }] }),
    "fluxo/sa-revisar/hitl/hitl.md": mestre({ fluxo: "hitl", dono: "sa-desenvolvedor", passos: [{ id: "aprovar-pr", saidas: { pronto: "→ sa-desenvolver.codificar.pr" } }] }),
  });
  const projeto = escrever(path.join(raiz, "proj"), {
    ".sabia/toolkits/batch-alfa/toolkit.json": { nome: "batch-alfa", versao: "1.0.0",
      skills: [{ caminho: "skills/batch/SKILL.md", passo: { passo: "sa-desenvolver.codificar.tarefa", para: "tarefa de job", arquivos: ["src/*.java", "**/*JobConfig.java"] } },
        { caminho: "skills/sql/SKILL.md", passo: { passo: "sa-desenvolver.codificar.revisar", para: "sql", arquivos: ["**/*.sql"] } }] },  // passo sem gancho
    ".sabia/config/agentes.json": { toolkits: { "batch-alfa": { pasta: ".sabia/toolkits/batch-alfa", versao: "1.0.0" } },
      passos: [{ toolkit: "batch-alfa", skill: "skills/batch/SKILL.md" },
        { toolkit: "batch-alfa", skill: "skills/sql/SKILL.md" }] },
    ".sabia/fluxo/sa-desenvolver/codificar/codificar.md": '---\n{"inserir": [{"id": "fim2", "depois": "metricas"}, {"id": "metricas", "depois": "revisar"}], "remover": ["rito"]}\n---\n',
    ".sabia/fluxo/sa-desenvolver/codificar/passos/tarefa.md": '---\n{"base": "3f9a1c0b7e21"}\n---\n## Entrada\n',
    ".sabia/fluxo/sa-desenvolver/codificar/passos/metricas.md": "---\n{}\n---\n## Entrada\n",
    ".sabia/fluxo/sa-desenvolver/codificar/passos/fim2.md": "---\n{}\n---\n## Entrada\n",
    ".opencode/agents/sa-desenvolvedor.md": "agente",
  });
  return { framework: fw, projeto };
}

test("glob do passo.arquivos: ** atravessa /, * não", () => {
  assert.ok(casaGlob("**/*JobConfig.java", "src/main/java/a/ImportarJobConfig.java"));
  assert.ok(casaGlob("**/*JobConfig.java", "ImportarJobConfig.java"));
  assert.ok(casaGlob("**/batch/**/*Step*.java", "src/batch/x/y/LerStep1.java"));
  assert.ok(!casaGlob("src/*.java", "src/a/B.java"));
  assert.ok(!casaGlob("**/*JobConfig.java", "src/JobConfig.javax"));
  assert.ok(!casaGlob("a.b", "axb"));  // ponto é literal
});

test("rota de um arquivo: o desvio que casa, o dono, o motivo e as travas; sem casar, o fluxo padrão", () => {
  const o = cenarioRota();
  const com = rota(path.join(o.projeto, "src/main/java/x/ImportarPedidosJobConfig.java"), o);
  assert.match(com, /^passo +sa-desenvolver\.codificar\.tarefa +\.sabia\/fluxo\/sa-desenvolver\/codificar\/passos\/tarefa\.md \(projeto\)$/m);
  assert.match(com, /^dono +sa-desenvolvedor +\.opencode\/agents\/sa-desenvolvedor\.md$/m);
  assert.match(com, /^desvio +skill batch +toolkit batch-alfa 1\.0\.0$/m);
  assert.match(com, /^motivo +casou \*\*\/\*JobConfig\.java$/m);
  assert.match(com, /^skills +sa-desenvolver, batch$/m);
  assert.match(com, /^travas +sim-da-pessoa, toolkit-sem-commit$/m);
  const sem = rota("src/main/java/x/PedidoDto.java", o);
  assert.match(sem, /^desvio +— fluxo padrão +nenhum padrão casou$/m);
  assert.match(sem, /^pelo texto +"tarefa de job" → skill batch/m);
  // desvio em passo sem gancho: o gerador recusa, a rota não o mostra
  assert.match(rota("db/x.sql", o), /^desvio +— fluxo padrão/m);
  // sem o projeto: o passo do Sabiá, sem agente gerado
  const fora = rota("x.java", { framework: o.framework, projeto: path.join(raiz, "vazio") });
  assert.match(fora, /^passo +sa-desenvolver\.codificar\.tarefa +.*fw-rota\/fluxo\/sa-desenvolver\/codificar\/passos\/tarefa\.md \(Sabiá 2\.0\.0\)$/m);
  assert.match(fora, /agente não gerado neste projeto/);
  // com o Sabiá instalado no projeto: o passo compilado, o arquivo que o agente lê (não a fonte do pacote)
  fs.mkdirSync(path.join(raiz, "comskills/.agents/skills/sa-desenvolver/references/codificar"), { recursive: true });
  fs.writeFileSync(path.join(raiz, "comskills/.agents/skills/sa-desenvolver/references/codificar/tarefa.md"), "tarefa\n");
  assert.match(rota("x.java", { framework: o.framework, projeto: path.join(raiz, "comskills") }),
    /^passo +sa-desenvolver\.codificar\.tarefa +\.agents\/skills\/sa-desenvolver\/references\/codificar\/tarefa\.md \(Sabiá 2\.0\.0\)$/m);
});

test("rota: toolkit instalado com o passo sem o id avisa o que fazer e não desvia", () => {
  const o = cenarioRota(), logs = [];
  const tk = path.join(o.projeto, ".sabia/toolkits/batch-alfa/toolkit.json"), man = JSON.parse(fs.readFileSync(tk, "utf8"));
  delete man.skills[0].passo.passo;
  fs.writeFileSync(tk, JSON.stringify(man));
  ctx.log = (x) => logs.push(x);
  try {
    assert.match(rota(path.join(o.projeto, "src/main/java/x/ImportarPedidosJobConfig.java"), o), /^desvio +— fluxo padrão/m);
  } finally { ctx.log = () => {}; }
  assert.ok(logs.some((x) => /não tem o id: use o id do passo \(passo\.passo\) e reinstale o toolkit \(`sabia toolkits atualizar batch-alfa`\)/.test(x)));
});

test("rota de uma tarefa do tasks.md: casa pelos arquivos que ela cita; sem casar, o texto dela e os para", () => {
  const o = cenarioRota();
  const tasks = path.join(escrever(path.join(raiz, "spec"), { "tasks.md": ["# Implementation Plan: pab-ft-001 x", "", "## Tasks", "",
    "- [ ] 1. Job de importação", "  - [ ] 1.1 Teste em `src/main/java/x/ImportarPedidosJobConfigTest.java` (vermelho)",
    "  - [ ] 1.2 Implementar `src/main/java/x/ImportarPedidosJobConfig.java` (verde)", "  - Pronto quando: `mvn test` verde",
    "- [x] 2. DTO do pedido", "  - [ ] 2.1 Criar `src/main/java/x/PedidoDto.java`", ""].join("\n") }), "tasks.md");
  const com = rota(`${tasks}#1`, o);
  assert.match(com, /^tarefa +1 +1\. Job de importação · 1\.1 Teste em/m);
  assert.match(com, /^desvio +skill batch +toolkit batch-alfa 1\.0\.0$/m);
  assert.match(com, /^motivo +casou \*\*\/\*JobConfig\.java em src\/main\/java\/x\/ImportarPedidosJobConfig\.java$/m);
  const sem = rota(`${tasks}#T-2`, o);
  assert.match(sem, /^tarefa +2 +2\. DTO do pedido · 2\.1 Criar `src\/main\/java\/x\/PedidoDto\.java`$/m);
  assert.match(sem, /^desvio +— fluxo padrão +nenhum padrão casou$/m);
  assert.match(sem, /^pelo texto +"tarefa de job" → skill batch/m);
  assert.deepEqual(lerTarefa(tasks, "1.2").arquivos, ["src/main/java/x/ImportarPedidosJobConfig.java"]);
  assert.throws(() => rota(`${tasks}#9`, o), /não há a tarefa 9/);
  // em andamento no Kiro ([-]), linha em branco entre subtarefas e caminho ./ ou absoluto no projeto
  const t2 = path.join(escrever(path.join(raiz, "spec2"), { "tasks.md": ["- [-] 3. Mãe", "", "  - [ ] 3.1 Teste `./src/A.java`", "",
    `  - [ ] 3.2 Job \`${path.join(o.projeto, "src/x/CargaJobConfig.java")}\``, "- [ ] 4. Outra `src/B.java`",
    `- [ ] 5. Só o absoluto \`${path.join(o.projeto, "lib/x/CargaJobConfig.java")}\``, ""].join("\n") }), "tasks.md");
  assert.deepEqual(lerTarefa(t2, "3").arquivos, ["./src/A.java", path.join(o.projeto, "src/x/CargaJobConfig.java")]);
  assert.match(rota(`${t2}#3`, o), /^motivo +casou src\/\*\.java em src\/A\.java$/m);
  assert.match(rota(`${t2}#5`, o), /^motivo +casou \*\*\/\*JobConfig\.java em lib\/x\/CargaJobConfig\.java$/m);
});

test("rota --fluxo: a ordem com o que o projeto mudou, o grafo ASCII e o diagrama de estados", () => {
  const o = cenarioRota();
  const t = rotaFluxo("sa-desenvolver/codificar", o);
  const linhas = t.split("\n");
  const ordem = linhas.filter((l) => /^(\d+|-) {2}/.test(l)).map((l) => l.split(/\s+/).slice(0, 2).join(" "));
  assert.deepEqual(ordem, ["1 tarefa", "2 revisar", "3 metricas", "4 fim2", "- rito", "5 pr"]);
  assert.match(t, /^fluxo +sa-desenvolver\.codificar +dono sa-desenvolvedor +Sabiá 2\.0\.0$/m);
  assert.match(t, /^desvio ⇢ +tarefa: src\/\*\.java, \*\*\/\*JobConfig\.java +→ skill batch +toolkit batch-alfa 1\.0\.0$/m);
  assert.match(t, /tarefa ⇢ +projeto \(base 3f9a1c0b7e21\)/);
  assert.match(t, /metricas +projeto, inserido depois de revisar/);
  assert.match(t, /rito +removido no projeto/);
  // o grafo ASCII resolvido: inserido com a origem, removido fora, desvio ligado com o toolkit
  const g = t.slice(t.indexOf("sa-desenvolver.codificar   dono"), t.indexOf("```mermaid"));
  assert.deepEqual([...g.matchAll(/│ (\d+ [a-z0-9-]+)/g)].map((x) => x[1]), ["1 tarefa", "2 revisar", "3 metricas", "4 fim2", "5 pr"]);
  assert.match(g, /│ 1 tarefa ⇢ +│──▶ origem: projeto \(base 3f9a1c0b7e21\)\n.*┘ {4}⇢ desvio → skill batch \(toolkit batch-alfa 1\.0\.0\)\n {32}🔒 toolkit-sem-commit\n {32}↺ tarefa/);
  assert.match(g, /│ 3 metricas +│──▶ origem: projeto, inserido depois de revisar/);
  assert.match(g, /↑ volta a tarefa  \(REVISAR\)/);
  assert.match(g, /⇒ passa a sa-revisar\.hitl  \(PR aberto\)/);
  assert.ok(!g.includes("rito") && g.includes("↓ segue · ↑ volta"));
  const mm = t.slice(t.indexOf("```mermaid"));
  for (const l of ["stateDiagram-v2", "[*] --> tarefa", "tarefa --> tarefa: ainda há tarefa, não marcada", "revisar --> metricas: projeto (inserido)",
    "metricas --> fim2: projeto (inserido)", "fim2 --> pr", 'state "sa-revisar.hitl" as x_sa_revisar_hitl', "pr --> x_sa_revisar_hitl: PR aberto (passagem)",
    "pr --> [*]: sem GATE", "pr --> [*]", "note right of tarefa: corpo do projeto (base 3f9a1c0b7e21) · desvio ⇢ batch", "note right of revisar: chama sa-revisar.revisar"])
    assert.ok(mm.includes(`\n  ${l}\n`) || mm.includes(`${l}\n`), l);
  assert.ok(!/rito/.test(mm));
  assert.throws(() => rotaFluxo("sa-x.nada", o), /fluxo sa-x\.nada não existe/);
});

test("rota --mapa: chama e passagens de todo o framework em Mermaid", async () => {
  const o = cenarioRota();
  const t = rotaMapa(o);
  for (const l of ["flowchart LR", 'sa_desenvolver_codificar["sa-desenvolver.codificar"]', "sa_desenvolver_codificar -->|revisar| sa_revisar_revisar",
    "sa_desenvolver_codificar -.->|pr| sa_revisar_hitl", "sa_revisar_hitl -.->|aprovar-pr| sa_desenvolver_codificar"]) assert.ok(t.includes(l), l);
  const logs = [];
  ctx.log = (x) => logs.push(x);
  assert.equal(await main(["rota", "--mapa", "--framework", o.framework]), 0);
  assert.equal(logs[0], t);
  assert.equal(await main(["rota", "x.java", "--framework", path.join(raiz, "nada")]), 1);  // sem fluxo/: erro, não trava
});

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** O toolkit sintético "casa": HF → a skill casa, com o fluxo e o template do tipo como arquivos da pasta. */
function casa(base, mudar = {}) {
  return escrever(base, {
    "toolkit.json": { nome: "casa", versao: "1.0.0", descricao: "toolkit fictício de especificação", autor: { nome: "Ana Exemplo", area: "Equipe Alfa" },
      "tipos-de-projeto": ["backend"], skills: [{ caminho: "skills/casa/SKILL.md", papeis: ["especificador"] }],
      tipos: { HF: { skill: "skills/casa/SKILL.md", fluxo: "fluxo/fluxo-hf.md", template: "template/template-hf.md" } }, ...mudar },
    "skills/casa/SKILL.md": "---\nname: casa\ndescription: HF da casa\n---\n# casa\n\nSiga o fluxo do tipo.\n",
    "fluxo/fluxo-hf.md": "# Fluxo HF\n", "template/template-hf.md": "# Padrão HF\n",
  });
}

test("toolkit com tipo → skill: baixa como veio (nada compilado), remover apaga; o tipo é validado no baixar", async () => {
  for (const f of ["fluxo", "template", "skills", "plugin.json"]) fs.cpSync(path.join(REPO, f), path.join(home, ".sabia/framework", f), { recursive: true });
  await baixarToolkit(casa(path.join(raiz, "tk-casa")), {});
  const pasta = path.join(home, ".sabia/toolkits/casa/1.0.0");
  assert.equal(fs.readFileSync(path.join(pasta, "skills/casa/SKILL.md"), "utf8"), "---\nname: casa\ndescription: HF da casa\n---\n# casa\n\nSiga o fluxo do tipo.\n");
  assert.ok(fs.existsSync(path.join(pasta, "fluxo/fluxo-hf.md")) && !fs.existsSync(path.join(home, ".sabia/compilado-toolkits")));
  await removerToolkits(["casa"], { sim: true });
  assert.ok(!fs.existsSync(path.join(home, ".sabia/toolkits/casa")));
  // tipo que o catálogo não deixa desviar, e a forma "<tk>.<fluxo>": recusados no baixar, nada gravado
  const hf = { skill: "skills/casa/SKILL.md", fluxo: "fluxo/fluxo-hf.md" };
  await assert.rejects(baixarToolkit(casa(path.join(raiz, "tk-ruim"), { tipos: { GL: hf } }), {}), /tipo GL: não é desviável/);
  await assert.rejects(baixarToolkit(casa(path.join(raiz, "tk-str"), { tipos: { HF: "casa.hf" } }), {}), /tipo HF: use \{"skill", "fluxo", "template"\}/);
  // a skill do tipo sem o papel do agente dono de um passo de desvio (HF desvia em passos do sa-especificador)
  await assert.rejects(baixarToolkit(casa(path.join(raiz, "tk-papel"), { tipos: { HF: hf }, skills: [{ caminho: hf.skill, papeis: ["revisor"] }] }), {}),
    /tipo HF: a skill skills\/casa\/SKILL\.md não traz o papel especificador ou produto em papeis/);
  assert.ok(!fs.existsSync(path.join(home, ".sabia/toolkits/casa")));
  // o passo que só cria um tipo não aceita desvio por para: o tipo vai por `tipos`
  const porPasso = casa(path.join(raiz, "tk-passo"), { tipos: undefined, skills: [{ caminho: "skills/casa/SKILL.md", papeis: ["especificador"],
    passo: { passo: "sa-prd.prd.escrever", para: "épico de exemplo" } }] });
  assert.match(validarToolkit(porPasso, null, REPO).join(), /sa-prd\.prd\.escrever não aceita desvio de toolkit \(o tipo HF, UC, REG, MSG, EL, RF, RNF vai por `tipos`\)/);
});

test("toolkit: skill com nome do Sabiá (sa-* ou sabia) é recusada", () => {
  const tk = casa(path.join(raiz, "tk-sa"), { tipos: undefined, skills: [{ caminho: "skills/sa-prd/SKILL.md", papeis: ["especificador"] }] });
  escrever(tk, { "skills/sa-prd/SKILL.md": "---\nname: sa-prd\ndescription: x\n---\n# sa-prd\n" });
  assert.match(validarToolkit(tk).join(), /skill skills\/sa-prd\/SKILL\.md: nome do Sabiá/);
});

test("rota --fluxo: o tipo → skill do toolkit no passo que cria o tipo", () => {
  const tk = casa(path.join(raiz, "tk-rota"));
  const projeto = escrever(path.join(raiz, "proj-tipo"), { ".sabia/config/agentes.json": { toolkits: { casa: { pasta: tk, versao: "1.0.0" } } } });
  const prd = rotaFluxo("sa-prd.prd", { framework: REPO, projeto });
  assert.match(prd, /^tipo ⇢ +escrever: HF +→ skill casa \(fluxo\/fluxo-hf\.md\) +toolkit casa 1\.0\.0$/m);
  assert.match(prd, /escrever ⇢ +Sabiá/);
  assert.match(prd, /│ \d escrever ⇢ +│──▶ ⇢ tipo HF → skill casa \(fluxo\/fluxo-hf\.md\) \(toolkit casa 1\.0\.0\)/);
  assert.ok(prd.includes("note right of escrever: chama sa-especificar.prototipo · tipo HF ⇢ skill casa (fluxo/fluxo-hf.md)"));
  // sem o toolkit no projeto: o ⇢ continua (o gancho), sem o tipo ligado
  assert.doesNotMatch(rotaFluxo("sa-prd.prd", { framework: REPO, projeto: path.join(raiz, "vazio") }), /^tipo ⇢/m);
  // a ATA desvia em outro passo: no sa-especificar.reuniao.escrever
  const tkAta = casa(path.join(raiz, "tk-rota-ata"), { tipos: { ATA: { skill: "skills/casa/SKILL.md", fluxo: "fluxo/fluxo-hf.md" } } });
  const pAta = escrever(path.join(raiz, "proj-ata"), { ".sabia/config/agentes.json": { toolkits: { casa: { pasta: tkAta, versao: "1.0.0" } } } });
  assert.match(rotaFluxo("sa-especificar.reuniao", { framework: REPO, projeto: pAta }), /│ \d+ escrever ⇢ +│──▶ ⇢ tipo ATA → skill casa/);
  // só a skill (references dentro) e a forma antiga "<tk>.<fluxo>": a rota não cai
  const tkSo = casa(path.join(raiz, "tk-rota-so"), { tipos: { HF: { skill: "skills/casa/SKILL.md" }, REG: "casa.reg" } });
  const pSo = escrever(path.join(raiz, "proj-so"), { ".sabia/config/agentes.json": { toolkits: { casa: { pasta: tkSo, versao: "1.0.0" } } } });
  const so = rotaFluxo("sa-prd.prd", { framework: REPO, projeto: pSo });
  assert.match(so, /^tipo ⇢ +escrever: HF +→ skill casa +toolkit casa 1\.0\.0$/m);
  assert.match(so, /REG +→ \(inválido/);
});

test("opção com valor sem o valor é recusada sem engolir a seguinte", async () => {
  assert.throws(() => lerArgs(["rota", "--fluxo", "--framework", "x"]), /--fluxo precisa de um valor/);
  assert.equal(await main(["rota", "--fluxo"]), 1);
});

test("desinstalar: a alterada à mão sai do total com ✎, fica registrada e o fecho diz como apagá-la", async () => {
  const proj = projeto();
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode", semMcp: true });
  fs.writeFileSync(skill("sa-setup"), "mexi");
  await desinstalar({ projeto: proj, sim: true });
  assert.match(saida.find((x) => x.startsWith("[Sai]")), /✗ 2 skills em \.agents\/skills\/\n✎ \.agents\/skills\/sa-setup alterada à mão — mantida \(--forcar apaga\)$/);
  assert.match(saida.at(-1), /→ para tirar as cópias alteradas: sabia desinstalar --forcar/);
  assert.ok(".agents/skills/sa-setup" in lerInstalacao(proj).skills);
  await desinstalar({ projeto: proj, sim: true, forcar: true });
  assert.ok(!fs.existsSync(skill("sa-setup")) && !lerInstalacao(proj));
});

test("instalar: -t (toolkits) e -a desconhecido falham antes do resumo, sem gravar nada", async () => {
  const fw = framework("fw", "1.1.0"), proj = projeto();
  await assert.rejects(instalar({ projeto: proj, fonte: fw, alvo: "opencode", toolkits: "jav", sim: true }), /o instalar não instala toolkits — use: sabia toolkits instalar/);
  assert.ok(!fs.existsSync(path.join(proj, ".sabia")) && !saida.some((x) => x.startsWith("[Resumo]")));
  saida = [];
  await assert.rejects(instalar({ projeto: proj, fonte: fw, alvo: "vim", sim: true }), /ferramenta desconhecida: vim/);
  assert.ok(!saida.some((x) => x.startsWith("[Resumo]")));
});

test("índice vazio ou inacessível: o toolkits instalar diz o que conferir e sai 1", async () => {
  const r = await rodar(["toolkits", "instalar", "--indice", escrever(path.join(raiz, "vazio"), { "index.json": { toolkits: [] } })]);
  assert.equal(r.codigo, 1);
  assert.equal(r.erro, "sabia: nenhum toolkit nos índices — confira o --indice ou ~/.sabia/indices.json");
});

test("toolkits indice: nenhum índice no código; configura, lista, recusa o que não abre e tira", async () => {
  const f = path.join(home, ".sabia/indices.json");
  await assert.rejects(instalarToolkits(["java"], { sim: true }), /nenhum índice de toolkits configurado — configure com: sabia toolkits indice/);
  assert.equal((await rodar(["toolkits", "indice"])).codigo, 0);
  assert.match(logs.at(-1), /^nenhum índice de toolkits configurado/);
  const indice = escrever(path.join(raiz, "idx"), {
    "index.json": { nome: "idx", toolkits: [{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }] },
  });
  toolkit(path.join(indice, "batch-alfa"));
  assert.equal((await rodar(["toolkits", "indice", indice])).codigo, 0);
  assert.equal(logs.at(-1), `índice configurado: ${indice} (1 toolkit)`);
  assert.deepEqual(JSON.parse(fs.readFileSync(f, "utf8")), [indice]);
  assert.equal((await rodar(["toolkits", "indice", indice])).codigo, 0);
  assert.equal(logs.at(-1), `${indice} já está nos índices`);
  // o configurado vale sem --indice
  assert.equal((await rodar(["toolkits", "instalar", "batch-alfa", "-y"])).codigo, 0);
  assert.ok(fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/toolkit.json")));
  // o que não abre não é gravado
  assert.equal((await rodar(["toolkits", "indice", path.join(raiz, "nao-existe")])).codigo, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(f, "utf8")), [indice]);
  assert.equal((await rodar(["toolkits", "indice", "rm", indice])).codigo, 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(f, "utf8")), []);
  assert.equal((await rodar(["toolkits", "indice", "rm", indice])).codigo, 1);
});

test("o índice público vem no Sabiá: junta-se aos da pessoa, depois deles; sai com rm e volta ao ser configurado", async () => {
  const f = path.join(home, ".sabia/indices.json");
  const pub = escrever(path.join(raiz, "pub"), { "index.json": { nome: "pub", toolkits: [{ nome: "ecc-x", versao: "2.2.3", fonte: { caminho: "./ecc-x" } }] } });
  const casa = escrever(path.join(raiz, "casa"), { "index.json": { nome: "casa", toolkits: [{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }] } });
  toolkit(path.join(pub, "ecc-x"), { nome: "ecc-x", versao: "2.2.3" });
  toolkit(path.join(casa, "batch-alfa"));
  process.env.SABIA_INDICE_PADRAO = pub;
  try {
    assert.equal((await rodar(["toolkits", "indice"])).codigo, 0);
    assert.equal(logs.at(-1), `${pub}  (o público, que vem no Sabiá)`);
    // a lista antiga (só os da casa) ganha o público, sem regravar
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify([casa]));
    assert.equal((await rodar(["toolkits", "listar", "--json"])).codigo, 0);
    assert.deepEqual(JSON.parse(logs.at(-1)).map((x) => x.nome), ["batch-alfa", "ecc-x"]);
    assert.equal((await rodar(["toolkits", "indice", "rm", pub])).codigo, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(f, "utf8")), { padrao: false, indices: [casa] });
    assert.equal((await rodar(["toolkits", "indice"])).codigo, 0);
    assert.equal(logs.at(-1), casa);
    assert.equal((await rodar(["toolkits", "indice", pub])).codigo, 0);
    assert.deepEqual(JSON.parse(fs.readFileSync(f, "utf8")), [casa]);
  } finally { process.env.SABIA_INDICE_PADRAO = ""; }
});

test("sem índice configurado, o instalar no terminal pergunta o endereço do repositório do índice e o grava", async () => {
  const indice = escrever(path.join(raiz, "idx"), {
    "index.json": { nome: "idx", toolkits: [{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }] },
  });
  toolkit(path.join(indice, "batch-alfa"));
  respostas = [indice, true];
  assert.equal((await rodar(["toolkits", "instalar", "batch-alfa"])).codigo, 0);
  assert.ok(saida.some((x) => x.startsWith("? Endereço do repositório do índice")));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(home, ".sabia/indices.json"), "utf8")), [indice]);
  assert.ok(fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/toolkit.json")));
  // com -y não pergunta: diz como configurar
  fs.rmSync(path.join(home, ".sabia/indices.json"));
  saida = [];
  const r = await rodar(["toolkits", "instalar", "outro", "-y"]);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /nenhum índice de toolkits configurado — configure com: sabia toolkits indice/);
  assert.ok(!saida.some((x) => x.startsWith("?")));
});

test("índice que não abre não impede o instalar de achar o toolkit nos outros", async () => {
  const indice = escrever(path.join(raiz, "idx"), {
    "index.json": { nome: "idx", toolkits: [{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }] },
  });
  toolkit(path.join(indice, "batch-alfa"));
  escrever(path.join(home, ".sabia"), { "indices.json": [path.join(raiz, "sumiu"), indice] });
  assert.equal((await rodar(["toolkits", "instalar", "batch-alfa", "-y"])).codigo, 0);
  assert.ok(fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/toolkit.json")));
});

test("opção desconhecida é recusada; o toolkits -h só mostra as opções do grupo", async () => {
  assert.throws(() => lerArgs(["toolkits", "instalar", "--froce", "java"]), /opção desconhecida --froce — veja: sabia toolkits -h/);
  assert.throws(() => lerArgs(["instalar", "-x"]), /opção desconhecida -x — veja: sabia instalar -h/);
  assert.equal((await rodar(["toolkits", "instalar", "--froce", "java"])).codigo, 1);
  assert.equal((await rodar(["toolkits", "-h"])).codigo, 0);
  assert.ok(!/-t, --toolkits|--sem-mcp/.test(logs.at(-1)) && /-y, --sim/.test(logs.at(-1)));
});

test("mcp.json: cada MCP numa versão fixa, nunca @latest", () => {
  const servidores = JSON.parse(fs.readFileSync(path.join(REPO, "mcp.json"), "utf8")).mcpServers;
  for (const [nome, s] of Object.entries(servidores)) assert.match(s.args[0], /^mcp-[a-z]+@\d+\.\d+\.\d+$/, nome);
});

test("schemas: cada um mora em schemas/, com o $id apontando para o próprio arquivo no repositório", () => {
  for (const nome of ["toolkit", "index", "equipe", "acordos", "loop", "perfil"])
    assert.equal(JSON.parse(fs.readFileSync(path.join(REPO, "schemas", `${nome}.schema.json`), "utf8")).$id, `https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/${nome}.schema.json`, nome);
  assert.deepEqual(fs.readdirSync(path.join(REPO, "schemas")).sort(), ["acordos.schema.json", "epico.schema.json", "equipe.schema.json", "ficha.schema.json", "index.schema.json", "loop.schema.json", "perfil.schema.json", "registro.schema.json", "status.schema.json", "toolkit.schema.json"]);
});

test("instalar com o Sabiá já no projeto não instala nada: diz a versão instalada e a mais recente e manda ao atualizar", async () => {
  const proj = projeto();
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode", semMcp: true });
  const antes = fs.readFileSync(path.join(proj, ".sabia/instalacao.json"), "utf8");
  fs.writeFileSync(skill("sa-setup"), "mexi");
  ctx.exec = (cmd, args) => ({ status: 0, stdout: cmd === "npm" && args.join(" ") === "view sabia version" ? "9.9.9\n" : "", stderr: "" });
  saida = []; escolhas = [];
  await instalar({ projeto: proj, fonte: framework("fw2", "1.2.0"), alvo: "kiro", sim: true });
  assert.ok(saida.some((x) => x.startsWith("[O Sabiá já está neste projeto]") && /instalada +1\.1\.0 \(opencode\)/.test(x) && /mais recente +9\.9\.9/.test(x)), saida.join("\n"));
  assert.match(saida.at(-1), /Nada instalado\.\n +→ para levar à 9\.9\.9: npx sabia@latest atualizar\n +→ para acrescentar uma ferramenta: npx sabia atualizar -a/);
  // nada mudou: nem skill, nem registro, nem MCP, e nenhuma pergunta
  assert.equal(fs.readFileSync(skill("sa-setup"), "utf8"), "mexi");
  assert.equal(fs.readFileSync(path.join(proj, ".sabia/instalacao.json"), "utf8"), antes);
  assert.ok(!fs.existsSync(path.join(proj, ".kiro")) && !escolhas.length);
  // sem npm (sem rede): a versão deste sabia
  ctx.exec = () => ({ status: 1, stdout: "", stderr: "" });
  saida = [];
  await instalar({ projeto: proj, fonte: framework("fw2", "1.2.0") });
  assert.ok(saida.some((x) => /mais recente +\d+\.\d+\.\d+ \(este sabia; o npm não respondeu\)/.test(x)));
});

test("atualizar -a acrescenta a ferramenta: as de antes ficam; quem tira é o desinstalar -a", async () => {
  const proj = projeto();
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "kiro", sim: true });
  await atualizar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode", sim: true });
  assert.deepEqual(lerInstalacao(proj).alvos, ["kiro", "opencode"]);
  assert.deepEqual(lerInstalacao(proj).mcp, { kiro: ["elm"], opencode: ["elm"] });
  assert.ok(lerJ(path.join(proj, "opencode.json")).mcp.servers.elm);
  await atualizar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "kiro", sim: true });
  assert.deepEqual(lerInstalacao(proj).alvos, ["kiro", "opencode"]);
  await desinstalar({ projeto: proj, alvo: "opencode", sim: true });
  assert.deepEqual(lerInstalacao(proj).alvos, ["kiro"]);
});

test("atualizar migra o agentes.json sem perguntar, regenera os agentes e o sabia.md com o framework novo e só deixa à pessoa o que não resolve", async () => {
  const proj = projeto({ ".sabia/config/agentes.json": { alvos: ["opencode"], sabia: "1.1.0", equipes: [{ sigla: "pab", nome: "pab", planejamento: ".sabia/planejamento", branch_base: "develop" }],
    agentes: { "sa-desenvolvedor": { skills: ["skill://a"] }, "sa-revisor": { skills: ["skill://b"], mcp: ["x/y"] }, "sa-autopilot": { modelo: "m" } },
    passos: [{ toolkit: "tk", skill: "skills/s/SKILL.md", agente: true }] } });
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode", sim: true, semMcp: true });
  escrever(proj, { ".sabia/sabia.md": "# P\n\n> Gerado pela `sa-setup` (Sabiá 1.1.0) em 2020-01-02. Para mudar: \"atualizar a configuração do Sabiá\".\n\n## Equipes\n\nIntro.\n\n| velha |\n" });
  const gerados = [];
  ctx.gerarAgentes = (o) => { gerados.push(o); return { avisos: ["algo que só a pessoa resolve"], tabelaTipos: [], tocados: [`gravado ${proj}/.opencode/agents/sa-desenvolvedor.md`] }; };
  saida = [];
  await atualizar({ projeto: proj, fonte: framework("fw2", "1.2.0"), sim: true, semMcp: true });
  const cfg = lerJ(path.join(proj, ".sabia/config/agentes.json"));
  assert.deepEqual(cfg.agentes, { "sa-desenvolvedor": { skills: ["skill://a", "skill://b"], mcp: ["x/y"] } });
  assert.deepEqual(cfg.passos, [{ toolkit: "tk", skill: "skills/s/SKILL.md" }]);
  assert.equal(cfg.sabia, "1.2.0");
  // o cabeçalho do sabia.md acompanha a versão, com a data da atualização
  const cab = () => fs.readFileSync(path.join(proj, ".sabia/sabia.md"), "utf8").split("\n")[2];
  const hoje = new Date().toISOString().slice(0, 10);
  assert.equal(cab(), `> Gerado pela \`sa-setup\` (Sabiá 1.2.0) em ${hoje}. Para mudar: "atualizar a configuração do Sabiá".`);
  assert.equal(gerados.length, 1);
  assert.equal(lerJ(path.join(gerados[0].framework, "plugin.json")).version, "1.2.0");  // o framework novo, não o instalado antes
  assert.ok(saida.some((x) => x === "gravado .opencode/agents/sa-desenvolvedor.md"), saida.join("\n"));
  assert.ok(!saida.some((x) => /peça "atualizar os agentes do Sabiá"/.test(x)));
  assert.match(saida.at(-1), /Fica com você:\n +· algo que só a pessoa resolve/);
  // o gerador que recusa: o agentes.json volta, e a recusa fica para a pessoa
  const cfgAntes = fs.readFileSync(path.join(proj, ".sabia/config/agentes.json"), "utf8");
  ctx.gerarAgentes = () => { throw new Error("override inválido"); };
  saida = [];
  await atualizar({ projeto: proj, fonte: framework("fw3", "1.3.0"), sim: true, semMcp: true });
  assert.equal(fs.readFileSync(path.join(proj, ".sabia/config/agentes.json"), "utf8"), cfgAntes);
  assert.match(saida.at(-1), /o gerador dos agentes recusou .*override inválido/);
  assert.equal(lerInstalacao(proj).versao, "1.3.0");
});

test("atualizar faz o commit só do que ele mesmo mudou: o que a pessoa já tinha alterado fica fora; com o índice ocupado, merge no meio, gancho que recusa ou --sem-commit, só orienta", async () => {
  const cfg = { alvos: ["opencode"], equipes: [{ sigla: "pab", nome: "pab", planejamento: ".sabia/planejamento", branch_base: "main" }] };
  const proj = projeto({ ".sabia/config/agentes.json": cfg, "src/a b.txt": "a", "solto.txt": "x" });
  ctx.exec = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: "utf8", ...o });
  ctx.gerarAgentes = () => ({ avisos: [], tabelaTipos: [], tocados: [] });
  const g = (...a) => { const x = spawnSync("git", a, { cwd: proj, encoding: "utf8" }); assert.equal(x.status, 0, x.stderr); return x.stdout.trim(); };
  g("init", "-q", "-b", "main"); g("config", "user.name", "t"); g("config", "user.email", "t@t"); g("config", "commit.gpgsign", "false"); g("config", "core.hooksPath", ".git/hooks");
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "opencode", sim: true, semMcp: true });
  g("add", "-A"); g("commit", "-qm", "inicio");
  const commits = () => Number(g("rev-list", "--count", "HEAD"));
  // a pessoa tem um arquivo alterado e um novo: ficam fora, e continuam como estavam; o arquivo que saiu do framework entra
  escrever(proj, { "src/a b.txt": "da pessoa", "novo.txt": "da pessoa" });
  await atualizar({ projeto: proj, fonte: framework("fw2", "1.2.0", ["sabia", "sa-setup"]), sim: true, semMcp: true });
  assert.equal(commits(), 2);
  assert.equal(g("log", "-1", "--format=%s%b"), "sabia: atualizar para versão 1.2.0");
  assert.deepEqual(g("status", "--porcelain", "-uall").split("\n").sort(), ['?? novo.txt', 'M "src/a b.txt"']);
  const nomes = g("show", "--name-status", "--format=", "HEAD");
  assert.match(nomes, /M\t\.sabia\/instalacao\.json/);
  assert.match(nomes, /D\t\.agents\/skills\/sa-desenvolver\/SKILL\.md/);
  assert.match(saida.at(-1), /→ commit [0-9a-f]+ \(\d+ arquivos\): sabia: atualizar para versão 1\.2\.0 — sem push/);
  assert.ok(!/faça o commit|fora do commit/.test(saida.at(-1)));
  // nada mudou: nenhum commit
  await atualizar({ projeto: proj, fonte: path.join(raiz, "fw2"), semMcp: true });
  assert.equal(commits(), 2);
  assert.match(saida.at(-1), /^já na última versão \(1\.2\.0\)$/);
  // o arquivo da pessoa que o atualizar também muda fica fora, e isso é dito
  escrever(proj, { ".sabia/config/agentes.json": { ...cfg, sabia: "1.2.0", nota: "da pessoa" } });
  await atualizar({ projeto: proj, fonte: framework("fw3", "1.3.0", ["sabia", "sa-setup"]), sim: true, semMcp: true });
  assert.equal(commits(), 3);
  assert.match(saida.at(-1), /fora do commit, porque você já os tinha alterado: \.sabia\/config\/agentes\.json/);
  g("add", "-A"); g("commit", "-qm", "da pessoa");
  // o índice ocupado, o merge no meio e o --sem-commit: a orientação de sempre, e o índice como estava
  const semCommit = async (v, re, o = {}) => {
    const n = commits();
    await atualizar({ projeto: proj, fonte: framework(`fw-${v}`, v, ["sabia", "sa-setup"]), sim: true, semMcp: true, ...o });
    assert.equal(commits(), n);
    assert.match(saida.at(-1), re);
    assert.match(saida.at(-1), /→ faça o commit do que mudou/);
  };
  escrever(proj, { "solto.txt": "y" }); g("add", "solto.txt");
  await semCommit("1.4.0", /sem commit: já havia mudança sua preparada/);
  assert.equal(g("diff", "--cached", "--name-only"), "solto.txt");
  g("add", "-A"); g("commit", "-qm", "da pessoa 2");
  escrever(proj, { ".git/MERGE_HEAD": g("rev-parse", "HEAD") });
  await semCommit("1.5.0", /sem commit: há um merge ou rebase pela metade/);
  fs.rmSync(path.join(proj, ".git/MERGE_HEAD"));
  g("add", "-A"); g("commit", "-qm", "da pessoa 3");
  await semCommit("1.6.0", /^Pronto\.\n +→ faça o commit/, { semCommit: true });
  g("add", "-A"); g("commit", "-qm", "da pessoa 4");
  // várias equipes: a base que ficou com o Sabiá de antes é dita; a que já recebeu a atualização, não
  const eq = (sigla) => ({ sigla, nome: sigla, planejamento: `.sabia/planejamento/${sigla}`, branch_base: `develop-${sigla}` }), agora_ = JSON.parse(fs.readFileSync(path.join(proj, ".sabia/config/agentes.json"), "utf8"));
  escrever(proj, { ".sabia/config/agentes.json": { ...agora_, equipes: [eq("cob"), eq("cat")], integracao: "main" } });
  g("add", "-A"); g("commit", "-qm", "duas equipes"); g("branch", "develop-cob"); g("branch", "develop-cat");
  await atualizar({ projeto: proj, fonte: framework("fw-1.6.1", "1.6.1", ["sabia", "sa-setup"]), sim: true, semMcp: true });
  assert.match(saida.at(-1), /Fica com você:[^]*a atualização está só na main: leve-a a develop-cob \(1\.6\.0\) e develop-cat \(1\.6\.0\), onde as equipes trabalham/);
  g("branch", "-f", "develop-cob"); g("branch", "-f", "develop-cat");
  await atualizar({ projeto: proj, fonte: path.join(raiz, "fw-1.6.1"), semMcp: true });
  assert.ok(!/está só na/.test(saida.at(-1)));
  // o gerador recusou: a atualização está pela metade
  ctx.gerarAgentes = () => { throw new Error("override inválido"); };
  await semCommit("1.7.0", /sem commit: os agentes não foram regenerados/);
  ctx.gerarAgentes = () => ({ avisos: [], tabelaTipos: [], tocados: [] });
  g("add", "-A"); g("commit", "-qm", "da pessoa 5");
  // o gancho do repositório recusa: nada fica preparado
  if (process.platform !== "win32") {
    escrever(proj, { ".git/hooks/pre-commit": "#!/bin/sh\necho 'fora do padrão' >&2\nexit 1\n" });
    fs.chmodSync(path.join(proj, ".git/hooks/pre-commit"), 0o755);
    await semCommit("1.8.0", /sem commit: o git recusou \(fora do padrão\)/);
    assert.equal(g("diff", "--cached", "--name-only"), "");
  }
});

test("sabia toolkits no terminal: o menu mostra a lista num quadro e chama a ação escolhida; em pipe ou com listar, a tabela", async () => {
  const indice = escrever(path.join(raiz, "indice-m"), { "index.json": { nome: "idx", toolkits: [{ nome: "batch-alfa", versao: "1.0.0", fonte: { caminho: "./batch-alfa" } }] } });
  toolkit(path.join(indice, "batch-alfa"));
  const escolhidos = [];
  ctx.escolherUm = async (p) => { escolhidos.push(p); return "sair"; };
  assert.equal(await main(["toolkits", "--indice", indice]), 0);
  assert.ok(saida.some((x) => x.startsWith("[Toolkits · nesta máquina]") && x.includes("batch-alfa")));
  assert.deepEqual(escolhidos[0].opcoes.map((o) => o.valor), ["instalar", "indice", "sair"]);
  assert.ok(!logs.some((x) => x.includes("DESCRIÇÃO")));
  // a ação instalar leva à multisseleção e ao comando de sempre (fora de projeto: baixa para a máquina)
  ctx.escolherUm = async () => "instalar";
  respostas = [["batch-alfa"], true];
  await menuToolkits({ indice });
  assert.ok(fs.existsSync(path.join(home, ".sabia/toolkits/batch-alfa/1.0.0/toolkit.json")));
  // configurar o índice volta ao menu, com a lista já do índice novo
  fs.rmSync(path.join(home, ".sabia/indices.json"), { force: true });
  const acoes = ["indice", "sair"], vistas = [];
  ctx.escolherUm = async (p) => { vistas.push(p.opcoes.map((o) => o.valor)); return acoes.shift(); };
  respostas = [indice];
  saida = [];
  await menuToolkits({});
  assert.equal(vistas.length, 2);
  assert.equal(saida.filter((x) => x.startsWith("[Toolkits")).length, 2);
  assert.ok(saida.filter((x) => x.startsWith("[Toolkits")).at(-1).includes("1.0.0"));
  // listar: a tabela, sem menu
  logs = [];
  assert.equal(await main(["toolkits", "listar", "--indice", indice]), 0);
  assert.ok(logs.some((x) => x.includes("DESCRIÇÃO")));
});

test("F06 atualizar no projeto do Sabiá 2: a sigla é obrigatória; com ela, a equipe, os ADRs em .sabia/adr/ e os ids trocados; de novo, nada", async () => {
  const cfg2 = { produto: ".sabia/planejamento", branch_base: "develop", adr: "docs/adr", alvos: ["kiro"] };
  const proj = projeto({ ".sabia/config/agentes.json": cfg2, ".sabia/planejamento/backlog.md": "# B\n| id | título | tipo | status |\n|---|---|---|---|\n| FT-031 | x | fatia | nova |\n",
    "docs/adr/0007-filas.md": "# 0007\n", ".sabia/config/elm/pa_alfa.json": { ccm: { nome: "Alfa", time: { id: "_T", categoria: { id: "_C" } }, backlog: { id: "_B" } } } });
  const pa = () => JSON.parse(fs.readFileSync(path.join(proj, ".sabia/config/elm/pa_alfa.json"), "utf8")).ccm;
  await instalar({ projeto: proj, fonte: framework("fw", "1.1.0"), alvo: "kiro", sim: true, semMcp: true });
  const cfgDisco = () => JSON.parse(fs.readFileSync(path.join(proj, ".sabia/config/agentes.json"), "utf8"));
  // sem a sigla: -y recusa; no terminal, a resposta vazia também; nada muda
  await assert.rejects(atualizar({ projeto: proj, fonte: framework("fw2", "1.2.0"), sim: true, semMcp: true }), /a sigla da equipe é obrigatória .*--sigla <sigla> -y/);
  respostas = [""];
  await assert.rejects(atualizar({ projeto: proj, fonte: path.join(raiz, "fw2"), semMcp: true }), /sem a sigla, a migração não segue — nada foi alterado/);
  assert.deepEqual([cfgDisco().equipes, lerInstalacao(proj).versao], [undefined, "1.1.0"]);
  assert.ok(pa().time && !pa().equipes);  // sem a sigla, o pa também não muda
  await assert.rejects(atualizar({ projeto: proj, fonte: path.join(raiz, "fw2"), sim: true, sigla: "ft", semMcp: true }), /sigla 'ft'/);
  // com a sigla
  saida = [];
  await atualizar({ projeto: proj, fonte: path.join(raiz, "fw2"), sim: true, sigla: "PAB", semMcp: true });
  assert.deepEqual([cfgDisco().equipes, cfgDisco().adr, cfgDisco().produto], [[{ sigla: "pab", nome: "pab", planejamento: ".sabia/planejamento", branch_base: "develop" }], ".sabia/adr", undefined]);
  assert.ok(fs.existsSync(path.join(proj, ".sabia/adr/pab-0007-filas.md")) && !fs.existsSync(path.join(proj, "docs/adr/0007-filas.md")));
  assert.match(fs.readFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), "utf8"), /^\| pab-ft-031 \| x \|/m);
  assert.ok(saida.some((x) => x.startsWith("[Migração para o Sabiá 3]") && x.includes("ccm.equipes.pab")));
  assert.deepEqual(pa(), { nome: "Alfa", equipes: { pab: { time: { id: "_T", categoria: { id: "_C" } }, backlog: { id: "_B" } } } });  // F12
  assert.ok(!chamadas.some((c) => /push|filter-repo|filter-branch|rebase/.test(c)), chamadas.join("\n"));
  // de novo, sem pergunta nem mudança
  const antes = fs.readFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), "utf8");
  saida = [];
  await atualizar({ projeto: proj, fonte: path.join(raiz, "fw2"), semMcp: true });
  assert.ok(fs.readFileSync(path.join(proj, ".sabia/planejamento/backlog.md"), "utf8") === antes && !saida.some((x) => x.startsWith("? Sigla") || /com a sigla/.test(x)));
});

test("F06 D1: sem a chave equipes, os comandos do projeto recusam e mandam rodar o sabia atualizar", async () => {
  const proj = projeto({ ".sabia/config/agentes.json": { produto: ".sabia/planejamento", branch_base: "develop" } });
  for (const argv of [["status"], ["equipe"], ["metricas"]]) {
    const r = await rodar([...argv, "--projeto", proj]);
    assert.deepEqual([r.codigo, /equipes: uma lista com uma equipe ou mais \(sem ela, rode npx sabia atualizar\)/.test(r.erro)], [1, true], argv.join(" "));
  }
});

test("tags: lista as do backlog com a contagem e os pares parecidos; --parecidas confere as novas", async () => {
  const proj = escrever(path.join(raiz, "tags"), {
    ".sabia/planejamento/backlog.md": "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | tags | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + "| pab-ft-001 | Um | fatia | nova |  |  |  |  | a |  | pagamento, legado |  |  |  |\n| pab-ft-002 | Dois | fatia | nova |  |  |  |  | a |  | pagamento |  |  |  |\n| pab-ft-003 | Três | bug | concluida |  |  |  |  | a |  | pagamneto |  |  |  |\n",
  });
  assert.equal((await rodar(["tags", "--projeto", proj])).codigo, 0);
  assert.equal(logs.at(-1), `${"pagamento".padEnd(30)} 2 itens\n${"legado".padEnd(30)} 1 item\n${"pagamneto".padEnd(30)} 1 item\n\nparecem a mesma (sabia tags --juntar <de> <para>):\n  pagamneto → pagamento`);
  assert.equal((await rodar(["tags", "--projeto", proj, "--parecidas", "Pagamentos, legado", "web"])).codigo, 0);
  assert.equal(logs.at(-1), "pagamentos: nova, parece pagamento (2 itens), pagamneto (1 item)\nlegado: já existe\nweb: nova, sem parecida");
  assert.equal((await rodar(["tags", "--projeto", proj, "--json"])).codigo, 0);
  assert.deepEqual(JSON.parse(logs.at(-1)).parecidas, [{ de: "pagamneto", para: "pagamento", motivo: "digitacao" }]);
  assert.match((await rodar(["tags", "--projeto", proj, "--juntar", "x"])).erro, /use: sabia tags --juntar <de> <para>/);
});

test("roadmap: o JSON da equipe com a previsão; sem roadmap.md, nulo", async () => {
  const proj = escrever(path.join(raiz, "roadmap"), {
    ".sabia/planejamento/backlog.md": "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | relator | ib | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + "| pab-ft-001 | Um | fatia | nova |  |  |  |  | R1 | a |  |  |  |  |\n",
    ".sabia/planejamento/roadmap.md": "# Roadmap\n\n## R1\n\n| Campo | Valor |\n|---|---|\n| Objetivos | a · b |\n| Início | 2026-01-05 |\n| Fim | 2026-02-27 |\n| Concluída em | |\n",
  });
  assert.equal((await rodar(["roadmap", "--json", "--projeto", proj])).codigo, 0);
  const r = JSON.parse(logs.at(-1)).roadmap;
  assert.deepEqual([r.releases[0].objetivos, r.releases[0].itens[0].titulo, r.releases[0].previsao], [["a", "b"], "Um", null]);
  fs.rmSync(path.join(proj, ".sabia/planejamento/roadmap.md"));
  assert.equal((await rodar(["roadmap", "--json", "--projeto", proj])).codigo, 0);
  assert.equal(JSON.parse(logs.at(-1)).roadmap, null);
});

test("o projeto de outra versão: todo comando para e diz o que rodar; só instalar, atualizar, desinstalar e a ajuda seguem", async () => {
  const proj = projeto({ ".sabia/instalacao.json": { versao: "3.9.1", alvos: ["opencode"], skills: {}, mcp: {} } }), erros = [], original = console.error;
  console.error = (x) => erros.push(x);
  try {
    for (const cmd of [["status"], ["painel"], ["planejamento", "conferir"], ["gravar", "commit"], ["loop", "mostrar"], ["toolkits", "listar"], ["roadmap"]]) {
      erros.length = 0;
      assert.equal(await main([...cmd, "--projeto", proj]), 1, cmd.join(" "));
      assert.match(erros.join("\n"), /formato do Sabiá 3\.9\.1, e este é o .*: rode npx sabia atualizar/, cmd.join(" "));
    }
    assert.equal(await main(["status", "-h"]), 0);
    // o desinstalar segue: recusa só por falta do sim
    erros.length = 0; ctx.interativo = false;
    try { await main(["desinstalar", "--projeto", proj]); } finally { ctx.interativo = true; }
    assert.doesNotMatch(erros.join("\n"), /formato do Sabiá/);
    // o mais novo que o CLI não volta atrás
    escrever(proj, { ".sabia/instalacao.json": { versao: "99.0.0", alvos: ["opencode"], skills: {}, mcp: {} } });
    await assert.rejects(atualizar({ projeto: proj, sim: true, semMcp: true }), /npx sabia@99\.0\.0/);
  } finally { console.error = original; }
});

test("--fonte de outra versão é recusado: as skills e os arquivos ficariam em formatos diferentes", () => {
  assert.throws(() => conferirVersao({ versao: "3.8.0", fonte: "/x/sabia" }), /tem o Sabiá 3\.8\.0, e este é o .*npx sabia@3\.8\.0/);
});

test("ajuda: cada comando do menu fica separado da descrição dele", () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL("./sabia.mjs", import.meta.url)), "-h"], { encoding: "utf8" });
  assert.match(r.stdout, /sabia planejamento conferir {2}confere/);
});
