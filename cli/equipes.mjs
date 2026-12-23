// As equipes do projeto (a chave `equipes` do .sabia/config/agentes.json), a sigla de cada uma e o formato do id do
// item: `<sigla>-<série>-<n>`, em minúsculas (cor-ft-031). É o único lugar que conhece o formato do id e a pasta de planejamento de
// cada equipe; quem lê ou grava planejamento pergunta aqui. O projeto do Sabiá 2 (sem `equipes`) é recusado: o
// `sabia atualizar` cadastra a equipe (migracao.mjs).
import fs from "node:fs";
import path from "node:path";
import { SEM_PERFIL, lerPerfil } from "./perfil.mjs";

export const PLANEJAMENTO = ".sabia/planejamento";
export const AGENTES_JSON = ".sabia/config/agentes.json";
/** As séries de id e de artefato do Sabiá, e a pasta dos requisitos: nenhuma sigla de equipe pode ser uma delas. */
export const RESERVADAS = ["EP", "FT", "AT", "IM", "BD", "IN", "OP", "EX", "ATA", "CT", "ADR", "GL", "HF", "UC", "REG", "MSG", "EL",
  "RF", "RNF", "ET", "DEV", "ESP", "ATD", "REV", "REQUISITOS"];
/** A sigla da equipe: de 3 a 10 letras e números, sempre em minúsculas. */
const SIGLA = /^[a-z0-9]{3,10}$/;
const FONTE_ID = "(?:([A-Za-z0-9]{3,10})-)?([A-Za-z]{2,3})-(\\d{1,5})";
/** O id do item, com a sigla ou (no projeto que ainda não migrou) sem ela. O id do Sabiá 3 é todo em minúsculas
 *  (`pab-ft-031`); a leitura aceita as maiúsculas do Sabiá 2 (`FT-031`). */
export const ID_ITEM = new RegExp(`^${FONTE_ID}$`);
/** O id sem âncoras nem grupos, para compor outro padrão (o cliente do painel o recebe na página). */
export const ID_FONTE = "(?:[A-Za-z0-9]{3,10}-)?[A-Za-z]{2,3}-\\d{1,5}";
/** O mesmo id dentro de um texto (sem grupos: serve ao replace, ao split e ao match). */
export const ID_NO_TEXTO = new RegExp(`\\b${ID_FONTE}\\b`);

const ehObjeto = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const texto = (x) => typeof x === "string" && x.trim() !== "";
const lista = (xs) => xs.join(", ");
const semBarra = (p) => path.posix.normalize(String(p).replace(/\\/g, "/")).replace(/\/+$/, "");
const dentro = (a, b) => a === b || a.startsWith(b + "/") || b.startsWith(a + "/");

const ID_NO_NOME = new RegExp(`^(${ID_FONTE})-`, "i");
/** O id no começo do nome da ficha, do registro ou da pasta do épico (`cor-ft-031-<slug>.md`, `FT-031-x`), em
 *  minúsculas; nulo fora do padrão. */
export const idDoNome = (nome) => String(nome ?? "").match(ID_NO_NOME)?.[1]?.toLowerCase() ?? null;

const min = (x) => String(x ?? "").toLowerCase();
/** Dois ids são o mesmo sem contar maiúscula (o Sabiá 3 grava em minúsculas; o Sabiá 2 gravou em maiúsculas). */
export const mesmoId = (a, b) => a != null && b != null && min(a) === min(b);
/** O nome (ficha, registro, pasta da spec, protótipo, worktree) é do id: começa por `<id>-`, sem contar maiúscula.
 *  `cor-ft-031` não acha `pag-ft-031-x` nem `ft-031-x`, e `FT-031` não acha `cor-ft-031-x`. */
export const nomeDoId = (nome, id) => min(nome).startsWith(min(id) + "-");
/** A pasta arquivada do OpenSpec (`<AAAA-MM-DD>-<id>-<slug>`) é do id. */
export const arquivadaDoId = (nome, id) => { const m = min(nome).match(/^\d{4}-\d{2}-\d{2}-(.+)$/); return Boolean(m) && nomeDoId(m[1], id); };
/** A branch (a do MR) é a do id: o último trecho é `<id>` ou `<id>-<slug>`, com ou sem prefixo
 *  (`feature/cor-ft-031-exportar`), nunca a de outra sigla nem a de outro número. */
