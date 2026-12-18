// Os repositórios do projeto (a chave `repositorios` do .sabia/config/agentes.json). Um é o principal: guarda o `.sabia/`
// e é onde o agente abre. Os outros ficam no `caminho`, a partir da raiz dele, ou onde a máquina disser no LOCAL. Aqui
// moram a validação, o `sabia repos` e a tabela do sabia.md. Sem a chave, o projeto é um repositório só.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { lerEquipes } from "./equipes.mjs";

/** O caminho de cada repositório nesta máquina, fora do git: {"<nome>": "<pasta>"}. */
export const LOCAL = ".sabia/local/repositorios.json";
const NOME = /^[a-z0-9][a-z0-9._-]*$/, CHAVES = ["nome", "caminho", "remoto", "principal"];
const ehObjeto = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
const texto = (x) => typeof x === "string" && x.trim() !== "";
const normal = (p) => path.posix.normalize(String(p).trim().replace(/\\/g, "/")).replace(/(.)\/+$/, "$1");
const dentro = (a, b) => a === b || a.startsWith(b + "/");

/** Os erros da parte de repositórios do agentes.json (vazio = ok), com o `branches_base` das equipes. */
export function errosDeRepositorios(cfg) {
  const erros = [], lista = cfg.repositorios, bases = (Array.isArray(cfg.equipes) ? cfg.equipes : []).flatMap((e) => (ehObjeto(e?.branches_base) ? Object.keys(e.branches_base).map((r) => [e.sigla, r]) : []));
  if (lista === undefined) return bases.map(([s, r]) => `equipes (${s}): branches_base cita '${r}', e o projeto não tem a chave repositorios`);
  if (!Array.isArray(lista) || !lista.length) return ["repositorios: uma lista com um repositório ou mais (ou tire a chave: um repositório só)"];
  const nomes = new Set(), pastas = [];
  lista.forEach((r, i) => {
    const onde = `repositorios[${i}]${ehObjeto(r) && texto(r.nome) ? ` (${r.nome})` : ""}`;
    if (!ehObjeto(r)) { erros.push(`${onde}: um objeto {"nome", "caminho", "remoto", "principal"}`); return; }
    const fora = Object.keys(r).filter((k) => !CHAVES.includes(k));
    if (fora.length) erros.push(`${onde}: chave fora do esquema [${fora.map((k) => `'${k}'`).join(", ")}]`);
    if (!NOME.test(r.nome ?? "")) erros.push(`${onde}: nome '${r.nome ?? ""}': letras minúsculas, números, ponto, hífen e _ (ex.: frontend)`);
    else if (nomes.has(r.nome)) erros.push(`${onde}: nome '${r.nome}' repetido`);
    nomes.add(r.nome);
    if (r.principal !== undefined && typeof r.principal !== "boolean") erros.push(`${onde}: principal: true ou false`);
    if (!texto(r.remoto)) erros.push(`${onde}: falta 'remoto' (a url do git)`);
    else if (r.remoto.startsWith("-")) erros.push(`${onde}: remoto '${r.remoto}' não é uma url do git`);
    else if (/^https?:\/\/[^/@]*@/i.test(r.remoto)) erros.push(`${onde}: remoto com usuário ou senha na url: tire-os (o agentes.json vai para o git; a credencial é a do git da máquina)`);
    if (!texto(r.caminho)) { erros.push(`${onde}: falta 'caminho' (a partir da raiz do principal)`); return; }
    const c = normal(r.caminho);
    if (r.principal === true) { if (c !== ".") erros.push(`${onde}: o caminho do principal é "."`); return; }
    if (path.posix.isAbsolute(c) || /^([A-Za-z]:|~)/.test(c)) erros.push(`${onde}: caminho '${r.caminho}': relativo à raiz do principal, igual para todos (o desta máquina vai em ${LOCAL})`);
    else if (c === "." || /^(\.\.\/)*\.\.$/.test(c) || [".git", ".sabia", ".agents", ".kiro", ".opencode"].some((d) => dentro(c, d))) erros.push(`${onde}: caminho '${r.caminho}' não serve: use uma pasta própria (ex.: repos/${r.nome ?? "frontend"})`);
    else {
      const outro = pastas.find((p) => dentro(c, p.c) || dentro(p.c, c));
      if (outro) erros.push(`${onde}: o caminho '${c}' ${c === outro.c ? "é o mesmo do" : "e o do"} ${outro.nome}${c === outro.c ? "" : " ficam um dentro do outro"}`);
      pastas.push({ nome: r.nome, c });
    }
  });
  const principais = lista.filter((r) => ehObjeto(r) && r.principal === true);
  if (principais.length !== 1) erros.push(`repositorios: exatamente um com "principal": true (${principais.length ? `são ${principais.length}: ${principais.map((r) => r.nome).join(", ")}` : "nenhum tem"})`);
  for (const [s, r] of bases) {
    if (!nomes.has(r)) erros.push(`equipes (${s}): branches_base cita '${r}', que não está em repositorios (${[...nomes].join(", ")})`);
    else if (principais.some((p) => p.nome === r)) erros.push(`equipes (${s}): branches_base cita o principal (${r}): a base dele é a branch_base`);
  }
  return erros;
}

