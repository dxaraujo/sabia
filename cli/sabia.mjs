#!/usr/bin/env node
// Sabiá CLI — instala, atualiza e desinstala o Sabiá no projeto, para o Kiro e o opencode, cuida dos toolkits e explica a
// rota (`sabia rota`). No projeto: as skills compiladas em
// .agents/skills/, os MCPs no arquivo de cada ferramenta e o registro em .sabia/instalacao.json (com o hash de cada
// skill e os MCPs criados): atualizar e desinstalar mexem só no que está lá. ~/.sabia/ guarda os toolkits baixados, os
// índices e o inventário da instalação antiga na pasta do usuário. Node 18+ e o @clack/prompts (as linhas ┌ ◇ └).
import { cancel, confirm, intro, isCancel, log, multiselect, note, outro, select, spinner, text, updateSettings } from "@clack/prompts";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { frameworkDoProjeto, frameworkEmbutido, gravarInstalacao, INSTALACAO, lerInstalacao, versaoDe } from "./framework.mjs";
import { AGENTES_DO_PAPEL, PASTAS_DE_SKILLS, SKILLS_DO_PROJETO, pastasDasSkills, baseDe as baseDaCopia, copiaDe, ganchoDe, gerarProjeto, migrarCfg, tabelaDeEquipes } from "./agentes.mjs";
import { atualizar as atualizarRepo, baseEm, clonar as clonarRepo, estadoDe, lerRepositorios, noRepositorio, tabelaDeRepositorios } from "./repositorios.mjs";
import { SABIA2, SEM_PERFIL, baseDoCfg, descreverEquipe, ehSabia2, equipeAtiva, equipeDoCli, equipesDe, lerEquipes, planDe, sugerirPerfil } from "./equipes.mjs";
import { entrada } from "./entrada.mjs";
import { conferirPlanejamento, linhaDoProblema, textoDaConferencia, textoDosTamanhos } from "./conferencia.mjs";
import { COMANDOS_GRAVAR } from "./gravar.mjs";
import { COMANDOS_REQUISITOS } from "./requisitos.mjs";
import { AUTONOMIAS, PERFIL, gravarPerfil, lerPerfil, raizDoPerfil } from "./perfil.mjs";
import { gravarModo, modoAMigrar, tipoDe } from "./modo.mjs";
import { ORIENTACAO, cfgComEquipe, cfgDe, conferirPas, converterPas, levantamento, moverAdrs, orientacao, verificar as verificarMigracao, virarChave } from "./migracao.mjs";
import { aplicarEquipe, conferirSigla, mensagemDoCommit, planoDaEquipe } from "./nova-equipe.mjs";
import { metricasDoProjeto, secaoMetricas } from "./metricas.mjs";
import { statusDoProjeto, lerTexto, comFimDeLinha, trabalhoDe } from "./status.mjs";
import { abrirPainel } from "./painel.mjs";
import { executar, identidade, releasesParaColuna, usuarioDaMaquina } from "./acoes.mjs";
import { cronogramaDoProjeto, preencherDependes, textoDoCronograma } from "./cronograma.mjs";
import { projetoDoRascunho, textoDoProjeto } from "./projeto.mjs";
import { lerAlvo, textoDoAlvo } from "./alvo.mjs";
import { atualizarDaExtracao, batimentoDoProjeto, lerMapa, licoesDaAnterior, mapaDoProjeto, textoDaAtualizacao, textoDasLicoes, textoDoBatimento, textoParaOReversa } from "./mapa.mjs";
import { gradeDe, lerMolde, sugestoesDe, textoDaGrade, textoDasSugestoes } from "./molde.mjs";
import { gerarPlanilha, lerPlanilha, textoDaVolta } from "./planilha.mjs";
import { sincroniaDoProjeto, textoDaSincronia } from "./sincronia.mjs";
import { coberturaDoProjeto, lerExtracao, pastaDaExtracao, textoDoInventario } from "./reversa.mjs";
import { itensDoBacklog, lerRoadmap, releasesDosItens, roadmapDoProjeto } from "./roadmap.mjs";
import { abrirAcompanhamento, dadosDoAcompanhamento } from "./acompanhamento.mjs";
import { paresParecidos, tagsEmUso, tagsParecidas, normalizarTag, usoDaTag } from "./tags.mjs";
import { COMANDOS_LOOP, passosDoFluxo } from "./loop.mjs";
import { carregar, compilar, versaoMenor, grafoAscii, LEGENDA, partes, temDesvio, validarToolkitFonte, errosDaDescricao, validarSkillsDaPasta, LIMITE_DESCRICAO, medir } from "./compilar.mjs";

const VERSAO = JSON.parse(fs.readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;
const REPO = "https://github.com/dxaraujo/sabia.git";
const ALVOS = ["kiro", "opencode"];
const NOME = [
  "                               ▄▄▀",
  "███████╗ █████╗ ██████╗ ██╗ █████╗",
  "██╔════╝██╔══██╗██╔══██╗██║██╔══██╗",
  "███████╗███████║██████╔╝██║███████║",
  "╚════██║██╔══██║██╔══██╗██║██╔══██║",
  "███████║██║  ██║██████╔╝██║██║  ██║",
  "╚══════╝╚═╝  ╚═╝╚═════╝ ╚═╝╚═╝  ╚═╝",
];
// o sabiá do sabia-site/logo.svg: as sete facetas (uma por etapa) e o bico, cinza para aparecer no fundo escuro
const SABIA = [
  ["#00BBCE", [56, 57, 70, 42, 90, 38, 104, 46, 106, 62, 84, 74, 57, 70]],
  ["#B2D235", [84, 74, 106, 62, 118, 74, 116, 92, 92, 94]],
  ["#0786E3", [57, 70, 84, 74, 92, 94, 86, 122, 70, 112, 60, 92]],
  ["#2C5168", [92, 94, 116, 92, 134, 108, 112, 124, 86, 122]],
  ["#76B043", [86, 122, 112, 124, 132, 152, 118, 170, 94, 146]],
  ["#FAA61A", [134, 108, 150, 128, 150, 154, 132, 152, 112, 124]],
  ["#0094AD", [132, 152, 150, 154, 180, 196, 164, 198]],
  ["#8A8F8C", [36, 64, 56, 57, 57, 70]],
];

function noSabia(x, y, p) {
  let d = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) d = !d;
  return d;
}

/** O sabiá em meio-blocos coloridos: cada caractere são dois pixels de `passo` unidades do SVG. */
function desenharSabia(cor, passo = 13) {
  // pixel: a cor que mais aparece em 4x4 amostras; vazio se menos da metade cai no sabiá
  const pixel = (cx, cy) => {
    if (Math.hypot(cx - 82, cy - 54) < passo * 0.55) return "#0E1210"; // o olho
    const n = {};
    for (let i = 0; i < 16; i++) {
      const x = cx + ((i % 4) + 0.5 - 2) * (passo / 4), y = cy + (Math.floor(i / 4) + 0.5 - 2) * (passo / 4);
      const c = SABIA.find(([, p]) => noSabia(x, y, p))?.[0];
      if (c) n[c] = (n[c] || 0) + 1;
    }
    const total = Object.values(n).reduce((a, b) => a + b, 0);
    return total >= 8 ? Object.entries(n).sort((a, b) => b[1] - a[1])[0][0] : null;
  };
  const linhas = [];
  for (let y = 36; y < 200; y += 2 * passo) {
    let l = "";
    for (let x = 34; x < 182; x += passo) {
      const a = pixel(x + passo / 2, y + passo / 2), b = pixel(x + passo / 2, y + 1.5 * passo);
      l += !a && !b ? " " : !b ? cor(a) + "▀\x1b[0m" : !a ? cor(b) + "▄\x1b[0m" : cor(a) + cor(b, true) + "▀\x1b[0m";
    }
    linhas.push(l);
  }
  while (!linhas.at(-1).trim()) linhas.pop();
  return linhas;
}

/** Sem terminal ou com NO_COLOR, só o nome; senão o sabiá ao lado, em 24 bits ou nos 256 tons. */
export function banner({ cores = process.stdout.isTTY && !process.env.NO_COLOR, bits24 = /truecolor|24bit/.test(process.env.COLORTERM ?? "") } = {}) {
  if (!cores) return "\n" + NOME.join("\n");
  const cor = (h, fundo) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    return `\x1b[${fundo ? 48 : 38};` + (bits24 ? `2;${r};${g};${b}m` : `5;${16 + 36 * Math.round(r / 51) + 6 * Math.round(g / 51) + Math.round(b / 51)}m`);
  };
  const desenho = desenharSabia(cor), largura = [...desenho[0]].filter((c) => " ▀▄".includes(c)).length;
  const texto = [...NOME.map((l) => `\x1b[1m${l}\x1b[0m`), "", `\x1b[2mengenharia agêntica, da ideia ao resultado aceito  v${VERSAO}\x1b[0m`];
  return "\n" + texto.map((t, i) => (desenho[i] ?? " ".repeat(largura)) + "  " + t).join("\n");
}
const BANNER = banner();

/** Esc, Ctrl+C ou "não" no confirm: as perguntas vêm antes de qualquer gravação, então nada mudou. */
export class Cancelado extends Error {}

// o que o clack escreve sozinho (Ctrl+C no meio do spinner, por exemplo) sai em português
updateSettings({ messages: { cancel: "cancelado — nada foi alterado", error: "falhou" } });
let quadroAberto = false;  // ┌ sem └: o erro do main fecha o quadro

// trocáveis nos testes
export const ctx = {
  exec: (cmd, args, opcoes = {}) => spawnSync(cmd, args, { encoding: "utf8", ...opcoes }),
  gerarAgentes: gerarProjeto,
  log: (...xs) => console.log(...xs),
  interativo: Boolean(process.stdin.isTTY && process.stdout.isTTY && !process.env.CI),
  /** Multisseleção. opcoes: [{ valor, rotulo, dica, marcado }]; devolve a lista dos valores marcados. */
  escolher: async ({ mensagem, opcoes, minimo = 0 }) => {
    const options = opcoes.map((o) => ({ value: o.valor, label: o.rotulo, hint: o.dica }));
    for (;;) {
      // o required do clack avisa em inglês: a regra do mínimo fica aqui
      const r = await multiselect({ message: `${mensagem} (espaço marca · a marca todas · enter confirma)`, options, required: false,
        initialValues: opcoes.filter((o) => o.marcado).map((o) => o.valor) });
      if (isCancel(r)) throw new Cancelado();
      if (r.length >= minimo) return r;
      log.warn(`marque pelo menos ${minimo}`);
    }
  },
  /** Escolha de uma opção. opcoes: [{ valor, rotulo, dica }]; devolve o valor escolhido. */
  escolherUm: async ({ mensagem, opcoes }) => {
    const r = await select({ message: mensagem, options: opcoes.map((o) => ({ value: o.valor, label: o.rotulo, hint: o.dica })) });
    if (isCancel(r)) throw new Cancelado();
    return r;
  },
  /** Texto livre; vazio devolve "". */
  perguntar: async (mensagem, exemplo) => {
    const r = await text({ message: mensagem, placeholder: exemplo });
    if (isCancel(r)) throw new Cancelado();
    return (r ?? "").trim();
  },
  confirmar: async (mensagem, padrao) => {
    const r = await confirm({ message: mensagem, initialValue: padrao, active: "Sim", inactive: "Não" });
    if (isCancel(r)) throw new Cancelado();
    return r;
  },
  tela: {
    abrir: (t) => { if (quadroAberto) return log.step(t); quadroAberto = true; intro(t); },
    fechar: (t) => { quadroAberto = false; outro(t); },
    passo: (t) => log.step(t),
    ok: (t) => log.message(t, { symbol: "✓" }),
    aviso: (t) => log.warn(t),
    marca: (simbolo, t) => log.message(t, { symbol: simbolo }),
    nota: (t, titulo) => note(t, titulo),
    cancelar: (t) => { quadroAberto = false; cancel(t); },
    /** `fn` é síncrona (o git roda com spawnSync): o spinner não gira, mas mostra o que está acontecendo. */
    esperar(texto, fn, fim) {
      if (!ctx.interativo) { const r = fn(); log.step(fim(r)); return r; }
      const s = spinner({ cancelMessage: texto });  // Ctrl+C: o passo fica riscado e o main diz "cancelado"
      s.start(texto);
      try { const r = fn(); s.stop(fim(r)); return r; } catch (e) { s.error(texto); throw e; }
    },
  },
};

const qt = (n, nome) => `${n} ${nome}${n === 1 ? "" : "s"}`;

/** Antes de mexer no disco: -y vale como sim; sem terminal, erro com o comando a rodar (o da pessoa, com as flags dela,
 * quando veio do main); "não" cancela. */
async function confirmar(opcoes, texto, padrao, uso) {
  if (opcoes.sim) return;
  if (!ctx.interativo) throw new Error(`preciso confirmar e não há terminal — use: ${opcoes.linha ?? uso} -y`);
  if (!(await ctx.confirmar(texto, padrao))) throw new Cancelado();
}

/** A cópia mantida por ter sido alterada à mão aparece com ✎; `forcar` diz o que o --forcar faria com ela. */
const alterada = (k, forcar = "sobrescreve") => `${k} alterada à mão — mantida (--forcar ${forcar})`;
function mostrar({ texto, mantidos = [] }, forcar) {
  ctx.tela.passo(texto);
  for (const k of mantidos) ctx.tela.marca("✎", alterada(k, forcar));
}

/** As cópias que o apagar() manteria (alteradas à mão), sem apagar nada: para a prévia do remover e do desinstalar. */
const ficariam = (copias, opcoes, raiz = null) => (opcoes.forcar ? [] : Object.keys(copias).filter((k) => alteradosAMao(destinoDe(k, raiz), copias[k]).length));

// ---------- caminhos e inventário ----------

const home = () => os.homedir();
const sabia = (...p) => path.join(home(), ".sabia", ...p);
/** Caminho no inventário: relativo ao home, com `~/`, para ser o mesmo em qualquer máquina. */
export const curto = (p) => (p.startsWith(home() + path.sep) ? "~/" + path.relative(home(), p).split(path.sep).join("/") : p);
export const longo = (p) => (p.startsWith("~/") ? path.join(home(), ...p.slice(2).split("/")) : p);


export function lerInventario() {
  const f = sabia("inventario.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : { versao: 1, framework: null, alvos: {}, toolkits: {} };
}

export function gravarInventario(inv) {
  fs.mkdirSync(sabia(), { recursive: true });
  fs.writeFileSync(sabia("inventario.json"), JSON.stringify(inv, null, 2) + "\n");
}

// ---------- cópias com hash ----------

function arquivos(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? arquivos(p, base) : [path.relative(base, p).split(path.sep).join("/")];
  });
}

export function hashes(dir) {
  return Object.fromEntries(arquivos(dir).sort().map((f) => [f, createHash("sha256").update(fs.readFileSync(path.join(dir, f))).digest("hex")]));
}

/** Um hash só para a pasta inteira (o registro do projeto, que vai para o git, guarda um por skill). */
export const resumoDe = (mapa) => createHash("sha256").update(JSON.stringify(Object.entries(mapa).sort())).digest("hex");

/** O que mudou na cópia desde que foi registrada: arquivos alterados, novos e apagados à mão. Registrada com um hash só
 * (o do projeto), diz só se mudou: ["*"]. */
export function alteradosAMao(dir, registrado) {
  if (!fs.existsSync(dir)) return [];
  const atual = hashes(dir);
  if (typeof registrado === "string") return resumoDe(atual) === registrado ? [] : ["*"];
  return [...new Set([...Object.keys(atual), ...Object.keys(registrado)])].filter((f) => atual[f] !== registrado[f]);
}

/** A chave de uma cópia: no projeto (`raiz`), o caminho relativo a ele; na pasta do usuário, com `~/`. */
const chaveDe = (destino, raiz = null) => (raiz ? path.relative(raiz, destino).split(path.sep).join("/") : curto(destino));
const destinoDe = (chave, raiz = null) => (raiz ? path.join(raiz, ...chave.split("/")) : longo(chave));

/**
 * Copia `origem` para `destino` e registra em `copias` (a chave do destino → hashes). Destino que existe e não está no
 * inventário é de outra pessoa ou ferramenta: recusa, salvo `forcar`. Cópia alterada à mão: mantida, salvo `forcar`.
 * Devolve "copiado" ou "mantido".
 */
export function copiar(origem, destino, copias, { forcar = false, raiz = null } = {}) {
  const chave = chaveDe(destino, raiz);
  if (fs.existsSync(destino)) {
    if (!copias[chave] && !forcar) throw new Error(`${chave} já existe e não foi instalado pelo Sabiá (use --forcar para sobrescrever)`);
    if (!forcar && alteradosAMao(destino, copias[chave]).length) return "mantido";
    fs.rmSync(destino, { recursive: true, force: true });
  }
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.cpSync(origem, destino, { recursive: true });
  copias[chave] = hashes(destino);
  return "copiado";
}

/** Apaga as cópias registradas; a alterada à mão fica, salvo `forcar`. Devolve as mantidas. */
export function apagar(copias, { forcar = false, raiz = null } = {}) {
  const mantidos = [];
  for (const [chave, registrado] of Object.entries(copias)) {
    const destino = destinoDe(chave, raiz);
    if (!forcar && alteradosAMao(destino, registrado).length) { mantidos.push(chave); continue; }
    fs.rmSync(destino, { recursive: true, force: true });
    delete copias[chave];
  }
  return mantidos;
}

// ---------- git e fontes ----------

function git(args, cwd) {
  const r = ctx.exec("git", args, { cwd });
  if (r.signal === "SIGINT") throw new Cancelado();  // Ctrl+C no clone: o git morre antes de qualquer gravação
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${(r.stderr || r.error?.message || "").trim()}`);
  return (r.stdout || "").trim();
}

/** `<url ou pasta>[@ref]` — o `@` da ref vem depois do último `/` e do último `:` (não confunde com `git@host:`). */
export function separarRef(fonte) {
  const i = fonte.lastIndexOf("@");
  return i > fonte.lastIndexOf("/") && i > fonte.lastIndexOf(":") && i > 0 ? [fonte.slice(0, i), fonte.slice(i + 1)] : [fonte, null];
}

/**
 * Baixa `url` (ou copia a pasta local) na `ref`, confere o `sha` e devolve { pasta, sha }. Clona com o git da
 * pessoa (credencial, SSH, CA), sem submódulos; nunca guarda token nem executa nada do que baixou.
 */
// as cópias baixadas são lidas e copiadas para ~/.sabia durante o comando; somem quando o processo termina
const temporarios = new Set();
process.on("exit", () => { for (const t of temporarios) fs.rmSync(t, { recursive: true, force: true }); });

export function baixar(url, { ref = null, sha = null, subpasta = null, pastas = null } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-"));
  temporarios.add(tmp);
  const repo = path.join(tmp, "repo");
  let atual = null;
  if (fs.existsSync(url) && fs.statSync(url).isDirectory()) {
    const topo = ctx.exec("git", ["rev-parse", "--show-toplevel"], { cwd: url });
    if (ref) {
      // com @ref, a pasta vem do commit (git archive), não da árvore de trabalho; ref inexistente é recusada
      if (topo.status !== 0) throw new Error(`${url}: @${ref} pede uma pasta dentro de um repositório git`);
      atual = git(["rev-parse", "--verify", `${ref}^{commit}`], url);
      const rel = path.relative(fs.realpathSync(topo.stdout.trim()), fs.realpathSync(url)).split(path.sep).join("/");
      const tar = path.join(tmp, "a.tar");
      git(["archive", "--format=tar", "-o", tar, rel ? `${atual}:${rel}` : atual], url);
      fs.mkdirSync(repo);
      const r = ctx.exec("tar", ["-xf", tar, "-C", repo]);
      if (r.status !== 0) throw new Error(`tar: ${(r.stderr || "").trim()}`);
    } else {
      if (topo.status === 0 && topo.stdout?.trim()) {
        // a árvore de trabalho como o git a vê: os versionados (com a alteração ainda sem commit) e os novos que o
        // .gitignore não exclui; o node_modules, as configurações locais e o resto do ignorado ficam de fora
        const r = ctx.exec("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: url, maxBuffer: 64 * 1024 * 1024 });
        if (r.status !== 0) throw new Error(`git ls-files: ${(r.stderr || "").trim()}`);
        fs.mkdirSync(repo);
        for (const rel of r.stdout.split("\0").filter(Boolean)) {
          const o = path.join(url, rel);
          if (!fs.existsSync(o) || !fs.lstatSync(o).isFile()) continue;  // apagado sem commit, ou link
          fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
          fs.copyFileSync(o, path.join(repo, rel));
        }
        atual = git(["rev-parse", "HEAD"], url);
      } else {
        fs.cpSync(url, repo, { recursive: true, filter: (f) => ![".git", "node_modules"].includes(path.basename(f)) });
        if (topo.status === 0) atual = git(["rev-parse", "HEAD"], url) || null;
      }
    }
  } else {
    // sem a conversão de fim de linha do Windows: a fonte e o toolkit ficam com LF, como no repositório
    // com `pastas` (as skills de uma receita), o clone parcial traz só elas; git antigo sem o filtro cai no clone raso
    const base = ["-c", "core.autocrlf=false", "clone", "--quiet", "--depth", "1", "--no-recurse-submodules", ...(ref ? ["--branch", ref] : [])];
    const parcial = pastas?.length && ctx.exec("git", [...base, "--filter=blob:none", "--sparse", url, repo]).status === 0
      && ctx.exec("git", ["-C", repo, "sparse-checkout", "set", "--", ...pastas]).status === 0;
    if (!parcial) { fs.rmSync(repo, { recursive: true, force: true }); git([...base, url, repo]); }
    atual = git(["rev-parse", "HEAD"], repo);
    fs.rmSync(path.join(repo, ".git"), { recursive: true, force: true });
  }
  if (sha && !(atual || "").startsWith(sha)) throw new Error(`${url}@${ref}: sha ${atual} ≠ ${sha} esperado no índice`);
  const pasta = subpasta ? path.join(repo, dentro(subpasta, url)) : repo;
  if (!fs.existsSync(pasta)) throw new Error(`${url}: não há a subpasta ${subpasta}`);
  return { pasta, sha: atual };
}

/** Caminho do manifesto preso à pasta: relativo, com `/`, sem `..`. */
export function dentro(caminho, de) {
  if (typeof caminho !== "string" || /^([/\\~]|[A-Za-z]:)/.test(caminho) || caminho.includes("\\") || caminho.split("/").includes(".."))
    throw new Error(`${de}: caminho fora da pasta: ${caminho}`);
  return caminho;
}

// ---------- framework ----------

const skillsDoFluxo = (fw) => fs.readdirSync(path.join(fw, "skills")).filter((d) => d === "sabia" || d.startsWith("sa-"));

/** No Windows o comando instalado pelo npm é um `.cmd`, que só roda pelo shell; o nome vem sempre do código. */
function temComando(cmd) {
  const r = ctx.exec(cmd, ["--version"], process.platform === "win32" && !path.isAbsolute(cmd) ? { shell: true } : {});
  return !r.error && r.status === 0;
}

// A instalação antiga, na pasta do usuário (o power do Kiro, ~/.config/opencode/skills e os MCPs do opencode): só o
// `sabia desinstalar --global` mexe nela. O power sem o kiro-cli fica em ~/.kiro/powers/installed/<nome>, com o nome
// no installed.json.
const pastaKiro = (...p) => path.join(home(), ".kiro", ...p);
const powersDoKiro = () => { try { const j = JSON.parse(fs.readFileSync(pastaKiro("powers", "installed.json"), "utf8")); return Array.isArray(j?.installedPowers) ? j : { ...j, installedPowers: [] }; } catch { return { installedPowers: [] }; } };
const gravarPowers = (j) => { fs.mkdirSync(pastaKiro("powers"), { recursive: true }); fs.writeFileSync(pastaKiro("powers", "installed.json"), JSON.stringify(j, null, 2) + "\n"); };
function tirarPowerDaPasta(nome) {
  const j = powersDoKiro();
  fs.rmSync(pastaKiro("powers", "installed", nome), { recursive: true, force: true });
  if (j.installedPowers.some((x) => x?.name === nome)) gravarPowers({ ...j, installedPowers: j.installedPowers.filter((x) => x?.name !== nome) });
}

// o opencode desktop (macOS) traz o CLI dentro do app, fora do PATH
export const OPENCODE_APP = "/Applications/OpenCode.app/Contents/Resources/opencode-cli";

/** O comando do opencode: o do PATH ou o que vem no app desktop; null sem nenhum. */
export function comandoOpencode() {
  if (temComando("opencode")) return "opencode";
  return fs.existsSync(OPENCODE_APP) && temComando(OPENCODE_APP) ? OPENCODE_APP : null;
}

/** As ferramentas do projeto (.kiro/, .opencode/, opencode.json) ou da máquina (o kiro-cli ou a ~/.kiro da IDE; o opencode). */
export function detectarAlvos(raiz = process.cwd()) {
  const tem = (...ps) => ps.some((p) => fs.existsSync(path.join(raiz, p)));
  return ALVOS.filter((a) => (a === "kiro" ? tem(".kiro") || temComando("kiro-cli") || fs.existsSync(pastaKiro())
    : tem(".opencode", "opencode.json", "opencode.jsonc") || comandoOpencode()));
}

const DICA_ALVO = { kiro: ".kiro/agents e os MCPs em .kiro/settings/mcp.json", opencode: ".opencode/agents e os MCPs no opencode.json" };

/** --alvo; com -y, as detectadas; senão, no terminal, a multisseleção de todas, com as do projeto marcadas. */
async function escolherAlvos(opcoes, uso = "sabia instalar", atuais = [], raiz = process.cwd()) {
  if (opcoes.alvo) {
    const alvos = opcoes.alvo.split(",").filter(Boolean);
    const fora = alvos.filter((a) => !ALVOS.includes(a));
    if (fora.length || !alvos.length) throw new Error(`ferramenta desconhecida: ${fora.join(", ")} (use ${ALVOS.join(", ")})`);
    return [...new Set(alvos)];
  }
  const achadas = detectarAlvos(raiz);
  if (opcoes.sim) {
    const alvos = atuais.length ? atuais : achadas;
    if (!alvos.length) throw new Error(`nenhuma ferramenta achada (Kiro, opencode) — use: ${opcoes.linha ?? uso} -a opencode -y`);
    ctx.tela.passo(`Instalando para: ${alvos.join(", ")}`);
    return alvos;
  }
  if (!ctx.interativo) throw new Error(`preciso escolher as ferramentas e não há terminal — use: ${opcoes.linha ?? uso} -a opencode -y`);
  return ctx.escolher({ mensagem: "Para quais ferramentas?", multi: true, minimo: 1,
    opcoes: ALVOS.map((a) => ({ valor: a, rotulo: a, dica: `${DICA_ALVO[a]}${achadas.includes(a) ? "" : " · não achado"}${atuais.includes(a) ? " · já instalado (fica; para tirar: sabia desinstalar -a " + a + ")" : ""}`, marcado: atuais.includes(a) })) });
}

function servidoresMcp(fw) {
  const f = path.join(fw, "mcp.json");
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")).mcpServers ?? {} : {};
}

/** JSONC → JSON: sem os comentários e as vírgulas finais (as strings ficam como estão). */
const semComentarios = (t) => t.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, s) => s || "").replace(/,(\s*[}\]])/g, "$1");
const temComentario = (t) => t.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, s) => s || "") !== t;

function configOpencode() {
  return ["opencode.jsonc", "opencode.json"].map((f) => path.join(home(), ".config", "opencode", f)).find((f) => fs.existsSync(f));
}

/** Quais MCPs existem no opencode da pasta do usuário (lê o JSONC sem os comentários). */
export function mcpsDoOpencode() {
  const arq = configOpencode();
  if (!arq) return [];
  const c = JSON.parse(semComentarios(fs.readFileSync(arq, "utf8")));
  return Object.keys(c.mcp?.servers || c.mcp || {});
}

/** O opencode 2.x não tem `mcp remove`: tira do arquivo se ele é JSON puro; com comentários, não o reescreve e avisa. */
function tirarMcpDoOpencode(nome) {
  const arq = configOpencode();
  if (!arq) return;
  try {
    const c = JSON.parse(fs.readFileSync(arq, "utf8"));
    const servidores = c.mcp?.servers || c.mcp || {};
    delete servidores[nome];
    fs.writeFileSync(arq, JSON.stringify(c, null, 2) + "\n");
  } catch {
    ctx.tela.aviso(`opencode: tire o MCP ${nome} de mcp.servers no ${curto(arq)} (o arquivo tem comentários; não o reescrevo)`);
  }
}

// ---------- MCPs no projeto ----------

const OAUTH_V2 = { clientId: "client_id", clientSecret: "client_secret", callbackPort: "callback_port", redirectUri: "redirect_uri" };

/** Um servidor MCP do opencode no formato da V2: `enabled` vira `disabled` (o ligado não precisa de nenhum), o `timeout`
 * em número, os dois prazos dele, e o `oauth`, os nomes com `_`. O que já está na V2 vence. */
function servidorV2({ enabled, ...s }) {
  if (enabled === false && s.disabled === undefined) s.disabled = true;
  if (typeof s.timeout === "number") s.timeout = { catalog: s.timeout, execution: s.timeout };
  if (s.oauth && typeof s.oauth === "object") {
    const o = {};
    for (const [k, v] of Object.entries(s.oauth)) if (!(OAUTH_V2[k] in s.oauth)) o[OAUTH_V2[k] ?? k] = v;
    s.oauth = o;
  }
  return s;
}

/** O `mcp` do opencode.json no formato da V2: os servidores soltos na chave (V1) vão para `mcp.servers`, onde o que já
 * está vence. Diz se mudou. A entrada sem `type` (só o `enabled`) a V2 ignora: fica como está. */
function mcpParaV2(j) {
  const antes = JSON.stringify(j.mcp), v1 = {};
  for (const [nome, x] of Object.entries(j.mcp ?? {}))
    if (typeof x?.type === "string") { v1[nome] = x; delete j.mcp[nome]; }
  const juntos = { ...v1, ...j.mcp?.servers };
  if (!Object.keys(juntos).length) return false;
  j.mcp.servers = Object.fromEntries(Object.entries(juntos).map(([n, x]) => [n, x && typeof x === "object" ? servidorV2(x) : x]));
  return JSON.stringify(j.mcp) !== antes;
}

/** Onde cada ferramenta lê os MCPs do projeto e como fica nela um servidor do mcp.json do framework. */
const MCP_DO_ALVO = {
  kiro: { arquivos: [".kiro/settings/mcp.json"], env: "env",
    secao: (j) => (j.mcpServers ??= {}),
    lugares: (j) => [j.mcpServers],
    formato: (s) => ({ command: s.command, args: s.args ?? [], ...(s.env ? { env: s.env } : {}) }),
    comando: (x) => [x.command, ...(x.args ?? [])] },
  opencode: { arquivos: ["opencode.json", "opencode.jsonc"], env: "environment", novo: { $schema: "https://opencode.ai/config.json" },
    converter: mcpParaV2,
    secao: (j) => ((j.mcp ??= {}).servers ??= {}),
    lugares: (j) => [j.mcp?.servers, j.mcp],  // para tirar: o arquivo pode ainda estar na V1
    formato: (s) => ({ type: "local", command: [s.command, ...(s.args ?? [])], ...(s.env ? { environment: s.env } : {}) }),
    comando: (x) => (Array.isArray(x.command) ? x.command : [x.command, ...(x.args ?? [])]) },
};

const relativo = (raiz, f) => path.relative(raiz, f).split(path.sep).join("/");

/**
 * Os MCPs do framework no arquivo que o alvo lê no projeto. O que falta entra; o que já está recebe o comando e o env
 * do framework (o que a pessoa acrescentou fica: outras chaves e variáveis); com `tirarTudo`, ou quando saiu do
 * framework, o que o Sabiá criou (`criados`) sai. Arquivo com comentários (JSONC) não é reescrito: só a troca de
 * versão, texto a texto; o resto vira aviso. O opencode.json da V1 passa ao formato da V2 (com comentários, só a `dica`).
 * Devolve { alvo, arq, texto (null: nada a gravar), linhas, criados, aviso, dica }.
 */
export function planoMcp(raiz, alvo, servidores, { criados = [], tirarTudo = false } = {}) {
  const d = MCP_DO_ALVO[alvo];
  const existente = d.arquivos.map((f) => path.join(raiz, f)).find((f) => fs.existsSync(f));
  const arq = existente ?? path.join(raiz, d.arquivos[0]);
  const original = existente ? fs.readFileSync(arq, "utf8") : null;
  let j;
  try { j = original === null ? { ...d.novo } : JSON.parse(semComentarios(original)); } catch (e) { throw new Error(`${relativo(raiz, arq)}: ${e.message}`); }
  const comentado = original !== null && temComentario(original);
  const convertido = !tirarTudo && !!d.converter?.(j);
  const lugares = (tirarTudo ? d.lugares(j) : [d.secao(j)]).filter((x) => x && typeof x === "object");
  const sec = lugares[0] ?? {}, linhas = convertido && !comentado ? ["MCPs no formato da V2 (mcp.servers)"] : [], fica = [], trocas = [];
  let estrutural = false;
  for (const [nome, s] of Object.entries(tirarTudo ? {} : servidores)) {
    const novo = d.formato(s), atual = sec[nome];
    if (!atual) {
      sec[nome] = novo;
      fica.push(nome);
      estrutural = true;
      linhas.push(`MCP ${nome} (${d.comando(novo).slice(1).join(" ")})`);
      continue;
    }
    if (criados.includes(nome)) fica.push(nome);
    const env = novo[d.env] || atual[d.env] ? { [d.env]: { ...atual[d.env], ...novo[d.env] } } : {};
    const junto = { ...atual, ...novo, ...env };
    if (JSON.stringify(junto) === JSON.stringify(atual)) continue;
    const v = d.comando(atual), n = d.comando(novo);
    const sai = v.filter((x) => !n.includes(x)), entra = n.filter((x) => !v.includes(x));
    linhas.push(`MCP ${nome}: ${sai.length || entra.length ? `${sai.join(" ") || "—"} → ${entra.join(" ") || "—"}` : "variáveis de ambiente"}`);
    // a troca de versão (um argumento por outro, o resto igual) dá para fazer no texto, sem perder os comentários
    if (sai.length === 1 && entra.length === 1 && v.length === n.length && JSON.stringify({ ...junto, command: 0, args: 0 }) === JSON.stringify({ ...atual, command: 0, args: 0 }))
      trocas.push([sai[0], entra[0]]);
    else estrutural = true;
    sec[nome] = junto;
  }
  for (const nome of criados.filter((n) => tirarTudo || !(n in servidores)))
    for (const x of lugares) if (nome in x) { delete x[nome]; estrutural = true; linhas.push(`✗ MCP ${nome}`); break; }
  const r = { alvo, arq, texto: null, linhas, criados: fica, aviso: null,
    dica: convertido && comentado ? `${relativo(raiz, arq)} está no formato da V1 do opencode e tem comentários: passe os MCPs para mcp.servers à mão (https://opencode.ai/docs/migrate-v1)` : null };
  if (!linhas.length) return r;
  if (comentado) {
    let t = original;
    const unica = ([a]) => t.split(JSON.stringify(a)).length === 2;
    if (!estrutural && trocas.every(unica)) {
      for (const [a, b] of trocas) t = t.replace(JSON.stringify(a), JSON.stringify(b));
      return { ...r, texto: t };
    }
    return { ...r, linhas: [], criados: criados.filter((n) => n in sec && !tirarTudo),
      aviso: `${relativo(raiz, arq)} tem comentários e o Sabiá não o reescreve — acerte à mão: ${linhas.join("; ")}` };
  }
  return { ...r, texto: comFimDeLinha(manterCompactas(JSON.stringify(j, null, 2) + "\n", original), original) };
}

/** A lista de valores simples que a pessoa escreveu numa linha (`["-mcp"]`) volta a uma linha: o diff mostra só o que
 * o Sabiá mudou. */
export function manterCompactas(texto, original) {
  if (!original) return texto;
  const plano = original.replace(/\r\n/g, "\n");
  return texto.replace(/\[\n(\s*(?:"(?:[^"\\\n]|\\.)*"|-?\d[\d.eE+-]*|true|false|null)(?:,\n\s*(?:"(?:[^"\\\n]|\\.)*"|-?\d[\d.eE+-]*|true|false|null))*)\n\s*\]/g, (todo, corpo) => {
    const itens = corpo.split(/,\n\s*/).map((x) => x.trim());
    return [`[${itens.join(", ")}]`, `[${itens.join(",")}]`, `[ ${itens.join(", ")} ]`].find((c) => plano.includes(c)) ?? todo;
  });
}