export const branchDoId = (branch, id) => { const s = min(branch).split("/").at(-1), i = min(id); return Boolean(i) && (s === i || s.startsWith(i + "-")); };
/** O nome da ata: `<sigla>-ata-<nn>-<AAAA-MM-DD>-<assunto>.md` (sem a sigla no projeto do Sabiá 2) → [nome, id, data, assunto]. */
export const ATA_NO_NOME = /^((?:[A-Z0-9]{3,10}-)?ATA-\d+)-(\d{4}-\d{2}-\d{2})-(.+)\.md$/i;

/** A sigla com que o id novo nasce, do agentes.json já lido: a da única equipe (nula no Sabiá 2, sem `equipes`, e com
 *  várias equipes, até o CLI ler a equipe ativa). → { sigla, ids_com_sigla }. */
export function siglaDoCfg(cfg) {
  const eqs = ehObjeto(cfg) && Array.isArray(cfg.equipes) ? cfg.equipes : null;
  return { sigla: eqs?.length === 1 && SIGLA.test(eqs[0]?.sigla ?? "") ? eqs[0].sigla.toLowerCase() : null, ids_com_sigla: cfg?.ids_com_sigla === true };
}
/** O mesmo, lendo o agentes.json da raiz (sem ele, ou ilegível, sem sigla). */
export function siglaDe(raiz) {
  try { return siglaDoCfg(JSON.parse(fs.readFileSync(path.join(raiz, AGENTES_JSON), "utf8").replace(/^\uFEFF/, ""))); } catch { return { sigla: null, ids_com_sigla: false }; }
}

/** O próximo id da série entre os `ids` (contando os cancelados): `<sigla>-<série>-<n>`, em minúsculas (`pab-ft-032`). Com `ids_com_sigla` false (o
 *  projeto que ainda migra), a numeração continua a dos ids antigos sem sigla (`FT-031` → `pab-ft-032`); com true, conta
 *  só os da sigla. Sem sigla (Sabiá 2), o id sem sigla, como antes. O épico tem 2 dígitos; o resto, 3. */
export function proximoId(ids, serie, { sigla = null, ids_com_sigla = false } = {}) {
  serie = min(serie); sigla = sigla ? min(sigla) : null;
  const conta = (p) => p?.serie === serie && (sigla ? p.sigla === sigla || (!ids_com_sigla && !p.sigla) : !p.sigla);
  const n = Math.max(0, ...ids.map(partesDoId).filter(conta).map((p) => p.numero)) + 1;
  return `${sigla ? sigla + "-" : ""}${serie}-${String(n).padStart(serie === "ep" ? 2 : 3, "0")}`;
}

/** As partes do id: → { sigla (nula no id antigo), serie, numero } ou nulo fora do formato. */
export function partesDoId(id) {
  const m = String(id ?? "").match(ID_ITEM);
  return m ? { sigla: m[1]?.toLowerCase() ?? null, serie: m[2].toLowerCase(), numero: Number(m[3]) } : null;
}

/** O que o projeto usa do ELM: os itens de trabalho e os requisitos são duas escolhas. O projeto configurado antes delas
 *  (sem as chaves) tem as duas. → { pa, bundle, itens, requisitos }, ou nulo sem ELM. */
export function elmDe(cfg) {
  const e = cfg?.elm; if (e === null || typeof e !== "object" || Array.isArray(e)) return null;
  return { pa: e.pa ?? null, bundle: e.bundle ?? null, itens: e.itens !== false, requisitos: e.requisitos !== false };
}

/** O agentes.json sem `equipes` é do Sabiá 2: o CLI recusa e manda migrar. */
export const SABIA2 = "o projeto é do Sabiá 2 (sem a chave equipes): rode npx sabia atualizar, que cadastra a equipe e a sigla";
/** O agentes.json existe e é do Sabiá 2? (sem ele, o projeto ainda não foi configurado) */
export function ehSabia2(raiz) {
  try { return JSON.parse(fs.readFileSync(path.join(raiz, AGENTES_JSON), "utf8").replace(/^\uFEFF/, "")).equipes === undefined; } catch { return false; }
}

