// Compilador as-built do Sabiá: fluxo/ + template/ + skills/ (a fonte, no framework) → skills comuns (SKILL.md +
// references/) numa pasta de staging, uma por alvo.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PLANEJAMENTO } from "./equipes.mjs";

const FM = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;
// como as fontes citam o próprio framework; na saída vira a base das skills ou a cópia do framework no projeto
const FW_FONTE = "~/.sabia/framework/";
const ID = /`(sa-[a-z]+(?:\.[a-z][a-z-]*){1,2})`/g;
const LINK = /\]\(([^)\s]+)\)/g;

// sempre com LF: no Windows o git (core.autocrlf) entrega os arquivos com CRLF, e o front-matter e as linhas contam com \n
const ler = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const json = (f) => JSON.parse(ler(f));
const skillsDe = (fw) => fs.readdirSync(path.join(fw, "skills")).filter((d) => d === "sabia" || d.startsWith("sa-")).sort();
const mds = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort() : []);

/** Front-matter JSON (fluxo/, template/) e o corpo, com as linhas do front-matter preservadas para o número de linha. */
export function partes(texto) {
  const m = texto.match(FM);
  return m ? { dados: JSON.parse(m[1]), corpo: texto.slice(m[0].length), pulo: m[0].split("\n").length - 1 } : { dados: null, corpo: texto, pulo: 0 };
}

/** Os .md de uma pasta e das subpastas. */
const mdsDaArvore = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? mdsDaArvore(path.join(dir, d.name)) : d.name.endsWith(".md") ? [path.join(dir, d.name)] : [])) : []);

