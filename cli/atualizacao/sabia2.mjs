// O projeto do Sabiá 2: a chave `equipes` com a sigla no agentes.json, os ADRs em .sabia/adr/ e, no pa do ELM, o time, o backlog e as
// iterações em ccm.equipes.<sigla>, sem mudar valor.
import fs from "node:fs";
import path from "node:path";
import { AGENTES_JSON, PLANEJAMENTO, errosDeEquipes } from "../equipes.mjs";

const PASTA_PA = ".sabia/config/elm", DA_EQUIPE = ["time", "backlog", "iteracoes"];
const ADR = ".sabia/adr";
const lerJson = (f) => JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
const min = (x) => String(x).toLowerCase();

/** O agentes.json do Sabiá 2 com a equipe: `equipes` com a sigla, sem `produto` e
 *  `branch_base` na raiz. Lança com o motivo (sigla inválida, planejamento fora da pasta padrão). */
export function cfgComEquipe(cfg, sigla) {
  const s = min(String(sigla ?? "").trim());
  const produto = cfg.produto ?? PLANEJAMENTO;
  if (path.posix.normalize(String(produto).replace(/\\/g, "/")).replace(/\/+$/, "") !== PLANEJAMENTO)
    throw new Error(`o planejamento está em ${produto}: o Sabiá 3 o quer em ${PLANEJAMENTO} (mova a pasta antes)`);
  const { produto: _p, branch_base, ...resto } = cfg;
  const novo = { ...resto, equipes: [{ sigla: s, nome: s, planejamento: PLANEJAMENTO, branch_base }] };
  const erros = errosDeEquipes(novo);
  if (erros.length) throw new Error(erros.join("; "));
  return novo;
}

const ehObjeto = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);

/** Os pa_<nome>.json do projeto: [{ arquivo, texto, pa, erro }] (`pa` nulo no JSON inválido, com o motivo). */
function lerPas(raiz) {
  let nomes = [];
  try { nomes = fs.readdirSync(path.join(raiz, PASTA_PA)).filter((n) => /^pa_.+\.json$/.test(n)).sort(); } catch { /* sem ELM */ }
  return nomes.map((n) => {
    const arquivo = `${PASTA_PA}/${n}`, texto = fs.readFileSync(path.join(raiz, arquivo), "utf8");
    try {
      const pa = JSON.parse(texto.replace(/^\uFEFF/, ""));
      return ehObjeto(pa?.ccm) ? { arquivo, texto, pa, erro: null } : { arquivo, texto, pa: null, erro: "sem a seção ccm" };
    } catch (e) { return { arquivo, texto, pa: null, erro: `JSON inválido (${e.message})` }; }
  });
}
const formatoAntigo = (pa) => pa.ccm.equipes === undefined && DA_EQUIPE.some((k) => pa.ccm[k] !== undefined);

/** Leva o time, o backlog e as iterações de cada pa do formato anterior para ccm.equipes.<sigla>, no lugar do `time`, sem
 *  mudar valor. Só com uma equipe: com várias, não há como saber de qual são. `gravar: false` só diz o que mudaria.
 *  → os arquivos convertidos. */
export function converterPas(raiz, cfg, { gravar = true } = {}) {
  if (cfg?.equipes?.length !== 1) return [];
  const sigla = min(cfg.equipes[0].sigla), feitos = [];
  for (const { arquivo, texto, pa } of lerPas(raiz)) {
    if (!pa || !formatoAntigo(pa)) continue;
    const dela = Object.fromEntries(DA_EQUIPE.filter((k) => pa.ccm[k] !== undefined).map((k) => [k, pa.ccm[k]]));
    const lugar = Object.keys(dela)[0], ccm = {};
    for (const [k, v] of Object.entries(pa.ccm)) { if (k === lugar || (k === "time" && !ccm.equipes)) ccm.equipes = { [sigla]: dela }; if (!DA_EQUIPE.includes(k)) ccm[k] = v; }
    const novo = JSON.stringify({ ...pa, ccm }, null, 2) + "\n";
    if (gravar) fs.writeFileSync(path.join(raiz, arquivo), texto.includes("\r\n") ? novo.replace(/\n/g, "\r\n") : novo);
    feitos.push(arquivo);
  }
  return feitos;
}

