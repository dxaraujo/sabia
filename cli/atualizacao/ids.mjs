// Os ids sem a sigla da equipe (FT-031) passam ao formato de hoje (pab-ft-031): nos arquivos do Sabiá, no nome deles e nas marcas CT-nn dos
// testes. Só troca o id que está no backlog, numa ata ou no nome de um documento, nunca "o que parece id". O histórico do git, as branches
// e os títulos no ELM ficam como estão.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { PLANEJAMENTO } from "../projeto/equipes.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { tabela } from "../projeto/tabela.mjs";

const ANTIGO = /^[A-Za-z]{2,3}-\d{1,5}$/, NO_NOME = /^([A-Za-z]{2}-\d{1,5})(?=-|\.)/, SERIES = /^(EP|FT|AT|IM|BD|IN|OP|EX)-/i;
const esc = (x) => String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), min = (x) => x.toLowerCase();
const listar = (d) => { try { return fs.readdirSync(d); } catch { return []; } };

/** Os ids sem a sigla, em minúsculas: a coluna id do backlog, as atas e o nome dos documentos dos itens. */
function idsAntigos(dir) {
  const f = path.join(dir, "backlog.md"), ids = new Set();
  if (fs.existsSync(f)) for (const { id } of tabela(lerTexto(f), "id")) if (ANTIGO.test(id) && SERIES.test(id)) ids.add(min(id));
  for (const n of listar(path.join(dir, "atas"))) { const m = /^(ata-\d+)-/i.exec(n); if (m) ids.add(min(m[1])); }
  for (const d of ["fatias", "epicos", "sustentacao"]) for (const n of listar(path.join(dir, d))) { const m = NO_NOME.exec(n); if (m && SERIES.test(n)) ids.add(min(m[1])); }
  return [...ids];
}

// o que o Sabiá instala ou gera: os exemplos dos textos dele não são itens da equipe. Do .sabia/local, só os loops
const FORA = /^\.sabia\/(?:framework|toolkits|fluxo|template)(?:\/|$)|^\.sabia\/instalacao\.json$|^\.sabia\/local\/(?!loop-[^/]*\.json$)/;
/** As pastas e os arquivos sob `d`, relativos à raiz, os de dentro antes da pasta que os guarda. */
function* tudoEm(raiz, d) {
  for (const n of listar(path.join(raiz, d))) {
    const rel = `${d}/${n}`; if (FORA.test(rel)) continue;
    const e = fs.lstatSync(path.join(raiz, rel));
    if (e.isDirectory()) yield* tudoEm(raiz, rel);
    if (e.isDirectory() || e.isFile()) yield { rel, pasta: e.isDirectory() };
  }
}
const lerSeTexto = (f) => { try { const b = fs.readFileSync(f); return b.length > 5_000_000 || b.includes(0) ? null : b.toString("utf8"); } catch { return null; } };
const rastreados = (raiz) => { try { return execFileSync("git", ["-C", raiz, "ls-files", "-z"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024 }).split("\0").filter(Boolean); } catch { return []; } };

/** Com uma equipe só, tudo é dela; com várias, o id sem a sigla não diz de quem é. */
const daUnica = ({ sigla, planejamento }) => Boolean(sigla) && planejamento === PLANEJAMENTO;

