// A migração do Sabiá 2 para o 3 no `sabia atualizar`: a chave `equipes` com a sigla, os ADRs em .sabia/adr/ e a
// orientação .sabia/migracao-v3.md, com o levantamento de tudo que precisa ganhar a sigla. No pa do ELM, o time, o
// backlog e as iterações passam para ccm.equipes.<sigla>, sem mudar valor. Não troca id, não renomeia
// arquivo de item, não reescreve histórico e não faz push: a equipe decide quando e como (demanda, seção 7).
import fs from "node:fs";
import path from "node:path";
import { AGENTES_JSON, PLANEJAMENTO, branchDoId, errosDeEquipes, partesDoId } from "./equipes.mjs";

export const ORIENTACAO = ".sabia/migracao-v3.md";
const PASTA_PA = ".sabia/config/elm", DA_EQUIPE = ["time", "backlog", "iteracoes"];
const ADR = ".sabia/adr";
const lerJson = (f) => JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
const min = (x) => String(x).toLowerCase();
const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** O agentes.json do Sabiá 2 com a equipe: `equipes` com a sigla, `ids_com_sigla: false`, sem `produto` e
 *  `branch_base` na raiz. Lança com o motivo (sigla inválida, planejamento fora da pasta padrão). */
export function cfgComEquipe(cfg, sigla) {
  const s = min(String(sigla ?? "").trim());
  const produto = cfg.produto ?? PLANEJAMENTO;
  if (path.posix.normalize(String(produto).replace(/\\/g, "/")).replace(/\/+$/, "") !== PLANEJAMENTO)
    throw new Error(`o planejamento está em ${produto}: o Sabiá 3 o quer em ${PLANEJAMENTO} (mova a pasta antes)`);
  const { produto: _p, branch_base, ...resto } = cfg;
  const novo = { ...resto, equipes: [{ sigla: s, nome: s, planejamento: PLANEJAMENTO, branch_base }], ids_com_sigla: false };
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

/** Os ids antigos (sem sigla) do backlog e das atas, com o novo: `FT-031` → `pab-ft-031`, `ATA-07` → `pab-ata-07`. Com
 *  `feitos`, também os dos que já ganharam a sigla: o antigo de `pab-ft-031` ainda pode estar num commit ou num teste. */
function idsAntigos(raiz, sigla, feitos = false) {
  const ids = new Set(), semSigla = (x) => (feitos && min(x).startsWith(`${sigla}-`) ? x.slice(sigla.length + 1).toUpperCase() : null);
  try {
    for (const l of fs.readFileSync(path.join(raiz, PLANEJAMENTO, "backlog.md"), "utf8").split("\n")) {
      const c = l.split("|").map((x) => x.trim())[1];
      const p = partesDoId(c);
      if (p && !p.sigla) ids.add(c); else if (p && semSigla(c)) ids.add(semSigla(c));
    }
  } catch { /* sem backlog */ }
  try { for (const f of fs.readdirSync(path.join(raiz, PLANEJAMENTO, "atas"))) { const m = (semSigla(f) ?? f).match(/^(ATA-\d+)-/i); if (m) ids.add(m[1].toUpperCase()); } } catch { /* sem atas */ }
  return [...ids].sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((antigo) => ({ antigo, novo: `${sigla}-${min(antigo)}` }));
}

/** O nome que começa pelo id antigo (`FT-031-x.md`, `ft-031-x`, `2026-12-01-ft-031-x`, `ATA-07-…`) com o id novo. */
function renomeado(nome, ids) {
  const data = nome.match(/^(\d{4}-\d{2}-\d{2}-)(.*)$/), resto = data ? data[2] : nome;
  const id = ids.find((x) => min(resto).startsWith(min(x.antigo) + "-"));
  return id ? `${data ? data[1] : ""}${id.novo}${resto.slice(id.antigo.length)}` : null;
}

const reDosIds = (ids) => (ids.length ? new RegExp(`(?<![\\w-])(?:${ids.map((x) => esc(x.antigo)).join("|")})(?![\\w])`, "gi") : null);
// o que o próprio Sabiá grava no projeto: os exemplos dos textos dele (ft-031) não são itens da equipe
const DO_SABIA = /^(?:\.(?:agents|kiro|opencode|claude)\/skills\/(?:sa-[a-z-]+|sabia)\/|\.(?:kiro|opencode)\/agents\/sa-|\.kiro\/steering\/sabia\.md$|\.sabia\/(?:toolkits|fluxo|template)\/|\.sabia\/instalacao\.json$)/;

/** O levantamento, sem mudar nada: os ids, os arquivos que os citam, o que renomear, os commits, as branches, os
 *  itens com IB no EWM e as marcas `CT-nn` nos testes. `exec` roda o git; `ref`, de onde ler os commits; `feitos`, ver idsAntigos. */
export function levantamento(raiz, { sigla, exec, adr = ADR, feitos = false, ref = "HEAD" }) {
  const ids = idsAntigos(raiz, sigla, feitos);
  const git = (...a) => { const r = exec("git", ["-C", raiz, ...a]); return r.status === 0 ? String(r.stdout ?? "") : null; };
  const re = reDosIds(ids);
  const conta = (t) => (re ? (t.match(re) ?? []).length : 0);
  const rastreados = (git("ls-files") ?? "").split("\n").filter(Boolean);
  const arquivos = [], marcas = [], renomear = [];
  const ct = ids.length ? new RegExp(`(?<![\\w-])(?:${ids.map((x) => esc(x.antigo)).join("|")})\\s+CT-\\d+`, "gi") : null;
  for (const f of rastreados) {
    if (f === ORIENTACAO || DO_SABIA.test(f)) continue;
    let t;
    try { const b = fs.readFileSync(path.join(raiz, f)); if (b.length > 1_000_000 || b.includes(0)) continue; t = b.toString("utf8"); } catch { continue; }
    const n = conta(t);
    if (n) arquivos.push({ arquivo: f, n });
    if (ct && !f.endsWith(".md")) { const m = (t.match(ct) ?? []).length; if (m) marcas.push({ arquivo: f, n: m }); }
  }
  // arquivos e pastas com o id no nome: do planejamento, das specs e os ADRs (que ganham a sigla na frente)
  const pastas = [`${PLANEJAMENTO}/fatias`, `${PLANEJAMENTO}/epicos`, `${PLANEJAMENTO}/sustentacao`, `${PLANEJAMENTO}/atas`, `${PLANEJAMENTO}/prototipos`, ".kiro/specs", "openspec/changes", "openspec/changes/archive"];
  for (const d of pastas) {
    let nomes = [];
    try { nomes = fs.readdirSync(path.join(raiz, d)); } catch { continue; }
    for (const n of nomes.sort()) { const novo = renomeado(n, ids); if (novo) renomear.push({ de: `${d}/${n}`, para: `${d}/${novo}` }); }
  }
  try { for (const n of fs.readdirSync(path.join(raiz, adr)).sort()) if (/^\d{4}-.+\.md$/.test(n)) renomear.push({ de: `${adr}/${n}`, para: `${adr}/${sigla}-${n}` }); } catch { /* sem ADRs */ }
  const commits = re ? (git("log", "--format=%h%x09%s", ref, "--") ?? "").split("\n").filter(Boolean).map((l) => { const [hash, ...s] = l.split("\t"); return { hash, assunto: s.join("\t") }; }).filter((c) => conta(c.assunto)) : [];
  const branches = (git("for-each-ref", "--format=%(refname:short)", "refs/remotes") ?? "").split("\n").map((x) => x.trim()).filter((b) => b && ids.some((x) => branchDoId(b, x.antigo)));
  const ewm = [];
  try {
    const linhas = fs.readFileSync(path.join(raiz, PLANEJAMENTO, "backlog.md"), "utf8").split("\n").filter((l) => l.trim().startsWith("|"));
    const cab = linhas[0]?.split("|").map((x) => x.trim()) ?? [], kId = cab.indexOf("id"), kIb = cab.indexOf("ib");
    for (const l of linhas.slice(2)) {
      const c = l.split("|").map((x) => x.trim()), id = ids.find((x) => x.antigo === c[kId]);
      if (id && kIb > 0 && /^\d+$/.test(c[kIb] ?? "")) ewm.push({ ...id, ib: c[kIb] });
    }
  } catch { /* sem backlog */ }
  const cfg = cfgDe(raiz);
  return { sigla, ids, arquivos, renomear, commits, branches, ewm, marcas, pa: { arquivos: lerPas(raiz).map((x) => x.arquivo), problemas: conferirPas(raiz, cfg) } };
}

const tabelaMd = (cab, linhas) => (linhas.length ? [`| ${cab.join(" | ")} |`, `|${cab.map(() => "---").join("|")}|`, ...linhas.map((l) => `| ${l.join(" | ")} |`)].join("\n") : "Nada.");

/** O texto de .sabia/migracao-v3.md: o roteiro para o agente, com o levantamento e os cuidados da reescrita. */
export function orientacao(lev, { base }) {
  const s = lev.sigla, b = base ?? "<branch base>";
  return `# Migração para o Sabiá 3 — a sigla \`${s}\` em todos os ids

Gerado pelo \`sabia atualizar\`. É a orientação para o agente: nada aqui foi trocado ainda. Enquanto a chave
\`ids_com_sigla\` do \`.sabia/config/agentes.json\` é \`false\`, o Sabiá funciona e os ids novos já nascem com a sigla
(\`${s}-ft-…\`). Rodar o \`sabia atualizar\` de novo refaz este levantamento.

## Roteiro

1. Combine a data com a equipe: todos parados, MRs abertos mesclados ou fechados, ninguém com commit local por
   publicar.
2. Troque os ids nos arquivos (tabela "Ids" e "Arquivos que citam ids antigos"), sempre pelo id inteiro: \`FT-031\` →
   \`${s}-ft-031\`, sem tocar em \`${s}-ft-031\` já trocado nem em \`FT-0310\`.
3. Renomeie com \`git mv\` os arquivos e as pastas da tabela "Renomear".
4. Troque as marcas \`CT-nn\` nos testes (tabela "Marcas nos testes").
5. Commit na \`${b}\` (\`chore: ids com a sigla ${s}\`).
6. Reescreva as mensagens de commit da tabela "Commits" (ex.: \`git filter-repo --message-callback\`), guardando a
   tabela \`hash antigo → hash novo\`: os hashes citados em \`status.md\` e nos MRs antigos mudam.
7. Abra a proteção da \`${b}\` no GitLab, faça o push com \`git push --force-with-lease\` e feche a proteção de novo.
8. Apague ou renomeie as branches remotas da tabela "Branches" no mesmo momento.
9. Cada pessoa clona de novo (ou \`git fetch\` e \`git reset --hard origin/${b}\`) e apaga as worktrees de
   \`.sabia/local/wt/\`.
10. Troque os títulos no EWM pela \`sa-elm\` (tabela "EWM"): \`[FT-031] …\` → \`[${s}-ft-031] …\`, e as tarefas
    \`[DEV] FT-031 …\` → \`[DEV] ${s}-ft-031 …\`.
11. Com ELM, resolva o que a seção "Configuração do ELM" aponta e rode a \`sa-elm.setup\` para validar o \`pa\` no servidor.
    O \`pa\` com \`ccm.equipes\` pede o \`mcp-elm\` 4.2.1 ou mais novo.
12. Por último, com tudo publicado, rode \`npx sabia migracao verificar\`: ele diz o que ainda está sem a sigla, com cada lugar. Os títulos do EWM
    são lidos pela \`sa-elm\` ("confere os títulos da migração no EWM"). Com tudo certo, \`npx sabia migracao verificar --gravar\` vira
    \`ids_com_sigla\` para \`true\`: faça o commit e apague este arquivo.

## Ids (${lev.ids.length})

${tabelaMd(["Antigo", "Novo"], lev.ids.map((x) => [x.antigo, x.novo]))}

## Arquivos que citam ids antigos (${lev.arquivos.length})

${tabelaMd(["Arquivo", "Ocorrências"], lev.arquivos.map((x) => [`\`${x.arquivo}\``, x.n]))}

