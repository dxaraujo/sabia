// Cada fatia e cada bug na pasta própria, `fatias/<id>-<slug>/`: a ficha, que ficava solta em fatias/; os requisitos, de `fatias/<id>/`; e o
// status, a pesquisa, o CT.csv e os protótipos, que ficavam na pasta da spec. Na spec fica o que o Kiro ou o OpenSpec exige.
import fs from "node:fs";
import path from "node:path";
import { idDoNome, nomeDoId } from "../projeto/equipes.mjs";
import { ID_ITEM } from "../projeto/ids.mjs";
import { pastasDaSpec } from "../projeto/spec.mjs";
import { itensDoBacklog } from "../calculo/roadmap.mjs";
import { lerTexto, slugDe } from "../projeto/texto.mjs";

/** O que sai da pasta da spec. */
export const DA_FATIA = ["status.json", "research.md", "CT.csv", "prototipos"];
const nomes = (d) => { try { return fs.readdirSync(d).sort(); } catch { return []; } };
const ehPasta = (f) => { try { return fs.statSync(f).isDirectory(); } catch { return false; } };
const posix = (f) => f.split(path.sep).join("/");
/** Os arquivos de um caminho, que pode ser um arquivo ou uma pasta, relativos à raiz. */
const arquivosDe = (raiz, rel) => (ehPasta(path.join(raiz, rel)) ? nomes(path.join(raiz, rel)).flatMap((n) => arquivosDe(raiz, `${rel}/${n}`)) : [rel]);

/** A pasta da spec de onde saem os arquivos da fatia: a do projeto antes da arquivada, e a arquivada mais nova. As outras ficam, com o aviso. */
function specDaFatia(raiz, id, avisos) {
  const tem = (p) => DA_FATIA.some((n) => fs.existsSync(path.join(raiz, p.pasta, n)));
  const doProjeto = pastasDaSpec(raiz, id).filter((p) => p.origem === "projeto"), arquivadas = pastasDaSpec(raiz, id).filter((p) => p.origem === "arquivada").reverse();
  const [escolhida, ...outras] = [...doProjeto, ...arquivadas].filter(tem);
  for (const o of outras) avisos.push(`${o.pasta}: há outra spec do ${id}, ${escolhida.pasta}, e a pasta da fatia levou a dela; confira e apague o que sobra`);
  return escolhida;
}

/** O que muda de lugar numa equipe. → [[de, para]], arquivo por arquivo */
function mudancas(raiz, plan, avisos) {
  const backlog = path.join(raiz, plan, "backlog.md"), dir = `${plan}/fatias`; if (!fs.existsSync(backlog)) return [];
  return itensDoBacklog(lerTexto(backlog)).filter((l) => ["fatia", "bug"].includes(l.tipo)).flatMap(({ id: escrito, titulo }) => {
    // a spec é do projeto todo e se acha pelo prefixo: sem a sigla, o ft-001 de uma equipe levaria o da outra
    if (!ID_ITEM.test(escrito)) { avisos.push(`${plan}/backlog.md: ${escrito} está sem a sigla da equipe; ponha a sigla e rode npx sabia atualizar de novo (os arquivos dele ficaram onde estavam)`); return []; }
    const id = escrito.toLowerCase(), todos = nomes(path.join(raiz, dir)), dela = todos.filter((n) => nomeDoId(n, id));
    // a ficha sem o slug no nome também é dela
    const solta = dela.find((n) => n.endsWith(".json")) ?? todos.find((n) => n.toLowerCase() === `${id}.json`);
    const comSlug = solta && nomeDoId(solta, id) ? solta.slice(0, -5) : null;
    const pasta = `${dir}/${dela.find((n) => ehPasta(path.join(raiz, dir, n))) ?? comSlug ?? `${id}-${slugDe(titulo ?? "")}`}`;
    const ficha = `${pasta}/${path.posix.basename(pasta)}.json`;
    if (solta && `${dir}/${solta}` !== ficha && comSlug && comSlug !== path.posix.basename(pasta)) avisos.push(`${dir}/${solta}: entrou em ${pasta} com o nome da pasta`);
    const spec = specDaFatia(raiz, id, avisos), daSpec = spec ? DA_FATIA.map((n) => [`${spec.pasta}/${n}`, `${pasta}/${n}`]) : [];
    const dosRequisitos = nomes(path.join(raiz, dir, id)).map((n) => [`${dir}/${id}/${n}`, `${pasta}/${n}`]);
    return [...(solta ? [[`${dir}/${solta}`, ficha]] : []), ...dosRequisitos, ...daSpec]
      .filter(([de]) => fs.existsSync(path.join(raiz, de))).flatMap(([de, para]) => arquivosDe(raiz, de).map((f) => [f, para + f.slice(de.length)]));
  });
}

/** Os Markdown do projeto, em que um link pode apontar para o que mudou de lugar. Ficam de fora o git, as dependências e as
 *  pastas do Sabiá que não são do projeto. */
const PULA = /^(\.git|node_modules|\.sabia\/(local|framework|toolkits))$/;
function comLinks(raiz, rel = "") {
  return nomes(path.join(raiz, rel)).flatMap((n) => {
    const f = rel ? `${rel}/${n}` : n;
    if (PULA.test(f) || (n === "node_modules" || n === ".git")) return [];
    return ehPasta(path.join(raiz, f)) ? comLinks(raiz, f) : f.endsWith(".md") ? [f] : [];
  });
}

