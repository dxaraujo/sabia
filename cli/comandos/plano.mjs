// O plano de uma instalação: o que entra, muda e sai do projeto, mostrado antes e gravado só depois do sim.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { compilar } from "../instalacao/compilar.mjs";
import { alteradosAMao, apagar, chaveDe, copiar, curto, destinoDe, hashes, resumoDe } from "../instalacao/copias.mjs";
import { frameworkEmbutido, gravarInstalacao, versaoDe } from "../projeto/framework.mjs";
import { comFimDeLinha, lerTexto } from "../projeto/texto.mjs";
import { alterada, ctx, qt } from "./contexto.mjs";
import { ALVOS } from "./ferramentas.mjs";
import { baixar, REPO, separarRef, temporarios } from "./fontes.mjs";
import { planoMcp, relativo, servidoresMcp } from "./mcps.mjs";
import { VERSAO } from "./versao.mjs";
import { SKILLS_DO_PROJETO } from "../instalacao/pastas.mjs";

/** Baixa o framework para uma pasta temporária (nada muda no projeto ainda). */
function baixarFramework(opcoes) {
  const [url, ref] = opcoes.fonte ? separarRef(opcoes.fonte) : [REPO, `sabia-${VERSAO}`];
  const { pasta, sha } = baixar(url, { ref });
  if (!fs.existsSync(path.join(pasta, "skills", "sa-setup", "SKILL.md"))) throw new Error(`${url}: não parece o Sabiá (falta skills/sa-setup)`);
  return { pasta, sha, ref, versao: versaoDe(pasta), fonte: opcoes.fonte || REPO };
}

const baixando = (fn) => ctx.tela.esperar("baixando o Sabiá …", fn, (n) => `Sabiá ${n.versao} baixado (${n.ref || curto(n.fonte)})`);

/** O framework vem com o CLI; o de outra fonte (--fonte) é baixado, e só serve na mesma versão. */
export function obterFramework(opcoes) {
  if (!opcoes.fonte) {
    const pasta = frameworkEmbutido();
    if (pasta) return { pasta, sha: null, ref: null, versao: versaoDe(pasta), fonte: "npm" };
  }
  const novo = baixando(() => baixarFramework(opcoes));
  ctx.conferirVersao(novo);
  return novo;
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

export const linhasDif = (dif) => Object.entries(dif).filter(([, xs]) => xs.length)
  .map(([rotulo, xs]) => `${rotulo} (${xs.length}): ${xs.slice(0, 5).join(", ")}${xs.length > 5 ? ", …" : ""}`);

/** A raiz do projeto: --projeto ou a pasta atual, que tem de ser a raiz do repositório quando há um. */
export function raizDoProjeto(opcoes) {
  const raiz = path.resolve(opcoes.projeto ?? process.cwd());
  const topo = ctx.exec("git", ["rev-parse", "--show-toplevel"], { cwd: raiz });
  const r = topo.status === 0 && topo.stdout?.trim() ? path.resolve(topo.stdout.trim()) : null;
  if (r && fs.realpathSync.native(r) !== fs.realpathSync.native(raiz)) throw new Error(`rode na raiz do repositório (${r}), não numa subpasta`);
  return raiz;
}

/** Compila o framework para o projeto numa pasta temporária: as skills como ficam em .agents/skills/. */
function compilarParaProjeto(fw) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-compilado-"));
  temporarios.add(tmp);
  compilar(fw, tmp, { base: SKILLS_DO_PROJETO, versao: versaoDe(fw), relativo: true });
  return path.join(tmp, "skills");
}

/** O que instalar ou atualizar fará no projeto, sem gravar nada: as skills (novas, alteradas, ✎, que saem) e os MCPs. */
export function planejar(raiz, inst, novo, alvos, opcoes) {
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
export const nadaMuda = (p) => !p.novas.length && !p.alteradas.length && p.sai.every((k) => p.saiMantidas.includes(k)) && p.mcps.every((m) => m.texto === null && !m.aviso);

export function resumoDoPlano(p, inst, novo, alvos, opcoes) {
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
export function alvosNoAgentesJson(raiz, alvos) {
  const f = path.join(raiz, ".sabia", "config", "agentes.json");
  if (!fs.existsSync(f)) return;
  const antes = fs.readFileSync(f, "utf8"), cfg = JSON.parse(lerTexto(f));
  if (JSON.stringify(cfg.alvos) === JSON.stringify(alvos)) return;
  fs.writeFileSync(f, comFimDeLinha(JSON.stringify({ ...cfg, alvos }, null, 2) + "\n", antes));
  ctx.tela.passo(`.sabia/config/agentes.json: alvos ${alvos.join(", ")}`);
}

/** Grava o plano: as skills (a alterada à mão fica), os MCPs e o registro. Devolve as mantidas. */
export function aplicar(raiz, inst, novo, p, alvos, opcoes) {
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
export const porSkill = (copias) => Object.fromEntries(Object.entries(copias).map(([k, v]) => [k, typeof v === "string" ? v : resumoDe(v)]));