/** Slug de âncora no estilo do GitHub: minúsculas, letras e números Unicode mantidos, espaço vira "-". */
export const slug = (titulo) => titulo.trim().toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-");
const ancoras = (texto) => new Set([...texto.matchAll(/^#+ (.+)$/gm)].map((m) => slug(m[1])));

/** A pasta da equipe ativa, como as fontes a citam: as skills são compiladas uma vez por repositório, então o marcador se
 *  resolve no uso, e todo arquivo compilado que o cita ganha a linha que diz como. */
export const MARCADOR = "<planejamento>";
export const LINHA_MARCADOR = `_\`${MARCADOR}\` é a pasta de planejamento da equipe ativa: rode \`npx sabia equipe\` (com \`--id <id>\`, se há item) e use a que ele devolve. Se ele disser que esta máquina não tem o \`.sabia/local/perfil.json\`, rode antes a \`sa-status.perfil\`._`;
/** Os únicos arquivos da fonte com o caminho literal: os da setup, que criam e configuram a pasta da primeira equipe. O oficial dos
 * requisitos (`requisitos/`) é um só para todas as equipes e pode ser citado em qualquer lugar. */
const CRIAM_A_PASTA = new Set(["fluxo/sa-setup/configurar/passos/agentes.md", "fluxo/sa-setup/configurar/passos/pasta-produto.md",
  "fluxo/sa-setup/regras.md", "skills/sa-setup/references/agentes.md", "skills/sa-setup/references/wizard.md"]);

export const DESVIOS = "## Entrada: desvios do fluxo";
export const PAPEL = ["desenvolvedor", "especificador", "produto", "nenhuma"];
export const BRANCH = ["fatia", "nao"];
/** O dono dos fluxos de papel (pesquisar, revisar, verificar): rodam num subagente de contexto novo, a cópia do agente
 *  de quem chama, que tem a skill. */
export const SUBAGENTE = "subagente";
/** Papéis do toolkit.json (skills[].papeis) que cada agente aceita: a skill de um papel vai aos agentes dele. */
export const PAPEIS_DO_AGENTE = { "sa-desenvolvedor": ["desenvolvedor", "pesquisador", "revisor", "verificador"],
  "sa-especificador": ["especificador", "produto", "pesquisador"] };
/** O papel do toolkit de cada skill de fluxo de papel (dono "subagente"): o passo de desvio dela aceita só esse. */
export const PAPEL_DA_SKILL = { "sa-pesquisar": ["pesquisador"], "sa-revisar": ["revisor"], "sa-verificar": ["verificador"] };
/** Os agentes que têm cada papel do toolkit. */
export const AGENTES_DO_PAPEL = Object.entries(PAPEIS_DO_AGENTE).reduce((o, [a, ps]) => { for (const p of ps) (o[p] ||= []).push(a); return o; }, {});
/** Os papéis que escrevem nos passos dos fluxos de que o agente é dono (pesquisa, revisão e verificação são dos fluxos de papel). */
const PAPEIS_DO_DONO = { "sa-desenvolvedor": ["desenvolvedor"], "sa-especificador": ["especificador", "produto"] };
/** Os papéis aceitos no passo de desvio de um fluxo: os do agente dono ou, no fluxo de papel, o da skill. */
export const papeisDoFluxo = (fl) => (fl?.d.dono === SUBAGENTE ? PAPEL_DA_SKILL[fl.skill] : PAPEIS_DO_DONO[fl?.d.dono]);
/** Id antigo de passo com desvio → o id que vale (o toolkit pode ainda trazer o antigo). */
export const ALIAS_PASSO = { "sa-codificar.codificar.tarefa": "sa-desenvolver.codificar.tarefa" };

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

/** a < b em versão semântica (os três números). */
export function versaoMenor(a, b) {
  // até quatro números: a receita leva a versão da origem (2.2.3) e a curadoria mudada sem ela, o quarto (2.2.3.1)
  const [x, y] = [a, b].map((v) => { const p = String(v).split(/[.-]/).slice(0, 4).map(Number); while (p.length < 4) p.push(0); return p; });
  const i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] < y[i];
}

/** O arquivo `f` está dentro da pasta `raiz` (caminhos relativos ou absolutos)? */
// como o dentro() do gerador: relativo, com /, sem ~, \\, unidade nem ..
const relativo = (c) => typeof c === "string" && !/^[/~]|\\|^[A-Za-z]:/.test(c) && !c.split("/").includes("..");
const sob = (raiz, f) => path.resolve(f).startsWith(path.resolve(raiz) + path.sep);

/** Os comandos do campo `atualizacao` do toolkit.json, e o que há de errado nele. */
export const COMANDOS_DA_ATUALIZACAO = ["ensaiar", "aplicar", "converter", "seguranca"];
export function errosDaAtualizacao(man) {
  const a = man.atualizacao;
  if (a == null) return [];
  if (typeof a !== "object" || Array.isArray(a)) return ["atualizacao: use {skill, ensaiar, aplicar, converter, seguranca} (só a skill é obrigatória)"];
  const sk = (man.skills || []).find((s) => s.caminho === a.skill), fora = Object.keys(a).filter((k) => k !== "skill" && !(COMANDOS_DA_ATUALIZACAO.includes(k) && typeof a[k] === "string" && a[k].trim()));
  return [...(!sk ? [`atualizacao: a skill ${a.skill ?? "?"} não está em skills`] : ["especificador", "desenvolvedor"].filter((p) => !(sk.papeis || []).includes(p)).map((p) => `atualizacao: a skill ${a.skill} não traz o papel ${p} em papeis`)), ...fora.map((k) => `atualizacao: ${k} não vale (os comandos são ${COMANDOS_DA_ATUALIZACAO.join(", ")}, em texto)`)];
}

/**
 * Erros do toolkit na pasta `tk` contra o Sabiá `fw`: requer, tipos (o tipo vai para uma skill do toolkit, com o fluxo e
 * o template do tipo, arquivos da pasta lidos pelo caminho) e critérios de revisão. O Sabiá não compila conteúdo de toolkit.
 */
export function validarToolkitFonte(fw, tk) {
  const m = carregar(fw), man = json(path.join(tk, "toolkit.json")), erros = [];
  const versaoSabia = fs.existsSync(path.join(fw, "plugin.json")) ? json(path.join(fw, "plugin.json")).version : null;
  if (man.requer?.sabia && versaoSabia && versaoMenor(versaoSabia, man.requer.sabia))
    erros.push(`requer o Sabiá ${man.requer.sabia}; o instalado é o ${versaoSabia}`);
  for (const [sg, q] of Object.entries(man.tipos || {})) {
    const t = m.tipos[sg];
    if (!t) erros.push(`tipo ${sg}: fora do catálogo do Sabiá (o toolkit não cria tipo)`);
    else if (!t.desviavel?.length) erros.push(`tipo ${sg}: não é desviável no catálogo`);
    else if (t.pendente) erros.push(`tipo ${sg}: pendente no Sabiá instalado (ainda sem o passo que o cria)`);
    if (!q || typeof q !== "object") { erros.push(`tipo ${sg}: use {"skill", "fluxo", "template"} (a skill do toolkit; o fluxo e o template do tipo, opcionais)`); continue; }
    const sk = (man.skills || []).find((s) => s.caminho === q.skill);
    if (!sk) erros.push(`tipo ${sg}: a skill ${q.skill} não está em skills`);
    // o gerador liga a skill ao dono de cada passo de desvio: sem o papel em "papeis", o toolkit não declara esse uso
    else if (t?.desviavel) for (const c of t.desviavel) {
      const aceitos = papeisDoFluxo(resolverId(m, c)?.fl);
      if (aceitos && !aceitos.some((p) => (sk.papeis || []).includes(p))) erros.push(`tipo ${sg}: a skill ${q.skill} não traz o papel ${aceitos.join(" ou ")} em papeis (dono do passo de desvio ${c})`);
    }
    for (const k of ["fluxo", "template"].filter((k) => k in q))
      if (!relativo(q[k]) || !sob(tk, path.join(tk, q[k])) || !fs.statSync(path.join(tk, q[k]), { throwIfNoEntry: false })?.isFile()) erros.push(`tipo ${sg}: falta o ${k} ${q[k]} na pasta do toolkit`);
  }
  erros.push(...errosDaAtualizacao(man));
  const doSabia = new Set([...(m.padroes["sa-revisar"]?.find((p) => p.nome === "criterios-revisao.md")?.corpo || "").matchAll(/^\| ([A-Z]\d+) \|/gm)].map((r) => r[1]));
  const ids = (man.criterios_revisao || []).map((r) => r.id);
  for (const r of man.criterios_revisao || []) {
    if (!/^[A-Z]+\d+$/.test(r.id ?? "")) erros.push(`critério de revisão ${r.id ?? "?"}: id como EX1 (maiúsculas e número)`);
    else if (doSabia.has(r.id) || ids.filter((x) => x === r.id).length > 1) erros.push(`critério de revisão ${r.id}: repetida ou já do Sabiá (o toolkit só acrescenta itens)`);
    if (!String(r.verificacao ?? "").trim()) erros.push(`critério de revisão ${r.id ?? "?"}: sem verificacao`);
    if (!["BLOQUEANTE", "IMPORTANTE", "SUGESTÃO"].includes(r.severidade)) erros.push(`critério de revisão ${r.id ?? "?"}: severidade "${r.severidade ?? ""}" (use BLOQUEANTE, IMPORTANTE ou SUGESTÃO)`);
  }
  return erros;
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

const padraoExiste = (m, ref) => { const [s, n] = ref.split("/"); return !!m.padroes[s]?.some((p) => p.nome === n); };
/** Pasta compilada de um padrão: os de `template/requisitos/` (um por tipo do catálogo) moram na skill sabia, sempre instalada. */
const PASTA_REQUISITOS = "requisitos";
const padraoDir = (s) => (s === PASTA_REQUISITOS ? "sabia/references/template/requisitos" : `${s}/references/template`);

const fluxosDa = (m, s) => Object.values(m.fluxos).filter((f) => f.skill === s);

/** O passo do fluxo pelo id ou por um apelido: o id antigo de um passo que foi juntado a ele (`apelidos`). Os ids antigos
 *  seguem valendo nas customizações dos projetos, nos toolkits e no loop já aberto. */
export const passoDe = (passos, id) => passos.find((x) => x.id === id) ?? passos.find((x) => x.apelidos?.includes(id));

/** "sa-x.f" ou "sa-x.f.p" existe? Devolve o fluxo e o passo (ou null). */
function resolverId(m, q) {
  const [s, f, p] = q.split(".");
  const fl = m.fluxos[`${s}.${f}`];
  if (!fl) return null;
  if (p === undefined) return { fl, passo: null };
  const passo = passoDe(fl.passos, p);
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

// ---------------------------------------------------------------- validação

/** Limite do formato de skills (agentskills.io): acima disso o Kiro e o opencode pulam a skill. */
export const LIMITE_DESCRICAO = 1024;

/** A description do front-matter YAML de um SKILL.md, como o YAML a lê: escalar simples (de uma ou mais linhas), entre
 *  aspas duplas ou simples, ou em bloco (`>` dobra as linhas, `|` as mantém). null sem front-matter ou sem description. */
export function descricaoDaSkill(texto) {
  const fm = texto.replace(/\r\n/g, "\n").match(FM);
  if (!fm) return null;
  const linhas = fm[1].split("\n"), i = linhas.findIndex((l) => /^description:/.test(l));
  if (i < 0) return null;
  const valor = linhas[i].replace(/^description:\s*/, "");
  // as linhas seguintes que pertencem ao valor: as indentadas (e as vazias entre elas)
  const seguintes = [];
  for (const l of linhas.slice(i + 1)) { if (l.trim() && !/^\s/.test(l)) break; seguintes.push(l); }
  while (seguintes.length && !seguintes.at(-1).trim()) seguintes.pop();
  const bloco = valor.match(/^([>|])([+-]?)\d*\s*(?:#.*)?$/);
  if (bloco) {
    const ind = Math.min(...seguintes.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length));
    const ls = seguintes.map((l) => l.slice(ind));
    if (bloco[1] === "|") return ls.join("\n");
    // dobrado: linha seguida de linha vira espaço; a linha vazia vira quebra
    let dobrado = "", depoisDeVazia = true;
    for (const l of ls) {
      if (!l) { dobrado += "\n"; depoisDeVazia = true; } else { dobrado += (depoisDeVazia ? "" : " ") + l; depoisDeVazia = false; }
    }
    return dobrado;
  }
  const junto = [valor, ...seguintes.map((l) => l.trim())].join(" ").trim();
  if (junto.startsWith('"')) { try { return JSON.parse(junto.replace(/\\\n/g, "")); } catch { return junto.slice(1, -1); } }
  if (junto.startsWith("'")) return junto.slice(1, junto.lastIndexOf("'")).replace(/''/g, "'");
  return junto.replace(/\s+#.*$/, "");
}

/** Os erros da description de um SKILL.md: só o limite de caracteres (contados em code points, como o formato). */
export function errosDaDescricao(texto) {
  const d = descricaoDaSkill(texto);
  if (d === null) return [];
  const n = [...d].length;
  if (n <= LIMITE_DESCRICAO) return [];
  const linha = texto.replace(/\r\n/g, "\n").split("\n").findIndex((l) => /^description:/.test(l)) + 1;
  return [{ linha, caracteres: n, mensagem: `description com ${n} caracteres: o limite é ${LIMITE_DESCRICAO} (o Kiro e o opencode pulam a skill)` }];
}

/** Os SKILL.md de uma pasta de skills (`<pasta>/<skill>/SKILL.md`), com o erro de cada um. */
export function validarSkillsDaPasta(pasta) {
  if (!fs.existsSync(pasta)) return [];
  return fs.readdirSync(pasta, { withFileTypes: true }).filter((d) => d.isDirectory() || d.isSymbolicLink()).sort((a, b) => a.name.localeCompare(b.name))
    .map((d) => path.join(pasta, d.name, "SKILL.md")).filter((f) => fs.existsSync(f))
    .flatMap((f) => errosDaDescricao(fs.readFileSync(f, "utf8")).map((x) => ({ arquivo: f, ...x })));
}

/** Erros "arquivo:linha: mensagem" da fonte. Lista vazia = pronta para compilar. */
export function validar(m) {
  const erros = [];
  const rel = (f) => path.relative(m.fw, f);
  const e = (f, n, msg) => erros.push(`${rel(f)}:${n}: ${msg}`);
  const porSkill = {};
  for (const fl of Object.values(m.fluxos)) (porSkill[fl.skill] ||= []).push(fl);
  // o curto vai em todo SKILL.md que usa a trava: uma linha, sem repetir a regra inteira (que fica em travas.md)
  for (const [t, v] of Object.entries(m.travas)) {
    if (!v.curto) e(path.join(m.fw, "fluxo/travas.json"), 1, `trava ${t} sem "curto"`);
    else if (v.curto.length > 160) e(path.join(m.fw, "fluxo/travas.json"), 1, `trava ${t}: o "curto" com ${v.curto.length} caracteres (até 160)`);
  }

  for (const [q, fl] of Object.entries(m.fluxos)) {
    const { d } = fl;
    if (!d.passos?.length || d.fluxo !== fl.fluxo || !d.dono) e(fl.arq, 2, "definição sem fluxo/dono/passos (ou fluxo ≠ nome da pasta)");
    else if (d.dono !== SUBAGENTE && Object.keys(m.subag).length && !m.subag[d.dono]) e(fl.arq, 2, `dono ${d.dono} não é agente do catalogo.json (${Object.keys(m.subag).join(", ")}) nem "${SUBAGENTE}"`);
    if (porSkill[fl.skill].length > 1 && !(Array.isArray(d.quando) ? d.quando.length : String(d.quando || "").trim()))
      e(fl.arq, 2, `falta "quando" (a skill ${fl.skill} tem ${porSkill[fl.skill].length} fluxos)`);
    const ids = fl.passos.map((x) => x.id);
    const orfaos = fs.existsSync(path.join(path.dirname(fl.arq), "passos"))
      ? mds(path.join(path.dirname(fl.arq), "passos")).map((f) => f.slice(0, -3)).filter((x) => !ids.includes(x)) : [];
    for (const o of orfaos) e(fl.arq, 2, `passo ${o} órfão (tem arquivo, não está na definição do fluxo)`);
    for (const t of d.travas_gerais || []) if (!m.travas[t]) e(fl.arq, 2, `trava ${t} fora do catálogo`);
    for (const x of fl.passos) for (const a of x.apelidos ?? []) if (ids.includes(a) || fl.passos.some((y) => y !== x && y.apelidos?.includes(a))) e(fl.arq, 2, `apelido ${a} do passo ${x.id}: já é de outro passo`);
    if (fl.passos.some((x) => x.de === "entrada") && !fl.desvios?.length)
      e(fl.arq, 2, `passo entrada sem a seção "${DESVIOS}" no corpo da definição do fluxo (uma linha "- <estado> → <dona>" por desvio)`);
    for (const v of fl.desvios || []) {
      const alvos = v.destino ? [...v.destino.matchAll(ID)].map((r) => r[1]) : [];
      if (!alvos.length && !v.destino?.endsWith("■")) { e(fl.arq, v.n, 'desvio fora do formato "- <estado> → `sa-x.f[.p]`" ou "- <estado> → <frase> ■"'); continue; }
      for (const q2 of alvos) {
        const r = resolverId(m, q2);
        if (!r) continue;  // o id inexistente já sai na varredura do texto
        if (r.fl === fl) e(fl.arq, v.n, `desvio → ${q2}: é deste fluxo → declare como saída do passo entrada ("saidas" na definição do fluxo)`);
        else if (r.fl.d.dono === SUBAGENTE) continue;  // o fluxo de papel roda na cópia de quem chama: não há outro agente a citar
        else if (!m.subag[r.fl.d.dono]) e(fl.arq, v.n, `desvio → ${q2}: o dono ${r.fl.d.dono} não é agente do catalogo.json`);
        else if (r.passo && r.fl.d.dono !== d.dono) e(fl.arq, v.n, `desvio → ${q2}: passo de outro agente (${r.fl.d.dono}) → use o fluxo (${r.fl.skill}.${r.fl.fluxo})`);
        else if (r.fl.d.dono !== d.dono && !(v.estado + " → " + v.destino).includes("agente `" + r.fl.d.dono + "`")) e(fl.arq, v.n, `desvio → ${q2}: dono ${r.fl.d.dono} é outro agente → acrescente "(agente \`${r.fl.d.dono}\`)" na linha`);
      }
    }
    for (const x of fl.passos) {
      if (x.id === "grafo") e(fl.arq, 2, "passo grafo: id reservado (o compilador gera references/<fluxo>/grafo.md)");
      if (x.id === "entrada" && !x.de) e(fl.arq, 2, `passo entrada: id reservado ao passo compartilhado → {"id": "entrada", "de": "entrada", "papel": "${PAPEL.join("|")}", "branch": "fatia|nao"}`);
      if (x.de === "entrada") {
        if (!PAPEL.includes(x.papel)) e(fl.arq, 2, `passo ${x.id}: papel "${x.papel ?? ""}" (use ${PAPEL.join(", ")})`);
        if (!BRANCH.includes(x.branch)) e(fl.arq, 2, `passo ${x.id}: branch "${x.branch ?? ""}" (use ${BRANCH.join(" ou ")})`);
        if ("sprint" in x) e(fl.arq, 2, `passo ${x.id}: o campo sprint não existe (a sprint nunca é pré-condição)`);
      }
      if (x.de) {
        if (fs.existsSync(path.join(path.dirname(fl.arq), "passos", `${x.id}.md`))) e(fl.arq, 2, `passo ${x.id}: vem de fluxo/${x.de}.md; apague passos/${x.id}.md`);
        if (!fs.existsSync(x.arq)) { e(fl.arq, 2, `passo ${x.id}: de "${x.de}" sem fluxo/${x.de}.md`); continue; }
      }
      if (!x.dados) { e(x.arq, 1, `passo ${x.id} sem arquivo ou sem front-matter`); continue; }
      if (!x.dados.resumo) e(x.arq, 2, "passo sem resumo");
      // sem ## Saída, o compilador a gera do "saidas" e do próximo da lista
      for (const sec of ["## Entrada", "## Faça"]) if (!x.corpo.includes(sec)) e(x.arq, 1, `falta ${sec}`);
      // o Pare se é opcional: sem condição própria, a seção sai (o agente lê menos); se está, diz quando parar
      if (pareSeVazio(x.corpo)) e(x.arq, 1, "Pare se sem condição própria: apague a seção");
      for (const t of x.travas || []) if (!m.travas[t]) e(fl.arq, 2, `passo ${x.id}: trava ${t} fora do catálogo`);
      if ("subagente" in x && x.subagente !== true) e(fl.arq, 2, `passo ${x.id}: "subagente" só vale true (o passo roda num subagente de contexto novo)`);
      else if (x.subagente && d.dono === SUBAGENTE) e(fl.arq, 2, `passo ${x.id}: "subagente": true num fluxo de papel (o subagente nunca lança outro)`);
      for (const c of [].concat(x.chama || [])) {
        const r = resolverId(m, c);
        if (!r) e(fl.arq, 2, `passo ${x.id}: chama ${c} inexistente`);
        else if (!modoChamada(m, d.dono, r.fl)) e(fl.arq, 2, d.dono === SUBAGENTE && r.fl.d.dono === SUBAGENTE
          ? `passo ${x.id}: chama ${c}, outro fluxo de papel, de dentro de um fluxo de papel (o subagente nunca lança outro)`
          : `passo ${x.id}: chama ${c} (dono ${r.fl.d.dono}), mas ${d.dono} não tem a skill nem esse subagente → use passagem (→)`);
      }
      for (const [cond, dest] of Object.entries(x.saidas || {})) {
        const r = dest.startsWith("→ ") ? resolverId(m, dest.slice(2).trim()) : null;
        if (r?.passo && r.fl.d.dono !== d.dono && r.fl.d.dono !== SUBAGENTE)
          e(fl.arq, 2, `passo ${x.id}: saída "${cond}" passa ao passo ${dest.slice(2).trim()}, de outro agente (${r.fl.d.dono}) → use o fluxo (→ ${r.fl.skill}.${r.fl.fluxo})`);
        if (dest === "fim" || ids.includes(dest) || r) continue;
        e(fl.arq, 2, `passo ${x.id}: saída "${cond}" → "${dest}" (use id do fluxo, fim ou "→ skill.fluxo[.passo]" existente)`);
      }
    }
  }

  const arqTipos = path.join(m.fw, "fluxo", "tipos.json");
  let forma = true;
  for (const [sg, t] of Object.entries(m.tipos)) {
    const naoLista = ["cria", "desviavel", "depois", "embute"].filter((k) => t[k] != null && !Array.isArray(t[k]));
    for (const k of naoLista) e(arqTipos, 1, `tipo ${sg}: ${k} tem de ser lista`);
    if (naoLista.length) { forma = false; continue; }
    if (!/^[A-Z]{2,4}$/.test(sg) || !t.nome) e(arqTipos, 1, `tipo ${sg}: sigla de 2 a 4 maiúsculas e nome`);
    // sigla única: o JSON.parse junta chaves repetidas; a conferência é no texto
    else if ((ler(arqTipos).match(new RegExp(`"${sg}"\\s*:\\s*\\{`, "g")) || []).length > 1) e(arqTipos, 1, `tipo ${sg}: sigla repetida`);
    if (!["DOORS", null].includes(t.elm)) e(arqTipos, 1, `tipo ${sg}: elm "${t.elm ?? ""}" (use DOORS ou null)`);
    if (!t.cria?.length) e(arqTipos, 1, `tipo ${sg}: sem cria`);
    for (const c of t.desviavel || []) if (!t.cria?.includes(c)) e(arqTipos, 1, `tipo ${sg}: desviavel ${c} fora de cria`);
    // tipo pendente: declarado antes do template e do fluxo que o escrevem
    for (const c of t.pendente ? [] : t.cria || []) if (!resolverId(m, c)?.passo) e(arqTipos, 1, `tipo ${sg}: cria ${c} não é passo de fluxo`);
    if (t.template && !t.pendente && !padraoExiste(m, t.template)) e(arqTipos, 1, `tipo ${sg}: template ${t.template} inexistente`);
    for (const d of [...(t.depois || []), ...(t.embute || [])]) if (!m.tipos[d]) e(arqTipos, 1, `tipo ${sg}: ${d} fora do catálogo`);
    if (t.pendente && t.cria?.length && t.cria.every((c) => resolverId(m, c)?.passo) && (!t.template || padraoExiste(m, t.template)))
      e(arqTipos, 1, `tipo ${sg}: cria e template já existem; tire o "pendente"`);
  }
  if (forma && !ordemTipos(m.tipos)) e(arqTipos, 1, `ciclo no "depois" dos tipos`);

  const textos = [];
  for (const fl of Object.values(m.fluxos)) {
    textos.push({ arq: fl.arq, corpo: fl.corpo, pulo: fl.pulo, skill: fl.skill, fl });
    for (const x of fl.passos) textos.push({ arq: x.arq, corpo: x.corpo, pulo: x.pulo, skill: fl.skill, fl });
  }
  for (const [s, r] of Object.entries(m.regras)) textos.push({ arq: r.arq, corpo: r.corpo, pulo: r.pulo, skill: s });
  for (const [s, ps] of Object.entries(m.padroes)) for (const p of ps) textos.push({ arq: p.arq, corpo: p.corpo, pulo: p.pulo, skill: s });
  for (const s of skillsDe(m.fw)) {
    const dir = path.join(m.fw, "skills", s);
    for (const f of [path.join(dir, "SKILL.md"), ...mds(path.join(dir, "references")).map((n) => path.join(dir, "references", n))]) {
      if (!fs.existsSync(f)) continue;
      const t = ler(f);
      const fmYaml = t.match(FM);
      const corpo = fmYaml ? t.slice(fmYaml[0].length) : t;
      const pulo = fmYaml ? fmYaml[0].split("\n").length - 1 : 0;
      if (path.basename(f) === "SKILL.md") for (const x of errosDaDescricao(t)) e(f, x.linha, x.mensagem);
      if (path.basename(f) === "SKILL.md" && porSkill[s]) {
        const resto = corpo.split("\n").filter((l) => l.trim() && !l.startsWith("# "));
        if (resto.length) e(f, pulo + 1, `skill de fluxo com corpo além do H1 (${resto.length} linhas): vai para "quando" ou regras.md`);
      }
      textos.push({ arq: f, corpo, pulo, skill: s });
    }
  }

  for (const f of ["fluxo", "template", "skills"].flatMap((d) => mdsDaArvore(path.join(m.fw, d)))) {
    if (CRIAM_A_PASTA.has(rel(f).split(path.sep).join("/"))) continue;
    ler(f).split("\n").forEach((l, i) => { if (l.replaceAll(`${PLANEJAMENTO}/requisitos`, "").includes(PLANEJAMENTO)) e(f, i + 1, `caminho literal ${PLANEJAMENTO} → ${MARCADOR} (a pasta é a da equipe ativa)`); });
  }

  const passoRx = /\bpassos? ((?:`[a-z][a-z-]*`(?:, | e | ou )?)+)/g;
  const fluxoRx = /\bfluxos? ((?:`[a-z][a-z-]*`(?:, | e | ou )?)+)/g;
  const legado = [/`?\bsa-[a-z]+`?\*{0,2},? \(?(?:fluxo|passo)s? `/, /\b(?:fluxo|passo)s? `[a-z-]+`(?: \([^)]*\))? d[ao] \*{0,2}`?sa-[a-z]+/];
  for (const t of textos) {
    let cerca = false;
    t.corpo.split("\n").forEach((linha, i) => {
      const n = t.pulo + i + 1;
      if (linha.trimStart().startsWith("```")) { cerca = !cerca; return; }
      if (/~\/\.sabia\/(fluxo|template)\//.test(linha)) e(t.arq, n, "prefixo ~/.sabia/fluxo|template/ → ~/.sabia/framework/fluxo|template/");
      if (cerca) return;
      for (const [, q] of linha.matchAll(ID)) if (!/\.(md|json|sh|py)$/.test(q) && !resolverId(m, q)) e(t.arq, n, `id inexistente \`${q}\``);
      for (const [, s, nome] of linha.matchAll(/`((?:sa-[a-z]+|requisitos))\/([a-z0-9.-]+\.md)`/g))
        if (!m.padroes[s]?.some((p) => p.nome === nome)) e(t.arq, n, `template \`${s}/${nome}\` inexistente em template/`);
      const semId = linha.replace(ID, "ID");
      for (const rx of legado) if (rx.test(semId)) e(t.arq, n, `referência em prosa → use o id: …${semId.match(rx)[0]}…`);
      for (const [, grupo] of semId.matchAll(passoRx))
        for (const [, x] of grupo.matchAll(/`([a-z][a-z-]*)`/g)) {
          if (t.fl) { if (!t.fl.passos.some((p) => p.id === x)) e(t.arq, n, `passo \`${x}\` não é do fluxo ${t.skill}.${t.fl.fluxo} → use o id`); }
          else if (porSkill[t.skill]) { if (porSkill[t.skill].filter((f) => f.passos.some((p) => p.id === x)).length !== 1) e(t.arq, n, `passo \`${x}\` sem fluxo → use o id`); }
          else e(t.arq, n, `passo \`${x}\` fora de fluxo → use o id`);
        }
      for (const [, grupo] of semId.matchAll(fluxoRx))
        for (const [, x] of grupo.matchAll(/`([a-z][a-z-]*)`/g)) if (!m.fluxos[`${t.skill}.${x}`]) e(t.arq, n, `fluxo \`${x}\` não é da skill ${t.skill} → use o id`);
      for (const mi of semId.matchAll(/\bitens? \d+/g))
        if (/^[^.;]*?(\bd[ao] `?sa-|ID|\bd[ao] passo `)/.test(semId.slice(mi.index + mi[0].length, mi.index + mi[0].length + 70)))
          e(t.arq, n, `"${mi[0]}" de outro arquivo → use id ou âncora`);
      for (const f of ["em `fluxo/`", "abra-os pelo caminho", "abra pelo caminho", "ficam fora do projeto"]) if (linha.includes(f)) e(t.arq, n, `frase de localização "${f}"`);
      if (/`sa-[a-z]+\/[a-z-]+\/passos\/|`sa-[a-z]+\/regras\.md`/.test(linha)) e(t.arq, n, "caminho de fluxo/ em code-span → id do passo");
    });
  }
  return [...new Set(erros)];  // o passo compartilhado repete os mesmos erros em cada fluxo
}

// ---------------------------------------------------------------- reescrita

/** Caminho na fonte (absoluto) → caminho relativo à pasta skills/ da saída, ou null se não for do framework. */
export function mapear(fw, src) {
  const r = path.relative(fw, src).split(path.sep);
  if (r[0] === "skills" && r.length >= 2) return r.slice(1).join("/");
  if (r[0] === "template" && r.length === 3) return `${padraoDir(r[1])}/${r[2]}`;
  if (r[0] === "fluxo" && r.length === 3 && r[2] === "regras.md") return `${r[1]}/SKILL.md`;
  if (r[0] === "fluxo" && r.length === 4 && r[3] === `${r[2]}.md`) return `${r[1]}/SKILL.md`;
  if (r[0] === "fluxo" && r.length === 5 && r[3] === "passos") return `${r[1]}/references/${r[2]}/${r[4]}`;
  return null;
}

/** Reescreve links e caminhos do framework para o caminho das skills no alvo (`base`) e liga ids e templates. O arquivo do
 * framework que não vira skill (os schemas) é copiado para os assets/ da skill que o cita: a skill não depende da fonte. */
/** Os arquivos que a compilação gera e que a fonte já cita (não existem em disco). */
const gerado = (fw) => (f) => f === path.join(fw, "skills/sabia/references/tipos.md");

export function reescrever(texto, origem, ctx) {
  const { fw, base, m } = ctx;
  const destino = (alvo) => {
    const [cam, anc = ""] = alvo.split("#");
    let src;
    if (cam.startsWith(FW_FONTE)) {
      src = path.join(fw, cam.slice(FW_FONTE.length));
      const dono = mapear(fw, origem)?.split("/")[0];
      if (!mapear(fw, src) && ctx.anexos && dono && cam.startsWith(`${FW_FONTE}schemas/`) && fs.existsSync(src)) {
        ctx.anexos.add(`${dono}\0${src}`);
        return `${base}/${dono}/assets/${path.basename(src)}${anc ? "#" + anc : ""}`;
      }
    }
    else if (!cam) src = origem;
    // relativo ao arquivo da fonte (`pontos.md`, `../assets/x`): vira o caminho na skill, relativo à raiz dela no fim
    else if (cam.startsWith("../") || cam.startsWith("references/") || cam.endsWith("SKILL.md")) src = path.resolve(path.dirname(origem), cam);
    else if (!/^[a-z][a-z0-9+.-]*:|^[/~<{]/i.test(cam) && [fs.existsSync, gerado(fw)].some((ok) => ok(path.resolve(path.dirname(origem), cam)))) src = path.resolve(path.dirname(origem), cam);
    else return null;
    const r = mapear(fw, src);
    return r ? `${base}/${r}${anc ? "#" + anc : ""}` : null;
  };
  let cerca = false;
  return texto.split("\n").map((linha) => {
    if (linha.trimStart().startsWith("```")) { cerca = !cerca; return linha; }
    linha = linha.replace(LINK, (todo, alvo) => {
      if (/^(https?:|mailto:)/.test(alvo) || alvo.includes("<") || alvo.includes("…")) return todo;
      const d = destino(alvo);
      return d ? `](${d})` : todo;
    });
    linha = linha.replace(/~\/\.sabia\/framework\/[^\s)`'"]+/g, (cam) => destino(cam) || cam);
    if (cerca || !m) return linha;
    linha = linha.replace(/(\[)?`(sa-[a-z]+(?:\.[a-z][a-z-]*){1,2})`(\]\()?/g, (todo, abre, q, fecha) => {
      if (abre || fecha || /\.(md|json|sh|py)$/.test(q)) return todo;
      const r = resolverId(m, q);
      if (!r) return todo;
      const alvo = destinoId(base, r);
      return `[\`${q}\`](${alvo})`;
    });
    // todo code-span que é um template conhecido vira link, com ou sem "o template" antes
    return linha.replace(/(\[)?`([a-z-]+)\/([a-z0-9.-]+\.md)`(\]\()?/g, (todo, abre, s, n, fecha) =>
      !abre && !fecha && m.padroes[s]?.some((p) => p.nome === n) ? `[\`${s}/${n}\`](${base}/${padraoDir(s)}/${n})` : todo);
  }).join("\n");
}

/** Desce os títulos `n` níveis (fora das cercas de código). */
function rebaixar(texto, n) {
  let cerca = false;
  return texto.split("\n").map((l) => {
    if (l.trimStart().startsWith("```")) cerca = !cerca;
    return !cerca && /^#{1,5} /.test(l) ? "#".repeat(n) + l : l;
  }).join("\n");
}

/** Tira o H1 do corpo; devolve o título e o resto. */
function semH1(corpo) {
  const m = corpo.match(/^\s*# (.+)\n/);
  return m ? { titulo: m[1].trim(), resto: corpo.slice(m[0].length).replace(/^\n+/, "") } : { titulo: "", resto: corpo.replace(/^\n+/, "") };
}

/** Link de um id: o arquivo do passo, ou a seção do fluxo no SKILL.md. */
const destinoId = (base, r) => (r.passo ? `${base}/${r.fl.skill}/references/${r.fl.fluxo}/${r.passo.id}.md` : `${base}/${r.fl.skill}/SKILL.md#${slug(`Fluxo ${r.fl.fluxo}`)}`);

const cel = (t) => String(t).replace(/\|/g, "\\|").replace(/\n/g, " ");
const italico = (resumo) => (resumo ? `_${resumo}_\n\n` : "");

export const LEGENDA = "↓ segue · ↑ volta · ↺ repete · ⇄ chama · ⇒ passa a (o fluxo termina) · ↪ desvios do fluxo na entrada (diga a dona, ou a frase da linha ■, e pare) · ■ fim · 🔒 trava · ⇢ passo com desvio de toolkit (pelo para e arquivos, ou pelo tipo que o passo cria) · ↳ subagente (o passo roda numa cópia do agente, de contexto novo)";

/** O passo aceita desvio de toolkit: pelo para e arquivos ("desvio": true) ou pelo tipo do catálogo que ele cria. */
export const temDesvio = (x) => !!(x.desvio || x.tipos?.length);

/**
 * O grafo ASCII do fluxo `fl` (de carregar): uma caixa por passo de `passos` (o rota passa os resolvidos no projeto) e, à
 * direita, chama, travas e saídas. `notas(x)` acrescenta linhas no topo das anotações (origem, desvio ligado).
 */
export function grafoAscii(fl, passos = fl.passos, { notas = () => [] } = {}) {
  const ids = passos.map((x) => x.id), out = [];
  const rot = (x, i) => `${i + 1} ${x.id}${x.de === "entrada" && x.papel ? ` [${x.papel}]` : ""}${temDesvio(x) ? " ⇢" : ""}`;
  // 26 colunas cabem os ids do Sabiá; um id longo inserido pelo projeto alarga a caixa (par, por causa do ┬ central)
  const W = 2 * Math.ceil(Math.max(26, ...passos.map((x, i) => rot(x, i).length + 4)) / 2);
  const cond = (c) => (c.length > 60 ? c.slice(0, 57) + "…" : c);
  out.push(`${fl.skill}.${fl.fluxo}   dono ${fl.d.dono}   travas ${(fl.d.travas_gerais || []).join(", ") || "—"}`, "");
  passos.forEach((x, i) => {
    const lado = [...notas(x)];
    // os desvios do fluxo numa linha só: a entrada diz a dona e para, não é passagem de trabalho (⇒)
    const viz = x.de === "entrada" ? (fl.desvios || []).filter((v) => v.destino).map((v) => [...v.destino.matchAll(ID)][0]?.[1] || `■ ${cond(v.estado.replace(/`/g, ""))}`) : [];
    if (viz.length) lado.push(`↪ desvios do fluxo (diga e pare): ${[...new Set(viz)].join(" · ")}`);
    if (x.tipos?.length) lado.push(`⇢ por tipo: ${x.tipos.join(", ")}`);
    if (x.subagente) lado.push("↳ subagente (contexto novo)");
    if (x.chama) lado.push(`⇄ chama ${[].concat(x.chama).join(", ")}`);
    if (x.travas?.length) lado.push(`🔒 ${x.travas.join(", ")}`);
    for (const [c, dest] of Object.entries(x.saidas || {})) {
      const j = ids.indexOf(dest);
      const seta = dest.startsWith("→ ") ? `⇒ passa a ${dest.slice(2).trim()}` : dest === "fim" ? "■ fim" : dest === x.id ? `↺ ${dest}` : j >= 0 && j < i ? `↑ volta a ${dest}` : `↓ ${dest}`;
      lado.push(`${seta}  (${cond(c)})`);
    }
    const ultimo = i === passos.length - 1;
    out.push(`  ┌${"─".repeat(W - 2)}┐`);
    out.push(`  │ ${rot(x, i).padEnd(W - 4)} │${lado[0] ? `──▶ ${lado[0]}` : ""}`);
    out.push((ultimo ? `  └${"─".repeat(W - 2)}┘` : `  └${"─".repeat(W / 2 - 2)}┬${"─".repeat(W / 2 - 1)}┘`) + (lado[1] ? `    ${lado[1]}` : ""));
    for (const l of lado.slice(2)) out.push(`${" ".repeat(W + 6)}${l}`);
    if (!ultimo) out.push(`  ${" ".repeat(W / 2 - 1)}▼`);
  });
  return out.join("\n");
}

/** O passo sem `## Saída` ganha a seção gerada do "saidas" da definição e do próximo da lista (o mesmo da tabela). */
export function comSaida(corpo, x, prox, m, base) {
  if (/^## Saída$/m.test(corpo)) return corpo;
  const linha = ([cond, dest]) => {
    if (dest === "fim") return `- ${cond} → fim.`;
    if (!dest.startsWith("→ ")) return `- ${cond} → passo \`${dest}\`.`;
    const q = dest.slice(2).trim();
    return `- ${cond} → passa a [\`${q}\`](${destinoId(base, resolverId(m, q))}).`;
  };
  const conds = Object.entries(x.saidas || {}).map(linha);
  const resto = prox ? `passo \`${prox.id}\`` : "fim";
  const out = conds.length ? [...conds, `- Senão → ${resto}.`] : [`→ ${resto}.`];
  const sec = `## Saída\n\n${out.join("\n")}\n`;
  const pare = corpo.search(/^## Pare se$/m);
  return pare >= 0 ? `${corpo.slice(0, pare)}${sec}\n${corpo.slice(pare)}` : `${corpo.trimEnd()}\n\n${sec}`;
}

const grafoMd = (fl) => [`# Grafo de ${fl.skill}.${fl.fluxo}`, "", "```", grafoAscii(fl), "```", "", LEGENDA, ""].join("\n");

const NO_PROJETO = `## No projeto

Antes de ler um passo (\`…/skills/<skill>/references/<fluxo>/<passo>.md\`, de qualquer skill), tente abrir direto
\`.sabia/fluxo/<skill>/<fluxo>/passos/<passo>.md\` na raiz do projeto: se existir, vale ele. O mesmo para um template:
\`.sabia/template/<skill>/<nome>.md\` e, no de um tipo de artefato, \`.sabia/template/requisitos/template-<tipo>.md\` (no lugar do
Sabiá ou do toolkit). Abra pelo caminho: a busca não vê pastas ocultas. Com agente do Sabiá, o prompt lista também os
passos inseridos e removidos e os desvios de toolkit (⇢), com a skill de cada um; sem agente, os desvios estão no
\`.sabia/sabia.md\`, em **Desvios de toolkit** (por passo) e **Tipos com skill de toolkit** (por tipo: a skill, o fluxo, o
template e os critérios de revisão que ele acrescenta), lidos pelo caminho.
`;

/** O SKILL.md compilado de uma skill de fluxo. */
function skillMd(m, s, fmYaml, h1, ctx) {
  const { base } = ctx;
  const fls = fluxosDa(m, s);
  const out = [fmYaml.trimEnd(), "", h1, ""];
  if (m.regras[s]) out.push("## Regras", "", rebaixar(reescrever(semH1(m.regras[s].corpo).resto, m.regras[s].arq, ctx), 1).trimEnd(), "");
  out.push("## Como seguir um fluxo", "", "Ao começar um passo, leia o arquivo dele (não os dos outros passos) e o que ele mandar ler. Nenhuma Saída casou (ou o",
    "passo não tem Saídas) → o próximo da lista; depois do último, o fluxo termina.");
  if (fls.some((fl) => fl.d.dono !== SUBAGENTE)) out.push("Sem o agente do fluxo, sugira à pessoa usá-lo; seguindo aqui, os passos inseridos e removidos pelo projeto não entram.");
  out.push("");
  if (fls.length > 1) {
    out.push("## Fluxos", "", "| Fluxo | Quando |", "|---|---|");
    for (const fl of fls) out.push(`| [${fl.fluxo}](#${slug(`Fluxo ${fl.fluxo}`)}) | ${cel([].concat(fl.d.quando || []).join("; "))} |`);
    out.push("");
  }
  const usadas = new Set();
  for (const fl of fls) {
    const { titulo, resto } = semH1(fl.corpo);
    out.push(`## Fluxo ${fl.fluxo}`, "");
    if (titulo) out.push(`**${titulo}**`, "");
    if (fl.d.dono === SUBAGENTE) out.push("Agente: (subagente). Roda num subagente de contexto novo, a cópia do agente de quem chama, com esta skill:",
      "só a sessão principal o lança, e ele roda só este fluxo, não lança outro e devolve o resultado a quem o lançou. Sem a",
      "ferramenta de subagente, vale o Pare se do passo que chama.", "");
    else out.push(`Agente: \`${fl.d.dono}\`.`, "");
    if (resto.trim()) out.push(rebaixar(reescrever(resto, fl.arq, ctx), 1).trimEnd(), "");
    out.push("| # | Passo | Arquivo | Chama | Travas | Saídas |", "|---|---|---|---|---|---|");
    (fl.d.travas_gerais || []).forEach((t) => usadas.add(t));
    fl.passos.forEach((x, i) => {
      (x.travas || []).forEach((t) => usadas.add(t));
      const arq = `${base}/${s}/references/${fl.fluxo}/${x.id}.md`;
      const chama = [].concat(x.chama || []).map((c) => {
        const r = resolverId(m, c);
        const modo = modoChamada(m, fl.d.dono, r.fl);
        const alvo = destinoId(base, r);
        return `[\`${c}\`](${alvo}) (${modo === "subagente" ? (r.fl.d.dono === SUBAGENTE ? "subagente" : `${r.fl.d.dono}, subagente`) : "em linha"})`;
      }).join("<br>") || "—";
      const saidas = Object.entries(x.saidas || {}).map(([cond, dest]) => {
        if (dest === "fim") return `${cond} → fim`;
        if (!dest.startsWith("→ ")) return `${cond} → \`${dest}\``;
        const q = dest.slice(2).trim();
        const r = resolverId(m, q);
        const alvo = destinoId(base, r);
        return `${cond} → passa a [\`${q}\`](${alvo})`;
      }).join("<br>") || "—";
      out.push(`| ${i + 1} | \`${x.id}\`${temDesvio(x) ? ` ⇢${x.tipos?.length ? ` (${x.tipos.join(", ")})` : ""}` : ""}${x.subagente ? " ↳ subagente" : ""} | [${x.id}.md](${arq}) | ${cel(chama)} | ${cel((x.travas || []).join(", ") || "—")} | ${cel(saidas)} |`);
    });
    out.push("", `Grafo: [grafo.md](${base}/${s}/references/${fl.fluxo}/grafo.md)`);
    out.push("", `Travas do fluxo: ${(fl.d.travas_gerais || []).map((t) => `\`${t}\``).join(", ") || "—"}.`, "");
  }
  const ordem = Object.keys(m.travas).filter((t) => usadas.has(t));
  const comArquivo = fs.existsSync(path.join(m.fw, "skills", "sabia"));
  const linhaTrava = (t) => (comArquivo ? `- [**${t}**](${base}/sabia/references/travas.md#${slug(t)}) — ${m.travas[t].curto ?? m.travas[t].texto}` : `- **${t}** — ${m.travas[t].texto}`);
  if (ordem.length) out.push("## Travas", "", `Valem sobre o corpo de qualquer passo.${comArquivo ? ` Antes de push, rebase, merge, escrita no ELM ou num requisito, e na dúvida, leia a regra inteira da trava em [travas.md](${base}/sabia/references/travas.md).` : ""}`, "",
    ...ordem.map(linhaTrava), "");
  const padroes = [...(m.padroes[s] || []).map((p) => [s, p]), ...(s === "sabia" ? (m.padroes[PASTA_REQUISITOS] || []).map((p) => [PASTA_REQUISITOS, p]) : [])];
  const refs = mds(path.join(m.fw, "skills", s, "references"));
  if (padroes.length || refs.length) {
    out.push("## Arquivos", "");
    for (const [ps, p] of padroes) out.push(`- template [\`${ps}/${p.nome}\`](${base}/${padraoDir(ps)}/${p.nome})${p.dados?.resumo ? ` — ${p.dados.resumo}` : ""}`);
    for (const r of refs) out.push(`- [\`references/${r}\`](${base}/${s}/references/${r})`);
    out.push("");
  }
  out.push(NO_PROJETO);
  return out.join("\n");
}

/** references/tipos.md da skill sabia: o catálogo de fluxo/tipos.json em tabela, com a ordem de publicação. */
function tiposMd(m, ctx) {
  const { base } = ctx;
  const ord = ordemTipos(m.tipos), sim = (b) => (b ? "sim" : "não"), lista = (xs) => (xs?.length ? xs.join(", ") : "—");
  const padrao = (t) => !t.template ? "— (corpo no passo que cria)" : t.pendente ? `\`${t.template}\`` : `[\`${t.template}\`](${base}/${padraoDir(t.template.split("/")[0])}/${t.template.split("/")[1]})`;
  const out = ["# Tipos de artefato", "",
    "Catálogo fechado: todo artefato da especificação e do ELM é de um destes tipos, e um toolkit não cria tipo. A coluna",
    "Desviável diz os passos de Cria que são o ponto de desvio (⇢): neles, o toolkit que traz uma skill com o fluxo e o",
    "template do tipo (`tipos` no `toolkit.json`) escreve esse artefato; nos outros passos de Cria, o tipo é sempre do Sabiá. O corpo é o do",
    "template do tipo. Tipo **pendente** está declarado, mas ainda não tem template nem fluxo: não é criado nem publicado.",
    "O requisito é um arquivo: o oficial em `" + PLANEJAMENTO + "/requisitos/<funcionalidade>/`, e a cópia de quem o muda em `requisitos/`, na pasta do épico ou da fatia. `<id>`: o número",
    "do ELM no que veio de lá (`REG-2101`); no que nasceu aqui, a funcionalidade e a sequência (`HF-emprestimo-04`), que não muda mais. `<slug>`: o",
    "título em kebab-case, sem acento, até 5 palavras.", "",
    "| Sigla | Nome | Arquivo | Cria | Template | ELM | Requisito | Desviável | Publica depois de | Embute |",
    "|---|---|---|---|---|---|---|---|---|---|"];
  for (const sg of Object.keys(m.tipos)) {
    const t = m.tipos[sg];
    out.push(`| \`${sg}\`${t.pendente ? " (pendente)" : ""} | ${cel(t.nome)} | \`${cel(t.arquivo || "—")}\` | ${t.cria.map((c) => `\`${c}\``).join("<br>")} | ${padrao(t)} | ${t.elm || "—"} | ${sim(t.requisito)} | ${t.desviavel?.length ? t.desviavel.map((c) => `\`${c}\``).join("<br>") : "não"} | ${lista(t.depois)} | ${lista(t.embute)} |`);
  }
  const pub = ord.filter((sg) => m.tipos[sg].requisito && !m.tipos[sg].pendente);
  out.push("", `**Ordem de publicação dos requisitos** (coluna Requisito, de baixo para cima, para cada um nascer com os ids que cita): ${pub.map((sg) => `\`${sg}\``).join(" → ")}.`,
    "Os tipos de Embute entram em embed (`embutir`) no texto de quem os cita; os demais links ficam hyperlink.", "");
  return reescrever(out.join("\n"), path.join(m.fw, "skills/sabia/references/tipos.md"), ctx);
}

/** references/travas.md da skill sabia: o texto completo de cada trava do catálogo, uma seção por trava (a âncora é o id). */
function travasMd(m) {
  const out = ["# Travas", "", "_O catálogo fechado das travas: valem sobre o corpo de qualquer passo do fluxo que as cita. O SKILL.md mostra a linha curta; aqui, a regra inteira._", ""];
  for (const [t, v] of Object.entries(m.travas)) out.push(`## ${t}`, "", `${v.texto[0].toUpperCase()}${v.texto.slice(1)}${/[.!?]$/.test(v.texto) ? "" : "."}`, "");
  return out.join("\n");
}

const comVersao = (fmYaml, versao) => (versao ? fmYaml.replace(/^(\s+version:\s*)"[^"]*"/m, `$1"${versao}"`) : fmYaml);

function copiarArvore(origem, destino, transformar) {
  fs.mkdirSync(destino, { recursive: true });
  for (const n of fs.readdirSync(origem)) {
    if (n === "__pycache__" || n === ".DS_Store" || /^test_.*\.py$/.test(n)) continue;  // o teste do script fica na fonte
    const o = path.join(origem, n), d = path.join(destino, n);
    if (fs.statSync(o).isDirectory()) copiarArvore(o, d, transformar);
    else if (n.endsWith(".md")) fs.writeFileSync(d, transformar(ler(o), o));
    else fs.copyFileSync(o, d);
  }
}

/** Põe a LINHA_MARCADOR em todo arquivo compilado que cita o marcador: depois do resumo em itálico ou, sem ele, do H1. Os
 *  assets/ ficam de fora: são modelos que vão para o projeto. */
function explicarMarcador(staging) {
  const raiz = path.join(staging, "skills");
  for (const f of mdsDaArvore(raiz)) {
    if (path.relative(raiz, f).split(path.sep)[1] === "assets") continue;
    const t = ler(f);
    if (!t.includes(MARCADOR)) continue;
    const topo = t.match(/^_[^\n]*_\n\n/) ?? t.match(/^(?:---\n[\s\S]*?\n---\n)?\s*# [^\n]*\n+/);
    const n = topo?.[0].length ?? 0;
    fs.writeFileSync(f, `${t.slice(0, n)}${LINHA_MARCADOR}\n\n${t.slice(n)}`);
  }
}

/** Confere a saída: todo link para `base` resolve num arquivo do staging (e a âncora existe); nada do layout da fonte sobra. */
function conferirSaida(staging, base) {
  const erros = [];
  const raiz = path.join(staging, "skills");
  const cache = {};
  const andar = (dir) => fs.readdirSync(dir).flatMap((n) => (fs.statSync(path.join(dir, n)).isDirectory() ? andar(path.join(dir, n)) : n.endsWith(".md") ? [path.join(dir, n)] : []));
  for (const f of andar(raiz)) {
    const t = ler(f);
    const rel = path.relative(staging, f);
    t.split("\n").forEach((l, i) => {
      if (/~\/\.sabia\/(framework\/(skills|fluxo|template)|fluxo|template)\//.test(l)) erros.push(`${rel}:${i + 1}: caminho da fonte na saída`);
      for (const [, alvo] of l.matchAll(LINK)) {
        if (!alvo.startsWith(base + "/")) continue;
        const [cam, anc] = alvo.slice(base.length + 1).split("#");
        const arq = path.join(raiz, cam);
        if (!fs.existsSync(arq)) { erros.push(`${rel}:${i + 1}: link para ${cam} inexistente`); continue; }
        if (anc && !(cache[arq] ||= ancoras(ler(arq))).has(anc)) erros.push(`${rel}:${i + 1}: âncora #${anc} não existe em ${cam}`);
      }
    });
  }
  return erros;
}

/** Uma skill compilada em `out`: a árvore com os links reescritos e, se tem fluxo, o SKILL.md, os passos e o grafo. */
function escreverSkill(m, s, out, ctx, versao = null) {
  const { fw, base } = ctx, dir = path.join(fw, "skills", s);
  copiarArvore(dir, out, (t, o) => reescrever(t, o, ctx));
  const fonte = ler(path.join(dir, "SKILL.md"));
  const fmYaml = (fonte.match(FM) || [""])[0];
  if (fluxosDa(m, s).length) {
    const h1 = (fonte.slice(fmYaml.length).match(/^# .+$/m) || [`# ${s}`])[0];
    fs.writeFileSync(path.join(out, "SKILL.md"), skillMd(m, s, comVersao(fmYaml, versao), h1, ctx));
    for (const fl of fluxosDa(m, s)) {
      fs.mkdirSync(path.join(out, "references", fl.fluxo), { recursive: true });
      fs.writeFileSync(path.join(out, "references", fl.fluxo, "grafo.md"), grafoMd(fl));
      const linhaEntrada = (x) => (x.de === "entrada" ? `Papel deste fluxo: \`${x.papel}\`. Branch deste fluxo: \`${x.branch}\`. Desvios do fluxo: a seção Entrada: desvios do fluxo do [Fluxo ${fl.fluxo}](${base}/${s}/SKILL.md#${slug(`Fluxo ${fl.fluxo}`)}).\n\n` : "");
      for (const [i, x] of fl.passos.entries())
        fs.writeFileSync(path.join(out, "references", fl.fluxo, `${x.id}.md`), italico(x.dados.resumo) + linhaEntrada(x) + comSaida(reescrever(x.corpo, x.arq, ctx).replace(/^\n+/, ""), x, fl.passos[i + 1], m, base));
    }
  } else if (fmYaml) {
    fs.writeFileSync(path.join(out, "SKILL.md"), comVersao(fmYaml, versao) + reescrever(fonte.slice(fmYaml.length), path.join(dir, "SKILL.md"), ctx));
  }
  for (const [sub, ps] of [["", m.padroes[s] || []], ...(s === "sabia" ? [[PASTA_REQUISITOS, m.padroes[PASTA_REQUISITOS] || []]] : [])])
    for (const p of ps) {
      fs.mkdirSync(path.join(out, "references", "template", sub), { recursive: true });
      fs.writeFileSync(path.join(out, "references", "template", sub, p.nome), italico(p.dados?.resumo) + reescrever(p.corpo, p.arq, ctx).replace(/^\n+/, ""));
    }
}

/**
 * O texto que o agente lê, por fluxo, contado na saída compilada: o SKILL.md da skill dona, os passos do fluxo e, na
 * trilha, os mesmos dos fluxos chamados (`chama`), cada um uma vez. Também o "Pare se" que não diz nada na fonte. É a
 * régua da simplificação: só informa, nunca falha.
 */
export function medir(fw) {
  const m = carregar(fw), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-medir-")), base = ".agents/skills";
  try {
    compilar(fw, tmp, { base });
    const palavras = (f) => (fs.existsSync(f) ? (ler(f).match(/\S+/g) || []).length : 0);
    const skill = {}, proprio = {};
    for (const [id, fl] of Object.entries(m.fluxos)) {
      skill[fl.skill] ??= palavras(path.join(tmp, "skills", fl.skill, "SKILL.md"));
      proprio[id] = fl.passos.reduce((n, x) => n + palavras(path.join(tmp, "skills", fl.skill, "references", fl.fluxo, `${x.id}.md`)), 0);
    }
    const chamados = (id, vistos = new Set()) => {
      if (vistos.has(id) || !m.fluxos[id]) return vistos;
      vistos.add(id);
      for (const x of m.fluxos[id].passos) for (const c of [].concat(x.chama || [])) { const r = resolverId(m, c); if (r?.fl) chamados(`${r.fl.skill}.${r.fl.fluxo}`, vistos); }
      return vistos;
    };
    return Object.entries(m.fluxos).map(([id, fl]) => {
      const trilha = [...chamados(id)];
      return { fluxo: id, passos: fl.passos.length, palavras: skill[fl.skill] + proprio[id],
        trilha: trilha.length, palavras_trilha: [...new Set(trilha.map((t) => m.fluxos[t].skill))].reduce((n, s) => n + skill[s], 0) + trilha.reduce((n, t) => n + proprio[t], 0),
        pare_se_vazio: fl.passos.filter((x) => !x.de && pareSeVazio(x.corpo)).length };
    }).sort((a, b) => b.palavras_trilha - a.palavras_trilha);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

/** O "Pare se" que não diz nada: ausente não conta; vazio, "Nunca", "Sem condição própria" e afins, sim. */
export function pareSeVazio(corpo) {
  const sec = corpo.match(/^## Pare se\n([\s\S]*?)(?=^## |(?![\s\S]))/m);
  if (!sec) return false;
  const t = sec[1].replace(/^[-*]\s*/gm, "").trim().replace(/\s+/g, " ");
  return !t || /^(—|-|nada|nunca|sem condição própria|nenhuma condição própria|nenhum caso próprio( deste passo)?)\.?$/i.test(t) ||
    /^(nunca|sem condição própria|nenhuma condição própria|nenhum caso próprio)[:.,]/i.test(t) && !/\n/.test(sec[1].trim());
}

/**
 * Compila o framework `fw` no `staging` (recriado do zero): staging/skills/<s>/… e, com `raiz`, plugin.json, mcp.json,
 * README.md e LICENSE. `base` é onde as skills ficam, como o agente o lê: no projeto, `.agents/skills` (relativo à raiz).
 */
export function compilar(fw, staging, { base, raiz = false, versao = null, relativo = false } = {}) {
  const m = carregar(fw);
  const erros = validar(m);
  if (erros.length) throw new Error(`a fonte do Sabiá tem ${erros.length} erro(s):\n${erros.slice(0, 40).join("\n")}`);
  fs.rmSync(staging, { recursive: true, force: true });
  const ctx = { fw, base, m, anexos: new Set() };
  for (const s of skillsDe(fw)) escreverSkill(m, s, path.join(staging, "skills", s), ctx, versao);
  for (const a of ctx.anexos) {
    const [dono, src] = a.split("\0");
    fs.mkdirSync(path.join(staging, "skills", dono, "assets"), { recursive: true });
    fs.copyFileSync(src, path.join(staging, "skills", dono, "assets", path.basename(src)));
  }
  if (Object.keys(m.tipos).length && fs.existsSync(path.join(staging, "skills/sabia"))) {
    fs.mkdirSync(path.join(staging, "skills/sabia/references"), { recursive: true });
    fs.writeFileSync(path.join(staging, "skills/sabia/references/tipos.md"), tiposMd(m, ctx));
  }
  if (Object.keys(m.travas).length && fs.existsSync(path.join(staging, "skills/sabia"))) {
    fs.mkdirSync(path.join(staging, "skills/sabia/references"), { recursive: true });
    fs.writeFileSync(path.join(staging, "skills/sabia/references/travas.md"), travasMd(m));
  }
  if (raiz) for (const f of ["plugin.json", "mcp.json", "README.md", "LICENSE"]) if (fs.existsSync(path.join(fw, f))) fs.copyFileSync(path.join(fw, f), path.join(staging, f));
  const ruins = conferirSaida(staging, base);
  if (ruins.length) throw new Error(`a skill compilada tem ${ruins.length} erro(s):\n${ruins.slice(0, 40).join("\n")}`);
  explicarMarcador(staging);
  if (relativo) relativizar(staging, base);
  return staging;
}

/**
 * O texto de um arquivo que muda de pasta (a cópia de um passo ou template em .sabia/fluxo/ e .sabia/template/): cada link
 * relativo continua apontando para o mesmo arquivo, agora a partir de `para`. Fica como está o link externo, a âncora
 * (#…), o caminho absoluto ou com ~, o exemplo com <…> e o que está em código (`…` e ```…```).
 */
export function realocarLinks(texto, de, para) {
  const mover = (trecho) => trecho.replace(/\]\(([^)\s#]+)(#[^)\s]*)?\)/g, (todo, alvo, anc = "") => {
    if (/^[a-z][a-z0-9+.-]*:|^[/~]|[<>]/i.test(alvo)) return todo;
    const novo = path.relative(para, path.resolve(de, alvo)).split(path.sep).join("/") || ".";
    return `](${novo}${anc})`;
  });
  // os trechos de código (cercas e crases) ficam intactos: são exemplos, não links do arquivo
  return texto.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((t, i) => (i % 2 ? t : mover(t))).join("");
}

/** A frase no topo do arquivo de references/ com link: o agente lê o link a partir dele, não da raiz da skill. */
export const AVISO_LINKS = "_Os links deste arquivo são relativos à pasta dele (como em Markdown), não à raiz da skill._";

/**
 * Os links (`](…)`) ficam relativos ao arquivo que os tem, como em Markdown: no SKILL.md, `references/…` e `../<skill>/…`
 * (o mesmo que relativo à raiz da skill, do padrão Agent Skills); num arquivo de references/, `../pontos.md`,
 * `../../../sa-x/SKILL.md`, com o AVISO_LINKS no topo. Caminho fora de link (o citado em código ou texto) fica relativo
 * à raiz da skill. Roda depois da conferência, que valida os links pela `base`.
 */
export function relativizar(staging, base) {
  const raizSkills = path.join(staging, "skills"), nomes = new Set(fs.readdirSync(raizSkills));
  const esc = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const reLink = new RegExp(`\\]\\(${esc}/([^/)\`#\\s]+)/([^)#\\s]*)`, "g");
  const reTexto = new RegExp(`(\`|\\s)${esc}/([^/)\`#\\s]+)/`, "g");
  for (const s of nomes) {
    const pilha = [path.join(raizSkills, s)];
    while (pilha.length) {
      const d = pilha.pop();
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const f = path.join(d, e.name);
        if (e.isDirectory()) { pilha.push(f); continue; }
        if (!f.endsWith(".md")) continue;
        const antes = fs.readFileSync(f, "utf8");
        let links = 0;
        let depois = antes.replace(reLink, (todo, dono, resto) => {
          if (!nomes.has(dono)) return todo;
          links++;
          const alvo = path.join(raizSkills, dono, resto);
          return `](${path.relative(path.dirname(f), alvo).split(path.sep).join("/") || "."}`;
        });
        depois = depois.replace(reTexto, (todo, pre, dono) => (nomes.has(dono) ? `${pre}${dono === s ? "" : `../${dono}/`}` : todo));
        if (links && path.dirname(f) !== path.join(raizSkills, s)) {
          // depois do resumo em itálico (a primeira linha do passo), se houver
          const m = depois.match(/^_[^\n]*_\n\n/);
          depois = m ? m[0] + AVISO_LINKS + "\n\n" + depois.slice(m[0].length) : AVISO_LINKS + "\n\n" + depois;
        }
        if (depois !== antes) fs.writeFileSync(f, depois);
      }
    }
  }
}