/** Os repositórios do projeto, o principal primeiro: → [{ nome, caminho, remoto, principal, pasta (absoluta, nesta
 *  máquina), local (veio do LOCAL) }]. Sem a chave, lista vazia: um repositório só. Lança com o que está errado. */
export function lerRepositorios(cfg, raiz = ".") {
  if (cfg?.repositorios === undefined) return [];
  const erros = errosDeRepositorios(cfg);
  if (erros.length) throw new Error(`agentes.json: ${erros.join("; ")}`);
  raiz = path.resolve(raiz);
  const meus = caminhosDaMaquina(raiz, cfg.repositorios);
  return cfg.repositorios.map((r) => {
    const caminho = normal(r.caminho), meu = meus[r.nome] ?? null;
    return { nome: r.nome, caminho, remoto: r.remoto.trim(), principal: r.principal === true, pasta: path.resolve(raiz, meu ? meu.replace(/^~(?=$|[\\/])/, () => os.homedir()) : caminho), local: meu !== null };
  }).sort((a, b) => b.principal - a.principal);
}

function caminhosDaMaquina(raiz, lista) {
  const f = path.join(raiz, LOCAL);
  if (!fs.existsSync(f)) return {};
  let d;
  try { d = JSON.parse(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "")); } catch (e) { throw new Error(`${LOCAL}: ${e.message}`); }
  if (!ehObjeto(d) || !Object.values(d).every(texto)) throw new Error(`${LOCAL}: {"<repositório>": "<pasta nesta máquina>"}`);
  for (const n of Object.keys(d)) {
    const r = lista.find((x) => x.nome === n);
    if (!r || r.principal) throw new Error(`${LOCAL}: '${n}' ${r ? "é o principal: a pasta dele é a do projeto" : `não está em repositorios (${lista.map((x) => x.nome).join(", ")})`}`);
  }
  return d;
}

/** A branch base da equipe naquele repositório. */
export const baseEm = (equipe, repositorio) => (repositorio.principal ? equipe.branch_base : equipe.branches_base[repositorio.nome] ?? equipe.branch_base);

/** A tabela da seção Repositórios do sabia.md; com um repositório só, vazia (a seção sai). */
export function tabelaDeRepositorios(cfg) {
  if (cfg?.repositorios === undefined || cfg.repositorios.length < 2) return [];
  const linha = (cs) => `| ${cs.map((c) => String(c).replace(/\|/g, "\\|")).join(" | ")} |`, { equipes } = lerEquipes(cfg);
  return [linha(["Repositório", "Caminho", "Remoto", "Branch base"]), "|---|---|---|---|",
    ...lerRepositorios({ ...cfg }).map((r) => linha([`${r.nome}${r.principal ? " (principal)" : ""}`, `\`${r.caminho}\``, `\`${r.remoto}\``, equipes.map((e) => `${equipes.length > 1 ? `${e.sigla} ` : ""}\`${baseEm(e, r)}\``).join(" · ")]))];
}

