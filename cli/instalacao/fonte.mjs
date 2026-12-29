// A fonte do Sabiá (fluxo/, template/ e skills/) lida em memória: os fluxos, os passos, as regras, os templates e os papéis.
import fs from "node:fs";
import path from "node:path";

export const FM = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;

// como as fontes citam o próprio framework; na saída vira a base das skills ou a cópia do framework no projeto
export const FW_FONTE = "~/.sabia/framework/";

export const ID = /`(sa-[a-z]+(?:\.[a-z][a-z-]*){1,2})`/g;

export const LINK = /\]\(([^)\s]+)\)/g;

// sempre com LF: no Windows o git (core.autocrlf) entrega os arquivos com CRLF, e o front-matter e as linhas contam com \n
export const ler = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");

export const json = (f) => JSON.parse(ler(f));

export const skillsDe = (fw) => fs.readdirSync(path.join(fw, "skills")).filter((d) => d === "sabia" || d.startsWith("sa-")).sort();

export const mds = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort() : []);

/** Front-matter JSON (fluxo/, template/) e o corpo, com as linhas do front-matter preservadas para o número de linha. */
export function partes(texto) {
  const m = texto.match(FM);
  return m ? { dados: JSON.parse(m[1]), corpo: texto.slice(m[0].length), pulo: m[0].split("\n").length - 1 } : { dados: null, corpo: texto, pulo: 0 };
}

/** Os .md de uma pasta e das subpastas. */
export const mdsDaArvore = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? mdsDaArvore(path.join(dir, d.name)) : d.name.endsWith(".md") ? [path.join(dir, d.name)] : [])) : []);

/** Slug de âncora no estilo do GitHub: minúsculas, letras e números Unicode mantidos, espaço vira "-". */
export const slug = (titulo) => titulo.trim().toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-");