// ---------- o Sabiá no projeto ----------

/** Baixa o framework para uma pasta temporária (nada muda no projeto ainda). */
function baixarFramework(opcoes) {
  const versao = opcoes.versao || VERSAO;
  const [url, ref] = opcoes.fonte ? separarRef(opcoes.fonte) : [REPO, `sabia-${versao}`];
  const { pasta, sha } = baixar(url, { ref });
  if (!fs.existsSync(path.join(pasta, "skills", "sa-setup", "SKILL.md"))) throw new Error(`${url}: não parece o Sabiá (falta skills/sa-setup)`);
  return { pasta, sha, ref, versao: versaoDe(pasta), fonte: opcoes.fonte || REPO };
}

const baixando = (fn) => ctx.tela.esperar("baixando o Sabiá …", fn, (n) => `Sabiá ${n.versao} baixado (${n.ref || curto(n.fonte)})`);

/** O framework da versão do CLI vem com ele; outra versão (--versao) ou outra fonte (--fonte) é baixada. */
function obterFramework(opcoes) {
  if (!opcoes.fonte && (!opcoes.versao || opcoes.versao === VERSAO)) {
    const pasta = frameworkEmbutido();
    if (pasta) return { pasta, sha: null, ref: null, versao: versaoDe(pasta), fonte: "npm" };
  }
  return baixando(() => baixarFramework(opcoes));
}

export function diferencas(antes, depois) {
  const a = fs.existsSync(antes) ? hashes(antes) : {};
  const d = hashes(depois);
  return {
    novos: Object.keys(d).filter((f) => !(f in a)),
    alterados: Object.keys(d).filter((f) => f in a && a[f] !== d[f]),
    removidos: Object.keys(a).filter((f) => !(f in d)),
  };
}

const linhasDif = (dif) => Object.entries(dif).filter(([, xs]) => xs.length)
  .map(([rotulo, xs]) => `${rotulo} (${xs.length}): ${xs.slice(0, 5).join(", ")}${xs.length > 5 ? ", …" : ""}`);

/** A raiz do projeto: --projeto ou a pasta atual, que tem de ser a raiz do repositório quando há um. */
function raizDoProjeto(opcoes) {
  const raiz = path.resolve(opcoes.projeto ?? process.cwd());
  const topo = ctx.exec("git", ["rev-parse", "--show-toplevel"], { cwd: raiz });
  const r = topo.status === 0 && topo.stdout?.trim() ? path.resolve(topo.stdout.trim()) : null;
  if (r && fs.realpathSync(r) !== fs.realpathSync(raiz)) throw new Error(`rode na raiz do repositório (${r}), não numa subpasta`);
  return raiz;
}

/** A instalação antiga na pasta do usuário ainda está lá: as skills sairiam em dobro. */
function avisarGlobal() {
  const alvos = Object.keys(lerInventario().alvos ?? {});
  if (alvos.length) ctx.tela.aviso(`o Sabiá também está na pasta do usuário (${alvos.join(", ")}): as skills sairiam em dobro — tire com: sabia desinstalar --global`);
}

/** Compila o framework para o projeto numa pasta temporária: as skills como ficam em .agents/skills/. */
function compilarParaProjeto(fw) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-compilado-"));
  temporarios.add(tmp);
  compilar(fw, tmp, { base: SKILLS_DO_PROJETO, versao: versaoDe(fw), relativo: true });
  return path.join(tmp, "skills");
}

/** O que instalar ou atualizar fará no projeto, sem gravar nada: as skills (novas, alteradas, ✎, que saem) e os MCPs. */
function planejar(raiz, inst, novo, alvos, opcoes) {
  const compiladas = compilarParaProjeto(novo.pasta);
  const registradas = inst?.skills ?? {}, nomes = fs.readdirSync(compiladas).sort();
  const p = { raiz, compiladas, nomes, novas: [], alteradas: [], mantidas: [], sai: [], saiMantidas: [], mcps: [] };
  for (const s of nomes) {
    const destino = path.join(raiz, SKILLS_DO_PROJETO, s), chave = chaveDe(destino, raiz);
    if (!fs.existsSync(destino)) { p.novas.push(s); continue; }
    if (!registradas[chave] && !opcoes.forcar) throw new Error(`${chave} já existe e não foi instalada pelo Sabiá (use --forcar para sobrescrever)`);
    if (!opcoes.forcar && alteradosAMao(destino, registradas[chave]).length) { p.mantidas.push(chave); continue; }
    if (resumoDe(hashes(path.join(compiladas, s))) !== resumoDe(hashes(destino))) p.alteradas.push(s);
  }
  p.sai = Object.keys(registradas).filter((k) => !nomes.includes(path.posix.basename(k)));
  p.saiMantidas = opcoes.forcar ? [] : p.sai.filter((k) => alteradosAMao(destinoDe(k, raiz), registradas[k]).length);
  if (!opcoes.semMcp) {
    const servidores = servidoresMcp(novo.pasta);
    p.mcps = ALVOS.filter((a) => alvos.includes(a) || inst?.alvos?.includes(a))
      .map((a) => planoMcp(raiz, a, servidores, { criados: inst?.mcp?.[a] ?? [], tirarTudo: !alvos.includes(a) }));
  }
  return p;
}

// a skill que saiu do framework e foi alterada à mão fica: não é mudança
const nadaMuda = (p) => !p.novas.length && !p.alteradas.length && p.sai.every((k) => p.saiMantidas.includes(k)) && p.mcps.every((m) => m.texto === null && !m.aviso);

function resumoDoPlano(p, inst, novo, alvos, opcoes) {
  const det = [p.novas.length && qt(p.novas.length, "nova"), p.alteradas.length && qt(p.alteradas.length, "alterada")].filter(Boolean);
  const r = [["framework", `${inst?.versao ?? "—"} → ${novo.versao}${novo.fonte === "npm" ? "" : ` (${novo.ref || curto(novo.fonte)})`}`],
    ["skills", `${qt(p.nomes.length, "skill")} em ${SKILLS_DO_PROJETO}/${det.length ? ` (${det.join(", ")})` : ""}`],
    ...p.mantidas.map((k) => ["", `✎ ${alterada(k)}`]),
    ...p.sai.map((k) => ["", p.saiMantidas.includes(k) ? `✎ ${alterada(k, "apaga")}` : `✗ ${k} (saiu do Sabiá)`])];
  if (inst?.compilador && inst.compilador !== VERSAO) r.push(["compilador", `${inst.compilador} → ${VERSAO}`]);
  for (const a of ALVOS.filter((x) => alvos.includes(x) || inst?.alvos?.includes(x))) {
    const m = p.mcps.find((x) => x.alvo === a), rot = alvos.includes(a) ? a : `${a} (sai)`;
    const ls = opcoes.semMcp ? ["MCPs não mexidos (--sem-mcp)"] : m.aviso ? [`⚠ ${m.aviso}`]
      : m.linhas.length ? m.linhas.map((l, i) => (i ? l : `${l} · ${relativo(p.raiz, m.arq)}`)) : ["MCPs em dia"];
    ls.forEach((l, i) => r.push([i ? "" : rot, l]));
  }
  return r;
}

/** As ferramentas do agentes.json (os agentes são gerados para elas) seguem as da instalação. */
function alvosNoAgentesJson(raiz, alvos) {
  const f = path.join(raiz, ".sabia", "config", "agentes.json");
  if (!fs.existsSync(f)) return;
  const antes = fs.readFileSync(f, "utf8"), cfg = JSON.parse(lerTexto(f));
  if (JSON.stringify(cfg.alvos) === JSON.stringify(alvos)) return;
  fs.writeFileSync(f, comFimDeLinha(JSON.stringify({ ...cfg, alvos }, null, 2) + "\n", antes));
  ctx.tela.passo(`.sabia/config/agentes.json: alvos ${alvos.join(", ")}`);
}

/** Grava o plano: as skills (a alterada à mão fica), os MCPs e o registro. Devolve as mantidas. */
function aplicar(raiz, inst, novo, p, alvos, opcoes) {
  const copias = { ...(inst?.skills ?? {}) }, mantidos = [];
  for (const s of p.nomes) {
    const destino = path.join(raiz, SKILLS_DO_PROJETO, s);
    if (copiar(path.join(p.compiladas, s), destino, copias, { forcar: opcoes.forcar, raiz }) === "mantido") mantidos.push(chaveDe(destino, raiz));
  }
  const sai = Object.fromEntries(p.sai.map((k) => [k, copias[k]]));
  mantidos.push(...apagar(sai, { forcar: opcoes.forcar, raiz }));
  for (const k of p.sai) if (!(k in sai)) delete copias[k];
  const mcp = { ...(inst?.mcp ?? {}) };
  for (const m of p.mcps) {
    if (m.texto !== null) { fs.mkdirSync(path.dirname(m.arq), { recursive: true }); fs.writeFileSync(m.arq, m.texto); }
    if (alvos.includes(m.alvo)) mcp[m.alvo] = m.criados; else delete mcp[m.alvo];
  }
  gravarInstalacao(raiz, { versao: novo.versao, sha: novo.sha, fonte: novo.fonte, compilador: VERSAO, alvos, skills: porSkill(copias), mcp });
  alvosNoAgentesJson(raiz, alvos);
  return mantidos;
}

/** No registro do projeto, um hash por skill (o copiar registra o de cada arquivo). */
const porSkill = (copias) => Object.fromEntries(Object.entries(copias).map(([k, v]) => [k, typeof v === "string" ? v : resumoDe(v)]));

const COMMIT = "   → faça o commit de .agents/skills/, .sabia/instalacao.json e dos MCPs";

/** A versão mais recente do Sabiá no npm; sem resposta (sem rede, sem npm), nula. */
function ultimaVersao() {
  const r = ctx.exec("npm", ["view", "sabia", "version"], { timeout: 15000 });
  const v = r.status === 0 ? r.stdout?.trim() : "";
  return /^\d+\.\d+\.\d+/.test(v ?? "") ? v : null;
}

export async function instalar(opcoes = {}) {
  if (process.stdout.isTTY) ctx.log(BANNER + "\n");
  ctx.tela.abrir("sabia instalar");
  // os toolkits têm comando próprio: o instalar só cuida do Sabiá no projeto
  if (opcoes.toolkits) throw new Error("o instalar não instala toolkits — use: sabia toolkits instalar <nome> (ou o menu: sabia toolkits)");
  const raiz = raizDoProjeto(opcoes), inst = lerInstalacao(raiz);
  // o instalar é só a instalação do zero: no projeto que já tem o Sabiá, o caminho completo é o do atualizar
  if (inst) {
    const ultima = ultimaVersao();
    const linhas = [["instalada", `${inst.versao} (${(inst.alvos ?? []).join(", ")})`], ["mais recente", ultima ?? `${VERSAO} (este sabia; o npm não respondeu)`]];
    ctx.tela.nota(colunas(linhas), "O Sabiá já está neste projeto");
    const v = ultima ?? VERSAO, nova = versaoMenor(inst.versao, v);
    return ctx.tela.fechar(`Nada instalado.\n   → ${nova ? `para levar à ${v}` : "para refazer as skills, os MCPs, os agentes e o sabia.md"}: npx sabia${nova ? "@latest" : ""} atualizar` +
      "\n   → para acrescentar uma ferramenta: npx sabia atualizar -a <kiro|opencode>");
  }
  avisarGlobal();
  // todas as perguntas e o resumo antes de gravar: cancelar não deixa nada pela metade
  const alvos = await escolherAlvos(opcoes, "sabia instalar", [], raiz);
  const novo = obterFramework(opcoes);
  const p = planejar(raiz, inst, novo, alvos, opcoes);
  ctx.tela.nota(colunas(resumoDoPlano(p, inst, novo, alvos, opcoes)), "Resumo");
  await confirmar(opcoes, "Instalar?", true, `sabia instalar -a ${alvos.join(",")}`);
  const mantidos = aplicar(raiz, inst, novo, p, alvos, opcoes);
  for (const m of p.mcps) for (const x of [m.aviso, m.dica]) if (x) ctx.tela.aviso(x);
  mostrar({ texto: `Sabiá ${novo.versao} no projeto: ${qt(p.nomes.length - p.mantidas.length, "skill")} em ${SKILLS_DO_PROJETO}/, para ${alvos.join(" e ")}`, mantidos });
  ctx.tela.fechar(`Pronto.${opcoes.semMcp ? " (MCPs não mexidos: --sem-mcp)" : ""}\n${COMMIT}\n` +
    '   → no Kiro ou no opencode, na raiz do projeto, peça "configurar o Sabiá"\n' +
    "   → toolkits da stack do projeto: sabia toolkits");
}

/** A migração do Sabiá 2: a sigla é obrigatória (com -y, pelo --sigla); sem ela, nada muda no disco. → o agentes.json
 *  novo, ou nulo quando o projeto já tem `equipes` (ou ainda não tem agentes.json). Pergunta antes de gravar qualquer coisa. */
async function siglaDaMigracao(raiz, opcoes) {
  const cfg = cfgDe(raiz);
  if (!cfg || cfg.equipes !== undefined) return null;
  ctx.tela.passo("O projeto é do Sabiá 2: a versão 3 cadastra a equipe e a sigla, que entra em todo id (pab-ft-031) e não muda depois");
  let sigla = opcoes.sigla;
  if (!sigla) {
    if (opcoes.sim || !ctx.interativo) throw new Error("a sigla da equipe é obrigatória na migração para o Sabiá 3 — use: sabia atualizar --sigla <sigla> -y (3 a 10 letras e números, em minúsculas, ex.: pab)");
    sigla = await ctx.perguntar("Sigla da equipe (3 a 10 letras e números, em minúsculas; entra em todo id e não muda depois)", "pab");
    if (!sigla) throw new Error("sem a sigla, a migração não segue — nada foi alterado");
  }
  return cfgComEquipe(cfg, sigla);
}

/** O pa do ELM no formato do Sabiá 3 (ccm.equipes.<sigla>), em todo `sabia atualizar`: converte o de uma equipe e diz o
 *  que ficou por resolver. → as linhas para o resumo final. */
function aplicarPas(raiz) {
  const cfg = cfgDe(raiz);
  if (!cfg?.equipes) return [];
  const out = converterPas(raiz, cfg).map((a) => `${a}: time, backlog e iterações em ccm.equipes.${cfg.equipes[0].sigla.toLowerCase()}, sem mudar valor (pede o mcp-elm 4.2.1 ou mais novo)`);
  for (const p of conferirPas(raiz, cfg)) ctx.tela.aviso(`ELM: ${p} — rode a sa-elm.setup`);
  return out;
}

/** Grava a migração: o agentes.json com a equipe, os ADRs em .sabia/adr/ e a orientação. Com a migração já feita
 *  (`ids_com_sigla` false), só refaz a orientação. → as linhas para o resumo final. */
function aplicarMigracao(raiz, cfgNovo) {
  const f = path.join(raiz, ".sabia", "config", "agentes.json"), out = [];
  let cfg = cfgNovo ?? cfgDe(raiz);
  if (!cfg) return out;
  if (cfg.ids_com_sigla !== false) return aplicarPas(raiz);
  if (cfgNovo) {
    const m = moverAdrs(raiz, cfg, ctx.exec);
    cfg = m.cfg;
    const antes = fs.readFileSync(f, "utf8");
    fs.writeFileSync(f, comFimDeLinha(JSON.stringify(cfg, null, 2) + "\n", antes));
    out.push(`.sabia/config/agentes.json: equipe ${cfg.equipes[0].sigla}, ids_com_sigla false`);
    if (m.movidos.length) out.push(`${m.movidos.length} ADR${m.movidos.length === 1 ? "" : "s"} em .sabia/adr/ (git mv)`);
  }
  out.push(...aplicarPas(raiz));  // antes do levantamento, que confere o resultado
  const lev = levantamento(raiz, { sigla: cfg.equipes[0].sigla, exec: ctx.exec, adr: typeof cfg.adr === "string" ? cfg.adr : ".sabia/adr" });
  fs.writeFileSync(path.join(raiz, ORIENTACAO), orientacao(lev, { base: baseDoCfg(cfg) }));
  out.push(`${ORIENTACAO}: ${lev.ids.length} ids, ${lev.arquivos.length} arquivos, ${lev.renomear.length} a renomear, ${lev.commits.length} commits, ${lev.branches.length} branches — nada foi trocado`);
  return out;
}

/** O modo (`kanban` ou `scrum`) e o escopo (`aberto` ou `fechado`) no acordos.json de cada equipe que ainda não
 *  tem: a equipe com sprint fica em `scrum`; a sem sprint, pergunta (com -y ou fora do terminal, `kanban`); o escopo
 *  que falta é `aberto`. → as linhas para o resumo final. */
async function aplicarModo(raiz, opcoes) {
  const out = [];
  let eqs; try { eqs = equipesDe(raiz); } catch { return out; }
  for (const m of modoAMigrar(raiz, eqs)) {
    let modo = m.modo;
    if (!modo) modo = opcoes.sim || !ctx.interativo ? "kanban" : await ctx.escolherUm({ mensagem: `Modo da equipe ${m.sigla ?? ""}`.trim(), opcoes: [
      { valor: "kanban", rotulo: "Kanban", dica: "sem sprint, review nem retrospectiva; o trabalho no kanban.md" },
      { valor: "scrum", rotulo: "Scrum", dica: "com sprint, review e retrospectiva, como hoje" }] });
    gravarModo(raiz, m.arquivo, { modo, escopo: m.escopo });
    out.push(`${m.arquivo}: modo ${modo}${m.sprints ? " (a equipe já tem sprint)" : m.pergunta && (opcoes.sim || !ctx.interativo) ? " (sem sprint; para scrum, troque o modo)" : ""}, escopo ${m.escopo}`);
  }
  return out;
}

/** Os itens das releases na coluna `release` do backlog.md de cada equipe, no lugar das listas do roadmap.md. Diz, por
 *  release, o que passou. → as linhas para o resumo final. */
function aplicarReleases(raiz) {
  const out = [];
  let eqs; try { eqs = equipesDe(raiz); } catch { return out; }
  for (const e of eqs) {
    const arq = (f) => path.join(raiz, e.planejamento, f), R = arq("roadmap.md"), B = arq("backlog.md");
    if (!fs.existsSync(R) || !fs.existsSync(B)) continue;
    // depois das listas, o Depende de das releases, pelas precedências dos itens
    const dependes = () => {
      const lido = lerRoadmap(lerTexto(R)), itens = itensDoBacklog(lerTexto(B)), de = releasesDosItens(lido, itens).de;
      const d = preencherDependes(lerTexto(R), lido.releases, itens.map((x) => ({ ...x, release: de.get(x.id.toLowerCase()) ?? null })));
      if (!d) return;
      fs.writeFileSync(R, comFimDeLinha(d.texto, fs.readFileSync(R, "utf8")));
      out.push(`${e.planejamento}/roadmap.md: o Depende de das releases, pelas precedências dos itens (${d.postos.map(([r, ds]) => `${r} espera ${ds.join(" e ")}`).join("; ")}): confira`);
    };
    const m = releasesParaColuna(lerTexto(R), lerTexto(B));
    if (!m) { dependes(); continue; }
    for (const [f, t] of [[R, m.roadmap], [B, m.backlog]]) fs.writeFileSync(f, comFimDeLinha(t, fs.readFileSync(f, "utf8")));
    for (const x of m.por) out.push(`${e.planejamento}/backlog.md: release ${x.release} em ${x.ids.length} ${x.ids.length === 1 ? "item" : "itens"} (${x.ids.slice(0, 4).join(", ")}${x.ids.length > 4 ? "…" : ""})`);
    for (const x of m.tags) out.push(`${e.planejamento}/roadmap.md: a ${x.release} não tem mais tags (eram ${x.tags.join(", ")}); as dos itens ficam`);
    if (m.ficou.length) out.push(`${e.planejamento}/roadmap.md: ${m.ficou.join(", ")} ficou na lista, sem release no backlog: confira`);
    dependes();
  }
  return out;
}

/** O agentes.json no formato da versão nova (sem perguntar) e os agentes e o sabia.md regenerados com o framework novo.
 *  O gerador que recusa devolve o agentes.json como estava: vira pendência da pessoa, sem desfazer o resto.
 *  → {linhas, pendencias, tocados}. */
function regenerarProjeto(raiz, fw, versao, { previa = false } = {}) {
  const f = path.join(raiz, ".sabia", "config", "agentes.json");
  if (!fs.existsSync(f)) return { linhas: [], pendencias: ['o projeto ainda não foi configurado: no Kiro ou no opencode, peça "configurar o Sabiá"'], tocados: [] };
  const antes = fs.readFileSync(f, "utf8");
  let cfg;
  try { cfg = JSON.parse(lerTexto(f)); } catch (e) { return { linhas: [], pendencias: [`.sabia/config/agentes.json não é JSON válido (${e.message}): corrija-o e rode de novo o sabia atualizar`], tocados: [] }; }
  const m = migrarCfg(cfg, versao);
  if (previa) return { linhas: m.linhas, pendencias: [], tocados: [] };
  if (m.linhas.length) fs.writeFileSync(f, comFimDeLinha(JSON.stringify(m.cfg, null, 2) + "\n", antes));
  const cwd = process.cwd();
  try {
    process.chdir(raiz);  // as pastas dos toolkits no agentes.json são relativas à raiz
    const r = ctx.gerarAgentes({ projeto: raiz, framework: fw, gravar: true });
    const md = path.join(raiz, ".sabia", "sabia.md"), mdAntes = fs.existsSync(md) ? fs.readFileSync(md, "utf8") : null;
    atualizarSabiaMd(m.cfg, r.tabelaTipos ?? [], fw);
    const mdMudou = mdAntes !== null && fs.readFileSync(md, "utf8") !== mdAntes;
    const tocados = [...(r.tocados ?? []).map((l) => l.replace(raiz + path.sep, "")), ...(mdMudou ? [".sabia/sabia.md: as seções geradas (Equipes, Repositórios, Sustentação, Desvios de toolkit, Tipos)"] : [])];
    return { linhas: [...m.linhas.map((l) => `.sabia/config/agentes.json: ${l}`), ...tocados], pendencias: r.avisos ?? [], tocados };
  } catch (e) {
    fs.writeFileSync(f, antes);
    return { linhas: [], pendencias: [`o gerador dos agentes recusou (agentes.json restaurado, as skills e os MCPs ficaram atualizados): ${e.message.split("\n")[0]} — corrija e rode de novo o sabia atualizar`], tocados: [], recusou: true };
  } finally { process.chdir(cwd); }
}

/** O que o git vê mudado no projeto: caminho → o estado e o resumo do conteúdo. `indice`: já há algo preparado para commit;
 *  `meio`: há merge, rebase ou coisa parecida pela metade. Sem git, nulo. */
function mudadosNoGit(raiz) {
  const g = (...a) => ctx.exec("git", ["-C", raiz, ...a], { maxBuffer: 64 * 1024 * 1024 });
  const s = g("status", "--porcelain", "-z", "-uall", "--no-renames"), pasta = g("rev-parse", "--absolute-git-dir");
  if (s.status !== 0 || pasta.status !== 0) return null;
  const mapa = new Map();
  let indice = false;
  for (const l of (s.stdout ?? "").split("\0").filter(Boolean)) {
    const estado = l.slice(0, 2), arq = l.slice(3), f = path.join(raiz, arq);
    if (estado !== "??" && estado !== " M" && estado !== " D" && estado !== " T") indice = true;
    let e; try { e = fs.lstatSync(f); } catch { /* apagado */ }
    mapa.set(arq, `${estado} ${!e ? "" : e.isSymbolicLink() ? fs.readlinkSync(f) : e.isFile() ? createHash("sha256").update(fs.readFileSync(f)).digest("hex") : "pasta"}`);
  }
  const dir = (pasta.stdout ?? "").trim();
  const meio = Boolean(dir) && ["MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply"].some((x) => fs.existsSync(path.join(dir, x)));
  return { mapa, indice, meio };
}