## Renomear (${lev.renomear.length})

${tabelaMd(["De", "Para"], lev.renomear.map((x) => [`\`${x.de}\``, `\`${x.para}\``]))}

## Commits com id antigo na mensagem (${lev.commits.length})

${tabelaMd(["Commit", "Mensagem"], lev.commits.map((x) => [`\`${x.hash}\``, x.assunto.replace(/\|/g, "\\|")]))}

## Branches remotas com id antigo (${lev.branches.length})

${tabelaMd(["Branch"], lev.branches.map((x) => [`\`${x}\``]))}

## EWM (${lev.ewm.length})

${tabelaMd(["Item", "IB", "Título novo"], lev.ewm.map((x) => [x.antigo, x.ib, `[${x.novo}] …`]))}

## Configuração do ELM (${lev.pa.problemas.length})

${!lev.pa.arquivos.length && !lev.pa.problemas.length ? "O projeto não tem \`pa\`." : lev.pa.problemas.length ? lev.pa.problemas.map((x) => `- ${x}`).join("\n") : `Certo: em ${lev.pa.arquivos.map((x) => `\`${x}\``).join(", ")}, o time, o backlog e as iterações estão em \`ccm.equipes.${s}\`.`}

## Marcas nos testes (${lev.marcas.length})

${tabelaMd(["Arquivo", "Marcas"], lev.marcas.map((x) => [`\`${x.arquivo}\``, x.n]))}
`;
}

/** Move os ADRs da pasta antiga (a chave `adr`, ex.: docs/adr) para .sabia/adr/, com o nome de hoje (a sigla entra na
 *  troca dos ids). → { cfg, movidos }. Pelo `git mv` quando o arquivo é rastreado; sem pasta antiga, nada. */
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

/** Os títulos lidos do EWM pela sa-elm.conferir, para o `sabia migracao verificar`: {"titulos": {"<número>": "<título>"}}. */
export const TITULOS_EWM = ".sabia/local/migracao-ewm.json";

/** Os work items cujo título leva o id: o IB de cada item e as tarefas das sprints. → [{ numero, tipo, id }] */
function workItems(raiz) {
  const out = new Map(), linhas = (f) => { try { return fs.readFileSync(f, "utf8").split(/\r?\n/).filter((l) => l.trim().startsWith("|")).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim())); } catch { return []; } };
  const de = (ls, colId, col, fn) => { const i = ls[0]?.indexOf(colId) ?? -1, k = ls[0]?.indexOf(col) ?? -1; if (i >= 0 && k >= 0) for (const c of ls.slice(2)) fn(c[i], c[k] ?? ""); };
  de(linhas(path.join(raiz, PLANEJAMENTO, "backlog.md")), "id", "ib", (id, ib) => { if (/^\d+$/.test(ib)) out.set(ib, { numero: ib, tipo: "IB", id }); });
  const dir = path.join(raiz, PLANEJAMENTO, "sprints");
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map(String).filter((x) => /sprint-\d+\.md$/.test(x)).sort() : [])
    de(linhas(path.join(dir, f)), "Item", "Tarefas", (id, t) => { for (const m of t.matchAll(/\b([A-Z]{2,4})\s+(\d+)\b/g)) if (!out.has(m[2])) out.set(m[2], { numero: m[2], tipo: m[1], id }); });
  return [...out.values()];
}

/** Confere se tudo ganhou a sigla: o repositório (na branch base, publicado), as mensagens de commit, as branches do
 *  remoto, o pa do ELM e, pelos títulos que a sa-elm leu (TITULOS_EWM), o EWM. Os ids procurados são os da equipe, um a
 *  um, nunca "o que parece id". Busca do remoto (git fetch) e não muda nada. → { certo, problemas, ewm, … } */
export function verificar(raiz, { exec }) {
  const cfg = cfgDe(raiz);
  if (!cfg?.equipes?.length) throw new Error("o projeto não tem a chave equipes: rode sabia atualizar");
  const { sigla: s, branch_base: base } = cfg.equipes[0], sigla = min(s);
  if (cfg.ids_com_sigla === true) return { sigla, ids_com_sigla: true, certo: true, problemas: [], ewm: null };
  const problemas = [], falta = (parte, mensagem, itens = []) => problemas.push({ parte, mensagem, itens });
  const git = (...a) => { const r = exec("git", ["-C", raiz, ...a]); return r.status === 0 ? String(r.stdout ?? "").trim() : null; };
  // tudo se confere contra o que está publicado: com a pasta noutro ponto, o certo daqui não valeria para a equipe
  const remoto = git("config", "--get", "remote.origin.url");
  if (remoto && git("fetch", "--quiet", "--prune", "origin") === null) falta("repositório", "não deu para buscar do remoto (git fetch): sem ele, as branches e os commits publicados ficam sem conferir");
  const atual = git("rev-parse", "--abbrev-ref", "HEAD"), ref = remoto && git("rev-parse", "--verify", "--quiet", `refs/remotes/origin/${base}`) ? `origin/${base}` : null;
  if (atual !== base) falta("repositório", `rode na branch base (${base}); a pasta está em ${atual ?? "nenhuma branch"}`);
  else if (remoto && !ref) falta("repositório", `a ${base} não existe no remoto: publique-a`);
  else if (ref && git("rev-parse", "HEAD") !== git("rev-parse", ref)) falta("repositório", `a ${base} daqui e a do remoto estão diferentes: publique ou atualize antes`);
  if (git("status", "--porcelain", "--untracked-files=no")) falta("repositório", "há alteração sem commit");
  const lev = levantamento(raiz, { sigla, exec, adr: typeof cfg.adr === "string" ? cfg.adr : ADR, feitos: true, ref: ref ?? "HEAD" });
  const restam = idsAntigos(raiz, sigla);
  if (restam.length) falta("ids", `${restam.length} id(s) sem a sigla no backlog ou nas atas`, restam.map((x) => `${x.antigo} → ${x.novo}`));
  if (lev.arquivos.length) falta("arquivos", `${lev.arquivos.length} arquivo(s) citam id sem a sigla`, lev.arquivos.map((x) => `${x.arquivo} (${x.n})`));
  if (lev.renomear.length) falta("nomes", `${lev.renomear.length} arquivo(s) ou pasta(s) por renomear`, lev.renomear.map((x) => `${x.de} → ${x.para}`));
  if (lev.commits.length) falta("commits", `${lev.commits.length} mensagem(ns) de commit com id sem a sigla`, lev.commits.map((x) => `${x.hash} ${x.assunto}`));
  if (lev.branches.length) falta("branches", `${lev.branches.length} branch(es) no remoto com id sem a sigla`, lev.branches);
  if (lev.pa.problemas.length) falta("pa do ELM", "a configuração do ELM está incompleta", lev.pa.problemas);
  let ewm = null;
  if (ehObjeto(cfg.elm)) {
    const todos = workItems(raiz);
    let titulos = {};
    try { titulos = lerJson(path.join(raiz, TITULOS_EWM)).titulos ?? {}; } catch { /* ainda não lidos, ou ilegível: faltam todos */ }
    const conferir = todos.filter((x) => typeof titulos[x.numero] !== "string"), re = reDosIds(lev.ids), errados = todos.filter((x) => typeof titulos[x.numero] === "string" && re && titulos[x.numero].search(re) >= 0);
    ewm = { arquivo: TITULOS_EWM, total: todos.length, conferir };
    if (conferir.length) falta("EWM", `${conferir.length} título(s) do EWM sem conferir: peça "confere os títulos da migração no EWM" (sa-elm.conferir)`, conferir.map((x) => `${x.tipo} ${x.numero} (${x.id})`));
    if (errados.length) falta("EWM", `${errados.length} título(s) do EWM com id sem a sigla`, errados.map((x) => `${x.tipo} ${x.numero}: ${titulos[x.numero]}`));
  }
  return { sigla, ids_com_sigla: false, certo: !problemas.length, problemas, ewm };
}

/** Vira a chave `ids_com_sigla` para true, sem mexer no resto do arquivo. */
export function virarChave(raiz) {
  const f = path.join(raiz, AGENTES_JSON), antes = fs.readFileSync(f, "utf8"), novo = antes.replace(/("ids_com_sigla"\s*:\s*)false/, "$1true");
  if (JSON.parse(novo.replace(/^\uFEFF/, "")).ids_com_sigla !== true) throw new Error(`não achei "ids_com_sigla": false em ${AGENTES_JSON}`);
  fs.writeFileSync(f, novo);
}