/** Os erros da parte de equipes do agentes.json (vazio = ok). Sem `equipes`, o do Sabiá 2. */
export function errosDeEquipes(cfg) {
  const erros = [];
  if (cfg.equipes === undefined) return [SABIA2];
  const eqs = cfg.equipes;
  if (!Array.isArray(eqs) || !eqs.length) return ["equipes: uma lista com uma equipe ou mais"];
  for (const k of ["produto", "branch_base"]) if (cfg[k] !== undefined) erros.push(`${k}: com equipes, sai da raiz (a pasta é equipes[].planejamento e a base, equipes[].branch_base)`);
  const vistas = new Set();
  eqs.forEach((e, i) => {
    const onde = `equipes[${i}]${ehObjeto(e) && texto(e.sigla) ? ` (${e.sigla})` : ""}`;
    if (!ehObjeto(e)) { erros.push(`${onde}: um objeto {"sigla", "nome", "planejamento", "branch_base"}`); return; }
    const fora = Object.keys(e).filter((k) => !["sigla", "nome", "planejamento", "branch_base", "branches_base"].includes(k) && k !== "elm").sort();
    if (fora.length) erros.push(`${onde}: chave fora do esquema [${fora.map((k) => `'${k}'`).join(", ")}]`);
    if (!SIGLA.test(e.sigla ?? "")) erros.push(`${onde}: sigla '${e.sigla ?? ""}': de 3 a 10 letras e números, só em minúsculas e sem acento (ex.: cor, cobranca2)${SIGLA.test(min(e.sigla)) ? `; use '${min(e.sigla)}' (o npx sabia atualizar troca)` : ""}`);
    else if (RESERVADAS.includes(e.sigla.toUpperCase())) erros.push(`${onde}: sigla '${e.sigla}' é uma série do Sabiá; use outra (reservadas: ${lista(RESERVADAS.map(min))})`);
    else if (vistas.has(min(e.sigla))) erros.push(`${onde}: sigla '${e.sigla}' repetida; cada equipe tem a sua`);
    vistas.add(min(e.sigla));
    for (const k of ["nome", "planejamento", "branch_base"]) if (!texto(e[k])) erros.push(`${onde}: falta '${k}'`);
    if (e.branches_base !== undefined && !(ehObjeto(e.branches_base) && Object.values(e.branches_base).every(texto)))
      erros.push(`${onde}: branches_base: {"<repositório>": "<branch>"}`);
    if (e.elm !== undefined) erros.push(`${onde}: elm: o time, a categoria e o backlog da equipe ficam no pa do ELM, em ccm.equipes.${min(e.sigla ?? "<sigla>")} (sa-elm.setup)`);
  });
  const pastas = eqs.filter((e) => ehObjeto(e) && texto(e.planejamento)).map((e) => ({ sigla: e.sigla, p: semBarra(e.planejamento) }));
  for (const { sigla, p } of pastas)
    if (!dentro(p, PLANEJAMENTO) || path.posix.isAbsolute(p) || p.split("/").includes("..")) erros.push(`equipes (${sigla}): planejamento '${p}' fica em ${PLANEJAMENTO}/`);
  if (eqs.length === 1 && pastas.length === 1 && pastas[0].p !== PLANEJAMENTO) erros.push(`equipes (${pastas[0].sigla}): com uma equipe só, o planejamento é ${PLANEJAMENTO} (sem subpasta)`);
  pastas.forEach((a, i) => pastas.slice(i + 1).forEach((b) => {
    if (dentro(a.p, b.p)) erros.push(`equipes: ${a.sigla} (${a.p}) e ${b.sigla} (${b.p}) ${a.p === b.p ? "têm a mesma pasta de planejamento" : "têm uma pasta de planejamento dentro da outra"}`);
  }));
  if (typeof cfg.ids_com_sigla !== "boolean") erros.push("ids_com_sigla: true (projeto novo) ou false (projeto do Sabiá 2 até a migração terminar)");
  else if (!cfg.ids_com_sigla && eqs.length > 1) erros.push("ids_com_sigla: false só com uma equipe (a migração do Sabiá 2 termina antes da segunda equipe)");
  if (cfg.integracao !== undefined) {
    if (eqs.length < 2) erros.push("integracao: só com duas equipes ou mais");
    else if (!texto(cfg.integracao)) erros.push("integracao: o nome da branch de integração");
  }
  return erros;
}

/** As equipes do agentes.json já validado: → { equipes, ids_com_sigla, integracao }. Cada equipe:
 *  { sigla, nome, planejamento, branch_base, branches_base }. Sem `equipes` (Sabiá 2), lança.
 *  (sigla nula) e ids sem sigla. */
export function lerEquipes(cfg) {
  const erros = errosDeEquipes(cfg ?? {});
  if (erros.length) throw new Error(`agentes.json: ${erros.join("; ")}`);
  return { equipes: cfg.equipes.map((e) => ({ sigla: e.sigla.toLowerCase(), nome: e.nome, planejamento: semBarra(e.planejamento), branch_base: e.branch_base, branches_base: e.branches_base ?? {} })),
    ids_com_sigla: cfg.ids_com_sigla, integracao: cfg.integracao ?? null };
}