/** O commit do que o atualizar mudou desde `antes`, e só disso: o que a pessoa já tinha alterado fica fora. Nunca faz push.
 *  → nulo sem git ou sem mudança; {sha, arquivos, fora} com o commit feito; {motivo, fora} quando não dá. */
function commitDoAtualizar(raiz, antes, versao, recusou = false) {
  const depois = antes && mudadosNoGit(raiz);
  if (!depois) return null;
  const mudou = [...depois.mapa].filter(([f, e]) => antes.mapa.get(f) !== e).map(([f]) => f);
  const fora = mudou.filter((f) => antes.mapa.has(f)), arquivos = mudou.filter((f) => !antes.mapa.has(f));
  if (!mudou.length) return null;
  if (recusou) return { motivo: "os agentes não foram regenerados; corrija primeiro o que está abaixo", fora };
  if (antes.indice) return { motivo: "já havia mudança sua preparada para commit (git add)", fora };
  if (antes.meio) return { motivo: "há um merge ou rebase pela metade", fora };
  if (!arquivos.length) return { motivo: "tudo o que mudou já estava alterado por você", fora };
  const g = (args, o = {}) => ctx.exec("git", ["-C", raiz, ...args], o);
  const lista = ["--pathspec-from-file=-", "--pathspec-file-nul"], input = arquivos.join("\0");
  const passos = [() => g(["--literal-pathspecs", "add", "-A", ...lista], { input }), () => g(["commit", "-q", "-m", `sabia: atualizar para versão ${versao}`])];
  for (const passo of passos) {
    const r = passo();
    if (r.status === 0) continue;
    g(["reset", "-q"]);  // o índice estava vazio: volta a ficar
    const erro = `${r.stderr || r.stdout || r.error?.message || ""}`.trim().split("\n")[0];
    return { motivo: `o git recusou${erro ? ` (${erro})` : ""}`, fora };
  }
  return { sha: g(["rev-parse", "--short", "HEAD"]).stdout.trim(), arquivos, fora };
}

/** As linhas do fim sobre o commit; sem commit, `orientacao` é a de fazê-lo à mão. */
function linhaDoCommit(c, versao, orientacao) {
  const fora = c?.fora?.length ? `\n   → fora do commit, porque você já os tinha alterado: ${c.fora.join(", ")}` : "";
  if (c?.sha) return `\n   → commit ${c.sha} (${qt(c.arquivos.length, "arquivo")}): sabia: atualizar para versão ${versao} — sem push${fora}`;
  return `${c?.motivo ? `\n   → sem commit: ${c.motivo}` : ""}${orientacao}`;
}

export async function atualizar(opcoes = {}) {
  ctx.tela.abrir("sabia atualizar");
  const raiz = raizDoProjeto(opcoes), inst = lerInstalacao(raiz);
  if (!inst) throw new Error("o Sabiá não está neste projeto — na raiz, use: npx sabia instalar");
  const cfgNovo = await siglaDaMigracao(raiz, opcoes);
  avisarGlobal();
  // -a acrescenta ferramentas: as de antes ficam (quem tira é o sabia desinstalar -a)
  const alvos = opcoes.alvo ? [...new Set([...inst.alvos, ...await escolherAlvos(opcoes, "sabia atualizar")])] : inst.alvos;
  const novosAlvos = alvos.filter((a) => !inst.alvos.includes(a));
  // instalado de uma pasta ou de um repositório git (desenvolvimento do Sabiá): atualiza de lá
  const fonte = !opcoes.versao && inst.fonte && inst.fonte !== "npm" && inst.fonte !== REPO ? { fonte: inst.fonte } : {};
  const novo = obterFramework({ ...fonte, ...opcoes });
  const p = planejar(raiz, inst, novo, alvos, opcoes);
  const cfgMuda = regenerarProjeto(raiz, novo.pasta, novo.versao, { previa: true }).linhas;
  if (!cfgNovo && !novosAlvos.length && inst.versao === novo.versao && inst.compilador === VERSAO && nadaMuda(p) && !cfgMuda.length) {
    const antes = opcoes.semCommit ? null : mudadosNoGit(raiz);
    const mig = aplicarMigracao(raiz, null);
    for (const l of mig) ctx.tela.passo(l);
    const modos = await aplicarModo(raiz, opcoes), releases = aplicarReleases(raiz), conf = aplicarConferencia(raiz);
    for (const l of [...modos, ...releases, ...conf.linhas]) ctx.tela.passo(l);
    // as skills em dia, mas os agentes e o sabia.md podem ter ficado para trás (gerados por outra versão, editados à mão)
    const g = regenerarProjeto(raiz, novo.pasta, novo.versao);
    for (const l of g.linhas) ctx.tela.passo(l);
    const c = commitDoAtualizar(raiz, antes, novo.versao, g.recusou);
    return ctx.tela.fechar(`já na última versão (${novo.versao})${g.tocados.length ? ": agentes regenerados" : ""}${c ? linhaDoCommit(c, novo.versao, "\n   → faça o commit do que mudou (git status)") : ""}${[...p.mantidas, ...p.saiMantidas].map((k) => `\n   ✎ ${k} alterada à mão (--forcar ${p.mantidas.includes(k) ? "sobrescreve" : "apaga"})`).join("")}${pendencias([...conf.pendencias, ...g.pendencias, ...basesAtrasadas(raiz, novo.versao)])}`);
  }
  if (cfgNovo) ctx.tela.nota(colunas([["equipe", `${cfgNovo.equipes[0].sigla} (ids_com_sigla false: os ids antigos continuam, os novos nascem com a sigla)`], ["ADRs", "para .sabia/adr/"], ...converterPas(raiz, cfgNovo, { gravar: false }).map((a) => ["ELM", `${a}: time, backlog e iterações em ccm.equipes.${cfgNovo.equipes[0].sigla}`]), ["orientação", `${ORIENTACAO}, sem trocar nada`]]), "Migração para o Sabiá 3");
  const temCfg = fs.existsSync(path.join(raiz, ".sabia", "config", "agentes.json"));
  ctx.tela.nota(colunas([...resumoDoPlano(p, inst, novo, alvos, opcoes),
    ...(novosAlvos.length ? [["ferramentas", `${inst.alvos.join(", ")} + ${novosAlvos.join(", ")}`]] : []),
    ...cfgMuda.map((l, i) => [i ? "" : "agentes.json", l]),
    ...(temCfg ? [["agentes", `regenerados para ${alvos.join(" e ")}, com o .sabia/sabia.md`]] : [])]), "Resumo");
  await confirmar(opcoes, "Atualizar?", true, `sabia atualizar${novosAlvos.length ? ` -a ${novosAlvos.join(",")}` : ""}`);
  const antes = opcoes.semCommit ? null : mudadosNoGit(raiz);  // depois do sim e antes de gravar
  const mantidos = aplicar(raiz, inst, novo, p, alvos, opcoes);
  for (const m of p.mcps) for (const x of [m.aviso, m.dica]) if (x) ctx.tela.aviso(x);
  mostrar({ texto: `Sabiá ${novo.versao} no projeto: ${qt(p.nomes.length - p.mantidas.length, "skill")} em ${SKILLS_DO_PROJETO}/, para ${alvos.join(" e ")}`, mantidos });
  const linhas = aplicarMigracao(raiz, cfgNovo), mig = linhas.filter((l) => l.startsWith(ORIENTACAO)), comPa = linhas.some((l) => l.startsWith(".sabia/config/elm/"));
  for (const l of linhas) ctx.tela.passo(l);
  const modos = await aplicarModo(raiz, opcoes), releases = aplicarReleases(raiz), conf = aplicarConferencia(raiz);
  for (const l of [...modos, ...releases, ...conf.linhas]) ctx.tela.passo(l);
  const g = regenerarProjeto(raiz, novo.pasta, novo.versao);
  for (const l of g.linhas) ctx.tela.passo(l);
  const orientacaoDoCommit = `\n   → faça o commit do que mudou (git status): skills, MCPs, ${INSTALACAO}${temCfg ? ", .sabia/config/, os agentes e o .sabia/sabia.md" : ""}${mig.length ? `, .sabia/adr/ e o ${ORIENTACAO}` : ""}${comPa && !temCfg ? ", .sabia/config/elm/" : ""}${modos.length ? ", o acordos.json das equipes (modo e escopo)" : ""}${releases.length ? ", o backlog.md e o roadmap.md das equipes (a release de cada item)" : ""}`;
  ctx.tela.fechar(`Pronto.${linhaDoCommit(commitDoAtualizar(raiz, antes, novo.versao, g.recusou), novo.versao, orientacaoDoCommit)}${mig.length ? `\n   → a troca dos ids: peça ao agente "seguir a ${ORIENTACAO}", quando a equipe combinar` : ""}${pendencias([...conf.pendencias, ...g.pendencias, ...basesAtrasadas(raiz, novo.versao)])}`);
}

/** Com várias equipes, cada uma trabalha na branch base dela: a que ainda tem o Sabiá de antes, para a pessoa levar a atualização
 *  até lá. Lê a branch local ou, sem ela, a do remoto como está nesta máquina; fora do git, nada. */
function basesAtrasadas(raiz, versao) {
  const git = (...a) => { const r = ctx.exec("git", ["-C", raiz, ...a]); return r?.status === 0 ? String(r.stdout ?? "").trim() : null; };
  let equipes; try { equipes = equipesDe(raiz); } catch { return []; }
  const atual = git("branch", "--show-current"), bases = unicos((equipes ?? []).map((e) => e.branch_base).filter(Boolean));
  if (!atual || bases.length < 2) return [];
  const de = (b) => { for (const ref of [`refs/heads/${b}`, `refs/remotes/origin/${b}`]) { const t = git("show", `${ref}:.sabia/config/agentes.json`); if (t) try { return JSON.parse(t.replace(/^\uFEFF/, "")).sabia ?? null; } catch { return null; } } return null; };
  const velhas = bases.filter((b) => b !== atual).map((b) => [b, de(b)]).filter(([, v]) => v && v !== versao);
  return velhas.length ? [`a atualização está só na ${atual}: leve-a a ${velhas.map(([b, v]) => `${b} (${v})`).join(" e ")}, onde ${velhas.length > 1 ? "as equipes trabalham" : "a equipe trabalha"}`] : [];
}

/** O planejamento de cada equipe segue as regras: acerta o que não pede decisão. → { linhas, pendencias } */
function aplicarConferencia(raiz) {
  let eqs; try { eqs = equipesDe(raiz) ?? []; } catch { eqs = []; }
  const rs = eqs.filter((e) => fs.existsSync(path.join(raiz, e.planejamento, "backlog.md"))).map((e) => conferirPlanejamento(raiz, e, { gravar: true }));
  return { linhas: rs.flatMap((r) => [r.acertos.length && `${r.equipe}: quem pediu preenchido com quem cadastrou (${r.acertos.map((a) => a.id).join(", ")})`, r.tamanhos && `${r.equipe}: ${textoDosTamanhos(r.tamanhos)}, em números: confira com a equipe`].filter(Boolean)),
    pendencias: rs.flatMap((r) => r.pendencias.map((p) => `${r.equipe} · ${linhaDoProblema(p)}`)) };
}

/** `sabia planejamento conferir`: → 0 pronto, 1 com pendência. */
function conferirOPlanejamento(o) {
  const raiz = path.resolve(o.projeto || process.cwd()), eqs = o.todas ? equipesDe(raiz) : [equipeDoCli(raiz, { equipe: o.equipe })];
  if (!eqs?.[0]) throw new Error("o projeto não está configurado: peça a sa-setup");
  const rs = eqs.map((e) => conferirPlanejamento(raiz, e, { gravar: Boolean(o.gravar) }));
  ctx.log(o.json ? JSON.stringify(o.todas ? { equipes: rs } : rs[0], null, 2) : rs.map(textoDaConferencia).join("\n"));
  return rs.every((r) => r.certo) ? 0 : 1;
}

/** O que o atualizar não resolve sozinho: só isso fica para a pessoa. */
const pendencias = (xs) => (xs.length ? `\n   Fica com você:${xs.map((x) => `\n   · ${x}`).join("")}` : "");

export async function desinstalar(opcoes = {}) {
  if (opcoes.global) return desinstalarGlobal(opcoes);
  ctx.tela.abrir("sabia desinstalar");
  const raiz = raizDoProjeto(opcoes), inst = lerInstalacao(raiz);
  if (!inst) {
    const global = Object.keys(lerInventario().alvos ?? {}).length ? " (há uma instalação na pasta do usuário: sabia desinstalar --global)" : "";
    return ctx.tela.fechar(`nada a desinstalar: o Sabiá não está neste projeto${global}`);
  }
  const tirar = opcoes.alvo ? await escolherAlvos(opcoes, "sabia desinstalar") : inst.alvos;
  const fora = tirar.filter((a) => !inst.alvos.includes(a));
  if (fora.length) throw new Error(`o Sabiá não está para ${fora.join(", ")} neste projeto (está para ${inst.alvos.join(", ") || "nenhuma ferramenta"})`);
  const ficam = inst.alvos.filter((a) => !tirar.includes(a));
  const mcps = tirar.map((a) => planoMcp(raiz, a, {}, { criados: inst.mcp?.[a] ?? [], tirarTudo: true }));
  const sai = mcps.flatMap((m) => (m.aviso ? [`⚠ ${m.aviso}`] : m.linhas.map((l) => `${m.alvo}: ${l.replace(/^✗ /, "")}`))).map((l) => (l.startsWith("⚠") ? l : `✗ ${l}`));
  const todos = !ficam.length, fica = todos ? ficariam(inst.skills ?? {}, opcoes, raiz) : [];
  if (todos) {
    sai.unshift(`✗ ${qt(Object.keys(inst.skills ?? {}).length - fica.length, "skill")} em ${SKILLS_DO_PROJETO}/`, ...fica.map((k) => `✎ ${alterada(k, "apaga")}`));
    if (!fica.length) sai.push(`✗ ${INSTALACAO}`);
  }
  ctx.tela.nota(sai.join("\n"), "Sai");
  await confirmar(opcoes, `Desinstalar o Sabiá ${todos ? "deste projeto" : `para ${tirar.join(", ")}`}?`, false, `sabia desinstalar${opcoes.alvo ? ` -a ${tirar.join(",")}` : ""}`);
  for (const m of mcps) {
    if (m.texto !== null) fs.writeFileSync(m.arq, m.texto);
    if (m.aviso) ctx.tela.aviso(m.aviso);
  }
  const mcp = Object.fromEntries(Object.entries(inst.mcp ?? {}).filter(([a]) => !tirar.includes(a)));
  if (!todos) {
    gravarInstalacao(raiz, { ...inst, alvos: ficam, mcp });
    alvosNoAgentesJson(raiz, ficam);
    return ctx.tela.fechar(`Pronto: o Sabiá fica para ${ficam.join(", ")}.\n   → npx sabia atualizar regenera os agentes (os de ${tirar.join(", ")} ficam até lá)`);
  }
  const copias = { ...(inst.skills ?? {}) }, mantidos = apagar(copias, { forcar: opcoes.forcar, raiz });
  // com cópia alterada à mão, o registro fica para o --forcar achá-la
  if (mantidos.length) gravarInstalacao(raiz, { ...inst, alvos: [], mcp: {}, skills: porSkill(copias) });
  else fs.rmSync(path.join(raiz, INSTALACAO), { force: true });
  mostrar({ texto: `Sabiá ${mantidos.length ? "desinstalado deste projeto, menos as cópias alteradas à mão" : "desinstalado deste projeto"}`, mantidos }, "apaga");
  ctx.tela.fechar(mantidos.length ? "Pronto.\n   → para tirar as cópias alteradas: sabia desinstalar --forcar"
    : "Pronto.\n   → os agentes (.kiro/agents, .opencode/agents) e a configuração em .sabia/ ficam: apague-os se o projeto não for mais usar o Sabiá\n   → para voltar: npx sabia instalar");
}

/** A instalação antiga, na pasta do usuário: o power do Kiro, as skills em ~/.config/opencode/skills e os MCPs do opencode. */
async function desinstalarGlobal(opcoes) {
  ctx.tela.abrir("sabia desinstalar --global");
  const inv = lerInventario();
  const alvos = (opcoes.alvo ? opcoes.alvo.split(",") : Object.keys(inv.alvos ?? {})).filter((a) => inv.alvos?.[a]);
  if (!alvos.length) return ctx.tela.fechar("nada a desinstalar: o Sabiá não está na pasta do usuário");
  const sai = alvos.flatMap((a) => {
    const reg = inv.alvos[a];
    const fica = a === "kiro" ? [] : ficariam(reg.copias, opcoes);
    const skills = a === "kiro" ? 0 : Object.keys(reg.copias).filter((k) => !fica.includes(k)).length;
    const o = a === "kiro" ? ["power sabia"] : [qt(skills, "skill"), ...(reg.mcp?.length ? [`MCP ${reg.mcp.join(", ")}`] : [])];
    return [`✗ ${a}: ${o.join(" · ")}`, ...fica.map((k) => `✎ ${alterada(k, "apaga")}`)];
  });
  // com cópia alterada que fica, o alvo fica no inventário e o framework também
  if (alvos.length === Object.keys(inv.alvos).length && !sai.some((l) => l.startsWith("✎"))) sai.push("✗ ~/.sabia/framework e ~/.sabia/compilado");
  ctx.tela.nota(sai.join("\n"), "Sai");
  await confirmar(opcoes, `Desinstalar o Sabiá da pasta do usuário (${alvos.join(", ")})?`, false, `sabia desinstalar --global -a ${alvos.join(",")}`);
  const sobrou = [];
  try {
    for (const alvo of alvos) {
      const reg = inv.alvos[alvo], mantidos = [];
      if (alvo === "kiro") {
        const r = temComando("kiro-cli") ? ctx.exec("kiro-cli", ["powers", "uninstall", reg.power]) : (tirarPowerDaPasta(reg.power), { status: 0 });
        if (r.status !== 0) { ctx.tela.aviso(`kiro: kiro-cli powers uninstall falhou: ${(r.stderr || r.error?.message || "").trim()}`); continue; }
      } else mantidos.push(...apagar(reg.copias, opcoes));
      if (alvo === "opencode") for (const nome of reg.mcp || []) tirarMcpDoOpencode(nome);
      // com cópia alterada à mão, o alvo fica no inventário para o --forcar achá-la
      if (mantidos.length) sobrou.push(alvo);
      else delete inv.alvos[alvo];
      mostrar({ texto: `${alvo}: Sabiá ${mantidos.length ? "desinstalado, menos as cópias alteradas à mão" : "desinstalado"}`, mantidos }, "apaga");
    }
    if (!Object.keys(inv.alvos).length) {
      fs.rmSync(sabia("framework"), { recursive: true, force: true });
      fs.rmSync(sabia("compilado"), { recursive: true, force: true });
      inv.framework = null;
    }
  } finally {
    gravarInventario(inv);
  }
  ctx.tela.fechar(sobrou.length ? `Pronto.\n   → para tirar as cópias alteradas: sabia desinstalar --global -a ${sobrou.join(",")} --forcar`
    : "Pronto.\n   → em cada projeto: npx sabia instalar");
}

// ---------- toolkits ----------