export const ancoras = (texto) => new Set([...texto.matchAll(/^#+ (.+)$/gm)].map((m) => slug(m[1])));

/** A pasta da equipe ativa, como as fontes a citam: as skills são compiladas uma vez por repositório, então o marcador se
 *  resolve no uso, e todo arquivo compilado que o cita ganha a linha que diz como. */
export const MARCADOR = "<planejamento>";

export const LINHA_MARCADOR = `_\`${MARCADOR}\` é a pasta de planejamento da equipe ativa: rode \`npx sabia equipe\` (com \`--id <id>\`, se há item) e use a que ele devolve. Se ele disser que esta máquina não tem o \`.sabia/local/perfil.json\`, rode antes a \`sa-status.perfil\`._`;

export const DESVIOS = "## Entrada: desvios do fluxo";

export const PAPEL = ["desenvolvedor", "especificador", "produto", "nenhuma"];

export const BRANCH = ["fatia", "nao"];

/** O dono dos fluxos de papel (pesquisar, revisar, verificar): rodam num subagente de contexto novo, a cópia do agente
 *  de quem chama, que tem a skill. */
export const SUBAGENTE = "subagente";

/** Papéis do toolkit.json (skills[].papeis) que cada agente aceita: a skill de um papel vai aos agentes dele. */
const PAPEIS_DO_AGENTE = { "sa-desenvolvedor": ["desenvolvedor", "pesquisador", "revisor", "verificador"],
  "sa-especificador": ["especificador", "produto", "pesquisador"] };

/** O papel do toolkit de cada skill de fluxo de papel (dono "subagente"): o passo de desvio dela aceita só esse. */
const PAPEL_DA_SKILL = { "sa-pesquisar": ["pesquisador"], "sa-revisar": ["revisor"], "sa-verificar": ["verificador"] };

/** Os agentes que têm cada papel do toolkit. */
export const AGENTES_DO_PAPEL = Object.entries(PAPEIS_DO_AGENTE).reduce((o, [a, ps]) => { for (const p of ps) (o[p] ||= []).push(a); return o; }, {});

/** Os papéis que escrevem nos passos dos fluxos de que o agente é dono (pesquisa, revisão e verificação são dos fluxos de papel). */
const PAPEIS_DO_DONO = { "sa-desenvolvedor": ["desenvolvedor"], "sa-especificador": ["especificador", "produto"] };

/** Os papéis aceitos no passo de desvio de um fluxo: os do agente dono ou, no fluxo de papel, o da skill. */
export const papeisDoFluxo = (fl) => (fl?.d.dono === SUBAGENTE ? PAPEL_DA_SKILL[fl.skill] : PAPEIS_DO_DONO[fl?.d.dono]);

/** As linhas "- <estado> → <destino>" da seção Entrada: desvios do fluxo do corpo da definição do fluxo (null sem a seção). */
function desvios(corpo, pulo) {
  const ls = corpo.split("\n"), i = ls.findIndex((l) => l.trim() === DESVIOS);
  if (i < 0) return null;
  const out = [];
  for (let j = i + 1; j < ls.length && !/^#{1,6} /.test(ls[j]); j++) {
    if (!ls[j].trim()) continue;
    const t = ls[j].trim(), k = t.lastIndexOf(" → ");
    out.push({ n: pulo + j + 1, ...(t.startsWith("- ") && k > 2 ? { estado: t.slice(2, k), destino: t.slice(k + 3) } : {}) });
  }
  return out;
}

/** O catálogo dos agentes do Sabiá, na fonte. */
export const CATALOGO = "skills/sa-setup/assets/agents/catalogo.json";

/** Lê a fonte inteira: fluxos, passos, regras, templates, travas, tipos e agentes (catalogo.json). */
export function carregar(fw) {
  const m = { fw, fluxos: {}, regras: {}, padroes: {}, travas: {}, tipos: {}, subag: {}, skillsAgente: {} };
  const dirFluxo = path.join(fw, "fluxo");
  if (fs.existsSync(path.join(dirFluxo, "travas.json"))) m.travas = json(path.join(dirFluxo, "travas.json")).travas;
  if (fs.existsSync(path.join(dirFluxo, "tipos.json"))) m.tipos = json(path.join(dirFluxo, "tipos.json")).tipos || {};
  const catalogo = path.join(fw, CATALOGO);
  if (fs.existsSync(catalogo))
    for (const [k, v] of Object.entries(json(catalogo).agentes || {})) {
      m.subag[k] = new Set(v.subagentes || []);
      m.skillsAgente[k] = new Set(v.skills || []);
    }
  for (const s of fs.existsSync(dirFluxo) ? fs.readdirSync(dirFluxo).sort() : []) {
    const ds = path.join(dirFluxo, s);
    if (!fs.statSync(ds).isDirectory()) continue;
    if (fs.existsSync(path.join(ds, "regras.md"))) m.regras[s] = { arq: path.join(ds, "regras.md"), ...partes(ler(path.join(ds, "regras.md"))) };
    for (const f of fs.readdirSync(ds).sort()) {
      const mestre = path.join(ds, f, `${f}.md`);
      if (!fs.existsSync(mestre)) continue;
      const p = partes(ler(mestre));
      const passos = (p.dados?.passos || []).map((x) => {
        // passo compartilhado ({"de": "entrada"}): o corpo vem de fluxo/<de>.md, não de passos/
        const arq = x.de ? path.join(dirFluxo, `${x.de}.md`) : path.join(ds, f, "passos", `${x.id}.md`);
        return { ...x, arq, ...(fs.existsSync(arq) ? partes(ler(arq)) : { dados: null, corpo: "", pulo: 0 }) };
      });
      m.fluxos[`${s}.${f}`] = { skill: s, fluxo: f, arq: mestre, d: p.dados || {}, corpo: p.corpo, pulo: p.pulo, passos, desvios: desvios(p.corpo, p.pulo) };
    }
  }
  const dirPadrao = path.join(fw, "template");
  for (const s of fs.existsSync(dirPadrao) ? fs.readdirSync(dirPadrao).sort() : [])
    m.padroes[s] = mds(path.join(dirPadrao, s)).map((n) => ({ nome: n, arq: path.join(dirPadrao, s, n), ...partes(ler(path.join(dirPadrao, s, n))) }));
  // os passos de "desviavel" são o ponto de desvio por tipo (⇢): a skill de um toolkit escreve esse artefato
  for (const [sg, t] of Object.entries(m.tipos))
    if (!t.pendente && Array.isArray(t.desviavel)) for (const c of t.desviavel) { const r = resolverId(m, c); if (r?.passo) (r.passo.tipos ||= []).push(sg); }
  return m;
}

/** As siglas na ordem de publicação: cada uma depois das do seu "depois" (a ordem do catálogo desempata); null com ciclo. */
export function ordemTipos(tipos) {
  const feitos = [], resto = Object.keys(tipos);
  while (resto.length) {
    const i = resto.findIndex((s) => (tipos[s].depois || []).every((d) => feitos.includes(d) || !tipos[d]));
    if (i < 0) return null;
    feitos.push(...resto.splice(i, 1));
  }
  return feitos;
}

/** Pasta compilada de um padrão: os de `template/requisitos/` (um por tipo do catálogo) moram na skill sabia, sempre instalada. */
export const PASTA_REQUISITOS = "requisitos";

export const padraoDir = (s) => (s === PASTA_REQUISITOS ? "sabia/references/template/requisitos" : `${s}/references/template`);

export const fluxosDa = (m, s) => Object.values(m.fluxos).filter((f) => f.skill === s);

/** "sa-x.f" ou "sa-x.f.p" existe? Devolve o fluxo e o passo (ou null). */
export function resolverId(m, q) {
  const [s, f, p] = q.split(".");
  const fl = m.fluxos[`${s}.${f}`];
  if (!fl) return null;
  if (p === undefined) return { fl, passo: null };
  const passo = fl.passos.find((x) => x.id === p);
  return passo ? { fl, passo } : null;
}

/** Como o agente roda um fluxo chamado: "em linha" (mesmo dono ou skill do agente), "subagente" (o fluxo de papel, na
 *  cópia do agente que tem a skill), ou null (não pode). O subagente nunca lança outro. */
export function modoChamada(m, dono, alvo) {
  if (alvo.d.dono === SUBAGENTE) return dono !== SUBAGENTE && m.skillsAgente[dono]?.has(alvo.skill) ? "subagente" : null;
  if (alvo.d.dono === dono || dono === SUBAGENTE) return "em linha";
  if (m.subag[dono]?.has(alvo.d.dono)) return "subagente";
  if (m.skillsAgente[dono]?.has(alvo.skill)) return "em linha";
  return null;
}