/** A pasta de planejamento da equipe, relativa à raiz do projeto. */
export const planejamentoDe = (equipe) => equipe.planejamento;

/** A branch base do projeto enquanto o CLI não lê a equipe ativa: a da única equipe; com
 *  várias equipes, nula (quem grava pergunta à equipe ativa). Sem agentes.json legível, nula. */
export function branchBaseDe(raiz) {
  try { return baseDoCfg(JSON.parse(fs.readFileSync(path.join(raiz, AGENTES_JSON), "utf8").replace(/^\uFEFF/, ""))); } catch { return null; }
}
/** O mesmo, do agentes.json já lido. */
export function baseDoCfg(cfg) {
  if (!ehObjeto(cfg)) return null;
  return Array.isArray(cfg.equipes) && cfg.equipes.length === 1 && texto(cfg.equipes[0]?.branch_base) ? cfg.equipes[0].branch_base : null;
}

/** A branch de integração do projeto (só com duas equipes ou mais); sem ela, nula. */
export function integracaoDe(raiz) {
  try { return JSON.parse(fs.readFileSync(path.join(raiz, AGENTES_JSON), "utf8").replace(/^\uFEFF/, "")).integracao ?? null; } catch { return null; }
}

/** O id conferido contra as equipes: o id antigo (sem sigla) só com ids_com_sigla false; a sigla, a de uma equipe.
 *  → a equipe do id. Lança com a sigla esperada. */
export function equipeDoId(id, eqs) {
  const p = partesDoId(id);
  if (!p) throw new Error(`id '${id}' fora do formato <sigla>-<série>-<n> (ex.: ${exemplo(eqs)})`);
  if (!p.sigla) {
    if (eqs.ids_com_sigla) throw new Error(`id '${id}' sem a sigla da equipe: use ${eqs.equipes.map((e) => `${e.sigla}-${min(id)}`).join(" ou ")}`);
    return eqs.equipes[0];
  }
  const e = eqs.equipes.find((x) => x.sigla === p.sigla);
  if (!e) throw new Error(`id '${id}': a sigla ${p.sigla} não é de nenhuma equipe do projeto (${lista(eqs.equipes.map((x) => x.sigla))})`);
  return e;
}
const exemplo = (eqs) => `${eqs.equipes[0]?.sigla ?? "cor"}-ft-031`;

/** A equipe ativa, sem adivinhar, nesta ordem: a opção `equipe` (sigla) > a sigla do `id` > a única equipe > a `ativa`
 *  do perfil desta máquina (`.sabia/local/perfil.json`) > pergunte. → { equipe, por, candidatas } (`equipe` nula com
 *  `por: "pergunte"` e `perfil: false`, para quem chama mandar preencher o perfil); `por` diz por onde resolveu. */
export function equipeAtiva({ raiz = ".", equipe = null, id = null, cfg = null } = {}) {
  raiz = path.resolve(raiz);
  if (!cfg) {
    const f = path.join(raiz, AGENTES_JSON);
    if (!fs.existsSync(f)) throw new Error(`${AGENTES_JSON} não existe: configure o projeto pela sa-setup`);
    try { cfg = JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "")); } catch (e) { throw new Error(`${AGENTES_JSON}: ${e.message}`); }
  }
  const eqs = lerEquipes(cfg), siglas = eqs.equipes.map((e) => e.sigla);
  const ok = (e, por) => ({ equipe: e, por, candidatas: siglas.filter(Boolean) });
  if (equipe) {
    const e = eqs.equipes.find((x) => x.sigla === min(equipe));
    if (!e) throw new Error(`--equipe ${equipe}: não é equipe do projeto (${lista(siglas)})`);
    return ok(e, "opcao");
  }
  if (id) {
    const e = equipeDoId(id, eqs);
    if (partesDoId(id).sigla || eqs.equipes.length === 1) return ok(e, "id");
  }
  if (eqs.equipes.length === 1) return ok(eqs.equipes[0], "unica");
  const perfil = lerPerfil(raiz, siglas);
  if (!perfil) return { equipe: null, por: "pergunte", candidatas: siglas, perfil: false };
  return ok(eqs.equipes.find((e) => e.sigla === perfil.ativa), "perfil");
}
/** O que dizer quando não há como saber a equipe: preencher o perfil desta máquina. */
export { SEM_PERFIL };