/** Erros do toolkit.json: campos, nome, caminhos presos à pasta e arquivos que existem (o schema completo é o da setup). */
export function validarToolkit(pasta, nomeEsperado = null, fw = null, avisos = []) {
  const f = path.join(pasta, "toolkit.json");
  if (!fs.existsSync(f)) return ["falta o toolkit.json"];
  let m;
  try { m = JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return [`toolkit.json inválido: ${e.message}`]; }
  const erros = [];
  for (const c of ["nome", "versao", "descricao", "autor", "tipos-de-projeto", "skills"]) if (!(c in m)) erros.push(`falta o campo ${c}`);
  // quem fez responde pelo toolkit: nome e área aparecem no listar e na setup
  if (m.autor && (typeof m.autor.nome !== "string" || typeof m.autor.area !== "string" || !m.autor.nome.trim() || !m.autor.area.trim()))
    erros.push("autor: precisa de nome e area");
  if ("versao" in m && !/^\d[\w.-]*$/.test(String(m.versao)) || String(m.versao).includes("..")) erros.push(`versao inválida (vira nome de pasta): ${m.versao}`);
  const nomeOk = (n) => typeof n === "string" && /^[a-z0-9][a-z0-9-]*$/.test(n) && !n.startsWith("sa-");
  if (!nomeOk(m.nome)) erros.push(`nome inválido (kebab-case, sem sa-): ${m.nome}`);
  if (nomeEsperado && m.nome !== nomeEsperado) erros.push(`nome ${m.nome} ≠ ${nomeEsperado} do índice`);
  if (m.customiza && (!nomeOk(m.customiza.toolkit) || m.customiza.toolkit === m.nome || typeof m.customiza.versao !== "string"))
    erros.push("customiza: precisa de toolkit (outro nome, kebab-case) e versao da base");
  const existe = (c, de) => {
    try { if (!fs.existsSync(path.join(pasta, dentro(c, de)))) erros.push(`${de}: não existe ${c}`); } catch (e) { erros.push(e.message); }
  };
  // sem o framework (toolkit baixado antes do Sabiá), o gancho é conferido na setup
  const ganchos = fw && fs.existsSync(path.join(fw, "fluxo")) ? carregar(fw) : null;
  for (const s of m.skills || []) {
    existe(s.caminho, "skills");
    try {
      const f = path.join(pasta, dentro(s.caminho, "skills"));
      if (path.basename(f) === "SKILL.md" && fs.existsSync(f)) for (const x of errosDaDescricao(fs.readFileSync(f, "utf8"))) erros.push(`skill ${s.caminho}:${x.linha}: ${x.mensagem}`);
    } catch { /* o caminho fora da pasta já é erro do existe */ }
    // a skill do toolkit não ocupa um nome do Sabiá: a cópia dela trocaria a do Sabiá sem aviso
    const sk = path.basename(path.dirname(String(s.caminho)));
    if (sk.startsWith("sa-") || sk === "sabia") erros.push(`skill ${s.caminho}: nome do Sabiá (sa-* ou sabia); use outro nome de pasta`);
    // agentes de toolkit saíram na 3.0.2: o passo.agente é ignorado (a skill do passo vai ao subagente da tarefa)
    if (s.passo?.agente) avisos.push(`passo de ${s.caminho}: passo.agente (${s.passo.agente}) descontinuado na 3.0.2, ignorado: a skill vai ao subagente da tarefa`);
    if (s.passo && !s.passo.passo) erros.push(`passo de ${s.caminho}: use o id do passo (passo.passo)`);
    else if (s.passo && ganchos) {
      const g = ganchoDe(ganchos, s.passo);
      if (!g) erros.push(`passo de ${s.caminho}: ${s.passo.passo} não existe no Sabiá instalado`);
      else if (!g.x.desvio) erros.push(`passo de ${s.caminho}: ${s.passo.passo} não aceita desvio de toolkit${g.x.tipos ? ` (o tipo ${g.x.tipos.join(", ")} vai por \`tipos\`)` : ""}`);
    }
  }
  if (ganchos && (m.tipos || m.criterios_revisao || m.requer)) {
    try { erros.push(...validarToolkitFonte(fw, pasta)); } catch (e) { erros.push(e.message); }
  }
  for (const s of m.steering || []) existe(s.caminho, "steering");
  if ((m.agentes || []).length) avisos.push("agentes: descontinuados na 3.0.2, ignorados (a skill do passo vai ao subagente da tarefa); tire-os do toolkit.json");
  return erros;
}

// Um índice vem no código, o público (as receitas do ECC por stack, sem nada de casa nenhuma); o de cada casa, com os
// endereços dos repositórios dela, não entra: cada pessoa o configura com `sabia toolkits indice <url-git|pasta>`, e a
// lista junta os dois. O público vem depois dos da pessoa (no mesmo nome, vale o da casa) e sai com `indice rm`,
// que grava { "padrao": false, "indices": [...] }; a lista simples continua valendo, com o público.
export const INDICE_PUBLICO = "https://github.com/dxaraujo/sabia-toolkits.git";
const indicePadrao = () => process.env.SABIA_INDICE_PADRAO ?? INDICE_PUBLICO;  // vazio: sem o público (testes)
function lerIndices() {
  const f = sabia("indices.json");
  const d = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : [];
  return Array.isArray(d) ? { padrao: true, proprios: d } : { padrao: d.padrao !== false, proprios: d.indices || [] };
}
function indices() {
  const { padrao, proprios } = lerIndices(), p = indicePadrao();
  return [...proprios.filter((x) => x !== p), ...(padrao && p ? [p] : [])];
}

const gravarIndices = (lista, padrao = lerIndices().padrao) => {
  const p = indicePadrao(), proprios = lista.filter((x) => x !== p);
  fs.mkdirSync(sabia(), { recursive: true });
  fs.writeFileSync(sabia("indices.json"), JSON.stringify(padrao ? proprios : { padrao: false, indices: proprios }, null, 2) + "\n");
};

/**
 * Sem índice configurado, no terminal: pergunta o endereço do repositório onde está o índice da casa (GitLab, GitHub ou
 * pasta) e o configura. Vazio segue sem índice; fora do terminal, nada pergunta.
 */
async function pedirIndice(opcoes) {
  if (opcoes.indice || indices().length || opcoes.sim || !ctx.interativo) return;
  ctx.tela.aviso("nenhum índice de toolkits configurado");
  const url = await ctx.perguntar("Endereço do repositório do índice de toolkits (vazio: seguir sem)", "https://<servidor-git>/<grupo>/<índice>.git");
  if (url) configurarIndice([url]);
}

/** `sabia toolkits indice [<url-git|pasta>] | indice rm <url-git|pasta>`: lista, acrescenta ou tira um índice de ~/.sabia/indices.json. */
export function configurarIndice([a, b] = [], { silencioso = false } = {}) {
  const lista = indices();
  if (!a) {
    ctx.log(lista.length ? lista.map((x) => (x === indicePadrao() ? `${x}  (o público, que vem no Sabiá)` : x)).join("\n") : SEM_CONFIG);
    return;
  }
  if (a === "rm" || a === "remover") {
    if (!b) throw new Error("diga o índice — use: sabia toolkits indice rm <url-git|pasta>");
    if (!lista.includes(b)) throw new Error(`${b} não está nos índices — veja: sabia toolkits indice`);
    gravarIndices(lista.filter((x) => x !== b), b === indicePadrao() ? false : undefined);
    ctx.log(`índice removido: ${b}`);
    return;
  }
  // a pasta vale pelo caminho absoluto: o CLI roda de qualquer pasta
  const fonte = !ehUrl(a) || fs.existsSync(a) ? path.resolve(a) : a;
  if (lista.includes(fonte)) { ctx.log(`${fonte} já está nos índices`); return; }
  if (fonte === indicePadrao()) { gravarIndices(lista, true); if (!silencioso) ctx.log(`índice configurado: ${fonte} (o público, que vem no Sabiá)`); return; }
  // só grava o índice que abre: url errada ou sem acesso aparece agora, não no próximo instalar
  const n = ctx.tela.esperar("lendo o índice …", () => lerIndice(fonte), (l) => `${qt(l.length, "toolkit")} no índice`).length;
  gravarIndices([...lista, fonte]);
  if (!silencioso) ctx.log(`índice configurado: ${fonte} (${qt(n, "toolkit")})`);
}

/** Entradas do índice (`index.json`), cada uma resolvida para { nome, versao, url, ref, sha, subpasta }. */
export function lerIndice(fonte) {
  const local = fs.existsSync(fonte);
  const raiz = local ? fonte : baixar(fonte).pasta;
  const m = JSON.parse(fs.readFileSync(path.join(raiz, "index.json"), "utf8"));
  return (m.toolkits || []).map((t) => {
    const f = t.fonte;
    const base = { nome: t.nome, versao: t.versao, descricao: t.descricao, customiza: t.customiza, autor: t.autor, "tipos-de-projeto": t["tipos-de-projeto"], deteccao: t.deteccao, indice: fonte };
    if (f?.caminho) {
      const c = f.caminho.replace(/^\.\//, "");
      return { ...base, url: local ? path.resolve(raiz, dentro(c, fonte)) : fonte, subpasta: local ? null : c };
    }
    if (f?.url && f.ref && f.sha) return { ...base, url: f.url, ref: f.ref, sha: f.sha, subpasta: f.subpasta };
    throw new Error(`${fonte}: fonte de ${t.nome} inválida (${JSON.stringify(f)}); use caminho, ou url, ref e sha`);
  });
}

function acharNoIndice(nome, versao, opcoes) {
  const falhas = [], todos = opcoes.indice ? [opcoes.indice] : indices();
  if (!todos.length) throw new Error(SEM_CONFIG);
  for (const i of todos) {
    // índice que não abre não impede os outros; com --indice, o erro é dele
    let es;
    try { es = lerIndice(i); } catch (err) { if (opcoes.indice) throw err; falhas.push(`índice ${i}: ${err.message}`); continue; }
    // o índice pode listar várias versões: sem pedir uma, vale a maior
    const e = es.filter((x) => x.nome === nome && (!versao || x.versao === versao)).sort((a, b) => ordemVersao(b.versao, a.versao))[0];
    if (e) return e;
  }
  throw new Error(`toolkit ${nome}${versao ? "@" + versao : ""} não está nos índices — veja: sabia toolkits${falhas.map((f) => `\n- ${f}`).join("")}`);
}

/** Uma entrada por toolkit, a de maior versão: o índice guarda todas as versões publicadas. */
const maisNovas = (es) => Object.values(es.reduce((o, e) => { if (!o[e.nome] || versaoMenor(o[e.nome].versao, e.versao)) o[e.nome] = e; return o; }, {}));

const SEM_INDICE = "nenhum toolkit nos índices — confira o --indice ou ~/.sabia/indices.json";
const SEM_CONFIG = "nenhum índice de toolkits configurado — configure com: sabia toolkits indice <url-git|pasta> (o endereço está na documentação da sua casa), ou passe --indice";
/** Sem toolkit nos índices: diz se falta configurar ou se os configurados estão vazios. */
const semIndice = (opcoes) => (opcoes.indice || indices().length ? SEM_INDICE : SEM_CONFIG);

/** As entradas de todos os índices (ou do --indice); índice que não abre vira aviso. */
function entradasDosIndices(opcoes) {
  return (opcoes.indice ? [opcoes.indice] : indices()).flatMap((i) => {
    try { return lerIndice(i); } catch (e) { ctx.tela.aviso(`índice ${i}: ${e.message}`); return []; }
  });
}

const ehUrl = (alvo) => /[:/]/.test(alvo) && !/^[a-z0-9-]+(@[\w.-]+)?$/.test(alvo);

// Cada versão de um toolkit tem a sua pasta, ~/.sabia/toolkits/<nome>/<versão>/, e cada projeto aponta para a dele.
const cfgDoProjeto = () => path.join(process.cwd(), ".sabia", "config", "agentes.json");
const noProjeto = () => fs.existsSync(cfgDoProjeto());
const pastaTk = (nome, versao) => sabia("toolkits", nome, versao);
const ordemVersao = (a, b) => (versaoMenor(a, b) ? -1 : versaoMenor(b, a) ? 1 : 0);
const manifestoTk = (nome, versao) => JSON.parse(fs.readFileSync(path.join(pastaTk(nome, versao), "toolkit.json"), "utf8"));
const lerOrigem = (nome, versao) => { const f = path.join(pastaTk(nome, versao), ".origem.json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null; };

/** As versões baixadas do toolkit, da menor para a maior. */
export function versoesLocais(nome) {
  const d = sabia("toolkits", nome);
  return fs.existsSync(d) ? fs.readdirSync(d).filter((v) => fs.existsSync(path.join(d, v, "toolkit.json"))).sort(ordemVersao) : [];
}

/** A receita: o toolkit.json aponta, em `skills_de`, para o repositório onde as skills moram (url, ref e o sha do
 * commit). As pastas listadas vêm de lá, presas ao sha, para a pasta da versão; nenhum repositório nosso as guarda. */
function trazerSkills(pasta) {
  const m = JSON.parse(fs.readFileSync(path.join(pasta, "toolkit.json"), "utf8")), o = m.skills_de;
  if (!o) return;
  if (!o.url || !o.ref || !/^[0-9a-f]{7,40}$/.test(String(o.sha ?? ""))) throw new Error(`toolkit ${m.nome}: skills_de precisa de url, ref e o sha do commit`);
  const pastas = [...new Set((m.skills || []).map((s) => path.posix.dirname(dentro(String(s.caminho), `toolkit ${m.nome}`))))];
  if (pastas.some((p) => p === ".")) throw new Error(`toolkit ${m.nome}: com skills_de, cada skill é a pasta dela (skills/<nome>/SKILL.md)`);
  // `subpasta`: as skills estão numa pasta do repositório de origem (um repositório com vários toolkits); os caminhos
  // da receita continuam relativos a ela (skills/<nome>/SKILL.md)
  const sub = o.subpasta ? dentro(String(o.subpasta), `toolkit ${m.nome}`).replace(/\/+$/, "") : null;
  const r = baixar(o.url, { ref: o.ref, sha: o.sha, subpasta: sub, pastas: pastas.map((p) => (sub ? `${sub}/${p}` : p)) });
  for (const p of pastas) {
    const de = path.join(r.pasta, p);
    if (!fs.existsSync(path.join(de, "SKILL.md"))) throw new Error(`toolkit ${m.nome}: ${o.url}@${o.ref} não tem ${sub ? `${sub}/` : ""}${p}/SKILL.md`);
    fs.rmSync(path.join(pasta, p), { recursive: true, force: true });
    fs.cpSync(de, path.join(pasta, p), { recursive: true, filter: (x) => !fs.lstatSync(x).isSymbolicLink() });
  }
}

/** O framework contra o qual o toolkit é validado: o do projeto (a pasta atual), senão o que vem com o CLI. */
function fwParaValidar() {
  try { return frameworkDoProjeto(process.cwd()); } catch { return frameworkEmbutido(); }
}

/** Baixa e valida a entrada numa pasta temporária e diz o que muda na pasta da versão (nada é gravado). */
function buscarEntrada(e) {
  const { pasta, sha } = baixar(e.url, e);
  trazerSkills(pasta);
  const avisos = [], erros = validarToolkit(pasta, e.nome, fwParaValidar(), avisos);
  if (erros.length) throw new Error(`toolkit recusado:\n- ${erros.join("\n- ")}`);
  for (const a of avisos) ctx.tela.aviso(`${e.nome ?? "toolkit"}: ${a}`);
  const m = JSON.parse(fs.readFileSync(path.join(pasta, "toolkit.json"), "utf8"));
  const destino = pastaTk(m.nome, m.versao);
  const dif = diferencas(destino, pasta);
  dif.removidos = dif.removidos.filter((f) => f !== ".origem.json");  // é nossa, regravada no gravarToolkit
  return { e, pasta, sha, m, destino, dif, mudou: Object.values(dif).some((xs) => xs.length) };
}

function buscarToolkit(alvo, opcoes = {}) {
  // `<url>[@ref]#<subpasta>`: o toolkit numa subpasta de um repositório (monorepo de toolkits)
  const [semSub, subpasta = null] = ehUrl(alvo) ? alvo.split("#") : [alvo];
  const [nomeOuUrl, versaoOuRef] = separarRef(semSub);
  return buscarEntrada(ehUrl(alvo) ? { nome: null, url: nomeOuUrl, ref: versaoOuRef, subpasta } : acharNoIndice(nomeOuUrl, versaoOuRef, opcoes));
}

/** Grava a versão em ~/.sabia/toolkits/<nome>/<versão>, com a origem, e registra no inventário. */
function gravarToolkit({ e, pasta, sha, m, destino, mudou }) {
  if (mudou) {
    fs.rmSync(destino, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.cpSync(pasta, destino, { recursive: true });
  }
  // mesmo sem mudar o conteúdo, a origem pode ter mudado (da pasta local para o índice, por exemplo)
  const origem = { indice: e.indice || null, url: e.url, ref: e.ref || null, subpasta: e.subpasta || null, sha, versao: m.versao };
  fs.writeFileSync(path.join(destino, ".origem.json"), JSON.stringify(origem, null, 2) + "\n");
  const inv = lerInventario();
  const t = (inv.toolkits[m.nome] ||= {}), versoes = (t.versoes ||= {});
  versoes[m.versao] = { ...versoes[m.versao], sha, fonte: e.url };
  gravarInventario(inv);
  return { nome: m.nome, versao: m.versao };
}

/** Só baixa a versão para ~/.sabia/toolkits (usado fora de um projeto). */
export async function baixarToolkit(alvo, opcoes = {}) {
  return gravarToolkit(buscarToolkit(alvo, opcoes));
}

/** O que o pedido resolve, sem gravar: a última do índice ou a versão pedida; sem o índice, a maior já baixada, com aviso. */
function preparar(alvo, opcoes) {
  const [nome, versao] = ehUrl(alvo) ? [null, null] : separarRef(alvo);
  if (nome && versao && fs.existsSync(path.join(pastaTk(nome, versao), "toolkit.json"))) return { nome, versao, m: manifestoTk(nome, versao), b: null };
  try {
    const b = buscarToolkit(alvo, opcoes);
    return { nome: b.m.nome, versao: b.m.versao, m: b.m, b };
  } catch (e) {
    const local = nome && !versao ? versoesLocais(nome).at(-1) : null;
    if (!local || e.message.startsWith("toolkit recusado")) throw e;
    ctx.tela.aviso(`${nome}: sem acesso ao índice; usando a ${local}, a maior já baixada`);
    return { nome, versao: local, m: manifestoTk(nome, local), b: null };
  }
}

/** A pasta real do toolkit citado no agentes.json. */
const pastaReal = (nome, t) => (t.pasta?.startsWith("~/") ? longo(t.pasta) : t.pasta ? path.resolve(process.cwd(), t.pasta) : pastaTk(nome, t.versao));
const manifestoDoCfg = (cfg, nome) => {
  const f = path.join(pastaReal(nome, cfg.toolkits[nome]), "toolkit.json");
  if (!fs.existsSync(f)) throw new Error(`${nome} ${cfg.toolkits[nome].versao ?? ""}: ${cfg.toolkits[nome].pasta ?? "a pasta"}/toolkit.json não existe — use: sabia toolkits instalar`);
  return JSON.parse(fs.readFileSync(f, "utf8"));
};
/** O toolkit baixado não tem a cópia no projeto: aponta para a pasta do usuário (Sabiá anterior) ou a pasta sumiu.
 * O toolkit escrito no próprio projeto (sem fonte) nunca está fora do lugar. */
const foraDoLugar = (nome, t, cfg) => {
  if (t.pasta?.startsWith("~/")) return true;
  if (!t.fonte) return false;
  const f = path.join(process.cwd(), t.pasta ?? pastaNoProjeto(nome), "toolkit.json");
  if (!fs.existsSync(f)) return true;
  // a setup mudou a pasta das skills (pasta_skills), ou alguém apagou uma: a cópia é refeita
  const m = JSON.parse(fs.readFileSync(f, "utf8"));
  return Boolean(cfg) && pastasDasSkills(cfg).some((p) => skillsDoTk(m).some((s) => !fs.existsSync(path.join(process.cwd(), p, s, "SKILL.md"))));
};
const nomeDaSkill = (caminho) => path.basename(path.dirname(caminho));
const projetosDe = (nome, versao) => lerInventario().toolkits[nome]?.versoes?.[versao]?.projetos ?? [];

/** Os projetos que ainda apontam para a versão: o projeto apagado ou que mudou de versão deixa de contar. */
function quemUsa(nome, versao) {
  return projetosDe(nome, versao).filter((p) => {
    const f = path.join(p, ".sabia", "config", "agentes.json");
    return fs.existsSync(f) && JSON.parse(fs.readFileSync(f, "utf8")).toolkits?.[nome]?.versao === versao;
  });
}

function registrarUso(nome, versao) {
  const inv = lerInventario(), e = inv.toolkits[nome]?.versoes?.[versao];
  if (!e) return;
  e.projetos = [...new Set([...(e.projetos ?? []), process.cwd()])];
  gravarInventario(inv);
}

function apagarVersao(nome, versao) {
  fs.rmSync(pastaTk(nome, versao), { recursive: true, force: true });
  const inv = lerInventario(), t = inv.toolkits[nome];
  if (t?.versoes) delete t.versoes[versao];
  if (!versoesLocais(nome).length) {
    // só as pastas de versão são do CLI: o que mais houver na pasta do toolkit fica
    const d = sabia("toolkits", nome);
    if (fs.existsSync(d) && !fs.readdirSync(d).length) fs.rmSync(d, { recursive: true, force: true });
    delete inv.toolkits[nome];
  }
  gravarInventario(inv);
}

/** Este projeto largou a versão: sem outro projeto que a use, ela sai da máquina. */
function soltarVersao(nome, versao) {
  if (!quemUsa(nome, versao).length) apagarVersao(nome, versao);
}

// No projeto: o manifesto em .sabia/toolkits/<nome>/ e as skills em .agents/skills/<skill>/, versionados com ele; quem
// clona já tem tudo. A pasta da versão em ~/.sabia/toolkits/ é só o cache de onde a cópia sai.
const pastaNoProjeto = (nome) => `.sabia/toolkits/${nome}`;
const unicos = (xs) => [...new Set(xs)];
/** As pastas de skill do toolkit (`skills/<x>/…` → x), as que vão para .agents/skills/. */
const skillsDoTk = (m) => [...new Set((m?.skills || []).map((s) => s.caminho.split("/")).filter((p) => p[0] === "skills" && p.length >= 3).map((p) => p[1]))];
/** Como o agente cita a skill: a do toolkit baixado vem da pasta de skills do projeto (`pasta_skills`); a do toolkit
 * escrito no projeto, da pasta dele. */
const idDaSkill = (cfg, nome, caminho) => {
  const pasta = cfg.toolkits[nome].pasta;
  return `skill://${!pasta.startsWith("~/") && cfg.toolkits[nome].fonte && caminho.startsWith("skills/") ? `${pastasDasSkills(cfg)[0]}/${caminho.slice(7)}` : `${pasta}/${caminho}`}`;
};
/** Das skills do toolkit, a quem cada uma também pertence: outro toolkit do projeto pode trazer a mesma (receitas do
 * ECC repetem skills); ela só sai do projeto, e dos agentes, quando nenhum deles a traz. */
const donosDasSkills = (cfg, exceto) => {
  const d = {};
  for (const n of Object.keys(cfg.toolkits || {})) if (n !== exceto) for (const s of skillsDoTk(manifestoDoCfgSeHouver(cfg, n))) (d[s] ||= []).push(n);
  return d;
};

/** Tira o toolkit do agentes.json: a entrada, os passos e as skills ligadas aos agentes (menos as que outro toolkit traz). */
function tirarDoCfg(cfg, nome, m = manifestoDoCfgSeHouver(cfg, nome)) {
  const outros = donosDasSkills(cfg, nome);
  const ids = new Set(skillsDoTk(m).filter((s) => !outros[s]).flatMap((s) => PASTAS_DE_SKILLS.map((p) => `skill://${p}/${s}/`)));
  delete cfg.toolkits?.[nome];
  cfg.passos = (cfg.passos || []).filter((p) => p.toolkit !== nome);
  for (const a of Object.values(cfg.agentes || {}))
    if (a.skills) a.skills = a.skills.filter((s) => !s.startsWith(`skill://~/.sabia/toolkits/${nome}/`) && !s.startsWith(`skill://${pastaNoProjeto(nome)}/`) && ![...ids].some((p) => s.startsWith(p)));
}

const entradaCfg = (nome, versao) => {
  const o = lerOrigem(nome, versao);
  // o projeto guarda de onde veio o toolkit, nunca o endereço do índice: `indice: true` só diz que o atualizar procura a
  // versão nova pelo nome, nos índices que cada pessoa configurou
  return { pasta: pastaNoProjeto(nome), versao, ...(o ? { sha: o.sha, fonte: { ...(o.indice ? { indice: true } : {}), url: o.url, ref: o.ref, subpasta: o.subpasta } } : {}) };
};

/** Antes de mexer em nada: a skill que o projeto já tem em .agents/skills/ e não é de toolkit nenhum não é sobrescrita. */
function conferirCopia(cfg, nome, m) {
  const t = cfg.toolkits?.[nome], minhas = t && !t.pasta?.startsWith("~/") ? skillsDoTk(manifestoDoCfgSeHouver(cfg, nome)) : [];
  const outros = donosDasSkills(cfg, nome);
  for (const s of skillsDoTk(m)) {
    if (minhas.includes(s) || outros[s]) continue;
    for (const p of pastasDasSkills(cfg)) if (fs.existsSync(path.join(process.cwd(), p, s)))
      throw new Error(`${p}/${s} já existe neste projeto e não é de toolkit: renomeie-a ou tire-a antes de instalar ${nome}`);
  }
}

/** Copia a versão do cache para o projeto: o manifesto (e o que mais houver fora de skills/) em .sabia/toolkits/<nome>/
 * e cada skill na pasta de skills do projeto (`pasta_skills`: .agents/skills/, ou a de cada ferramenta); a skill da
 * versão anterior que a nova não traz sai, se outro toolkit não a tiver, e a que ficou numa pasta que não é mais a
 * escolhida (a setup mudou a pasta) também. */
function copiarParaProjeto(cfg, nome, versao) {
  const de = pastaTk(nome, versao), m = manifestoTk(nome, versao), raiz = process.cwd(), pastas = pastasDasSkills(cfg);
  const destino = path.join(raiz, pastaNoProjeto(nome)), outros = donosDasSkills(cfg, nome);
  const velhas = fs.existsSync(path.join(destino, "toolkit.json")) ? skillsDoTk(JSON.parse(fs.readFileSync(path.join(destino, "toolkit.json"), "utf8"))) : [];
  const novas = skillsDoTk(m);
  for (const p of PASTAS_DE_SKILLS) {
    // na pasta escolhida, sai a skill que a versão nova não traz; nas outras, todas as do toolkit (cópia de antes da troca)
    const saem = pastas.includes(p) ? velhas.filter((s) => !novas.includes(s)) : unicos([...velhas, ...novas]);
    for (const s of saem) if (!outros[s]) fs.rmSync(path.join(raiz, p, s), { recursive: true, force: true });
  }
  for (const p of pastas) for (const s of skillsDoTk(m)) {
    const alvo = path.join(raiz, p, s);
    if (outros[s] && !velhas.includes(s) && fs.existsSync(alvo)) continue;  // já veio com outro toolkit
    fs.rmSync(alvo, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(alvo), { recursive: true });
    fs.cpSync(path.join(de, "skills", s), alvo, { recursive: true });
  }
  fs.rmSync(destino, { recursive: true, force: true });
  fs.mkdirSync(destino, { recursive: true });
  for (const f of fs.readdirSync(de)) if (f !== "skills") fs.cpSync(path.join(de, f), path.join(destino, f), { recursive: true });
  const sobra = path.join(de, "skills");  // o que houver em skills/ fora das pastas de skill (raro) fica junto do manifesto
  if (fs.existsSync(sobra)) for (const f of fs.readdirSync(sobra)) if (!skillsDoTk(m).includes(f)) fs.cpSync(path.join(sobra, f), path.join(destino, "skills", f), { recursive: true });
}

/** Guarda o que a cópia vai mexer (a pasta de cada toolkit e as das skills dele, em todas as pastas de skills) e
 * devolve uma função que põe tudo de volta: o gerador que recusa não deixa cópia pela metade no projeto. */
function guardarCopia(nomes, manifestos) {
  const raiz = process.cwd(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-copia-"));
  const caminhos = unicos(nomes.flatMap((n, i) => [pastaNoProjeto(n), ...PASTAS_DE_SKILLS.flatMap((p) => manifestos[i].flatMap(skillsDoTk).map((s) => `${p}/${s}`))]));
  for (const c of caminhos) if (fs.existsSync(path.join(raiz, c))) fs.cpSync(path.join(raiz, c), path.join(tmp, c), { recursive: true });
  return {
    desfazer() {
      for (const c of caminhos) {
        fs.rmSync(path.join(raiz, c), { recursive: true, force: true });
        if (fs.existsSync(path.join(tmp, c))) fs.cpSync(path.join(tmp, c), path.join(raiz, c), { recursive: true });
      }
      fs.rmSync(tmp, { recursive: true, force: true });
    },
    descartar() { fs.rmSync(tmp, { recursive: true, force: true }); },
  };
}

/** Tira do projeto a cópia do toolkit: a pasta do manifesto e as skills que nenhum outro toolkit traz. */
function tirarDoProjeto(cfgAntes, nome) {
  const t = cfgAntes.toolkits?.[nome];
  if (!t || t.pasta?.startsWith("~/") || !t.fonte) return;  // o toolkit escrito no projeto é da pessoa: fica
  const outros = donosDasSkills(cfgAntes, nome), raiz = process.cwd();
  for (const s of skillsDoTk(manifestoDoCfgSeHouver(cfgAntes, nome))) if (!outros[s]) for (const p of pastasDasSkills(cfgAntes)) fs.rmSync(path.join(raiz, p, s), { recursive: true, force: true });
  fs.rmSync(path.join(raiz, t.pasta), { recursive: true, force: true });
}

/** Liga a skill: `passo` vai a `passos`, e a skill vai aos agentes dos seus papéis (o `agente` do passo saiu na 3.0.2). */
function ligarSkill(cfg, nome, s, ligadas) {
  if (s.passo && !(cfg.passos ||= []).some((p) => p.toolkit === nome && p.skill === s.caminho)) cfg.passos.push({ toolkit: nome, skill: s.caminho });
  for (const ag of new Set((s.papeis || []).flatMap((p) => AGENTES_DO_PAPEL[p] ?? []))) {
    const a = ((cfg.agentes ||= {})[ag] ||= {}), id = idDaSkill(cfg, nome, s.caminho);
    if (!(a.skills ||= []).includes(id)) a.skills.push(id);
    ligadas.push(`${nomeDaSkill(s.caminho)} → ${ag}`);
  }
}

function porNoCfg(cfg, nome, m) {
  tirarDoCfg(cfg, nome);
  cfg.toolkits = { ...cfg.toolkits, [nome]: entradaCfg(nome, m.versao) };
  const ligadas = [];
  for (const s of m.skills || []) ligarSkill(cfg, nome, s, ligadas);
  return ligadas;
}

/** Troca a versão sem desfazer o que a pessoa escolheu: as ligações ficam, sai o que deixou de existir e entra o que é novo. */
function moverNoCfg(cfg, nome, m0, m1) {
  const velha = cfg.toolkits[nome].pasta, antes = new Map((m0.skills || []).map((s) => [s.caminho, s])), agora = new Map((m1.skills || []).map((s) => [s.caminho, s]));
  const outros = donosDasSkills(cfg, nome);
  cfg.toolkits[nome] = entradaCfg(nome, m1.versao);
  // a ligação antiga, pelo caminho que ela citava (a pasta do usuário, a do projeto ou .agents/skills/), vira a nova
  const relDe = (s) => {
    if (s.startsWith(`skill://${velha}/`)) return s.slice(velha.length + 9);
    const p = PASTAS_DE_SKILLS.find((x) => s.startsWith(`skill://${x}/`));
    const rel = p ? `skills/${s.slice(`skill://${p}/`.length)}` : null;
    return rel && (antes.has(rel) || agora.has(rel)) ? rel : null;
  };
  for (const a of Object.values(cfg.agentes || {}))
    if (a.skills) a.skills = unicos(a.skills.flatMap((s) => {
      const rel = relDe(s);
      if (rel === null) return [s];
      if (agora.has(rel)) return [idDaSkill(cfg, nome, rel)];
      return outros[nomeDaSkill(rel)] ? [s] : [];
    }));
  cfg.passos = (cfg.passos || []).filter((p) => p.toolkit !== nome || agora.get(p.skill)?.passo);
  const ligadas = [];
  for (const s of agora.values()) {
    if (!antes.has(s.caminho)) ligarSkill(cfg, nome, s, ligadas);
    else if (s.passo && !antes.get(s.caminho).passo) cfg.passos.push({ toolkit: nome, skill: s.caminho });
  }
  return { ligadas, saiu: [...antes.keys()].filter((c) => !agora.has(c)).map(nomeDaSkill) };
}

/** A cópia antiga em .opencode/skills/ do toolkit que saiu do projeto. As skills dos que ficam o opencode acha pela
 * chave `skills` do opencode.json, que o gerador escreve com a pasta de cada versão (e apaga as cópias delas). */
function tirarCopiasDoOpencode(sai = []) {
  const raiz = path.join(process.cwd(), ".opencode", "skills");
  for (const s of sai) if (fs.existsSync(path.join(raiz, s, "SKILL.md"))) fs.rmSync(path.join(raiz, s), { recursive: true, force: true });
}

// na raiz ou num módulo até dois níveis abaixo (backend/pom.xml, apps/web/package.json), fora das pastas de dependência e de build
const PULAR_NA_DETECCAO = new Set(["node_modules", "target", "build", "dist", "vendor", "venv", ".venv"]);
const pastasDeModulo = (raiz, fora = [], nivel = 2) => [raiz, ...(nivel ? (() => { try { return fs.readdirSync(raiz, { withFileTypes: true }); } catch { return []; } })()
  .filter((d) => d.isDirectory() && !d.name.startsWith(".") && !PULAR_NA_DETECCAO.has(d.name)).filter((d) => !fora.includes(path.join(raiz, d.name))).flatMap((d) => pastasDeModulo(path.join(raiz, d.name), fora, nivel - 1)) : [])];
const detectadoNa = (raiz, { arquivos = [], contem = [] } = {}, fora = []) => !arquivos.length || pastasDeModulo(raiz, fora).some((p) => arquivos.some((a) => {
  const f = path.join(p, a);
  try { return fs.statSync(f).isFile() && (!contem.length || contem.some((c) => fs.readFileSync(f, "utf8").includes(c))); } catch { return false; }
}));

/** Os repositórios do projeto em que a detecção do toolkit casa; com um repositório só, `["."]`. A busca do principal
 *  não entra nos outros: cada um responde por si. */
function detectadoEm(deteccao) {
  let repos = [];
  try { repos = lerRepositorios(cfgDe(process.cwd()) ?? {}, process.cwd()); } catch { /* o agentes.json com erro: quem valida é o gerador */ }
  if (!repos.length) return detectadoNa(process.cwd(), deteccao) ? ["."] : [];
  const outros = repos.filter((r) => !r.principal).map((r) => r.pasta);
  return repos.filter((r) => fs.existsSync(r.pasta) && detectadoNa(r.pasta, deteccao, r.principal ? outros : [])).map((r) => r.nome);
}

/** Troca o corpo gerado de uma seção do sabia.md (a tabela ou o "Nenhum."), com a introdução inteira, de um ou mais
 * parágrafos; sem corpo gerado, a introdução é o primeiro parágrafo. A seção que não existe fica de fora. */
const corpo = (md, titulo, texto) => md.replace(new RegExp(`(## ${titulo}\\n\\n)([\\s\\S]*?)(?=\\n## |$)`), (sec, cab, resto) => {
  const g = resto.search(/^(\||Nenhum\.)/m), i = g >= 0 ? g : resto.indexOf("\n\n") + 2;
  return i >= 2 || g === 0 ? `${cab}${resto.slice(0, i)}${texto}\n` : sec;
});

/** As tabelas Equipes e Repositórios do sabia.md, do agentes.json. */
const comEquipesERepos = (md, cfg) => { const repos = tabelaDeRepositorios(cfg); md = corpo(md, "Equipes", tabelaDeEquipes(cfg).join("\n")); return repos.length ? corpo(md, "Repositórios", repos.join("\n")) : md; };

/** A seção Sustentação com as categorias fixas do modelo; do projeto ficam só os exemplos de cada uma e o que estiver
 *  fora da tabela. Aceita a tabela antiga (coluna Exemplo), com a descrição editada ou sem alguma categoria. */
export const comSustentacao = (md, modelo) => {
  const secaoDe = (t) => t.match(/^## Sustentação\n[\s\S]*?(?=\n## |(?![\s\S]))/m)?.[0], atual = secaoDe(md), fixa = secaoDe(modelo);
  if (!atual || !fixa) return md;
  const linhas = (t) => t.split("\n").filter((l) => l.startsWith("|")), celulas = (l) => l.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
  const [cab, ...resto] = linhas(atual).map(celulas), col = (cab ?? []).findIndex((c) => /^Exemplos?( do projeto)?$/.test(c));
  const exemplo = new Map(resto.map((c) => [c[0], col < 0 ? "" : c[col] ?? ""]).filter(([, x]) => x && x !== "—" && !/^(<.*>|:?-+:?)$/.test(x)));
  const intro = fixa.slice(0, fixa.indexOf("\n|")).trimEnd(), nova = linhas(fixa).map((l) => { const c = celulas(l), x = exemplo.get(c[0]); return x ? `| ${c[0]} | ${c[1]} | ${x} |` : l; });
  const depois = atual.includes("\n|") ? atual.slice(atual.lastIndexOf("\n|") + 1).split("\n").slice(1).join("\n").trim() : "";
  return md.replace(atual, () => `${intro}\n\n${nova.join("\n")}${depois ? `\n\n${depois}` : ""}\n`);
};

/** A linha "Gerado pela `sa-setup` (Sabiá x.y.z) em AAAA-MM-DD" com a versão do agentes.json; a data muda só quando a versão muda. */
const comVersaoNoCabecalho = (md, versao) => (versao ? md.replace(/^(> Gerado pela `sa-setup` \(Sabiá )([^)]+)(\) em )(\d{4}-\d{2}-\d{2})/m,
  (l, a, v, b) => (v === versao ? l : `${a}${versao}${b}${new Date().toISOString().slice(0, 10)}`)) : md);

/** As seções geradas do sabia.md: as tabelas de equipes, de repositórios e de desvios vêm do agentes.json a de tipos, do gerador e as
 *  categorias da Sustentação, do modelo do framework. */
function atualizarSabiaMd(cfg, tabelaTipos = [], fw = null) {
  const f = path.join(process.cwd(), ".sabia", "sabia.md");
  if (!fs.existsSync(f)) return;
  // um passo de toolkit que não está mais em toolkits (o validar do gerador acusa) não entra na tabela
  const desvios = (cfg.passos || []).filter((p) => cfg.toolkits?.[p.toolkit]).flatMap((p) => {
    const m = manifestoDoCfg(cfg, p.toolkit), s = (m.skills || []).find((x) => x.caminho === p.skill);
    const cel = (x) => String(x ?? "—").replace(/\|/g, "\\|");  // nunca "undefined" numa célula
    return s?.passo ? [`| \`${cel(s.passo.passo)}\` | \`${cel(p.toolkit)}\` ${cel(m.versao)} | ${cel(s.passo.para)} | \`${cel(nomeDaSkill(p.skill))}\` |`] : [];
  });
  const tipos = tabelaTipos.join("\n");
  const cru = fs.readFileSync(f, "utf8");
  let md = lerTexto(f);
  md = comEquipesERepos(md, cfg);
  const modelo = fw && path.join(fw, "skills", "sa-setup", "assets", "steering", "sabia.md");
  if (modelo && fs.existsSync(modelo)) md = comSustentacao(md, lerTexto(modelo));
  md = comVersaoNoCabecalho(md, cfg.sabia);
  md = corpo(md, "Desvios de toolkit", desvios.length ? ["| Passo | Toolkit | Para | Skill |", "|---|---|---|---|", ...desvios].join("\n") : "Nenhum.");
  fs.writeFileSync(f, comFimDeLinha(corpo(md, "Tipos com skill de toolkit", tipos || "Nenhum."), cru));
}

/** Grava o agentes.json e regenera; se o gerador recusa, o arquivo volta como estava. */
/** `agentesAntes`: os agentes dos toolkits antes da troca, lidos antes de a cópia nova sobrescrever o manifesto. */
function aplicarNoProjeto(cfg, antes, sai = [], agentesAntes = agentesDosToolkits(JSON.parse(antes))) {
  const f = cfgDoProjeto();
  fs.writeFileSync(f, JSON.stringify(cfg, null, 2) + "\n");
  let r;
  try {
    r = ctx.gerarAgentes({ projeto: process.cwd(), gravar: true });
  } catch (e) {
    fs.writeFileSync(f, antes);
    throw new Error(`o gerador recusou; agentes.json restaurado:\n${e.message}`);
  }
  atualizarSabiaMd(cfg, r.tabelaTipos);
  tirarCopiasDoOpencode(sai);
  tirarAgentesQueSairam(new Set([...agentesAntes, ...agentesDosToolkits(cfg)]));
  for (const a of r.avisos) ctx.tela.aviso(a);
}

/** O agente de um toolkit sai dos alvos: desde a 3.0.2 o gerador não escreve nenhum (a skill do passo vai ao subagente
 * da tarefa), e o arquivo velho ficaria. Só os nomes do `agentes` dos manifestos; os do projeto ficam. */
const agentesDosToolkits = (c) => new Set(Object.keys(c.toolkits || {}).flatMap((n) => (manifestoDoCfgSeHouver(c, n)?.agentes || []).map((a) => a.nome)));
function tirarAgentesQueSairam(antes) {
  for (const n of antes) {
    if (n.startsWith("sa-")) continue;
    for (const f of [path.join(".kiro", "agents", `${n}.json`), path.join(".opencode", "agents", `${n}.md`)]) {
      if (!fs.existsSync(path.join(process.cwd(), f))) continue;
      fs.rmSync(path.join(process.cwd(), f));
      ctx.tela.marca("✗", `${f} (agente do toolkit)`);
    }
  }
}

const PRONTO = "Pronto: agentes e sabia.md atualizados. Confira o diff e faça o commit.";

/** Fora de um projeto, instalar só baixa: sem nome, a multisseleção do índice. */
async function instalarNaMaquina(nomes, opcoes) {
  const inv = lerInventario();
  let pedidos = nomes;
  if (!pedidos.length) {
    if (opcoes.sim || !ctx.interativo) throw new Error("diga o toolkit — use: sabia toolkits instalar <nome> -y (os nomes: sabia toolkits)");
    const todos = ctx.tela.esperar("lendo os índices de toolkits …", () => entradasDosIndices(opcoes), (l) => `${qt(l.length, "toolkit")} nos índices`);
    if (!todos.length) throw new Error(semIndice(opcoes));
    const livres = maisNovas(todos).filter((e) => !inv.toolkits[e.nome]);
    if (!livres.length) return ctx.tela.fechar("todos os toolkits dos índices já estão baixados");
    pedidos = await ctx.escolher({ mensagem: "Quais toolkits?", multi: true, minimo: 1,
      opcoes: livres.map((e) => ({ valor: e.nome, rotulo: e.nome, dica: [e.versao, e.descricao].filter(Boolean).join("  ") })) });
  }
  const itens = pedidos.map((p) => preparar(p, opcoes)).filter((x) => {
    if (x.b ? x.b.mudou : !fs.existsSync(path.join(pastaTk(x.nome, x.versao), "toolkit.json"))) return true;
    ctx.tela.ok(`${x.nome} ${x.versao} já está na máquina`);
    return false;
  });
  if (!itens.length) return ctx.tela.fechar("Nada a baixar.");
  ctx.tela.nota(colunas(itens.map((x) => [x.nome, x.versao])), "Baixar");
  await confirmar(opcoes, `Baixar ${qt(itens.length, "toolkit")}?`, true, `sabia toolkits instalar ${pedidos.join(" ")}`);
  for (const x of itens) { if (x.b) gravarToolkit(x.b); ctx.tela.passo(`${x.nome} ${x.versao} em ~/.sabia/toolkits`); }
  ctx.tela.fechar(`Pronto.\n   → na raiz do projeto: sabia toolkits instalar ${itens.map((x) => x.nome).join(" ")}`);
}

/** Sem nome, no projeto: os toolkits já vêm com ele (o git traz .sabia/toolkits/ e .agents/skills/). O de um Sabiá
 * anterior, que aponta para a pasta do usuário, ou cuja cópia sumiu, é trazido para o projeto na mesma versão. */
async function restaurarDoProjeto(cfg, opcoes) {
  const nomes = Object.keys(cfg.toolkits || {}), fora = nomes.filter((n) => foraDoLugar(n, cfg.toolkits[n], cfg));
  if (!fora.length) return ctx.tela.fechar(nomes.length ? `Os toolkits deste projeto já estão nele (${nomes.join(", ")}): vêm com o git.` : "Este projeto não tem toolkit.");
  ctx.tela.passo(`Trazer para o projeto: ${fora.map((n) => `${n} ${cfg.toolkits[n].versao ?? ""}`.trim()).join(", ")}`);
  return instalarToolkits(fora.map((n) => {
    const t = cfg.toolkits[n], o = t.fonte ?? lerOrigem(n, t.versao) ?? {};
    return o.indice || !o.url ? `${n}@${t.versao}` : `${o.url}${o.ref ? "@" + o.ref : ""}${o.subpasta ? "#" + o.subpasta : ""}`;
  }), opcoes);
}

/** `sabia toolkits instalar [nome[@versão]…]`: no projeto, baixa, liga e regenera; fora dele, só baixa. */
export async function instalarToolkits(nomes = [], opcoes = {}) {
  ctx.tela.abrir("sabia toolkits instalar");
  if (!nomes.length ? !noProjeto() : !nomes.every(ehUrl)) await pedirIndice(opcoes);
  if (!noProjeto()) return instalarNaMaquina(nomes, opcoes);
  const antes = fs.readFileSync(cfgDoProjeto(), "utf8"), cfg = JSON.parse(antes);
  if (!nomes.length) return restaurarDoProjeto(cfg, opcoes);
  const itens = ctx.tela.esperar("buscando as versões …", () => nomes.map((p) => ({ ...preparar(p, opcoes), fixada: !ehUrl(p) && Boolean(separarRef(p)[1]) })), (l) => `${qt(l.length, "toolkit")} conferido${l.length === 1 ? "" : "s"}`);
  const trocas = [], linhas = [];
  for (const x of itens) {
    const t = cfg.toolkits?.[x.nome];
    const familia = x.m.customiza?.toolkit ?? x.nome;
    // a customização é uma cópia modificada da base: as duas juntas no projeto dão skills e agentes repetidos
    const rival = Object.keys(cfg.toolkits || {}).find((n) => n !== x.nome && (manifestoDoCfgSeHouver(cfg, n)?.customiza?.toolkit ?? n) === familia);
    if (rival) throw new Error(`${x.nome} e ${rival} são versões do mesmo toolkit (base ${familia}); use um só: sabia toolkits remover ${rival}`);
    conferirCopia(cfg, x.nome, x.m);
    const noLugar = t && !foraDoLugar(x.nome, t, cfg);
    if (noLugar && t.versao === x.versao) { ctx.tela.ok(`${x.nome} ${x.versao} já está neste projeto`); continue; }
    if (noLugar && !x.fixada) { ctx.tela.aviso(`${x.nome} já está neste projeto na ${t.versao}: use sabia toolkits atualizar ${x.nome}`); continue; }
    if (!detectadoEm(x.m.deteccao).length) ctx.tela.aviso(`${x.nome}: a detecção do toolkit não casou com este projeto`);
    trocas.push({ ...x, de: t?.versao });
    linhas.push(t ? `${x.nome} ${t.versao} → ${x.versao}` : `${x.nome} ${x.versao}`);
  }
  if (!trocas.length) return ctx.tela.fechar("Nada a instalar.");
  ctx.tela.nota(linhas.join("\n"), "Instalar no projeto");
  await confirmar(opcoes, `Instalar ${qt(trocas.length, "toolkit")} e regenerar os agentes?`, true, `sabia toolkits instalar ${nomes.join(" ")}`);
  const sai = [], velhas = [], agentesAntes = agentesDosToolkits(cfg);
  const guarda = guardarCopia(trocas.map((x) => x.nome), trocas.map((x) => [x.m, manifestoDoCfgSeHouver(cfg, x.nome)]));
  try {
    for (const x of trocas) {
      const m0 = x.de ? manifestoDoCfgSeHouver(cfg, x.nome) ?? { skills: [] } : null;
      if (x.b) gravarToolkit(x.b);
      copiarParaProjeto(cfg, x.nome, x.versao);
      if (m0) { sai.push(...moverNoCfg(cfg, x.nome, m0, x.m).saiu); if (x.de !== x.versao) velhas.push([x.nome, x.de]); }
      else for (const l of porNoCfg(cfg, x.nome, x.m)) ctx.tela.passo(`${x.nome}: ${l}`);
    }
    aplicarNoProjeto(cfg, antes, sai, agentesAntes);
  } catch (e) { guarda.desfazer(); throw e; }
  guarda.descartar();
  for (const x of trocas) registrarUso(x.nome, x.versao);
  for (const [n, v] of velhas) soltarVersao(n, v);
  ctx.tela.fechar(PRONTO);
}

/** `sabia toolkits atualizar [nome…]`: leva os toolkits deste projeto à última versão, mantendo as ligações. */
export async function atualizarToolkits(nomes = [], opcoes = {}) {
  ctx.tela.abrir("sabia toolkits atualizar");
  if (!noProjeto()) throw new Error("rode na raiz do projeto: cada projeto tem as suas versões de toolkit");
  const antes = fs.readFileSync(cfgDoProjeto(), "utf8"), cfg = JSON.parse(antes);
  if (!nomes.length) nomes = Object.keys(cfg.toolkits || {}).filter((n) => cfg.toolkits[n].pasta?.startsWith("~/") || cfg.toolkits[n].fonte);
  if (!nomes.length) return ctx.tela.fechar("este projeto não tem toolkit instalado — use: sabia toolkits instalar <nome>");
  for (const n of nomes) if (!cfg.toolkits?.[n]) throw new Error(`${n} não está neste projeto — use: sabia toolkits instalar ${n}`);
  if (nomes.some((n) => (cfg.toolkits[n].fonte ?? lerOrigem(n, cfg.toolkits[n].versao))?.indice)) await pedirIndice(opcoes);
  const buscados = ctx.tela.esperar("buscando as versões novas …", () => nomes.map((n) => {
    const t = cfg.toolkits[n], o = t.fonte ?? lerOrigem(n, t.versao) ?? {};
    const alvo = o.indice || !o.url ? n : `${o.url}${o.ref ? "@" + o.ref : ""}${o.subpasta ? "#" + o.subpasta : ""}`;
    // o índice gravado na instalação vale enquanto estiver configurado; o que saiu (ou mudou de endereço) dá lugar aos de agora
    const indice = opcoes.indice || (typeof o.indice === "string" && (indices().includes(o.indice) || fs.existsSync(o.indice)) ? o.indice : undefined);
    return { n, de: t.versao, b: buscarToolkit(alvo, { ...opcoes, indice }) };
  }), (l) => `${qt(l.length, "toolkit")} conferido${l.length === 1 ? "" : "s"}`);
  // a mesma versão sem a cópia no projeto (Sabiá anterior) também entra: é trazida para o projeto
  const precisa = ({ n, b, de }) => b.m.versao !== de || b.mudou || foraDoLugar(n, cfg.toolkits[n], cfg);
  for (const x of buscados) if (!precisa(x)) ctx.tela.ok(`${x.n} já na última versão (${x.de})`);
  const novos = buscados.filter(precisa);
  for (const { n, b } of novos) conferirCopia(cfg, n, b.m);
  if (!novos.length) return ctx.tela.fechar("Nada a atualizar.");
  ctx.tela.nota(colunas(novos.map(({ n, b, de }) => {
    const dif = diferencas(pastaReal(n, cfg.toolkits[n]), b.pasta);  // sem a pasta antiga, tudo aparece como novo
    dif.removidos = dif.removidos.filter((f) => f !== ".origem.json");
    return [n, `${de} → ${b.m.versao}`, linhasDif(dif).join("; ")];
  })), "Atualizar");
  await confirmar(opcoes, `Atualizar ${qt(novos.length, "toolkit")} e regenerar os agentes?`, true, `sabia toolkits atualizar ${novos.map((x) => x.n).join(" ")}`);
  const sai = [], agentesAntes = agentesDosToolkits(cfg);
  const guarda = guardarCopia(novos.map((x) => x.n), novos.map((x) => [x.b.m, manifestoDoCfgSeHouver(cfg, x.n)]));
  try {
    for (const { n, b } of novos) {
      const m0 = manifestoDoCfgSeHouver(cfg, n) ?? { skills: [] };
      gravarToolkit(b);
      copiarParaProjeto(cfg, n, b.m.versao);
      sai.push(...moverNoCfg(cfg, n, m0, b.m).saiu);
    }
    aplicarNoProjeto(cfg, antes, sai, agentesAntes);
  } catch (e) { guarda.desfazer(); throw e; }
  guarda.descartar();
  for (const { n, b, de } of novos) {
    registrarUso(n, b.m.versao);
    if (de !== b.m.versao) soltarVersao(n, de);
  }
  ctx.tela.fechar(PRONTO);
}

/** `sabia toolkits remover`: no projeto, desliga e regenera; a versão sai da máquina se nenhum outro projeto a usar. */
export async function removerToolkits(nomes = [], opcoes = {}) {
  ctx.tela.abrir("sabia toolkits remover");
  if (!noProjeto()) return removerDaMaquina(nomes, opcoes);
  const antes = fs.readFileSync(cfgDoProjeto(), "utf8"), cfg = JSON.parse(antes);
  const doProjeto = Object.keys(cfg.toolkits || {});
  if (!nomes.length) {
    if (!doProjeto.length) return ctx.tela.fechar("este projeto não tem toolkit instalado");
    if (opcoes.sim || !ctx.interativo) throw new Error("diga o toolkit — use: sabia toolkits remover <nome> -y");
    nomes = await ctx.escolher({ mensagem: "Quais remover deste projeto?", multi: true, minimo: 1, opcoes: doProjeto.map((n) => ({ valor: n, rotulo: n, dica: cfg.toolkits[n].versao ?? "" })) });
  }
  const saem = nomes.filter((n) => { if (doProjeto.includes(n)) return true; ctx.tela.ok(`${n} não está neste projeto`); return false; });
  if (!saem.length) return ctx.tela.fechar("Nada a remover.");
  const sai = [], versoes = [];
  for (const n of saem) {
    const t = cfg.toolkits[n];
    ctx.tela.marca("✗", `${n} ${t.versao ?? ""} deste projeto`);
    const outros = t.versao ? quemUsa(n, t.versao).filter((p) => p !== process.cwd()) : [];
    if (t.pasta?.startsWith("~/") || t.fonte) {
      if (outros.length) ctx.tela.passo(`${n} ${t.versao} continua no cache: ${outros.map(curto).join(", ")}`); else if (fs.existsSync(pastaTk(n, t.versao))) ctx.tela.marca("✗", `~/.sabia/toolkits/${n}/${t.versao}`);
      if (!t.pasta?.startsWith("~/")) ctx.tela.marca("✗", `${t.pasta} e as skills dele em ${pastasDasSkills(cfg).join(" e ")}/`);
      versoes.push([n, t.versao]);
    }
    sai.push(...(manifestoDoCfgSeHouver(cfg, n)?.skills || []).map((s) => nomeDaSkill(s.caminho)));
  }
  await confirmar(opcoes, `Remover ${qt(saem.length, "toolkit")} deste projeto?`, false, `sabia toolkits remover ${saem.join(" ")}`);
  const cfgAntes = JSON.parse(antes);
  for (const n of saem) tirarDoCfg(cfg, n);
  aplicarNoProjeto(cfg, antes, sai, agentesDosToolkits(cfgAntes));
  // a cópia sai depois de regenerar: os manifestos dela dizem que agentes e skills eram do toolkit
  for (const n of saem) tirarDoProjeto({ ...cfgAntes, toolkits: Object.fromEntries(Object.entries(cfgAntes.toolkits).filter(([k]) => k === n || !saem.includes(k))) }, n);
  for (const [n, v] of versoes) soltarVersao(n, v);
  ctx.tela.fechar(PRONTO);
}

function manifestoDoCfgSeHouver(cfg, nome) {
  try { return manifestoDoCfg(cfg, nome); } catch { return null; }
}

/** Fora de um projeto: apaga as versões pedidas (`nome` são todas; `nome@versão`, uma), avisando quem ainda as usa. */
async function removerDaMaquina(nomes, opcoes) {
  const inv = lerInventario();
  if (!nomes.length) {
    if (!Object.keys(inv.toolkits).length) return ctx.tela.fechar("nenhum toolkit na máquina");
    if (opcoes.sim || !ctx.interativo) throw new Error("diga o toolkit — use: sabia toolkits remover <nome> -y");
    nomes = await ctx.escolher({ mensagem: "Quais remover?", multi: true, minimo: 1,
      opcoes: Object.keys(inv.toolkits).map((n) => ({ valor: n, rotulo: n, dica: versoesLocais(n).join(", ") })) });
  }
  const saem = nomes.flatMap((p) => { const [n, v] = separarRef(p); const vs = v ? versoesLocais(n).filter((x) => x === v) : versoesLocais(n); if (!vs.length) ctx.tela.ok(`${p} não está na máquina`); return vs.map((x) => [n, x]); });
  if (!saem.length) return ctx.tela.fechar("Nada a remover.");
  for (const [n, v] of saem) {
    ctx.tela.marca("✗", `~/.sabia/toolkits/${n}/${v}`);
    const usam = quemUsa(n, v);
    if (usam.length) ctx.tela.aviso(`${n} ${v} ainda é usado por: ${usam.map(curto).join(", ")}`);
  }
  await confirmar(opcoes, `Remover ${qt(saem.length, "versão").replace(/versãos/, "versões")} da máquina?`, false, `sabia toolkits remover ${nomes.join(" ")}`);
  for (const [n, v] of saem) apagarVersao(n, v);
  ctx.tela.fechar("Pronto.");
}

export function listarToolkits(opcoes = {}) {
  const inv = lerInventario();
  const projeto = path.join(process.cwd(), ".sabia", "config", "agentes.json");
  const doProjeto = fs.existsSync(projeto) ? JSON.parse(fs.readFileSync(projeto, "utf8")).toolkits || {} : {};
  // autor e customiza: do toolkit baixado (o toolkit.json) ou, sem ele, da entrada do índice
  const manifesto = (n) => { const v = versoesLocais(n).at(-1); return v ? manifestoTk(n, v) : {}; };
  const baixadas = (n) => versoesLocais(n).join(", ") || "—";
  const linhas = [], doIndice = {};
  if (!opcoes.indice && !indices().length && !opcoes.silencioso) console.error(`sabia: ${SEM_CONFIG}`);  // a lista segue com os instalados
  for (const i of opcoes.indice ? [opcoes.indice] : indices()) {
    try {
      for (const e of maisNovas(lerIndice(i))) {
        doIndice[e.nome] = e;
        linhas.push([e.nome, "", e.versao || "—", baixadas(e.nome), doProjeto[e.nome]?.versao || "—", e.descricao || ""]);
      }
    } catch (err) {
      // no menu, um aviso no quadro, só com a causa (o fatal do git); na lista, no stderr: o stdout do --json fica um JSON só
      if (opcoes.silencioso) ctx.tela.aviso(`índice ${i} fora do ar: ${(err.message.match(/fatal: (.*)$/m)?.[1] ?? err.message).trim()} — a lista segue sem ele`);
      else console.error(`sabia: índice ${i}: ${err.message}`);
    }
  }
  for (const n of Object.keys(inv.toolkits)) if (!linhas.some((l) => l[0] === n)) linhas.push([n, "", "—", baixadas(n), doProjeto[n]?.versao || "—", "(fora dos índices)"]);
  for (const l of linhas) {
    const a = manifesto(l[0]).autor ?? doIndice[l[0]]?.autor;
    l[1] = a ? `${a.nome} (${a.area})` : "—";
  }
  // a customização logo abaixo da base, com ↳ e de onde veio
  for (const l of [...linhas]) {
    const c = manifesto(l[0]).customiza ?? doIndice[l[0]]?.customiza;
    if (!c) continue;
    linhas.splice(linhas.indexOf(l), 1);
    const i = linhas.findIndex((b) => b[0] === c.toolkit);
    // só a primeira mudança (quem customizou), como resumo; a lista inteira está no toolkit.json
    l[5] = `customiza ${c.toolkit} ${c.versao}${c.mudancas?.length ? `: ${c.mudancas[0]}${c.mudancas.length > 1 ? "; …" : ""}` : ""}${l[5] ? " — " + l[5] : ""}`;
    l[0] = `↳ ${l[0]}`;
    linhas.splice(i < 0 ? linhas.length : i + 1, 0, l);
  }
  if (opcoes.json) {  // para o sa-status e para bots: um array só, sem cor; "—" vira null
    const v = (x) => (x === "—" || x === "" ? null : x);
    ctx.log(JSON.stringify(linhas.map(([rotulo, autor, indice, , projeto, descricao]) => {
      const nome = rotulo.replace(/^↳ /, "");
      // para o agente propor sem baixar nada: os tipos de projeto e se a detecção casa com o projeto aberto (do índice
      // ou, sem ela no índice, do toolkit baixado); null quando não há como saber ou fora de um projeto
      const m = manifesto(nome), e = doIndice[nome] ?? {}, det = e.deteccao ?? m.deteccao;
      const onde = noProjeto() && det?.arquivos?.length ? detectadoEm(det) : null;
      // as duas versões que importam: a mais recente nos índices e a do projeto; as baixadas são cache do CLI
      return { nome, autor: v(autor), mais_recente: v(indice), projeto: v(projeto), descricao: v(descricao),
        customiza: (m.customiza ?? e.customiza)?.toolkit ?? null,
        tipos_de_projeto: e["tipos-de-projeto"] ?? m["tipos-de-projeto"] ?? null,
        detectado: onde && onde.length > 0, ...(onde?.length && onde[0] !== "." ? { detectado_em: onde } : {}) };
    }), null, 2));
    return linhas;
  }
  if (opcoes.silencioso) return linhas;
  // no terminal, a descrição é cortada na largura da tela; em pipe ou arquivo, sai inteira
  const largura = process.stdout.columns;
  const corta = (s) => { const c = [...s]; return !largura || c.length <= largura ? s : c.slice(0, largura - 1).join("") + "…"; };
  ctx.log(colunas([["TOOLKIT", "AUTOR", "MAIS RECENTE", "NO PROJETO", "DESCRIÇÃO"], ...linhas.map((l) => [l[0], l[1], l[2], l[4], l[5]])]).split("\n").map(corta).join("\n"));
  return linhas;
}

/** `sabia toolkits` no terminal: a lista num quadro e o que fazer, no mesmo visual do instalar; cada ação chama o comando dela. */
export async function menuToolkits(opcoes = {}) {
  ctx.tela.abrir("sabia toolkits");
  const linhas = ctx.tela.esperar("lendo os índices de toolkits …", () => listarToolkits({ ...opcoes, silencioso: true }), (l) => `${qt(l.length, "toolkit")}`);
  const projeto = noProjeto();
  ctx.tela.nota(linhas.length ? colunas([["TOOLKIT", "MAIS RECENTE", "NO PROJETO"], ...linhas.map((l) => [l[0], l[2], l[4]])])
    : (indices().length || opcoes.indice ? "nenhum toolkit nos índices" : SEM_CONFIG), projeto ? "Toolkits · neste projeto" : "Toolkits · nesta máquina");
  const doProjeto = linhas.filter((l) => l[4] !== "—").map((l) => l[0].replace(/^↳ /, ""));
  const livres = linhas.filter((l) => l[2] !== "—" && l[4] === "—").map((l) => l[0].replace(/^↳ /, ""));
  const acoes = [
    ...(livres.length ? [{ valor: "instalar", rotulo: projeto ? "Instalar no projeto" : "Baixar para a máquina", dica: `${qt(livres.length, "toolkit")} disponível${livres.length === 1 ? "" : "is"}` }] : []),
    ...(projeto && doProjeto.length ? [{ valor: "atualizar", rotulo: "Atualizar os do projeto", dica: doProjeto.join(", ") }] : []),
    ...(projeto && doProjeto.length ? [{ valor: "remover", rotulo: "Remover do projeto", dica: "a versão sai da máquina se ninguém mais usar" }] : []),
    ...(projeto && Object.keys(cfgToolkitsSeHouver()).length ? [{ valor: "restaurar", rotulo: "Baixar os que o projeto usa", dica: "quem clonou o projeto" }] : []),
    { valor: "indice", rotulo: "Configurar o índice", dica: indices().length ? `${qt(indices().length, "índice")} configurado${indices().length === 1 ? "" : "s"}` : "nenhum configurado" },
    { valor: "sair", rotulo: "Sair" }];
  const acao = await ctx.escolherUm({ mensagem: "O que fazer?", opcoes: acoes });
  if (acao === "sair") return ctx.tela.fechar("Nada alterado.");
  if (acao === "indice") {
    const url = await ctx.perguntar("URL git ou pasta do índice de toolkits", "https://gitlab.suaempresa.com.br/time/toolkits.git");
    if (!url) return ctx.tela.fechar("Nada alterado.");
    configurarIndice([url], { silencioso: true });
    ctx.tela.ok(`Índice configurado: ${url}`);
    return menuToolkits(opcoes);  // a lista de novo, já com o índice novo, e o que fazer
  }
  if (acao === "restaurar") return instalarToolkits([], opcoes);
  if (acao === "atualizar") return atualizarToolkits([], opcoes);
  const lista = acao === "instalar" ? livres : doProjeto;
  const nomes = await ctx.escolher({ mensagem: acao === "instalar" ? "Quais toolkits?" : "Quais remover?", multi: true, minimo: 1,
    opcoes: lista.map((n) => { const l = linhas.find((x) => x[0].replace(/^↳ /, "") === n); return { valor: n, rotulo: n, dica: [l[2] !== "—" ? l[2] : "", l[5]].filter(Boolean).join("  ") }; }) });
  return acao === "instalar" ? instalarToolkits(nomes, opcoes) : removerToolkits(nomes, opcoes);
}

const cfgToolkitsSeHouver = () => (noProjeto() ? JSON.parse(fs.readFileSync(cfgDoProjeto(), "utf8")).toolkits || {} : {});

// ---------- rota (diagnóstico, para pessoas) ----------

const lerJson = (f, padrao) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : padrao);
const lerFm = (f) => (fs.existsSync(f) ? partes(lerTexto(f)).dados || {} : null);

/** Glob do `passo.arquivos`: `**` atravessa `/`; `*` e `?` não. */
export function casaGlob(glob, arquivo) {
  const rx = glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/|\*\*|\*|\?/g, (t) => ({ "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*", "?": "[^/]" })[t]);
  return new RegExp(`^${rx}$`).test(arquivo);
}

/** Colunas alinhadas; a última sem preenchimento. */
const colunas = (linhas) => {
  const w = [];
  for (const l of linhas) l.slice(0, -1).forEach((c, i) => { w[i] = Math.max(w[i] || 0, c.length); });
  return linhas.map((l) => l.map((c, i) => (i < l.length - 1 ? c.padEnd(w[i]) : c)).join("  ").trimEnd()).join("\n");
};

/** Framework do projeto (ou --framework), projeto (ou --projeto) e os desvios ligados nele, como o gerador os resolve. */
function contextoRota(opcoes) {
  const projeto = path.resolve(opcoes.projeto || process.cwd());
  const fw = opcoes.framework ? path.resolve(opcoes.framework) : frameworkDoProjeto(projeto);
  if (!fs.existsSync(path.join(fw, "fluxo"))) throw new Error(`${curto(fw)} não tem fluxo/: rode \`npx sabia instalar\` na raiz do projeto ou passe --framework`);
  const cfg = lerJson(path.join(projeto, ".sabia", "config", "agentes.json"), {});
  const m = carregar(fw);
  const dirTk = (nome) => { const t = cfg.toolkits?.[nome], pasta = t?.pasta; return !pasta ? sabia("toolkits", nome, String(t?.versao ?? "")) : pasta.startsWith("~/") ? longo(pasta) : path.resolve(projeto, pasta); };
  // os tipos dos toolkits do projeto viram o desvio por tipo: a skill do toolkit, com o fluxo do tipo, se o traz
  const tipos = [];
  for (const nome of Object.keys(cfg.toolkits || {})) {
    const man = lerJson(path.join(dirTk(nome), "toolkit.json"), null);
    if (!man) continue;
    for (const [sigla, q] of Object.entries(man.tipos || {})) {
      if (typeof q?.skill !== "string") { tipos.push({ sigla, fluxo: "(inválido: o tipo no toolkit.json precisa de {\"skill\"}; o gerador recusa)", toolkit: nome, versao: man.versao }); continue; }
      const sk = path.basename(path.dirname(q.skill));
      tipos.push({ sigla, fluxo: q.fluxo ? `skill ${sk} (${q.fluxo})` : `skill ${sk}`, toolkit: nome, versao: man.versao });
    }
  }
  const desvios = (cfg.passos || []).flatMap((e) => {
    const dir = dirTk(e.toolkit);
    const man = lerJson(path.join(dir, "toolkit.json"), null);
    const ext = man?.skills?.find((x) => x.caminho === e.skill && x.passo)?.passo;
    if (!ext) { ctx.log(`aviso: toolkit ${e.toolkit} sem passo em ${e.skill} (${curto(dir)})`); return []; }
    if (!ext.passo) {
      ctx.log(`aviso: toolkit ${e.toolkit}: o passo de ${e.skill} não tem o id: use o id do passo (passo.passo)`
        + ` e reinstale o toolkit (\`sabia toolkits atualizar ${e.toolkit}\`) — ignorado`);
      return [];
    }
    // como o gancho() do gerador: só passo do framework com "desvio": true (senão o gerador recusa e o prompt não o tem)
    const g = ganchoDe(m, ext), passo = g?.x.desvio ? g.id : null;
    if (!passo) {
      ctx.log(`aviso: toolkit ${e.toolkit}: o passo ${ext.passo} não aceita desvio de toolkit (o gerador recusa) — ignorado`);
      return [];
    }
    // o agente de toolkit saiu na 3.0.2: o desvio é sempre a skill, que vai ao subagente da tarefa
    return [{ toolkit: e.toolkit, versao: man.versao, passo, para: ext.para, arquivos: ext.arquivos || [],
      agente: null, skill: path.basename(path.dirname(e.skill)), skills: [path.basename(path.dirname(e.skill))] }];
  });
  return { fw, projeto, m, versao: lerJson(path.join(fw, "plugin.json"), {}).version || "?", desvios, tipos };
}

/** Os passos do fluxo `q` na ordem, com o que o projeto mudou: origem sabia | projeto (corpo trocado) | inserido | removido. */
function resolverFluxo(c, q) {
  const r = passosDoFluxo(c.m, c.projeto, q, (a) => ctx.log(`aviso: ${a}`));
  if (!r) throw new Error(`fluxo ${q} não existe em ${curto(c.fw)} (use skill.fluxo, ex.: sa-desenvolver.codificar)`);
  return r;
}

const travasDe = (fl, x) => [...new Set([...(fl.d.travas_gerais || []), ...(x?.travas || [])])].join(", ") || "—";

/** A tarefa `id` do tasks.md (`1`, `2.1`; `T-2` também): o texto do bloco dela (a linha e as de baixo, mais
 * recuadas) e o que ela cita entre crases, sem espaço (os arquivos, classes e métodos). */
export function lerTarefa(arquivo, id) {
  if (!fs.existsSync(arquivo)) throw new Error(`${arquivo} não existe`);
  const norm = (t) => t.replace(/^T-?/i, "").split(".").map(Number).join(".");
  const linhas = lerTexto(arquivo).split("\n");
  let achado;
  const i = linhas.findIndex((l) => (achado = l.match(/^\s*- \[.\]\*? (\d+(?:\.\d+)*)\.? /)) && norm(achado[1]) === norm(id));
  if (i < 0) throw new Error(`${arquivo}: não há a tarefa ${id} (use o número dela, ex.: #2 ou #2.1)`);
  let fim = i + 1;
  // linha em branco entre as subtarefas não fecha o bloco; fecha a primeira linha com recuo igual ou menor
  for (let k = i + 1; k < linhas.length; k++) {
    const r = linhas[k].search(/\S/);
    if (r < 0) continue;
    if (r <= linhas[i].search(/\S/)) break;
    fim = k + 1;
  }
  const texto = linhas.slice(i, fim).filter((l) => l.trim()).map((l) => l.trim().replace(/^- (?:\[.\]\*? )?/, "")).join(" · ");
  return { id: achado[1], texto, arquivos: [...new Set([...texto.matchAll(/`([^`\s]+)`/g)].map((m) => m[1]))] };
}

/** O arquivo que o agente lê para o passo do Sabiá: o compilado em .agents/skills/ do projeto; sem ele, o da fonte. */
const arqDoPasso = (c, fl, x) => {
  const rel = `${SKILLS_DO_PROJETO}/${fl.skill}/references/${fl.fluxo}/${x.id}.md`;
  return fs.existsSync(path.join(c.projeto, rel)) ? rel : curto(x.arq);
};

/** `sabia rota <arquivo>` (ou `<tasks.md>#<tarefa>`, pelos arquivos que ela cita): o passo com gancho cujo desvio
 * casa, o dono, o toolkit, o motivo e as travas. */
export function rota(arquivo, opcoes = {}) {
  const c = contextoRota(opcoes);
  const t = arquivo.match(/^(.+\.md)#(.+)$/), tarefa = t && lerTarefa(t[1], t[2]);
  const relativo = (a, base) => {
    const r = path.relative(c.projeto, path.resolve(base, a));
    return (r.startsWith("..") ? a : r).split(path.sep).join("/");  // fora do projeto: o caminho como veio
  };
  // a tarefa cita os arquivos como no repositório: relativos à raiz do projeto
  const alvos = tarefa ? tarefa.arquivos.map((a) => relativo(a, c.projeto)) : [relativo(arquivo, process.cwd())];
  const ganchos = Object.entries(c.m.fluxos).flatMap(([q, fl]) => fl.passos.filter((x) => x.desvio).map((x) => `${q}.${x.id}`));
  // o arquivo de outro repositório casa também visto da raiz dele: o glob do toolkit é escrito para ela
  let repos = [];
  try { repos = lerRepositorios(cfgDe(c.projeto) ?? {}, c.projeto); } catch { /* sem repositórios legíveis, vale o caminho do projeto */ }
  alvos.push(...alvos.flatMap((a) => noRepositorio(repos, path.resolve(c.projeto, a))?.caminho ?? []));
  let casou = null;
  achar: for (const d of c.desvios) for (const a of alvos) { const g = d.arquivos.find((x) => casaGlob(x, a)); if (g) { casou = { d, g, a }; break achar; } }
  // sem casar: o passo dos desvios por arquivo do projeto (o de código), senão o primeiro gancho do framework
  const pid = casou?.d.passo || c.desvios.find((d) => d.arquivos.length)?.passo || ganchos[0];
  if (!pid) throw new Error(`${curto(c.fw)} não tem passo com desvio de toolkit`);
  const { fl, passos } = resolverFluxo(c, pid.split(".").slice(0, 2).join("."));
  const x = passos.find((y) => y.id === pid.split(".")[2]);
  if (!x) throw new Error(`o desvio aponta para ${pid}, que não é passo do Sabiá instalado`);
  const agentes = [`.opencode/agents/${fl.d.dono}.md`, `.kiro/agents/${fl.d.dono}.json`].filter((f) => fs.existsSync(path.join(c.projeto, f)));
  const linhas = [
    ...(tarefa ? [["tarefa", tarefa.id, tarefa.texto]] : []),
    ["passo", pid, x.origem === "projeto" ? `${path.relative(c.projeto, x.arq)} (projeto)` : `${arqDoPasso(c, fl, x)} (Sabiá ${c.versao})`],
    ["dono", fl.d.dono, agentes.join(", ") || "agente não gerado neste projeto"],
  ];
  if (casou) linhas.push(["desvio", casou.d.agente || `skill ${casou.d.skill}`, `toolkit ${casou.d.toolkit} ${casou.d.versao}`],
    ["motivo", `casou ${casou.g}${tarefa ? ` em ${casou.a}` : ""}`], ["skills", [fl.skill, ...casou.d.skills].join(", ")]);
  else {
    linhas.push(["desvio", "— fluxo padrão", "nenhum padrão casou"]);
    for (const d of c.desvios.filter((y) => y.passo === pid)) linhas.push(["pelo texto", `"${d.para}" → ${d.agente || `skill ${d.skill}`}`, "o modelo decide pela tarefa"]);
  }
  linhas.push(["travas", travasDe(fl, x)]);
  return colunas(linhas);
}

const sid = (t) => t.replace(/[^A-Za-z0-9_]/g, "_");
const rotulo = (t) => t.replace(/[;:]/g, ",").replace(/[`"#]/g, "");

/** `sabia rota --fluxo <skill.fluxo>`: a tabela resolvida (com o que o projeto mudou), o grafo ASCII e o diagrama de estados. */
export function rotaFluxo(q, opcoes = {}) {
  const c = contextoRota(opcoes);
  const r = resolverFluxo(c, q), { fl } = r;
  const desvios = c.desvios.filter((d) => d.passo?.startsWith(`${r.q}.`));
  // desvio por tipo: o tipo que o passo cria tem skill de toolkit no projeto
  const porTipo = (x) => c.tipos.filter((t) => x.tipos?.includes(t.sigla));
  const origem = (x) => ({ sabia: "Sabiá", projeto: `projeto${x.base ? ` (base ${x.base})` : ""}`,
    inserido: `projeto, inserido depois de ${x.depois}`, removido: "removido no projeto" })[x.origem];
  let n = 0;
  const tabela = [["#", "passo", "origem", "chama", "travas", "saídas"], ...r.passos.map((x) => [
    x.origem === "removido" ? "-" : String(++n), x.id + (temDesvio(x) ? " ⇢" : ""), origem(x), [].concat(x.chama || []).join(", ") || "—",
    (x.travas || []).join(", ") || "—", Object.entries(x.saidas || {}).map(([k, v]) => `${k} → ${v.replace(/^→ /, "passa a ")}`).join("; ") || "—"])];
  const cab = [["fluxo", r.q, `dono ${fl.d.dono}`, `Sabiá ${c.versao}`], ["travas", (fl.d.travas_gerais || []).join(", ") || "—"],
    ...desvios.map((d) => ["desvio ⇢", `${d.passo.split(".")[2]}: ${d.arquivos.join(", ") || `"${d.para}"`}`, `→ ${d.agente || `skill ${d.skill}`}`, `toolkit ${d.toolkit} ${d.versao}`]),
    ...r.passos.flatMap((x) => porTipo(x).map((t) => ["tipo ⇢", `${x.id}: ${t.sigla}`, `→ ${t.fluxo}`, `toolkit ${t.toolkit} ${t.versao}`]))];

  const out = ["stateDiagram-v2"], declarados = new Set();
  const estado = (id, nome = id) => {
    const s = sid(id);
    if (s !== nome && !declarados.has(s)) { declarados.add(s); out.push(`  state "${nome}" as ${s}`); }
    return s;
  };
  const ativos = r.passos.filter((x) => x.origem !== "removido");
  ativos.forEach((x, i) => {
    const a = estado(x.id), prox = ativos[i + 1];
    if (!i) out.push(`  [*] --> ${a}`);
    for (const [cond, dest] of Object.entries(x.saidas || {})) {
      if (dest === "fim") out.push(`  ${a} --> [*]: ${rotulo(cond)}`);
      else if (dest.startsWith("→ ")) { const q2 = dest.slice(2).trim(); out.push(`  ${a} --> ${estado(`x_${q2}`, q2)}: ${rotulo(cond)} (passagem)`); }
      else if (ativos.some((y) => y.id === dest)) out.push(`  ${a} --> ${estado(dest)}: ${rotulo(cond)}`);
    }
    out.push(prox ? `  ${a} --> ${estado(prox.id)}${prox.origem === "inserido" ? ": projeto (inserido)" : ""}` : `  ${a} --> [*]`);
    const nota = [x.chama && `chama ${[].concat(x.chama).join(", ")}`, x.origem === "projeto" && `corpo do projeto${x.base ? ` (base ${x.base})` : ""}`,
      x.desvio && desvios.length && `desvio ⇢ ${desvios.filter((d) => d.passo === `${r.q}.${x.id}`).map((d) => d.agente || d.skill).join(", ")}`,
      ...porTipo(x).map((t) => `tipo ${t.sigla} ⇢ ${t.fluxo}`)].filter(Boolean);
    if (nota.length) out.push(`  note right of ${a}: ${rotulo(nota.join(" · "))}`);
  });
  const notas = (x) => [x.origem !== "sabia" && `origem: ${origem(x)}`,
    ...desvios.filter((d) => d.passo === `${r.q}.${x.id}`).map((d) => `⇢ desvio → ${d.agente || `skill ${d.skill}`} (toolkit ${d.toolkit} ${d.versao})`),
    ...porTipo(x).map((t) => `⇢ tipo ${t.sigla} → ${t.fluxo} (toolkit ${t.toolkit} ${t.versao})`)].filter(Boolean);
  return [colunas(cab), "", colunas(tabela), "", grafoAscii(fl, ativos, { notas }), "", LEGENDA, "", "```mermaid", ...out, "```"].join("\n");
}

/** `sabia rota --mapa`: as arestas entre fluxos de todo o framework (chama e passagens), em Mermaid. */
export function rotaMapa(opcoes = {}) {
  const c = contextoRota(opcoes);
  const out = ["flowchart LR"], nos = new Set(), vistas = new Set();
  const no = (q) => { const s = sid(q); if (!nos.has(s)) { nos.add(s); out.push(`  ${s}["${q}"]`); } return s; };
  for (const [q, fl] of Object.entries(c.m.fluxos))
    for (const x of fl.passos) {
      const arestas = [...[].concat(x.chama || []).map((d) => [d, "-->"]),
        ...Object.values(x.saidas || {}).filter((d) => d.startsWith("→ ")).map((d) => [d.slice(2).trim(), "-.->"])];
      for (const [d, seta] of arestas) {
        const q2 = d.split(".").slice(0, 2).join(".");
        if (vistas.has(`${q} ${seta} ${q2} ${x.id}`)) continue;
        vistas.add(`${q} ${seta} ${q2} ${x.id}`);
        out.push(`  ${no(q)} ${seta}|${x.id}| ${no(q2)}`);
      }
    }
  return [`Fluxos do Sabiá ${c.versao}: --> chama (volta ao passo) · -.-> passagem (o fluxo termina e segue no outro); rótulo = passo de origem`,
    "", "```mermaid", ...out, "```"].join("\n");
}

// ---------- equipe ativa ----------

/** `sabia equipe`: a equipe ativa pela ordem do equipes.mjs; sem resolver, o código 2 e as candidatas (pergunte). */
function equipeDoProjeto(o) {
  const raiz = path.resolve(o.projeto || process.cwd());
  const cfg = lerJson(path.join(raiz, ".sabia", "config", "agentes.json"), null);
  if (!cfg) throw new Error(".sabia/config/agentes.json não existe ou não é JSON: configure o projeto pela sa-setup");
  const d = descreverEquipe(equipeAtiva({ raiz, exec: ctx.exec, equipe: o.equipe, id: o.id, cfg }), cfg,
    (e) => lerRepositorios(cfg, raiz).filter((r) => !r.principal).map((r) => ({ nome: r.nome, caminho: r.caminho, pasta: r.pasta, remoto: r.remoto, branch_base: baseEm(e, r) })));
  // o modo e o escopo, e o arquivo das linhas do trabalho: o kanban.md, ou a sprint aberta (nulo sem sprint)
  if (d.sigla || d.planejamento) {
    const { modo, escopo, meta, prazo } = tipoDe(raiz, d.planejamento);
    Object.assign(d, { modo, escopo, meta, prazo, trabalho: trabalhoDe(raiz, new Date().toISOString().slice(0, 10), d.planejamento)[0]?.arquivo ?? null });
  }
  if (o.json) ctx.log(JSON.stringify(d, null, 2));
  else if (!d.sigla && d.por === "pergunte") ctx.log(`equipe não resolvida: ${d.perfil === false ? `${SEM_PERFIL} — ` : "pergunte qual — "}${d.candidatas.join(", ")} (ou use --equipe <sigla>)`);
  else ctx.log(colunas([["equipe", d.sigla, d.nome ?? ""], ["planejamento", d.planejamento], ["modo", `${d.modo} · escopo ${d.escopo}${d.prazo ? ` · prazo ${d.prazo}` : ""}`], ...(d.meta ? [["meta", d.meta]] : []), ["trabalho", d.trabalho ?? "nenhuma sprint ainda"],
    ...Object.entries(d.bases).map(([r, b]) => ["branch base", b, r === "." ? "" : [r, d.repositorios?.find((x) => x.nome === r)?.pasta].filter(Boolean).join(" · ")]), ...(d.integracao ? [["integração", d.integracao]] : []), ["id", d.padrao_id, d.ids_com_sigla ? "" : `ids antigos sem sigla aceitos (migração pendente: ${ORIENTACAO})`],
    ["por", d.por]].map((l) => l.filter((x, i) => i < 2 || x))));
  return d.sigla || d.por !== "pergunte" ? 0 : 2;
}

/** `sabia equipes`: as equipes do projeto, com a pasta, a branch base e a de integração (só lê). */
function listarEquipes(o) {
  const raiz = path.resolve(o.projeto || process.cwd()), cfg = cfgDaEquipe(raiz), { equipes, integracao } = lerEquipes(cfg);
  if (o.json) return ctx.log(JSON.stringify({ equipes: equipes.map(({ sigla, nome, planejamento, branch_base }) => ({ sigla, nome, planejamento, branch_base })), integracao }, null, 2));
  ctx.log(colunas([["SIGLA", "EQUIPE", "PASTA", "BRANCH BASE"], ...equipes.map((e) => [e.sigla, e.nome, e.planejamento, e.branch_base])]) + (integracao ? `\nintegração: ${integracao}` : ""));
}

// ---------- perfil ----------

/** Sem o perfil desta máquina: no terminal, pergunta e grava (o mesmo da sa-status.perfil); sem terminal, lança com
 *  o comando que o preenche. → o perfil. */
async function garantirPerfil(raiz) {
  const cfg = cfgDaEquipe(raiz), siglas = lerEquipes(cfg).equipes.map((e) => e.sigla), atual = lerPerfil(raiz, siglas);
  if (atual) return atual;
  if (!ctx.interativo) throw new Error(SEM_PERFIL);
  ctx.tela.abrir(`Seu perfil nesta máquina (${PERFIL}, fora do git)`);
  const sug = sugerirPerfil(raiz, cfg, ctx.exec);
  ctx.tela.passo(`sugestão pelo git (${sug.de})${sug.equipes.length ? `: ${sug.usuario} no equipe.json de ${sug.equipes.join(", ")}` : ": ninguém casou no equipe.json"}`);
  const usuario = (await ctx.perguntar(`Seu usuário do GitLab (o mesmo do equipe.json; enter aceita ${sug.usuario ?? "—"})`, sug.usuario ?? "ana.souza")) || sug.usuario;
  const equipes = siglas.length === 1 ? siglas : await ctx.escolher({ mensagem: "Suas equipes", opcoes: siglas.map((s) => ({ valor: s, rotulo: s, marcado: sug.equipes.includes(s) })), minimo: 1 });
  const ativa = equipes.length === 1 ? equipes[0] : await ctx.escolherUm({ mensagem: "A equipe ativa (a da conversa quando o pedido não diz qual)", opcoes: equipes.map((s) => ({ valor: s, rotulo: s })) });
  const autonomia = await ctx.escolherUm({ mensagem: "A autonomia que você prefere (ao assumir cada tarefa, você confirma)", opcoes: [
    { valor: "IA supervisionada", rotulo: "IA supervisionada", dica: "o sa-desenvolvedor codifica na sua sessão" },
    { valor: "IA autopilot", rotulo: "IA autopilot", dica: "o sa-desenvolvedor segue sozinho numa worktree e para quando precisa de você" },
    { valor: "manual", rotulo: "manual", dica: "você escreve o código; o resto do fluxo segue igual" }] });
  const p = gravarPerfil(raiz, { usuario, equipes, ativa, autonomia }, siglas);
  ctx.tela.fechar(`gravado em ${PERFIL}`);
  return p;
}

/** `sabia perfil`: o perfil desta máquina; com --usuario, --equipes, --ativa ou --autonomia, grava (junta ao que já há).
 *  Sem o arquivo: no terminal, pergunta e grava; sem terminal, o código 2. */
async function perfilDoProjeto(o) {
  const raiz = path.resolve(o.projeto || process.cwd()), siglas = lerEquipes(cfgDaEquipe(raiz)).equipes.map((e) => e.sigla);
  const pedido = Object.fromEntries(["usuario", "ativa", "autonomia"].filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
  if (o.equipes !== undefined) pedido.equipes = o.equipes.split(",").map((s) => s.trim()).filter(Boolean);
  const gravar = Object.keys(pedido).length > 0;
  const p = gravar ? gravarPerfil(raiz, pedido, siglas) : lerPerfil(raiz, siglas) ?? (ctx.interativo && !o.json ? await garantirPerfil(raiz) : null);
  const r = ctx.exec("git", ["-C", raizDoPerfil(raiz), "check-ignore", "-q", PERFIL]);
  const aviso = p && r?.status === 1 ? "o .sabia/local/ não está no .gitignore: acrescente-o, senão o perfil vai para o git" : null;
  const sugestao = p ? null : sugerirPerfil(raiz, cfgDaEquipe(raiz), ctx.exec);
  if (o.json) ctx.log(JSON.stringify({ arquivo: PERFIL, existe: Boolean(p), ...(p ?? {}), equipes_do_projeto: siglas, ...(sugestao ? { sugestao } : {}), ...(aviso ? { aviso } : {}) }, null, 2));
  else if (!p) ctx.log(`${SEM_PERFIL}\nequipes do projeto: ${siglas.join(", ")} · autonomias: ${AUTONOMIAS.map((a) => `"${a}"`).join(", ")}\nsugestão pelo git (${sugestao.de}): usuario ${sugestao.usuario ?? "—"}${sugestao.equipes.length ? `, no equipe.json de ${sugestao.equipes.join(", ")}` : ", em nenhum equipe.json"}`);
  else ctx.log(colunas([["usuário", p.usuario], ["equipes", p.equipes.join(", ")], ["ativa", p.ativa], ["autonomia", p.autonomia], ["arquivo", PERFIL, gravar ? "gravado" : ""]].map((l) => l.filter(Boolean))) + (aviso ? `\naviso: ${aviso}` : ""));
  return p ? 0 : 2;
}

// ---------- repositórios ----------

const SITUACAO_DO_REPO = { "sem-pasta": "não está nesta máquina (sabia repos clonar)", "nao-e-git": "a pasta não é um repositório git", "outro-remoto": "a pasta é de outro repositório" };

/** Os repositórios do projeto e as equipes; os `nomes` pedidos, conferidos. */
function reposDoProjeto(o, nomes = []) {
  const raiz = path.resolve(o.projeto || process.cwd()), cfg = cfgDaEquipe(raiz), repos = lerRepositorios(cfg, raiz), { equipes } = lerEquipes(cfg);
  for (const n of nomes) if (!repos.some((r) => r.nome === n)) throw new Error(repos.length ? `${n}: não é repositório do projeto (${repos.map((r) => r.nome).join(", ")})` : "o projeto tem um repositório só: sem a chave repositorios no agentes.json, não há o que clonar");
  return { raiz, cfg, repos, equipes };
}

/** `sabia repos`: os repositórios, onde ficam nesta máquina e como estão (só lê, sem ir à rede). */
function listarRepos(o) {
  const { raiz, repos, equipes } = reposDoProjeto(o);
  const linhas = repos.map((r) => ({ ...r, bases: Object.fromEntries(equipes.map((e) => [e.sigla, baseEm(e, r)])), ...estadoDe(r, ctx.exec) }));
  if (o.json) return ctx.log(JSON.stringify({ repositorios: linhas }, null, 2));
  if (!repos.length) return ctx.log("o projeto tem um repositório só, o atual");
  ctx.log(colunas([["REPOSITÓRIO", "PASTA", "BRANCH BASE", "SITUAÇÃO"], ...linhas.map((r) => [`${r.nome}${r.principal ? " (principal)" : ""}`, r.local ? r.pasta : path.relative(raiz, r.pasta) || ".",
    [...new Set(Object.values(r.bases))].length === 1 ? Object.values(r.bases)[0] : Object.entries(r.bases).map(([s, b]) => `${s} ${b}`).join(" · "),
    r.situacao === "ok" ? `${r.branch ?? "sem branch"}${r.sujo ? " · com alteração sem commit" : ""}` : SITUACAO_DO_REPO[r.situacao]])]));
}

/** Faz em cada repositório pedido (sem nome, todos menos o principal); o que falha não para os outros. */
function emCadaRepo(nomes, o, verbo, fn) {
  const { raiz, cfg, repos, equipes } = reposDoProjeto(o, nomes), falhas = [];
  const alvo = repos.filter((r) => !r.principal && (!nomes.length || nomes.includes(r.nome)));
  for (const n of nomes) if (repos.find((r) => r.nome === n).principal) throw new Error(`${n} é o principal: é esta pasta, e quem cuida dele é o git dela`);
  if (!alvo.length) return ctx.log("o projeto tem um repositório só, o atual");
  ctx.tela.abrir(`sabia repos ${verbo}`);
  for (const r of alvo) {
    try {
      const x = fn(r, { raiz, cfg, equipes });
      ctx.tela.passo(`${r.nome}: ${x.texto}`);
      for (const a of x.avisos) ctx.tela.aviso(`${r.nome}: ${a}`);
    } catch (e) { falhas.push(r.nome); ctx.tela.aviso(`${r.nome}: ${e.message}`); }
  }
  if (falhas.length) throw new Error(`não deu em ${falhas.join(", ")}`);
  ctx.tela.fechar("pronto");
}

/** `sabia repos clonar`: traz os que faltam, na branch base da equipe ativa (sem saber qual, na padrão do repositório). */
function clonarRepos(nomes, o) {
  emCadaRepo(nomes, o, "clonar", (r, { raiz, cfg, equipes }) => {
    const { equipe } = equipes.length === 1 && !o.equipe ? { equipe: equipes[0] } : equipeAtiva({ raiz, exec: ctx.exec, equipe: o.equipe, cfg });
    if (estadoDe(r, ctx.exec).situacao === "sem-pasta") ctx.tela.passo(`${r.nome}: clonando ${r.remoto} …`);
    const x = clonarRepo(r, { exec: ctx.exec, raiz, base: equipe && baseEm(equipe, r) });
    if (x.feito && !equipe) x.avisos.push("não deu para saber a sua equipe: ficou na branch padrão (com --equipe <sigla>, na base dela)");
    return x;
  });
}

/** `sabia repos atualizar`: busca em todos e avança só o que está parado numa branch base, sem nada por publicar. */
const atualizarRepos = (nomes, o) => emCadaRepo(nomes, o, "atualizar", (r, { equipes }) => atualizarRepo(r, { exec: ctx.exec, bases: equipes.map((e) => baseEm(e, r)) }));

function cfgDaEquipe(raiz) {
  const cfg = cfgDe(raiz);
  if (!cfg) throw new Error(".sabia/config/agentes.json não existe ou não é JSON: configure o projeto pela sa-setup");
  lerEquipes(cfg);  // o que já está errado aparece antes
  return cfg;
}

/** `sabia equipes adicionar <sigla>`: valida, mostra, pede a confirmação, move e cria. Não faz commit. */
async function adicionarEquipe([pedida], o) {
  const raiz = path.resolve(o.projeto || process.cwd()), cfg = cfgDaEquipe(raiz), uso = "sabia equipes adicionar <sigla> --base <branch>";
  if (!pedida) throw new Error(`diga a sigla da equipe — use: ${uso}`);
  const sigla = pedida.toLowerCase();
  conferirSigla(cfg, sigla);
  ctx.tela.abrir(`sabia equipes adicionar ${sigla}`);
  const pergunta = !o.sim && ctx.interativo;
  const nome = o.nome || (pergunta && await ctx.perguntar("Nome da equipe (vazio: a sigla)", "Pagamentos")) || sigla;
  const base = o.base || (pergunta && await ctx.perguntar("Branch base da equipe", `develop-${sigla}`));
  if (!base) throw new Error(`falta a branch base da equipe — use: ${uso}`);
  const integracao = o.integracao || (pergunta && !cfg.integracao && await ctx.perguntar("Branch de integração entre as equipes (vazio: sem ela)", "develop")) || null;
  const plano = planoDaEquipe(raiz, cfg, { sigla, nome, base, integracao, exec: ctx.exec }), { mover, nova } = plano;
  // o gerador roda antes sem gravar, com o agentes.json novo: o que ele recusa aparece sem nada alterado
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-equipe-"));
  try {
    fs.writeFileSync(path.join(tmp, "agentes.json"), JSON.stringify(plano.cfg));
    ctx.gerarAgentes({ projeto: raiz, config: path.join(tmp, "agentes.json") });
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  ctx.tela.nota(colunas([...(mover ? [["move", `o planejamento da ${mover.sigla} para ${mover.para}/`]] : []), ["cria", `${nova.planejamento}/`],
    ["equipe", `${nova.sigla} · ${nova.nome}`], ["branch base", nova.branch_base], ...(plano.cfg.integracao ? [["integração", plano.cfg.integracao]] : []),
    ["regrava", "o agentes.json, o sabia.md e os agentes"]]), "Resumo");
  if (mover) plano.avisos.push(`quem tem commit local no planejamento da ${mover.sigla} publica antes, e atualiza a branch base depois`);
  for (const a of plano.avisos) ctx.tela.aviso(a);
  await confirmar(o, "Adicionar a equipe?", true, `${uso} -y`);
  const r = aplicarEquipe(raiz, plano, { exec: ctx.exec, regerar: () => {
    const f = path.join(raiz, ".sabia", "sabia.md");
    if (fs.existsSync(f)) fs.writeFileSync(f, comFimDeLinha(comEquipesERepos(lerTexto(f), plano.cfg), fs.readFileSync(f, "utf8")));
    return ctx.gerarAgentes({ projeto: raiz, gravar: true });
  } });
  for (const a of r.avisos) ctx.tela.aviso(a);
  const existe = ["refs/heads/", "refs/remotes/origin/"].some((x) => ctx.exec("git", ["-C", raiz, "rev-parse", "-q", "--verify", x + base]).status === 0);
  ctx.tela.fechar(`Pronto: tudo no índice do git, sem commit.\n   → git commit -m "${mensagemDoCommit(plano)}"\n   → git push`
    + (existe ? `\n   → leve este commit à ${base} (a branch base da ${sigla} já existe)` : `\n   → a branch base da ${sigla} nasce deste commit: git push origin HEAD:refs/heads/${base}`)
    + `\n   → a equipe e os acordos da ${sigla}: peça "monta o planejamento" na ${base}`);
}

/** `sabia migracao verificar`: o que ainda está sem a sigla, com cada lugar; com --gravar e tudo certo, vira a chave.
 *  → 0 certo, 1 com algo faltando. */
function verificarAMigracao(o) {
  const raiz = path.resolve(o.projeto || process.cwd()), v = verificarMigracao(raiz, { exec: ctx.exec }), gravar = v.certo && !v.ids_com_sigla && Boolean(o.gravar);
  if (gravar) virarChave(raiz);
  if (o.json) { ctx.log(JSON.stringify({ ...v, ids_com_sigla: v.ids_com_sigla || gravar, gravado: gravar }, null, 2)); return v.certo ? 0 : 1; }
  if (v.ids_com_sigla) { ctx.log("a migração já terminou: ids_com_sigla é true"); return 0; }
  if (v.certo) {
    ctx.log(`✓ tudo com a sigla ${v.sigla}: ids, arquivos, nomes, commits, branches${v.ewm ? ", pa do ELM e títulos do EWM" : ""}\n` + (gravar ? `ids_com_sigla agora é true no .sabia/config/agentes.json\n   → regenere os agentes (sabia agentes gerar --gravar), apague a ${ORIENTACAO} e faça o commit`
      : "   → para virar a chave: sabia migracao verificar --gravar"));
    return 0;
  }
  const MAX = 20;
  ctx.log([...v.problemas.flatMap((x) => [`✗ ${x.parte}: ${x.mensagem}`, ...x.itens.slice(0, MAX).map((i) => `    ${i}`), ...(x.itens.length > MAX ? [`    … e mais ${x.itens.length - MAX} (todos com --json)`] : [])]),
    "a chave ids_com_sigla continua false"].join("\n"));
  return 1;
}

// ---------- linha de comando ----------

/** As palavras que o agente lê por fluxo, na fonte do framework (o do --framework, o do repositório ou o embutido). */
function medirFluxos(fluxo, o) {
  const fw = o.framework ? path.resolve(o.framework) : frameworkEmbutido();
  let r = medir(fw);
  if (fluxo) r = r.filter((x) => x.fluxo === fluxo || x.fluxo.startsWith(`${fluxo}.`));
  if (!r.length) throw new Error(`nenhum fluxo ${fluxo}: use o id sa-x.fluxo ou a skill sa-x`);
  if (o.json) return ctx.log(JSON.stringify(r, null, 2));
  const col = (v, n) => String(v).padStart(n);
  ctx.log([`${"fluxo".padEnd(30)} ${col("passos", 6)} ${col("palavras", 8)} ${col("trilha", 6)} ${col("na trilha", 9)} ${col("Pare se vazio", 13)}`,
    ...r.map((x) => `${x.fluxo.padEnd(30)} ${col(x.passos, 6)} ${col(x.palavras, 8)} ${col(x.trilha, 6)} ${col(x.palavras_trilha, 9)} ${col(x.pare_se_vazio, 13)}`),
    `total: ${r.reduce((n, x) => n + x.palavras, 0)} palavras em ${r.length} fluxo(s); ${r.reduce((n, x) => n + x.pare_se_vazio, 0)} "Pare se" vazio`].join("\n"));
}

/** As pastas de skills que o Kiro e o opencode leem no projeto, mais as dadas na linha; cada SKILL.md com a description
 *  acima do limite é um erro. Sai com 1 se há algum (serve de portão no CI). */
function validarSkillsDoProjeto(pastas, o) {
  const raiz = path.resolve(o.projeto || process.cwd());
  const alvos = unicos(pastas.length ? pastas.map((p) => path.resolve(raiz, p)) : PASTAS_DE_SKILLS.map((p) => path.join(raiz, p)));
  const erros = alvos.flatMap((p) => validarSkillsDaPasta(p));
  const rel = (f) => path.relative(raiz, f) || f;
  if (o.json) { ctx.log(JSON.stringify({ limite: LIMITE_DESCRICAO, pastas: alvos.map(rel), erros: erros.map((x) => ({ ...x, arquivo: rel(x.arquivo) })) }, null, 2)); return erros.length ? 1 : 0; }
  const lidas = alvos.filter((p) => fs.existsSync(p));
  if (!lidas.length) { ctx.log(`nenhuma pasta de skills: ${alvos.map(rel).join(", ")}`); return 0; }
  if (!erros.length) { ctx.log(`✓ toda description cabe em ${LIMITE_DESCRICAO} caracteres (${lidas.map(rel).join(", ")})`); return 0; }
  ctx.log([...erros.map((x) => `✗ ${rel(x.arquivo)}:${x.linha}: ${x.mensagem}`), `${erros.length} skill(s) acima do limite: encurte a description`].join("\n"));
  return 1;
}
const FONTE = "[--versao X] [--fonte <pasta|url-git>[@ref]]";
const TK = "<nome>[@versao] | <url-git|pasta>[@ref][#subpasta]";
// [uso, o que faz, opções]: o `<cmd> -h` de todo comando, também dos que ficam fora do menu
const USO = [
  ["sabia instalar", "na raiz do projeto: as skills compiladas em .agents/skills/ e os MCPs do Kiro e do opencode, só no projeto sem o Sabiá (já instalado: diz a versão e a mais recente e manda ao sabia atualizar; os toolkits ficam no sabia toolkits)", `[-a kiro,opencode] [-y] [--projeto <pasta>] ${FONTE} [--forcar] [--sem-mcp]`],
  ["sabia atualizar", "leva o Sabiá do projeto à versão deste sabia: skills, versões dos MCPs, o agentes.json no formato novo, os agentes e as seções geradas do sabia.md, sem perguntar (só o que não resolve fica para a pessoa); com -a, acrescenta a ferramenta; no projeto do Sabiá 2, cadastra a equipe com a sigla, move os ADRs para .sabia/adr/, passa o pa do ELM para ccm.equipes.<sigla> e gera a orientação .sabia/migracao-v3.md (não troca id, não reescreve histórico); no fim, faz o commit só do que ele mesmo mudou, sem push", `[-a kiro,opencode] [-y] [--sigla <sigla>] [--projeto <pasta>] ${FONTE} [--forcar] [--sem-mcp] [--sem-commit]`],
  ["sabia desinstalar", "tira o Sabiá do projeto (com -a, só os MCPs daquela ferramenta); --global, a instalação antiga na pasta do usuário", "[-a kiro,opencode] [-y] [--projeto <pasta>] [--forcar] [--global]"],
  ["sabia toolkits", "no terminal, o menu dos toolkits (listar, instalar, atualizar, remover, índice); em pipe, a lista", "[listar|ls] [--json] [--indice <url-git|pasta>]   (listar, ls ou --json: só a lista)"],
  ["sabia toolkits instalar", "instala no projeto: baixa, liga e regenera os agentes", `[${TK} …] [-y] [--indice <url-git|pasta>]   (apelido i; sem nome, no projeto: as versões dele; fora de um projeto, só baixa)`],
  ["sabia toolkits atualizar", "leva os toolkits do projeto à última versão", "[<nome> …] [-y] [--indice <url-git|pasta>]   (sem nome: todos os do projeto)"],
  ["sabia toolkits indice", "configura os índices de toolkits (~/.sabia/indices.json); o público, com as receitas do ECC, vem no Sabiá", "[<url-git|pasta>] | rm <url-git|pasta>   (sem nada: lista os configurados)"],
  ["sabia toolkits remover", "tira do projeto; a versão sai da máquina se ninguém mais usar", "[<nome>[@versao] …] [-y]   (apelido rm; fora de um projeto: apaga da máquina)"],
  ["sabia equipe", "a equipe ativa (sigla, pasta de planejamento, modo, escopo, meta e prazo do escopo fechado, o arquivo das linhas do trabalho, branch base, padrão do id) e por onde ela foi resolvida (só lê)", "[--equipe <sigla>] [--id <id>] [--json] [--projeto <pasta>]\n" +
    "      a ordem: --equipe, a sigla do --id, a única equipe, a ativa do perfil desta máquina (sabia perfil); sem o perfil, o código 2, com as candidatas"],
  ["sabia perfil", "o perfil desta máquina (.sabia/local/perfil.json, fora do git): o seu usuário do GitLab, as suas equipes, a ativa e a autonomia que você prefere; com uma opção, grava", "[--usuario <usuário do GitLab>] [--equipes <sigla>,<sigla>] [--ativa <sigla>] [--autonomia \"IA supervisionada\"|\"IA autopilot\"|manual] [--json] [--projeto <pasta>]\n" +
    "      sem opção, mostra (código 2 sem o arquivo); grava juntando ao que já há; --ativa troca a equipe da conversa e a acrescenta às suas, se faltar"],
  ["sabia equipes", "as equipes do projeto: sigla, pasta de planejamento e branch base (só lê)", "[listar|ls] [--json] [--projeto <pasta>]"],
  ["sabia equipes adicionar", "cadastra outra equipe: cria a pasta de planejamento dela e, na segunda, move o da primeira para a subpasta com a sigla (git mv); deixa tudo no índice, sem commit", "<sigla> [--nome <nome>] [--base <branch>] [--integracao <branch>] [-y] [--projeto <pasta>]\n" +
    "      no terminal, pergunta o que falta; com -y, a --base é obrigatória. Recusa com a migração do Sabiá 2 pendente, com alteração sem commit no que ele muda ou com arquivos soltos entre as pastas das equipes"],
  ["sabia migracao verificar", "a migração do Sabiá 2: confere se todo id ganhou a sigla (arquivos, nomes, commits, branches do remoto, pa do ELM e títulos do EWM) e diz cada lugar que falta", "[--gravar] [--json] [--projeto <pasta>]\n" +
    "      --gravar, com tudo certo, vira ids_com_sigla para true no agentes.json (sem commit). Nunca troca id nem publica; sai com 1 se falta algo.\n" +
    "      os títulos do EWM são lidos pela skill sa-elm: peça \"confere os títulos da migração no EWM\""],
  ["sabia repos", "os repositórios do projeto: a pasta nesta máquina, a branch base e a situação (só lê)", "[listar|ls] [--json] [--projeto <pasta>]"],
  ["sabia repos clonar", "traz os repositórios que faltam, no caminho do agentes.json e na branch base da equipe ativa", "[<nome> …] [--equipe <sigla>] [--projeto <pasta>]   (sem nome: todos)\n" +
    "      quem já tem o repositório noutra pasta diz qual em .sabia/local/repositorios.json: {\"frontend\": \"~/codigo/frontend\"}"],
  ["sabia repos atualizar", "git fetch em cada um; o que está parado na branch base, sem nada seu, avança até o remoto", "[<nome> …] [--projeto <pasta>]   (nunca junta nem descarta trabalho: noutra branch, só busca)"],
  ["sabia status", "o estado do fluxo da equipe em JSON, para bots e scripts (só lê)", "[--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa) [--todas] (uma entrada por equipe)\n" +
    "      com várias equipes, faz um git fetch: confere no remoto os itens de outra equipe que impedem os desta, e avisa quais desta foram citados por outra"],
  ["sabia roadmap", "o Acompanhamento: a página gerencial, só leitura, de todas as equipes (o avanço no mês, na quinzena ou na semana, a previsão, os avisos e o Gantt das releases), lida da branch base de cada uma no remoto; mostra o link, e Ctrl+C encerra", "[--projeto <pasta>] [--porta <n>] (padrão: 4791, e 4781 com --rede; ocupada, uma livre) [--rede] [--json [--equipe <sigla>] [--todas]]\n" +
    "      um cartão por projeto, com o avanço, o prazo, a previsão, as entregas e os avisos, e no fim o Gantt das releases de todas\n" +
    "      cada release com o avanço, o estado, o prazo (atrasada: passou do Fim sem a conclusão; em risco: a previsão depois do Fim) e a previsão por Monte Carlo (a data de 85% de chance, sorteando as sprints fechadas; no modo kanban, as semanas), com o farol contra o Fim\n" +
    "      sem acesso ao remoto, a equipe aparece não atualizada, com o que a máquina tem\n" +
    "      --json: o roadmap da equipe (padrão: a ativa), da pasta desta máquina, com os itens sem release e os avisos; com --todas, o de todas as equipes, do remoto"],
  ["sabia cronograma", "as precedências dos itens (a coluna depende de do backlog) e o cronograma do projeto de escopo fechado: o caminho crítico e em que sprint ou semana cada item entra", "[--validar | --propor | --refazer | --abrir | --efeito <P|M|G|id> [--release <nome>]] [--inicio <data>] [--gravar] [--nova-base] [--json] [--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa)\n" +
    "      --validar só confere (ciclo, id que não existe, cronograma velho) e sai com 1 se houver erro; vale também no escopo aberto\n" +
    "      --propor monta o primeiro plano; --refazer redistribui o que falta e mostra o que muda. Nenhum grava sem --gravar\n" +
    "      --abrir mostra o que entra na sprint ou semana de hoje (ou na de --inicio): os atrasados primeiro, os previstos e quem ainda espera\n" +
    "      --efeito diz o que um item faz com o fim do projeto: o tamanho de um item novo, com a release dele, ou o id de um que já está no backlog\n" +
    "      --inicio: de quando o plano parte (padrão: a data do plano gravado que ainda não começou, ou hoje)\n" +
    "      --gravar escreve o cronograma.md, sem commit; a linha de base, o plano aprovado no início, só troca com --nova-base, por quem tem produto\n" +
    "      a vazão e a duração por tamanho são as medidas (3 sprints ou 4 semanas fechadas); antes disso, a vazao_inicial e o dias_por_tamanho do acordos.json"],
  ["sabia projeto", "planeja o projeto de escopo fechado inteiro, de um rascunho: os épicos, as fatias, as releases, o cronograma e a linha de base", "<rascunho.md> [--inicio <data>] [--gravar] [--json] [--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa)\n" +
    "      o rascunho tem duas tabelas: Release | Dentro de | Objetivos e Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte\n" +
    "      a Ref é provisória (E1, F1) ou o id de um item que já está no backlog; quem monta o rascunho com você é a sa-planejamento.projeto\n" +
    "      sem --gravar, mostra o plano, o caminho crítico, se cabe no prazo e o que faria caber; com ele, escreve tudo, sem commit (só quem tem produto)\n" +
    "      --inicio: quando a primeira sprint ou semana começa (padrão: a do plano gravado que ainda não começou, ou hoje)\n" +
    "      com a linha **Extração:** <pasta>, o projeto sai do Reversa: exige toda regra 🟢 num item, no \"já existe\" ou no \"não vai\", e toda lacuna 🔴 com dono"],
  ["sabia planilha", "o projeto numa planilha .xlsx, para enviar: os itens, o cronograma, as releases, as perguntas e, na migração, o mapa e a conferência", "[<arquivo.xlsx>] [--json] [--projeto <pasta>] [--equipe <sigla>]   (padrão: .sabia/local/planilha-<data>.xlsx)"],
  ["sabia planilha ler", "a planilha que voltou preenchida: mostra o que muda (resposta, dono e prazo das perguntas, prioridade e release dos itens, confirmação do \"não vai\")", "<arquivo.xlsx> [--gravar] [--conflito planilha|projeto] [--json] [--projeto <pasta>] [--equipe <sigla>]\n" +
    "      --gravar escreve no projeto, sem commit (só quem tem produto); sai com 1 se há conflito sem escolha ou valor que não vale"],
  ["sabia reversa inventario", "o que a extração do Reversa tem: as units, as regras pela confiança (🟢 🟡 🔴), as perguntas abertas e as divergências (só lê)", "[<pasta>] [--unit <nome>] [--confronto <arquivo.md>] [--json] [--projeto <pasta>]\n" +
    "      sem a pasta: a da linha Documentação do legado do sabia.md ou a do .reversa/state.json\n" +
    "      --unit mostra uma unit com cada regra, requisito, critério de aceite, pergunta e divergência; \"sem unit\", as que nenhuma cita\n" +
    "      --confronto: a tabela que diz, regra a regra, o que o sistema novo já faz (padrão: o confronto*.md ou cruzamento*.md da raiz da extração)"],
  ["sabia reversa migracao", "o que o time de migração do Reversa deixou além das regras: escopo, módulos e dados do antigo para o novo, telas, riscos e virada, e o que falta rodar (só lê)", "[<pasta>] [--json] [--projeto <pasta>]"],
  ["sabia reversa grade", "a grade grupo × categoria do molde da migração, com as casas vazias e as regras sem casa; sem o molde, o que dá para agrupar (só lê)", "[<pasta>] [--por <modo>] [--molde <arquivo.md>] [--confronto <arquivo.md>] [--json] [--projeto <pasta>] [--equipe <sigla>]\n" +
    "      --por: \"processo no destino\" · \"processo na origem\" · \"arquivos no destino\" · \"arquivos na origem\"\n" +
    "      --molde: outro molde, como o da migração anterior; sai com 1 se há casa vazia sem resposta ou regra sem casa"],
  ["sabia reversa mapa", "o mapa de-para: cada regra com o lugar no legado, a decisão, o item, o lugar no sistema novo, a prova e o estado", "[<pasta>] [--gravar] [--json] [--projeto <pasta>] [--equipe <sigla>]   (--gravar escreve o mapa-migracao.md, sem commit)"],
  ["sabia reversa batimento", "a conferência final com o legado, ou com a versão anterior na atualização de versão: quantas regras ou cenários estão provados, por grupo, e quais faltam", "[<pasta>] [--gravar] [--json] [--projeto <pasta>] [--equipe <sigla>]   (sai com 1 se falta prova; --gravar refaz o mapa, na migração pelo Reversa)"],
  ["sabia reversa atualizar", "o Reversa mudou: compara a extração de hoje com a que o projeto usou e diz o que mudou e em quais itens", "[<pasta>] [--gravar] [--json] [--projeto <pasta>] [--equipe <sigla>]\n" +
    "      --gravar troca a foto e refaz o mapa, sem commit; a prova da regra que mudou deixa de valer"],
  ["sabia reversa devolver", "o que o projeto descobriu sobre a extração (respostas, diferenças, regras que faltavam), em Markdown, para levar ao Reversa (só lê)", "[<pasta>] [--projeto <pasta>] [--equipe <sigla>]"],
  ["sabia reversa anterior", "o que o mapa de outra migração ensina a esta: o que não foi levado, o que já foi construído e o que é comum (só lê)", "<mapa-migracao.md> [<pasta>] [--json] [--projeto <pasta>]"],
  ["sabia reversa sincronia", "confere os arquivos da migração uns com os outros (a extração, a cobertura, o molde, o confronto, as provas, o mapa, o backlog e as fichas) e diz o que acertar (só lê)", "[--json] [--projeto <pasta>] [--equipe <sigla>]"],
  ["sabia reversa cobertura", "confere, no projeto que saiu do Reversa, se toda regra 🟢 continua num item aberto ou entregue, no \"já existe\" ou no \"não vai\" (só lê)", "[<pasta>] [--json] [--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa)\n" +
    "      lê o cobertura.md do planejamento e o backlog: o que o item cancelado cobria volta a faltar; sai com 1 se falta algo"],
  ["sabia metricas", "as métricas da sprint, as de fluxo e o histórico da equipe em JSON, calculados das sprints (no modo kanban, do kanban.md) e do backlog (só lê)", "[--projeto <pasta>] [--equipe <sigla>] (padrão: a ativa) [--todas] (por equipe, lado a lado, sem somar a vazão) [--sprint \"<AAAA>/Sprint <nn>\"] (padrão: a aberta) [--md] [--cfd]\n" +
    "      da sprint: conclusão, vazão contra a prevista, lead time, SLE, reserva de capacidade e as entregas\n" +
    "      do histórico: a vazão de cada sprint, a média das três últimas fechadas e a duração do desenvolvimento por tamanho (mediana e percentil 85)\n" +
    "      do fluxo, por sprint fechada ou, no modo kanban, por semana: a vazão, quantos itens cabem no próximo período, o cycle time, o envelhecimento e o tempo em revisão\n" +
    "      --md imprime a seção ## Métricas do sprint-<nn>.md, pronta para gravar (não há no modo kanban)\n" +
    "      --cfd acrescenta o fluxo acumulado: por dia, quantas fatias e bugs havia em cada etapa, pelo histórico do backlog.md no git"],
  ["sabia planejamento conferir", "confere o backlog, a equipe, os acordos, o roadmap e as sprints pelas regras do Sabiá, as mesmas da carga inicial do aplicativo; com --gravar, preenche quem pediu com quem cadastrou e passa os tamanhos a números, sem commit", "[--gravar] [--json] [--todas] [--equipe <sigla>] [--projeto <pasta>]\n" +
    "      sai com 0 (pronto) ou 1 (há pendência); no item encerrado, o que falta é só aviso"],
  ["sabia tags", "as tags do backlog da equipe, com quantos itens usam cada uma e os pares que parecem a mesma; confere a tag nova e junta duas", "[--projeto <pasta>] [--equipe <sigla>] [--json] [--parecidas <tag…>] [--juntar <de> <para>]\n" +
    "      --parecidas <tag…>: para cada tag, as já gravadas que parecem ela (até 3, as mais usadas primeiro): o agente pergunta se usa uma delas ou cria a nova\n" +
    "      --juntar <de> <para>: troca a tag em todos os itens, num commit na branch base, com push (qualquer pessoa da equipe)"],
  ["sabia painel", "as páginas do time num endereço só: o quadro Kanban, as telas do projeto e, no modo scrum, a review e a retrospectiva; mostra o link, e Ctrl+C encerra", "[--projeto <pasta>] [--equipe <sigla>] [--porta <n>] (padrão: 4790, e 4780 com --rede; ocupada, uma livre) [--rede]\n" +
    "      --rede escuta na rede local e mostra o link para o time: pela rede o quadro só mostra, quem grava é quem abriu o painel\n" +
    "      Quadro: desenha o JSON da `sabia status`; as colunas (ordem, nome, oculta e cor) e o nome dos grupos vêm de .sabia/config/kanban.json, que a própria página gera\n" +
    "      grava (item novo, impedir, liberar, cancelar, sprint e backlog, prioridade e as transições sem agente: triagem,\n" +
    "      aprovações do pitch, do PRD e da ficha, assumir e concluir) com commit e push na branch base,\n" +
    "      para quem é do equipe.json pelo .sabia/local/perfil.json (sem ele, no terminal, o painel pergunta antes de abrir); fora da branch base ou com alteração pendente, só mostra\n" +
    "      o clique no card abre a página do item (ficha, na fatia e no bug as abas Requisitos, Spec e Protótipos, com os requisitos que o item muda, os\n" +
    "      documentos da pasta da spec e as versões do protótipo com as capturas das telas num leitor, só leitura, timeline e o botão do próximo passo, que abre o agente num terminal\n" +
    "      na página, só na própria máquina); o terminal usa o node-pty instalado por você (npm i -g node-pty), achado no\n" +
    "      projeto, no npm global ou na pasta da variável SABIA_NODE_PTY\n" +
    "      as abas Entregas, Roadmap, Equipe, Backlog (itens, atas, requisitos e glossário), Lições aprendidas, Acordos e Projeto só mostram, e cada uma aparece quando o projeto tem\n" +
    "      o arquivo dela: a equipe com a capacidade da sprint atual e as ausências, os acordos contra o quadro de agora (WIP, SLE, reserva de capacidade),\n" +
    "      as entregas (o ritmo, onde o trabalho está parando e cada sprint), o roadmap com o avanço, o prazo e a previsão do projeto ou de cada release,\n" +
    "      as Regras aprendidas (as da equipe e as do repositório) e as lições à espera, o índice dos documentos (cada item leva à página dele) com o leitor das atas e do glossário, e o projeto\n" +
    "      (a configuração do .sabia/config, os comandos do .sabia/sabia.md, e as personalizações do fluxo)\n" +
    "      com várias equipes, cada uma em /<sigla>/ (o seletor do topo troca; com --equipe abre direto nela, sem ele a página inicial pergunta qual, com a ativa do perfil marcada), gravando só na base dela; o roadmap de todas é o `sabia roadmap`\n" +
    "      no modo kanban (modo no acordos.json) não há sprint, review nem retrospectiva: as telas contam por semana, e com o escopo fechado a aba Roadmap traz o burn-up do projeto\n" +
    "      Review e Retrospectiva, só no modo scrum (no ⋯ ao lado do seletor Sprint, no quadro): só começam no botão Iniciar, de quem abriu o painel, na máquina dele; ele é o apresentador\n" +
    "      e libera as etapas; o sprint-<nn>.md só muda no botão Publicar, na última etapa (pede a mensagem, grava a seção e faz o commit e o push)\n" +
    "      na review só o apresentador registra (o feedback de cada entrega, as novas ideias e a repriorização do backlog, de quem tem produto);\n" +
    "      na retrospectiva o time entra pelo link da rede: os pontos e os votos de cada um ficam ocultos até o apresentador liberar\n" +
    "      as sprints passadas abrem só para leitura, pelo seletor Sprint ou pelos atalhos da aba Entregas"],
  ["sabia requisitos situacao", "a situação de cada requisito (em desenvolvimento, falta implementar, falta aprovar, implementado), com quem está, as fatias que o alteraram e o que falta subir ao ELM (só lê)", "[<item> | <requisito> | <funcionalidade>] [--json] [--projeto <pasta>]"],
  ["sabia requisitos novo", "reserva o id e cria o arquivo de um requisito novo na pasta do item; sem --item, direto no oficial, a aprovar", "<HF|UC|REG|MSG|EL|GL|RF|RNF> \"<título>\" --funcionalidade <nome | _comum> [--item <épico | fatia>] [--arquivo <documento antigo.md>] [--equipe <sigla>] [--projeto <pasta>]"],
  ["sabia requisitos abrir", "copia para a pasta do item o requisito que ele vai mudar, tirado do oficial ou do texto do ELM; com outra fatia, não abre", "<requisito> --item <id> [--arquivo <texto.md>] [--visto <modificado_em>] [--titulo \"<título>\"] [--funcionalidade <nome>] [--projeto <pasta>]"],
  ["sabia requisitos reservar", "a fatia vai começar: copia os requisitos da ficha e os reserva para ela; se algum está com outra fatia, para e diz qual", "<fatia> [--projeto <pasta>]"],
  ["sabia requisitos aprovar", "grava quem aprovou, a marca do texto e a versão (o comportamento mudou: 1.0 → 2.0)", "<item | requisito…> [--item <id>] [--so-texto] (1.0 → 1.1) [--implementado] (documenta o que o sistema já faz) [--mesclado] (o oficial mudou depois da cópia, e os dois foram juntados) [--sem-conferir] (o ELM não respondeu) [--equipe <sigla>] [--projeto <pasta>]"],
  ["sabia requisitos levar", "leva os requisitos do item ao oficial, sem commit: os do épico com o PRD aprovado, os da fatia com o MR mesclado", "<item> [--funcionalidade <nome>] [--projeto <pasta>]"],
  ["sabia requisitos soltar", "o item foi cancelado ou deixou o requisito: a cópia dele sai, o oficial fica", "<item> [<requisito>…] [--projeto <pasta>]"],
  ["sabia requisitos desfazer", "ninguém vai implementar o que foi aprovado: o novo sai do oficial, e o alterado volta ao texto anterior", "<épico | requisito…> [--projeto <pasta>]"],
  ["sabia requisitos vigente", "o texto que o sistema cumpre hoje, mesmo com outro já aprovado e ainda sem implementar (só lê)", "<requisito> [--projeto <pasta>]"],
  ["sabia requisitos de", "os requisitos que um código cumpre, pelo campo codigo (só lê)", "<arquivo ou pasta>… [--json] [--projeto <pasta>]"],
  ["sabia requisitos ligar", "anota no requisito o código que o cumpre; o texto e a aprovação não mudam", "<requisito> <arquivo>… [--tirar <arquivo,…>] [--titulo \"<título>\"] (o que só está no ELM) [--projeto <pasta>]"],
  ["sabia requisitos conferir", "o código que o item mudou contra os requisitos ligados e a ficha: o que está fora dela aparece primeiro (só lê)", "<item> [--json] [--projeto <pasta>]"],
  ["sabia requisitos diferenca", "o que mudou no projeto e o que mudou no ELM desde a última vez que eram iguais (só lê)", "<requisito> [--arquivo <texto do ELM.md>] [--projeto <pasta>]"],
  ["sabia requisitos trazer", "o texto do ELM passa a ser o oficial; com --juntado, o que a pessoa escolheu dos dois lados", "<requisito> [--arquivo <texto do ELM.md> --visto <modificado_em>] [--juntado <texto.md>] [--so-texto] [--projeto <pasta>]"],
  ["sabia requisitos antigos", "os documentos de docs/ que parecem requisito e estão fora do padrão (só lê)", "[--json] [--projeto <pasta>]"],
  ["sabia requisitos corpo", "o texto que sobe ao ELM, sem o cabeçalho e com os links", "<requisito> [--json] [--projeto <pasta>]"],
  ["sabia requisitos publicado", "depois de subir ao ELM: anota o número e a versão, e o implementado sai do projeto (o código ligado fica no codigo.json)", "<requisito> [--item <id>] (a cópia dele, na especificação manual) [--elm <número>] [--visto <modificado_em>] [--projeto <pasta>]"],
  ["sabia requisitos delta", "só no OpenSpec: monta o specs/<funcionalidade>/spec.md do item com o texto completo", "<item> [--projeto <pasta>]"],
  ["sabia requisitos migrar", "passa ao formato novo os requisitos que estão no elm/ das pastas de spec, da 3.1; sem --gravar, só mostra", "[--funcionalidade <nome>] [--gravar] [--projeto <pasta>]"],
  ["sabia entrada", "a entrada comum de quem pega um item: os fatos dele (tipo, status, branch, spec, responsável) e o primeiro caso que casa (não registrado, terminal, impedido, papel, branch), com a pergunta a fazer (só lê)", "<id | número do EWM | DEV <n>> --fluxo <skill.fluxo> [--equipe <sigla>] [--projeto <pasta>] [--framework <pasta>]\n" +
    "      sai com 0 (segue), 2 (há uma pergunta à pessoa) ou 3 (pare)"],
  ["sabia gravar preparar", "leva a sessão à branch base da equipe e a põe em dia com o remoto, antes de o fluxo gravar; o que precisa do sim da pessoa sai como pergunta, com o comando do sim", "[<arquivos já escritos pelo fluxo>] [--rebase] [--publicar | --sem-publicar] [--id <id> | --equipe <sigla>] [--projeto <pasta>]\n" +
    "      sai com 0 (pronto, com os próximos ids), 2 (há uma pergunta à pessoa) ou 3 (parou, de volta à branch anterior); nunca faz stash, reset --hard, --force nem merge"],
  ["sabia gravar commit", "o commit direto na branch base, só dos arquivos ditos e nunca do planejamento de outra equipe", "\"<mensagem>\" [<arquivos>] (sem eles, o que já está no índice) [--ficar] (não volta à branch anterior) [--id <id> | --equipe <sigla>] [--projeto <pasta>]"],
  ["sabia gravar publicar", "o push da branch base, com o sim da pessoa, e a volta à branch anterior", "[--rebase] [--ficar] [--id <id> | --equipe <sigla>] [--projeto <pasta>]"],
  ["sabia gravar voltar", "a volta à branch anterior, com o commit local", "[--id <id> | --equipe <sigla>] [--projeto <pasta>]"],
  ["sabia loop iniciar", "abre o passo de um fluxo do item no .sabia/local/loop-<id>.json (só a sessão principal; o agente nunca edita o arquivo): tentativa nova na primeira vez, depois de uma tentativa encerrada, com o passo anterior interrompido ou com --retomar", "<id> --fluxo <skill.fluxo> --passo <passo> [--tarefa N.M|R<n>] [--subagente <skill.fluxo[.passo]>] [--autonomia \"IA supervisionada\"|\"IA autopilot\"|manual] [--retomar] [--projeto <pasta>]\n" +
    "      a autonomia é do fluxo, gravada na primeira vez: --autonomia vale sobre o status.md (a especificação sempre a passa); a Fase vem do status.md, a branch do git, o status do backlog.md e o disjuntor do acordos.json\n" +
    "      na IA autopilot do desenvolvimento, sai com 3 quando o disjuntor parou o item (teto de tentativas, ou o paralelo da máquina)"],
  ["sabia loop fechar", "fecha o passo aberto do item (com --fluxo, o desse fluxo); na IA autopilot do desenvolvimento, confere o disjuntor (reprovações seguidas e horas)", "<id> [--fluxo <skill.fluxo>] [--saida \"<chave exata das saídas do passo>\"] [--fecho \"<última linha do revisor ou do verificador>\"] [--projeto <pasta>]   (sai com 3 quando grava o teto)"],
  ["sabia loop mostrar", "o loop do item: as tentativas de cada fluxo, as durações, as contas do disjuntor e o passo interrompido (só lê)", "<id> [--json] [--projeto <pasta>]"],
  ["sabia loop resumo", "a linha Execução do status.md (ou da mensagem do squash) no encerrar", "<id> [--projeto <pasta>]"],
  ["sabia loop apagar", "apaga o .sabia/local/loop-<id>.json, no encerrar, depois do resumo", "<id> [--projeto <pasta>]"],
  ["sabia agentes gerar", "gera os agentes do projeto; sem --gravar, só mostra o que muda", "[--gravar] [-a kiro,opencode] [--projeto <pasta>] [--config <arquivo>] [--framework <pasta>]"],
  ["sabia skills validar", `confere a description de cada SKILL.md do projeto contra o limite de ${LIMITE_DESCRICAO} caracteres do formato de skills (acima disso o Kiro e o opencode pulam a skill); sai com 1 se alguma passa (só lê)`, "[<pasta> …] [--json] [--projeto <pasta>]   (sem pasta: .agents/skills, .kiro/skills e .opencode/skills)"],
  ["sabia skills medir", "as palavras que o agente lê por fluxo (o SKILL.md da skill e os passos) e na trilha (com os fluxos chamados), e os \"Pare se\" que não dizem nada: a régua da simplificação (só lê)", "[<sa-x | sa-x.fluxo>] [--json] [--framework <pasta>]"],
  ["sabia skills copiar <id>", "a cópia para customizar, em .sabia/fluxo/ ou .sabia/template/: a base e o corpo compilado, com os links relativos à pasta da cópia", "<sa-x.f.p | sa-x/nome.md | requisitos/template-<tipo>.md | <template de toolkit>> [--projeto <pasta>] [--framework <pasta>]"],
  ["sabia skills base <id>", "a base de uma cópia (o sha do passo ou do template original), para gravar na cópia ao fundir", "<sa-x.f.p | sa-x/nome.md | requisitos/template-<tipo>.md | <template de toolkit>> [--projeto <pasta>] [--framework <pasta>]"],
  ["sabia rota <arquivo>", "explica a rota de um arquivo", "o passo com desvio de toolkit, o dono, o toolkit, o motivo e as travas\n" +
    "  sabia rota <tasks.md>#<tarefa>     o mesmo pelos arquivos que a tarefa (#2, #2.1) cita; sem casar, o texto dela\n" +
    "  sabia rota --fluxo <skill.fluxo>   o fluxo resolvido no projeto (tabela, grafo ASCII e Mermaid)\n" +
    "  sabia rota --mapa                  as arestas entre fluxos (chama e passagens), em Mermaid\n" +
    "      [--projeto <pasta>] (padrão: a atual) [--framework <pasta>] (padrão: o do pacote, na versão instalada)"],
];

// o menu (`sabia`, `sabia -h`): só o que a pessoa chama; o resto é dos agentes e do painel, e responde ao `<cmd> -h`
const MENU = [
  ["instalar", "instala o Sabiá neste projeto"],
  ["atualizar", "leva o Sabiá do projeto a esta versão"],
  ["desinstalar", "tira o Sabiá do projeto"],
  ["toolkits", "instala, atualiza ou remove toolkits"],
  ["painel", "abre o painel da equipe no navegador"],
  ["roadmap", "abre o acompanhamento de todas as equipes"],
  ["planilha", "grava o projeto numa planilha .xlsx"],
  ["planilha ler", "lê a planilha que voltou preenchida"],
  ["migracao verificar", "confere a migração do Sabiá 2"],
  ["planejamento conferir", "confere o planejamento antes de levar o projeto ao aplicativo"],
];

// [a flag como aparece no USO, a linha]: o `<cmd> -h` mostra só as que o comando aceita
const OPCOES = [
  ["[-a", "  -a, --alvo      as ferramentas (kiro, opencode); sem ela, as do projeto ou as detectadas"],
  ["[-y]", "  -y, --sim       sem perguntas: as ferramentas detectadas e todo confirm vale como sim (sem terminal, é obrigatório)"],
  ["[--forcar]", "  --forcar        sobrescreve ou apaga o que não foi instalado pelo Sabiá ou foi alterado à mão (sem ela, a cópia alterada fica: ✎)"],
  ["[--sem-commit]", "  --sem-commit    não faz o commit do que o atualizar mudou"],
  ["[--sem-mcp]", "  --sem-mcp       não mexe nos MCPs (.kiro/settings/mcp.json, opencode.json)"],
  ["[--global]", "  --global        a instalação antiga na pasta do usuário: o power do Kiro, ~/.config/opencode/skills e os MCPs do opencode"],
];

const AJUDA = `sabia ${VERSAO} — instala o Sabiá no projeto, para o Kiro e o opencode, e os toolkits dele

${MENU.map(([c, o]) => `  ${`sabia ${c}`.padEnd(27)}${o}`).join("\n")}
  -y sem perguntas · -h ajuda do comando · -v versão

No projeto: as skills em .agents/skills/, os MCPs em .kiro/settings/mcp.json e
opencode.json e o registro em .sabia/instalacao.json. Em ~/.sabia/: os toolkits baixados e os índices.

na raiz do projeto: npx sabia instalar`;

/** `sabia <cmd> -h`: as linhas do comando (de `sabia toolkits`, todas as do grupo), com as opções; nunca executa nada. */
function ajudaDe(prefixo) {
  const doCmd = USO.filter(([u]) => u === prefixo || u.startsWith(prefixo + " "));
  const linhas = doCmd.map(([u, o, op]) => `  ${u} — ${o}\n    ${op}`);
  const opcoes = OPCOES.filter(([f]) => doCmd.some(([, , op]) => op.includes(f))).map(([, l]) => l);
  return `uso:\n${linhas.join("\n")}\n\n${opcoes.join("\n")}`.trimEnd();
}

const CURTAS = { "-y": "--sim", "-h": "--ajuda", "-v": "--version", "-a": "--alvo", "-t": "--toolkits" };

const BOOLEANAS = ["sim", "forcar", "semMcp", "global", "mapa", "ajuda", "version", "json", "gravar", "semCommit", "rede", "md", "cfd", "todas", "retomar", "parecidas", "juntar", "validar", "propor", "refazer", "novaBase", "abrir", "trocar", "rebase", "publicar", "semPublicar", "ficar", "soTexto", "semConferir", "mesclado", "implementado"];
const COM_VALOR = ["alvo", "toolkits", "versao", "fonte", "indice", "fluxo", "projeto", "framework", "config", "porta", "sprint", "equipe", "id", "sigla", "nome", "base", "integracao", "usuario", "equipes", "ativa", "autonomia",
  "passo", "tarefa", "subagente", "saida", "fecho", "inicio", "efeito", "release", "unit", "confronto", "por", "molde", "conflito", "funcionalidade", "item", "arquivo", "visto", "titulo", "elm", "tirar", "juntado"];

const diaDe = (c) => (c.agora?.() ?? new Date()).toISOString().slice(0, 10);
const dataValida = (d) => { if (d != null && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d)))) throw new Error("--inicio é uma data: AAAA-MM-DD"); };

export function lerArgs(argv) {
  const posicionais = [];
  const opcoes = {};
  for (let i = 0; i < argv.length; i++) {
    const a = CURTAS[argv[i]] ?? argv[i];
    if (!a.startsWith("-") || a === "-") { posicionais.push(a); continue; }
    const chave = a === "--help" ? "ajuda" : a.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase());
    // a desconhecida não vira posicional nem engole o nome seguinte (`--froce java`)
    if (!a.startsWith("--") || ![...BOOLEANAS, ...COM_VALOR].includes(chave))
      throw new Error(`opção desconhecida ${argv[i]} — veja: sabia ${posicionais[0] ? posicionais[0] + " " : ""}-h`);
    if (BOOLEANAS.includes(chave)) opcoes[chave] = true;
    else if (argv[i + 1] === undefined || argv[i + 1].startsWith("-")) throw new Error(`--${a.slice(2)} precisa de um valor`);
    else opcoes[chave] = argv[++i];
  }
  return { posicionais, opcoes };
}

/** `sabia tags`: lista as tags do backlog da equipe; `--parecidas` confere as novas; `--juntar` troca uma pela outra. */
function tagsDoProjeto(args, o) {
  const raiz = path.resolve(o.projeto || process.cwd()), equipe = o.equipe ?? null;
  if (o.parecidas && o.juntar) throw new Error("use --parecidas ou --juntar, não os dois");
  const q = statusDoProjeto({ projeto: raiz, exec: ctx.exec, equipe }).quadro, em = q.tags ?? tagsEmUso([]);
  if (o.juntar) {
    if (args.length !== 2) throw new Error("use: sabia tags --juntar <de> <para>");
    const usuario = usuarioDaMaquina(raiz, ctx.exec, equipe);
    const r = executar(raiz, { tipo: "juntar-tags", de: args[0], para: args[1] }, { exec: ctx.exec, usuario, equipe });
    ctx.log(o.json ? JSON.stringify(r, null, 2) : [`commit "${r.commit}"`, ...r.avisos].join("\n"));
    return;
  }
  if (o.parecidas) {
    if (!args.length) throw new Error("diga as tags: sabia tags --parecidas <tag…>");
    const out = args.flatMap((a) => a.split(",")).map(normalizarTag).filter(Boolean).map((tag) => ({ tag, existe: em.some((x) => x.tag === tag), parecidas: tagsParecidas(tag, em) }));
    ctx.log(o.json ? JSON.stringify(out, null, 2) : out.map((x) => `${x.tag}: ${x.existe ? "já existe" : x.parecidas.length ? `nova, parece ${x.parecidas.map((p) => `${p.tag} (${usoDaTag(p)})`).join(", ")}` : "nova, sem parecida"}`).join("\n"));
    return;
  }
  if (args.length && args[0] !== "listar") throw new Error("use: sabia tags [--parecidas <tag…>] [--juntar <de> <para>] — veja: sabia tags -h");
  const pares = paresParecidos(em);
  if (o.json) { ctx.log(JSON.stringify({ tags: em, parecidas: pares }, null, 2)); return; }
  ctx.log(em.length ? [...em.map((x) => `${x.tag.padEnd(30)} ${usoDaTag(x)}`), ...(pares.length ? ["", "parecem a mesma (sabia tags --juntar <de> <para>):", ...pares.map((p) => `  ${p.de} → ${p.para}`)] : [])].join("\n") : "nenhuma tag no backlog");
}

/** A página local fica de pé até o Ctrl+C (ou o SIGTERM). */
async function ateFechar(q) {
  const parar = () => q.fechar();
  process.once("SIGINT", parar);
  process.once("SIGTERM", parar);
  await q.fechou;
  process.removeListener("SIGINT", parar);
  process.removeListener("SIGTERM", parar);
}

const APELIDOS = { ls: "listar", i: "instalar", rm: "remover" };
const EXIGE_EQUIPES = new Set(["migracao verificar", "planejamento conferir", "equipe", "perfil", "equipes listar", "equipes adicionar", "repos listar", "repos clonar", "repos atualizar", "status", "metricas", "tags", "roadmap", "cronograma", "projeto", "planilha", "reversa sincronia", "reversa cobertura", "reversa mapa", "reversa batimento", "reversa atualizar", "reversa devolver", "painel", "agentes", "skills", "rota", "toolkits instalar", "toolkits atualizar", "toolkits remover",
  "entrada", ...Object.keys(COMANDOS_GRAVAR).map((c) => `gravar ${c}`), ...Object.keys(COMANDOS_REQUISITOS).map((c) => `requisitos ${c}`), ...Object.keys(COMANDOS_LOOP).map((c) => `loop ${c}`)]);
const COMANDOS = {
  instalar: (_, o) => instalar(o),
  atualizar: (_, o) => atualizar(o),
  desinstalar: (_, o) => desinstalar(o),
  "toolkits listar": (_, o) => { listarToolkits(o); },
  "toolkits menu": (_, o) => menuToolkits(o),
  "toolkits instalar": instalarToolkits,
  "toolkits atualizar": atualizarToolkits,
  "toolkits remover": removerToolkits,
  "toolkits indice": (args) => configurarIndice(args),
  equipe: (_, o) => equipeDoProjeto(o),
  perfil: (_, o) => perfilDoProjeto(o),
  "equipes listar": (_, o) => listarEquipes(o),
  "equipes adicionar": adicionarEquipe,
  "migracao verificar": (_, o) => verificarAMigracao(o),
  "planejamento conferir": (_, o) => conferirOPlanejamento(o),
  "repos listar": (_, o) => listarRepos(o),
  "repos clonar": clonarRepos,
  "repos atualizar": atualizarRepos,
  status: (_, o) => {
    // --todas: uma entrada por equipe, lado a lado
    const st = o.todas ? { equipes: equipesDe(path.resolve(o.projeto || process.cwd())).map((e) => statusDoProjeto({ projeto: o.projeto, exec: ctx.exec, equipe: e.sigla })) }
      : statusDoProjeto({ projeto: o.projeto, exec: ctx.exec, equipe: o.equipe });
    ctx.log(JSON.stringify(st, null, 2));
  },
  metricas: (_, o) => {
    if (o.todas && o.md) throw new Error("--todas sai em JSON: tire o --md");
    const m = metricasDoProjeto({ projeto: o.projeto, chave: o.sprint, equipe: o.equipe, todas: o.todas, exec: o.cfd ? ctx.exec : null }); ctx.log(o.md ? ["## Métricas", "", ...secaoMetricas(m)].join("\n") : JSON.stringify(m, null, 2)); },
  tags: (args, o) => tagsDoProjeto(args, o),
  roadmap: async (_, o) => {
    if (o.json) return void ctx.log(JSON.stringify(o.todas ? dadosDoAcompanhamento({ projeto: o.projeto, exec: ctx.exec }) : roadmapDoProjeto({ projeto: o.projeto, equipe: o.equipe }), null, 2));
    return ateFechar(await abrirAcompanhamento({ projeto: o.projeto, exec: ctx.exec, log: ctx.log, porta: o.porta, rede: o.rede }));
  },
  cronograma: (_, o) => {
    if ([o.validar, o.propor, o.refazer, o.abrir, o.efeito].filter(Boolean).length > 1) throw new Error("use uma de cada vez: --validar, --propor, --refazer, --abrir ou --efeito");
    if ((o.abrir || o.efeito) && o.gravar) throw new Error("--abrir e --efeito só mostram: para gravar, use --propor ou --refazer");
    dataValida(o.inicio);
    if (o.validar && o.gravar) throw new Error("--validar só confere: para gravar, use --propor ou --refazer");
    const r = cronogramaDoProjeto({ projeto: o.projeto, equipe: o.equipe, agora: ctx.agora?.() ?? new Date(), validar: o.validar, abrir: o.abrir, efeito: o.efeito, release: o.release, inicio: o.inicio, gravar: false });
    if (o.propor && r.lido) throw new Error(`${r.arquivo} já existe: use --refazer, que mostra o que muda e mantém a linha de base`);
    if (o.refazer && !r.lido) throw new Error(`${r.arquivo} não existe ainda: use --propor`);
    if (o.novaBase && o.gravar && r.lido?.base) {
      const { usuario, motivo } = identidade(path.resolve(o.projeto || process.cwd()), o.equipe);
      if (!usuario?.produto) throw new Error(`a linha de base só troca por quem tem produto${motivo ? ` (${motivo})` : ""}`);
    }
    const f = o.gravar && !r.erros.length ? cronogramaDoProjeto({ projeto: o.projeto, equipe: o.equipe, agora: ctx.agora?.() ?? new Date(), gravar: true, novaBase: o.novaBase, inicio: o.inicio }) : r;
    ctx.log(o.json ? JSON.stringify(f, (k, v) => (v instanceof Map ? Object.fromEntries(v) : v), 2) : textoDoCronograma(f));
    return f.erros.length ? 1 : 0;
  },
  projeto: ([arquivo], o) => {
    if (!arquivo) throw new Error("diga o rascunho: sabia projeto <rascunho.md> — veja: sabia projeto -h");
    dataValida(o.inicio);
    const raiz = path.resolve(o.projeto || process.cwd()), { usuario, motivo } = identidade(raiz, o.equipe);
    if (o.gravar && !usuario?.produto) throw new Error(`o projeto é gravado por quem tem produto${motivo ? ` (${motivo})` : ""}`);
    const r = projetoDoRascunho({ projeto: raiz, equipe: o.equipe, agora: ctx.agora?.() ?? new Date(), arquivo, inicio: o.inicio, usuario, gravar: o.gravar });
    ctx.log(o.json ? JSON.stringify(r, (k, v) => (v instanceof Map ? Object.fromEntries(v) : v), 2) : textoDoProjeto(r));
    return r.erros.length ? 1 : 0;
  },
  planilha: ([sub, arquivo], o) => {
    const comum = { projeto: o.projeto, equipe: o.equipe, agora: ctx.agora?.() ?? new Date(), exec: ctx.exec };
    if (sub !== "ler") {
      const r = gerarPlanilha({ ...comum, arquivo: sub });
      return void ctx.log(o.json ? JSON.stringify(r, null, 2) : `✓ ${r.arquivo}\n  ${r.abas.map((a) => (a.nome === "Resumo" ? a.nome : `${a.nome} (${a.linhas})`)).join(" · ")}`);
    }
    if (!arquivo) throw new Error("diga a planilha que voltou: sabia planilha ler <arquivo.xlsx>");
    const { usuario, motivo } = identidade(path.resolve(o.projeto || process.cwd()), o.equipe);
    if (o.gravar && !usuario?.produto) throw new Error(`a planilha é gravada por quem tem produto${motivo ? ` (${motivo})` : ""}`);
    const r = lerPlanilha({ ...comum, arquivo, usuario, gravar: o.gravar, conflito: o.conflito });
    ctx.log(o.json ? JSON.stringify(r, null, 2) : textoDaVolta(r, { conflito: o.conflito }));
    return r.erros.length || (r.conflitos.length && !o.conflito) ? 1 : 0;
  },
  "reversa inventario": ([pasta], o) => {
    const raiz = path.resolve(o.projeto || process.cwd()), ext = lerExtracao(pastaDaExtracao(raiz, pasta), { confronto: o.confronto && path.resolve(raiz, o.confronto), raiz });
    if (!o.json) return void ctx.log(textoDoInventario(ext, { unit: o.unit }));
    const { apelidos, ...r } = ext, so = (x) => !o.unit || x.unit === o.unit;
    ctx.log(JSON.stringify({ ...r, units: r.units.filter((u) => !o.unit || u.nome === o.unit), regras: r.regras.filter(so), perguntas: r.perguntas.filter(so) }, null, 2));
  },
  "reversa cobertura": ([pasta], o) => {
    const r = coberturaDoProjeto({ projeto: o.projeto, equipe: o.equipe, pasta });
    const { extracao, partes, linhas, ...so } = r;
    ctx.log(o.json ? JSON.stringify(so, null, 2) : [r.texto, ...r.avisos.map((a) => `! ${a}`), ...r.erros.map((e) => `✗ ${e}`)].join("\n"));
    return r.erros.length ? 1 : 0;
  },
  "reversa sincronia": (_, o) => {
    const s = sincroniaDoProjeto({ projeto: o.projeto, equipe: o.equipe, hoje: diaDe(ctx) });
    ctx.log(o.json ? JSON.stringify(s && { tipo: s.tipo, sem_extracao: s.semExtracao, pontos: s.pontos }, null, 2) : textoDaSincronia(s));
  },
  "reversa migracao": ([pasta], o) => {
    const a = lerAlvo(pastaDaExtracao(path.resolve(o.projeto || process.cwd()), pasta));
    ctx.log(o.json ? JSON.stringify(a, null, 2) : textoDoAlvo(a));
  },
  "reversa grade": ([pasta], o) => {
    const raiz = path.resolve(o.projeto || process.cwd()), ext = lerExtracao(pastaDaExtracao(raiz, pasta), { confronto: o.confronto && path.resolve(raiz, o.confronto), raiz }), plan = equipeDoCli(raiz, { equipe: o.equipe })?.planejamento ?? planDe(raiz);
    const molde = o.por ? null : o.molde ?? [".sabia/local/molde-migracao.md", `${plan}/molde-migracao.md`].find((f) => fs.existsSync(path.join(raiz, f)));
    if (!molde) { const s = sugestoesDe(ext, lerAlvo(ext.pasta)); return void ctx.log(o.json ? JSON.stringify(s, null, 2) : textoDasSugestoes(s, { modo: o.por })); }
    const g = gradeDe(ext, lerMolde(lerTexto(path.resolve(raiz, molde))));
    ctx.log(o.json ? JSON.stringify({ ...g, sem: g.sem.map((r) => r.id), casas: Object.fromEntries([...g.casas].map(([k, rs]) => [k, rs.map((r) => r.id)])), de: undefined }, null, 2) : textoDaGrade(g));
    return g.erros.length || g.sem.length || g.vazias.length ? 1 : 0;
  },
  "reversa mapa": ([pasta], o) => {
    const { extracao, cobertura, texto, ...m } = mapaDoProjeto({ projeto: o.projeto, equipe: o.equipe, pasta, hoje: diaDe(ctx), gravar: o.gravar });
    ctx.log(o.json ? JSON.stringify(m, null, 2) : [texto, ...m.avisos.map((a) => `! ${a}`), ...m.erros.map((e) => `✗ ${e}`), ...(m.gravou ? [`✓ ${m.arquivo} gravado, sem commit`] : [])].join("\n"));
    return m.erros.length ? 1 : 0;
  },
  "reversa batimento": ([pasta], o) => {
    const b = batimentoDoProjeto({ projeto: o.projeto, equipe: o.equipe, pasta, hoje: diaDe(ctx), gravar: o.gravar });
    ctx.log(o.json ? JSON.stringify(b, null, 2) : textoDoBatimento(b));
    return b.pronto ? 0 : 1;
  },
  "reversa atualizar": ([pasta], o) => {
    const r = atualizarDaExtracao({ projeto: o.projeto, equipe: o.equipe, pasta, hoje: diaDe(ctx), gravar: o.gravar });
    ctx.log(o.json ? JSON.stringify(r, null, 2) : textoDaAtualizacao(r));
  },
  "reversa devolver": ([pasta], o) => {
    ctx.log(textoParaOReversa({ projeto: o.projeto, equipe: o.equipe, pasta, hoje: diaDe(ctx) }) ?? "o projeto ainda não descobriu nada que a extração não tenha");
  },
  "reversa anterior": ([mapa, pasta], o) => {
    if (!mapa) throw new Error("diga o mapa da migração anterior: sabia reversa anterior <…/mapa-migracao.md> [<pasta da extração>]");
    const raiz = path.resolve(o.projeto || process.cwd()), lido = lerMapa(lerTexto(path.resolve(raiz, mapa)));
    if (!lido?.length) throw new Error(`${mapa} não é um mapa-migracao.md com regras`);
    const x = licoesDaAnterior(lerExtracao(pastaDaExtracao(raiz, pasta), { raiz }), lido);
    ctx.log(o.json ? JSON.stringify(x, null, 2) : textoDasLicoes(x, mapa));
  },
  painel: async (_, o) => {
    const raiz = path.resolve(o.projeto || process.cwd());
    if (cfgDe(raiz)) await garantirPerfil(raiz);
    const q = await abrirPainel({ projeto: o.projeto, exec: ctx.exec, log: ctx.log, porta: o.porta, rede: o.rede, equipe: o.equipe });
    q.item.aquecer();  // o node-pty do terminal do item é detectado já na subida, sem segurar o painel
    return ateFechar(q);
  },
  agentes: ([sub, id], o) => {
    if (sub === "gerar") ctx.log(gerarProjeto({ projeto: o.projeto, config: o.config, alvo: o.alvo, framework: o.framework, gravar: o.gravar }).texto);
    else throw new Error("use: sabia agentes gerar [--gravar] — veja: sabia agentes -h");
  },
  skills: ([sub, id, ...mais], o) => {
    if (sub === "validar") return validarSkillsDoProjeto([id, ...mais].filter(Boolean), o);
    if (sub === "medir") return medirFluxos(id, o);
    if (sub === "copiar" && id) ctx.log(copiaDe(id, { projeto: o.projeto, framework: o.framework }));
    else if (sub === "base" && id) ctx.log(baseDaCopia(id, o.framework, o.projeto));
    else throw new Error("use: sabia skills validar, sabia skills medir, sabia skills copiar <id> ou sabia skills base <id> — veja: sabia skills -h");
  },
  ...Object.fromEntries(Object.entries(COMANDOS_LOOP).map(([c, fn]) => [`loop ${c}`, ([id], o) => {
    const r = fn(id, o, { exec: ctx.exec, agora: ctx.agora?.() ?? new Date() });
    ctx.log(r.texto);
    return r.codigo;
  }])),
  entrada: (p, o) => { const r = entrada(p.join(" "), o, { exec: ctx.exec, hoje: diaDe(ctx) }); ctx.log(r.texto); return r.codigo; },
  ...Object.fromEntries(Object.entries(COMANDOS_REQUISITOS).map(([c, fn]) => [`requisitos ${c}`, (p, o) => { const r = fn(p, o, { hoje: diaDe(ctx), exec: ctx.exec }); if (o.json) return void ctx.log(JSON.stringify(r, null, 2)); if (c === "corpo" && r.sem_numero.length) ctx.tela.aviso(`${r.sem_numero.join(", ")} ainda sem número no ELM: vai como texto`); ctx.log(r.texto); }])),
  ...Object.fromEntries(Object.entries(COMANDOS_GRAVAR).map(([c, fn]) => [`gravar ${c}`, (p, o) => { const r = fn(p, o, { exec: ctx.exec }); ctx.log(r.texto); return r.codigo; }])),
  rota: ([arquivo], o) => {
    if (!arquivo && !o.fluxo && !o.mapa) throw new Error("diga o arquivo, o --fluxo ou o --mapa — veja: sabia rota -h");
    ctx.log(o.mapa ? rotaMapa(o) : o.fluxo ? rotaFluxo(o.fluxo, o) : rota(arquivo, o));
  },
};

export async function main(argv = process.argv.slice(2)) {
  let args;
  try { args = lerArgs(argv); } catch (e) { console.error(`sabia: ${e.message}`); return 1; }
  const { posicionais: [primeiro, ...resto], opcoes } = args;
  if (opcoes.version) { ctx.log(VERSAO); return 0; }
  if (!primeiro) { ctx.log((process.stdout.isTTY ? BANNER + "\n\n" : "") + AJUDA); return 0; }
  const grupo = primeiro === "toolkit" ? "toolkits" : ["toolkits", "equipes", "repos", "migracao", "planejamento", "loop", "reversa", "gravar", "requisitos"].includes(primeiro) ? primeiro : null;
  const sub = grupo ? resto.shift() : null;
  // `sabia toolkits` sozinho, no terminal e sem --json: o menu; em pipe, ou com listar/ls, a lista
  const cmd = grupo ? `${grupo} ${APELIDOS[sub] ?? sub ?? (grupo === "toolkits" && ctx.interativo && !opcoes.json ? "menu" : grupo === "migracao" ? "verificar" : grupo === "planejamento" ? "conferir" : grupo === "loop" ? "mostrar" : grupo === "gravar" ? "preparar" : grupo === "requisitos" ? "situacao" : grupo === "reversa" ? "inventario" : "listar")}` : primeiro;
  if (!COMANDOS[cmd]) { console.error(`sabia: comando desconhecido "${grupo ? `${grupo} ${sub}` : cmd}" — veja sabia -h`); return 1; }
  if (opcoes.ajuda) { ctx.log(ajudaDe(`sabia ${grupo && (!sub || / (?:listar|menu)$/.test(cmd)) && !["migracao", "planejamento"].includes(grupo) ? grupo : cmd}`)); return 0; }
  // o comando da pessoa, sem o -y, para a dica de quando falta o terminal
  const linha = ["sabia", ...argv.filter((a) => a !== "-y" && a !== "--sim").map((a) => (/^[\w@%+=:,./~#-]+$/.test(a) ? a : `'${a.replace(/'/g, "'\\''")}'`))].join(" ");
  try {
    // o projeto do Sabiá 2 (agentes.json sem equipes) só roda o que instala, atualiza ou tira o Sabiá
    if (EXIGE_EQUIPES.has(cmd) && ehSabia2(path.resolve(opcoes.projeto || process.cwd()))) throw new Error(SABIA2);
    const r = await COMANDOS[cmd](resto, { ...opcoes, linha });
    return ["entrada", "equipe", "perfil", "migracao verificar", "planejamento conferir", "skills", "cronograma", "projeto", "planilha", "reversa cobertura", "reversa grade", "reversa mapa", "reversa batimento"].includes(cmd) || /^(loop|gravar) /.test(cmd) ? (r ?? 0) : 0;  // os que têm código próprio: equipe e perfil (2 = sem o perfil ou pergunte), a verificação (1 = falta algo), o skills validar (1 = description acima do limite), o cronograma e o projeto (1 = precedência ou rascunho com erro), a cobertura e o mapa do legado (1 = falta regra ou dono), a grade (1 = casa vazia ou regra sem casa), o batimento (1 = falta prova) e o loop (3 = o disjuntor parou)
  } catch (e) {
    if (e instanceof Cancelado) { ctx.tela.cancelar("cancelado — nada foi alterado"); return 0; }
    if (quadroAberto) ctx.tela.cancelar("falhou");
    console.error(`sabia: ${e.message}`);
    return 1;
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