/** Põe a sigla nos ids que ainda não a têm. → as linhas do que mudou. */
export function acertarIds(raiz, eq) {
  const { sigla } = eq, ids = daUnica(eq) ? idsAntigos(path.join(raiz, PLANEJAMENTO)) : [];
  if (!ids.length) return [];
  const alt = `(${ids.sort((a, b) => b.length - a.length).map(esc).join("|")})`, novo = (x) => `${sigla}-${min(x)}`;
  // o endereço (https://…) e a branch gravada no status dizem o nome que ainda está no git
  const noTexto = new RegExp(`(https?://[^\\s)>"|]+|"branch":\\s*"[^"]*")|(?<=^|[^\\w-]|\\d{4}-\\d{2}-\\d{2}-|loop-)${alt}(?!\\w)`, "gim");
  const noNome = new RegExp(`^(\\d{4}-\\d{2}-\\d{2}-|loop-)?${alt}(?=-|\\.|$)`, "i");
  const marca = new RegExp(`(?<![\\w-])${alt}(?=\\s+CT-\\d)`, "gi"), linhas = [];
  let arquivos = 0, nomes = 0, testes = 0;
  const trocar = (rel, fn) => { const f = path.join(raiz, rel), t = lerSeTexto(f), n = t === null ? null : fn(t); if (n === t) return 0; fs.writeFileSync(f, n); return 1; };
  const sabia = [".sabia", ".kiro/specs", "openspec"].flatMap((d) => [...tudoEm(raiz, d)]);
  for (const { rel } of sabia.filter((x) => !x.pasta)) arquivos += trocar(rel, (t) => t.replace(noTexto, (tudo, fica, id) => (fica ? tudo : novo(id))));
  for (const rel of rastreados(raiz).filter((f) => !/^\.(sabia|agents|kiro|opencode|claude)\/|^openspec\//.test(f))) testes += trocar(rel, (t) => t.replace(marca, novo));
  for (const { rel } of sabia) {
    const n = path.posix.basename(rel), para = n.replace(noNome, (_, antes = "", id) => `${antes}${novo(id)}`); if (para === n) continue;
    const destino = path.posix.join(path.posix.dirname(rel), para);
    if (fs.existsSync(path.join(raiz, destino))) { linhas.push(`${destino} já existe: junte nele o ${rel}, à mão`); continue; }
    fs.renameSync(path.join(raiz, rel), path.join(raiz, destino)); nomes++;
  }
  return [`${ids.length} ids com a sigla (${ids[0]} → ${novo(ids[0])}…), em ${arquivos} arquivos e ${nomes} nomes${testes ? `, com as marcas CT-nn de ${testes} arquivos de teste` : ""}`, ...linhas];
}

/** Os ADRs sem a sigla no nome (0007-x.md → pab-0007-x.md), com o título e as citações ao arquivo. → [as linhas] */
export function acertarAdrs(raiz, eq) {
  if (!daUnica(eq)) return [];
  const { sigla } = eq;
  let pasta = ".sabia/adr";
  try { const { adr } = JSON.parse(lerTexto(path.join(raiz, ".sabia/config/agentes.json"))); if (typeof adr === "string") pasta = adr.replace(/\/+$/, ""); } catch { /* sem agentes.json: a pasta padrão */ }
  const nomes = listar(path.join(raiz, pasta)).filter((n) => /^\d{4}-.+\.md$/.test(n));
  if (!nomes.length) return [];
  const cita = new RegExp(`(?<![\\w-])(${nomes.map((n) => esc(n.slice(0, -3))).join("|")})(?![\\w-])`, "g");
  for (const rel of new Set([...[".sabia", ".kiro/specs", "openspec"].flatMap((d) => [...tudoEm(raiz, d)]).filter((x) => !x.pasta).map((x) => x.rel), ...nomes.map((n) => `${pasta}/${n}`)])) {
    const f = path.join(raiz, rel), t = lerSeTexto(f), doAdr = rel.startsWith(`${pasta}/`) && nomes.includes(path.posix.basename(rel));
    if (t === null) continue;
    const n = (doAdr ? t.replace(/^# (?=\d{4}\b)/m, `# ${sigla}-`) : t).replace(cita, `${sigla}-$1`);
    if (n !== t) fs.writeFileSync(f, n);
  }
  for (const n of nomes) fs.renameSync(path.join(raiz, pasta, n), path.join(raiz, pasta, `${sigla}-${n}`));
  return [`${nomes.length} ADRs com a sigla no nome (${sigla}-${nomes[0]}…)`];
}