/** As pastas que mudaram inteiras (a dos protótipos, uma versão dela, a antiga dos requisitos): a de antes já não existe, e o
 *  que estava nela foi todo para a mesma pasta nova. → [[de, para]] */
function pastasQueMudaram(raiz, novoDe) {
  const par = new Map();
  for (const [de, para] of novoDe) {
    let a = path.posix.dirname(de), b = path.posix.dirname(para);
    while (a !== "." && b !== "." && path.posix.basename(a) === path.posix.basename(b) && !fs.existsSync(path.join(raiz, a))) { par.set(a, b); a = path.posix.dirname(a); b = path.posix.dirname(b); }
    if (a !== "." && !fs.existsSync(path.join(raiz, a)) && !par.has(a)) par.set(a, b);
  }
  return par;
}

/** As formas de link: [t](alvo), com o título ou os <…>; a definição [ref]: alvo; e o href e o src do HTML. */
const LINKS = [/(\]\(\s*<?)([^)\s#>]+)(#[^)\s>]*)?(>?(?:\s+"[^"]*")?\s*\))/g, /^(\s{0,3}\[[^\]]+\]:\s*<?)([^\s#>]+)(#[^\s>]*)?(>?(?=\s|$))/gm,
  /(\b(?:href|src)=")([^"#]+)(#[^"]*)?(")/g];

/** Refaz os links: os relativos e os a partir da raiz (`/…`) que apontam para o que mudou, e os de dentro do que mudou. O caminho
 *  citado só no texto não muda: o aviso diz onde. `novoDe`: o caminho de antes → o de hoje. → [aviso] */
function acertarLinks(raiz, novoDe) {
  const antesDe = new Map([...novoDe].map(([de, para]) => [para, de])), pastas = pastasQueMudaram(raiz, novoDe), avisos = [];
  const hojeDe = (antigo) => {
    const sem = antigo.replace(/\/$/, ""), barra = sem === antigo ? "" : "/";
    if (novoDe.has(sem)) return novoDe.get(sem);
    // a ficha que o texto ainda chama de .md é a de hoje, em JSON
    if (novoDe.has(sem.replace(/\.md$/, ".json"))) return novoDe.get(sem.replace(/\.md$/, ".json"));
    const p = [...pastas.keys()].filter((d) => sem === d || sem.startsWith(`${d}/`)).sort((x, y) => y.length - x.length)[0];
    return p ? pastas.get(p) + sem.slice(p.length) + barra : null;
  };
  const antigos = [...novoDe.keys(), ...pastas.keys()].sort((x, y) => y.length - x.length);
  for (const f of comLinks(raiz)) {
    const doTexto = path.posix.dirname(antesDe.get(f) ?? f), cru = fs.readFileSync(path.join(raiz, f), "utf8");
    const novo = LINKS.reduce((t, re) => t.replace(re, (tudo, abre, alvo, ancora = "", fecha) => {
      if (/^[a-z][a-z+.-]*:/i.test(alvo) || alvo.startsWith("//")) return tudo;
      if (alvo.startsWith("/")) { const h = hojeDe(alvo.slice(1)); return h ? `${abre}/${h}${ancora}${fecha}` : tudo; }
      const antigo = path.posix.normalize(`${doTexto}/${alvo}`), hoje = hojeDe(antigo) ?? antigo;
      if (hoje === antigo && !antesDe.has(f)) return tudo;
      return `${abre}${path.posix.relative(path.posix.dirname(f), hoje.replace(/\/$/, "")) || "."}${hoje.endsWith("/") ? "/" : ""}${ancora}${fecha}`;
    }), cru);
    if (novo !== cru) fs.writeFileSync(path.join(raiz, f), novo);
    const citado = antigos.find((a) => new RegExp(`(?<![\\w./-])${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w.-])`).test(novo));
    if (citado) avisos.push(`${f}: o texto ainda cita ${citado}, que agora é ${hojeDe(citado)}; só os links foram refeitos`);
  }
  return avisos;
}

/** Tira a pasta que ficou vazia, e as de cima que ficarem. */
function tirarVazias(raiz, rel) {
  if (!ehPasta(path.join(raiz, rel)) || nomes(path.join(raiz, rel)).length || !/\/(fatias|specs|changes|archive)\/./.test(`/${rel}`)) return;
  fs.rmdirSync(path.join(raiz, rel)); tirarVazias(raiz, path.posix.dirname(rel));
}

/** Leva os arquivos de cada fatia à pasta dela. O que já existe no lugar novo fica, e o aviso diz. → { itens: [id], avisos } */
export function pastasDasFatias(raiz, plan) {
  const novoDe = new Map(), avisos = [];
  for (const [de, para] of mudancas(raiz, plan, avisos)) {
    if (fs.existsSync(path.join(raiz, para))) { avisos.push(`${de}: já existe o ${para}; confira e apague o que sobra`); continue; }
    fs.mkdirSync(path.dirname(path.join(raiz, para)), { recursive: true });
    fs.renameSync(path.join(raiz, de), path.join(raiz, para)); novoDe.set(de, para);
    tirarVazias(raiz, path.posix.dirname(de));
  }
  if (novoDe.size) avisos.push(...acertarLinks(raiz, novoDe));
  return { itens: [...new Set([...novoDe.values()].map((f) => idDoNome(f.slice(`${plan}/fatias/`.length).split("/")[0])))], avisos };
}
