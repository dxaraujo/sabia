// Os toolkits baixados em ~/.sabia/toolkits e quem usa cada versão.
import fs from "node:fs";
import path from "node:path";
import { gravarInventario, lerInventario, sabia } from "../../instalacao/copias.mjs";
import { frameworkDoProjeto, frameworkEmbutido, ordemVersao } from "../../projeto/framework.mjs";
import { ctx } from "../contexto.mjs";
import { baixar, dentro, separarRef } from "../fontes.mjs";
import { diferencas } from "../plano.mjs";
import { acharNoIndice, ehUrl } from "./indices.mjs";
import { validarToolkit } from "./validar.mjs";

export const pastaTk = (nome, versao) => sabia("toolkits", nome, versao);

export const manifestoTk = (nome, versao) => JSON.parse(fs.readFileSync(path.join(pastaTk(nome, versao), "toolkit.json"), "utf8"));

export const lerOrigem = (nome, versao) => { const f = path.join(pastaTk(nome, versao), ".origem.json"); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null; };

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
  const erros = validarToolkit(pasta, e.nome, fwParaValidar());
  if (erros.length) throw new Error(`toolkit recusado:\n- ${erros.join("\n- ")}`);
  const m = JSON.parse(fs.readFileSync(path.join(pasta, "toolkit.json"), "utf8"));
  const destino = pastaTk(m.nome, m.versao);
  const dif = diferencas(destino, pasta);
  dif.removidos = dif.removidos.filter((f) => f !== ".origem.json");  // é nossa, regravada no gravarToolkit
  return { e, pasta, sha, m, destino, dif, mudou: Object.values(dif).some((xs) => xs.length) };
}

export function buscarToolkit(alvo, opcoes = {}) {
  // `<url>[@ref]#<subpasta>`: o toolkit numa subpasta de um repositório (monorepo de toolkits)
  const [semSub, subpasta = null] = ehUrl(alvo) ? alvo.split("#") : [alvo];
  const [nomeOuUrl, versaoOuRef] = separarRef(semSub);
  return buscarEntrada(ehUrl(alvo) ? { nome: null, url: nomeOuUrl, ref: versaoOuRef, subpasta } : acharNoIndice(nomeOuUrl, versaoOuRef, opcoes));
}

/** Grava a versão em ~/.sabia/toolkits/<nome>/<versão>, com a origem, e registra no inventário. */
export function gravarToolkit({ e, pasta, sha, m, destino, mudou }) {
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

/** Só baixa a versão para ~/.sabia/toolkits, sem ligar a projeto nenhum. */
export async function baixarToolkit(alvo, opcoes = {}) {
  return gravarToolkit(buscarToolkit(alvo, opcoes));
}

/** O que o pedido resolve, sem gravar: a última do índice ou a versão pedida; sem o índice, a maior já baixada, com aviso. */
export function preparar(alvo, opcoes) {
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

const projetosDe = (nome, versao) => lerInventario().toolkits[nome]?.versoes?.[versao]?.projetos ?? [];

/** Os projetos que ainda apontam para a versão: o projeto apagado ou que mudou de versão deixa de contar. */
export function quemUsa(nome, versao) {
  return projetosDe(nome, versao).filter((p) => {
    const f = path.join(p, ".sabia", "config", "agentes.json");
    return fs.existsSync(f) && JSON.parse(fs.readFileSync(f, "utf8")).toolkits?.[nome]?.versao === versao;
  });
}

export function registrarUso(nome, versao) {
  const inv = lerInventario(), e = inv.toolkits[nome]?.versoes?.[versao];
  if (!e) return;
  e.projetos = [...new Set([...(e.projetos ?? []), process.cwd()])];
  gravarInventario(inv);
}

export function apagarVersao(nome, versao) {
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
export function soltarVersao(nome, versao) {
  if (!quemUsa(nome, versao).length) apagarVersao(nome, versao);
}