/** Dois endereços do mesmo repositório: ssh ou https, com ou sem usuário, porta e `.git`. */
export function mesmoRemoto(a, b) {
  const chave = (u) => {
    u = String(u ?? "").trim().replace(/\/+$/, "").replace(/\.git$/i, "");
    const m = u.match(/^[a-z][a-z0-9+.-]*:\/\/(?:[^/@]*@)?([^/:]+)(?::\d+)?\/+(.+)$/i) ?? (/^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? null : u.match(/^(?:[^/@:\\]+@)?([^/:\\]{2,}):(?!\\)\/*(.+)$/));
    return m ? `${m[1].toLowerCase()}/${m[2]}` : path.resolve(u.replace(/^file:\/\//, ""));
  };
  return chave(a) === chave(b);
}

const gitEm = (exec, pasta) => (...a) => { const r = exec("git", ["-C", pasta, ...a]); if (r?.signal === "SIGINT") throw new Error("interrompido"); return { ok: r?.status === 0, texto: String(r?.stdout ?? "").trim(), erro: String(r?.stderr ?? r?.error?.message ?? "").trim().split("\n").filter(Boolean).at(-1) ?? "" }; };

/** O repositório como está nesta máquina, sem ir à rede: → { situacao: ok · sem-pasta · nao-e-git · outro-remoto, origin, branch, sujo }. */
export function estadoDe(r, exec) {
  const out = { situacao: "ok", origin: null, branch: null, sujo: false };
  if (!fs.existsSync(r.pasta)) return { ...out, situacao: "sem-pasta" };
  // o .git é da própria pasta: dentro do principal, o git responderia pelo principal
  if (!fs.existsSync(path.join(r.pasta, ".git"))) return { ...out, situacao: !r.principal && fs.statSync(r.pasta).isDirectory() && !fs.readdirSync(r.pasta).length ? "sem-pasta" : "nao-e-git" };
  const git = gitEm(exec, r.pasta);
  out.origin = git("config", "--get", "remote.origin.url").texto || null;
  out.branch = git("symbolic-ref", "--short", "-q", "HEAD").texto || null;
  out.sujo = git("status", "--porcelain").texto !== "";
  return out.origin && mesmoRemoto(out.origin, r.remoto) ? out : { ...out, situacao: "outro-remoto" };
}

const recusa = (r, e) => (e.situacao === "nao-e-git" ? `a pasta ${r.pasta} existe e não é um repositório git: esvazie-a, ou diga a certa em ${LOCAL}`
  : `a pasta ${r.pasta} é de outro repositório (origin ${e.origin ?? "nenhum"}, esperado ${r.remoto}): confira, ou diga a certa em ${LOCAL}`);

/** Clona o que ainda não está na máquina e deixa na base da equipe. → { feito, texto, avisos }; lança com o motivo. */
export function clonar(r, { exec, base = null, raiz }) {
  const e = estadoDe(r, exec), avisos = [];
  if (e.situacao === "ok") return { feito: false, texto: `já está em ${r.pasta}`, avisos };
  if (e.situacao !== "sem-pasta") throw new Error(recusa(r, e));
  fs.mkdirSync(path.dirname(r.pasta), { recursive: true });
  const c = gitEm(exec, path.dirname(r.pasta))("clone", "--quiet", "--", r.remoto, r.pasta);
  if (!c.ok) throw new Error(`git clone ${r.remoto}: ${c.erro || "falhou"}`);
  const git = gitEm(exec, r.pasta);
  if (base && git("symbolic-ref", "--short", "-q", "HEAD").texto !== base) {
    if (!git("rev-parse", "-q", "--verify", `refs/remotes/origin/${base}`).ok) avisos.push(`a branch base ${base} não existe no remoto: ficou na ${git("symbolic-ref", "--short", "-q", "HEAD").texto || "padrão dele"}`);
    else { const s = git("switch", "--quiet", base); if (!s.ok) avisos.push(`não deu para ir à ${base}: ${s.erro}`); }
  }
  const rel = path.relative(raiz, r.pasta).split(path.sep).join("/");
  if (rel && !rel.startsWith("..") && !path.isAbsolute(rel) && !gitEm(exec, raiz)("check-ignore", "-q", `${rel}/`).ok) avisos.push(`acrescente /${rel}/ ao .gitignore do principal: sem isso, um git add levaria a pasta`);
  return { feito: true, texto: `clonado em ${r.pasta}${base ? ` · ${git("symbolic-ref", "--short", "-q", "HEAD").texto || "sem branch"}` : ""}`, avisos };
}

/** Busca do remoto e, parado numa branch base (`bases`) e sem alteração, avança até ela. Nunca junta nem descarta
 *  trabalho: noutra branch, com alteração ou com commit próprio, só busca, e diz por quê. → { texto, avisos }. */
export function atualizar(r, { exec, bases = [] }) {
  const e = estadoDe(r, exec), git = gitEm(exec, r.pasta);
  if (e.situacao === "sem-pasta") throw new Error("ainda não está nesta máquina: rode sabia repos clonar");
  if (e.situacao !== "ok") throw new Error(recusa(r, e));
  const f = git("fetch", "--quiet", "--prune", "origin");
  if (!f.ok) throw new Error(`git fetch: ${f.erro || "falhou"}`);
  const so = (motivo) => ({ texto: `buscou do remoto; ${e.branch ?? "sem branch"} fica como está (${motivo})`, avisos: [] });
  if (!bases.includes(e.branch)) return so("não é a branch base");
  const alvo = `refs/remotes/origin/${e.branch}`;
  if (!git("rev-parse", "-q", "--verify", alvo).ok) return so("não existe no remoto");
  const [meus, novos] = git("rev-list", "--left-right", "--count", `HEAD...${alvo}`).texto.split(/\s+/).map(Number);
  if (!novos) return { texto: `${e.branch} em dia${meus ? `, com ${meus} commit(s) por publicar` : ""}`, avisos: [] };
  if (meus) return so(`${meus} commit(s) por publicar e ${novos} novo(s) no remoto`);
  if (e.sujo) return so("há alteração sem commit");
  const m = git("merge", "--quiet", "--ff-only", alvo);
  if (!m.ok) throw new Error(`git merge --ff-only: ${m.erro || "falhou"}`);
  return { texto: `${e.branch} avançou ${novos} commit(s)`, avisos: [] };
}

/** O arquivo (absoluto) visto da raiz do repositório dele, que não é o principal; fora dos outros repositórios, nulo. */
export function noRepositorio(repos, arquivo) {
  for (const r of repos) {
    const rel = r.principal ? ".." : path.relative(r.pasta, arquivo);
    if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) return { repositorio: r, caminho: rel.split(path.sep).join("/") };
  }
  return null;
}

/** As colunas de Comandos e de Verificação de aceite do sabia.md contra os repositórios: cada uma é `<repositório>` ou
 *  `<repositório>/<módulo>`, e o comando leva o caminho dele. Com um repositório só, nada a conferir. → avisos. */
export function conferirComandos(md, cfg) {
  if (cfg?.repositorios === undefined || cfg.repositorios.length < 2) return [];
  const repos = lerRepositorios(cfg), avisos = [], onde = ".sabia/sabia.md";
  for (const [secao, primeira] of [["Comandos", "Ação"], ["Verificação de aceite", "Item"]]) {
    const ls = (md.split(/\r?\n/).join("\n").split(`\n## ${secao}\n`)[1]?.split("\n## ")[0] ?? "").split("\n").filter((l) => l.startsWith("|"))
      .map((l) => l.replace(/^\||\|\s*$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/^`(.*)`$/, "$1")));
    if (ls[0]?.[0] !== primeira) continue;
    const colunas = ls[0].slice(1), dono = colunas.map((c) => repos.find((r) => c === r.nome || c.startsWith(`${r.nome}/`)) ?? null);
    const soltas = colunas.filter((_, i) => !dono[i]);
    if (soltas.length) avisos.push(`${onde}, ${secao}: a coluna ${soltas.join(", ")} não diz o repositório: use <repositório> ou <repositório>/<módulo> (${repos.map((r) => r.nome).join(", ")})`);
    // o principal pode ser só de produto, sem código; os outros têm comandos
    const sem = secao === "Comandos" ? repos.filter((r) => !r.principal && !dono.includes(r)) : [];
    if (sem.length) avisos.push(`${onde}, ${secao}: sem a coluna de ${sem.map((r) => r.nome).join(", ")}`);
    for (const l of ls.slice(2)) l.slice(1).forEach((c, i) => {
      const r = dono[i];
      if (r && !r.principal && c && c !== "—" && !/^(?:https?:|<|⏸️|não se aplica)/.test(c) && l[0] !== "URL de teste" && !c.includes(r.caminho)) avisos.push(`${onde}, ${secao}: ${l[0]} de ${colunas[i]} não leva o caminho ${r.caminho}: todo comando roda da raiz do principal`);
    });
  }
  return avisos;
}