const semAcento = (x) => String(x ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
/** A sugestão para preencher o perfil: o git desta máquina (a parte do `user.email` antes do @, ou o `user.name`, sem
 *  contar acento nem maiúscula) procurado entre os membros ativos do equipe.json de cada equipe. → { usuario, equipes,
 *  de } (`usuario` nulo sem nada no git; `equipes` vazia se ninguém casou). Só sugere: quem grava é a pessoa. */
export function sugerirPerfil(raiz, cfg, exec) {
  const git = (k) => { try { const r = exec?.("git", ["-C", raiz, "config", k]); return r?.status === 0 ? String(r.stdout ?? "").trim() : ""; } catch { return ""; } };
  const email = git("user.email"), nome = git("user.name"), antes = semAcento(email.split("@")[0]);
  const achados = lerEquipes(cfg).equipes.map((e) => {
    try {
      const membros = JSON.parse(fs.readFileSync(path.join(raiz, e.planejamento, "equipe.json"), "utf8").replace(/^\uFEFF/, "")).membros ?? [];
      const m = membros.find((x) => x.ativo !== false && antes && semAcento(x.usuario) === antes) ?? membros.find((x) => x.ativo !== false && nome && semAcento(x.nome) === semAcento(nome));
      return m ? { sigla: e.sigla, usuario: m.usuario } : null;
    } catch { return null; }
  }).filter(Boolean);
  const de = [email && `user.email ${email}`, nome && `user.name ${nome}`].filter(Boolean).join(" · ") || "o git não tem user.email nem user.name";
  return { usuario: achados[0]?.usuario ?? (email.split("@")[0] || null), equipes: achados.map((x) => x.sigla), de };
}
/** O que `sabia equipe` imprime: a sigla, a pasta, a base em cada repositório, a branch de integração (se há) e o padrão do id. `repos`:
 *  os outros repositórios do projeto, [{ nome, caminho, pasta, branch_base }]. */
export function descreverEquipe(r, cfg, repos = () => []) {
  if (!r.equipe) return { sigla: null, por: r.por, candidatas: r.candidatas, ...(r.perfil === false ? { perfil: false } : {}) };
  const e = r.equipe, eqs = lerEquipes(cfg), outros = repos(e);
  return { sigla: e.sigla, nome: e.nome, planejamento: e.planejamento, branch_base: e.branch_base, bases: { ".": e.branch_base, ...e.branches_base, ...Object.fromEntries(outros.map((x) => [x.nome, x.branch_base])) },
    ...(outros.length ? { repositorios: outros } : {}),
    ...(eqs.integracao ? { integracao: eqs.integracao } : {}), padrao_id: `${e.sigla}-<série>-<n>`, ids_com_sigla: eqs.ids_com_sigla, por: r.por };
}

/** A equipe com que o CLI lê e grava: a pedida (`--equipe`), a única, ou a ativa pela ordem do `equipeAtiva` (a
 *  sigla do `id`, o perfil). Sem agentes.json, nula: o projeto ainda não configurado lê `.sabia/planejamento`.
 *  Várias equipes sem perfil → lança, pedindo o perfil ou o `--equipe`. */
export function equipeDoCli(raiz, { equipe = null, id = null } = {}) {
  let cfg;
  try { cfg = JSON.parse(fs.readFileSync(path.join(raiz, AGENTES_JSON), "utf8").replace(/^\uFEFF/, "")); } catch { return null; }
  const eqs = lerEquipes(cfg);
  if (!equipe && eqs.equipes.length === 1) return eqs.equipes[0];
  const r = equipeAtiva({ raiz, equipe, id: id && partesDoId(id)?.sigla ? id : null, cfg });
  if (!r.equipe) throw new Error(`o projeto tem várias equipes (${r.candidatas.join(", ")}) e ${SEM_PERFIL}; ou diga qual com --equipe <sigla>`);
  return r.equipe;
}
/** A pasta de planejamento (relativa à raiz) da equipe do CLI; sem agentes.json, `.sabia/planejamento`. */
export const planDe = (raiz, opcoes) => equipeDoCli(path.resolve(raiz), opcoes)?.planejamento ?? PLANEJAMENTO;
/** As equipes do projeto, para o `--todas`: [{ sigla, planejamento, branch_base }]; sem agentes.json, a pasta padrão. */
export function equipesDe(raiz) {
  try { return lerEquipes(JSON.parse(fs.readFileSync(path.join(raiz, AGENTES_JSON), "utf8").replace(/^\uFEFF/, ""))).equipes; } catch { return [{ sigla: null, planejamento: PLANEJAMENTO, branch_base: null }]; }
}