/** O que falta no pa do ELM para o Sabiá 3, uma frase por problema; vazio = certo (ou projeto sem ELM). Só lê. */
export function conferirPas(raiz, cfg) {
  const pas = lerPas(raiz), siglas = (cfg?.equipes ?? []).map((e) => min(e.sigla)), out = [];
  const padrao = ehObjeto(cfg?.elm) && cfg.elm.pa ? `${PASTA_PA}/pa_${cfg.elm.pa}.json` : null;
  if (padrao && !pas.some((x) => x.arquivo === padrao)) out.push(`${padrao} não existe, e é o pa da chave elm do agentes.json`);
  for (const { arquivo, pa, erro } of pas) {
    if (erro) { out.push(`${arquivo}: ${erro}`); continue; }
    if (formatoAntigo(pa)) { out.push(`${arquivo}: formato anterior, com ${DA_EQUIPE.filter((k) => pa.ccm[k] !== undefined).join(", ")} em ccm; passe para ccm.equipes.<sigla>`); continue; }
    const eqs = ehObjeto(pa.ccm.equipes) ? pa.ccm.equipes : {};
    for (const k of DA_EQUIPE) if (pa.ccm[k] !== undefined) out.push(`${arquivo}: ccm.${k} sobrou fora de ccm.equipes`);
    for (const [s, e] of Object.entries(eqs)) {
      if (!siglas.includes(s)) { out.push(`${arquivo}: a equipe ${s} não está no agentes.json`); continue; }
      for (const [campo, v] of [["time", e?.time?.id], ["time.categoria", e?.time?.categoria?.id], ["backlog", e?.backlog?.id]]) if (!v) out.push(`${arquivo}: falta ccm.equipes.${s}.${campo}`);
    }
    // com mais de um pa, a equipe pode estar só num deles: a cobrança é no padrão
    if (pas.length === 1 || arquivo === padrao) for (const s of siglas) if (!eqs[s]) out.push(`${arquivo}: falta a equipe ${s} em ccm.equipes`);
  }
  return out;
}

/** Move os ADRs da pasta antiga (a chave `adr`, ex.: docs/adr) para .sabia/adr/, com o nome que têm (a sigla
 *  entra depois, no acertarAdrs). → { cfg, movidos }. Pelo `git mv` quando o arquivo é rastreado; sem pasta antiga, nada. */
export function moverAdrs(raiz, cfg, exec) {
  const de = typeof cfg.adr === "string" ? cfg.adr.replace(/\/+$/, "") : null;
  if (!de || de === ADR) return { cfg, movidos: [] };
  let nomes = [];
  try { nomes = fs.readdirSync(path.join(raiz, de)).filter((n) => n.endsWith(".md")).sort(); } catch { return { cfg: { ...cfg, adr: ADR }, movidos: [] }; }
  fs.mkdirSync(path.join(raiz, ADR), { recursive: true });
  const movidos = [];
  for (const n of nomes) {
    const a = `${de}/${n}`, b = `${ADR}/${n}`;
    if (fs.existsSync(path.join(raiz, b))) throw new Error(`${b} já existe: resolva antes de mover os ADRs`);
    exec("git", ["-C", raiz, "mv", a, b]);
    // fora do git (ou o arquivo não rastreado): o rename simples
    if (!fs.existsSync(path.join(raiz, b)) && fs.existsSync(path.join(raiz, a))) fs.renameSync(path.join(raiz, a), path.join(raiz, b));
    movidos.push({ de: a, para: b });
  }
  return { cfg: { ...cfg, adr: ADR }, movidos };
}

/** O agentes.json do projeto, lido (nulo sem ele). */
export function cfgDe(raiz) {
  const f = path.join(raiz, AGENTES_JSON);
  return fs.existsSync(f) ? lerJson(f) : null;
}
