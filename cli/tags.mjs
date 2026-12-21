// As tags dos itens do backlog: a coluna `tags` do `backlog.md`, uma lista livre separada por vírgula, para todo tipo
// (épico, fatia, bug, sustentação). Puro, sem arquivo: o painel manda o mesmo código ao navegador (`codigoDoNavegador`),
// o servidor confere com ele antes de gravar e a `sabia tags` o usa na linha de comando.

export const MAX_TAGS = 5, MAX_TAG = 30;

/** A tag como se grava: minúsculas, sem acento, kebab-case, até 30 caracteres. Vazia → "". */
export function normalizarTag(x) {
  return String(x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, MAX_TAG).replace(/-+$/, "");
}

/** A lista da célula (ou de um array): normalizada, sem vazia e sem repetida, na ordem em que veio. */
export function normalizarTags(x) {
  const partes = Array.isArray(x) ? x : String(x ?? "").split(",");
  return [...new Set(partes.map(normalizarTag).filter(Boolean))];
}

/** A célula do backlog: as tags separadas por ", ". */
export const celulaDeTags = (tags) => normalizarTags(tags).join(", ");

/** As tags em uso no backlog (todas as linhas, terminais inclusive) e, com `releases` (as do `lerRoadmap`), nas
 *  releases e sub-releases: quantos itens e quantas releases usam cada uma, as mais usadas primeiro.
 *  → [{ tag, itens, releases }], na ordem do uso somado */
const uso = (e) => (e.itens ?? 0) + (e.releases ?? 0);
/** "3 itens", "1 release", "2 itens e 1 release". */
export const usoDaTag = (e) => [e.itens && `${e.itens} ${e.itens === 1 ? "item" : "itens"}`, e.releases && `${e.releases} ${e.releases === 1 ? "release" : "releases"}`].filter(Boolean).join(" e ") || "0 itens";
export function tagsEmUso(linhas, releases = []) {
  const n = new Map(), r = new Map();
  for (const l of linhas ?? []) for (const t of normalizarTags(l?.tags)) n.set(t, (n.get(t) ?? 0) + 1);
  for (const x of releases ?? []) for (const t of normalizarTags(x?.tags)) r.set(t, (r.get(t) ?? 0) + 1);
  return [...new Set([...n.keys(), ...r.keys()])].map((tag) => ({ tag, itens: n.get(tag) ?? 0, releases: r.get(tag) ?? 0 }))
    .sort((a, b) => uso(b) - uso(a) || a.tag.localeCompare(b.tag));
}

/** Troca a tag `de` por `para` nas linhas `| Tags | … |` do `roadmap.md` (o resto do texto fica como está).
 *  → { texto, releases } (quantas seções mudaram) */
export function juntarNoRoadmap(texto, de, para) {
  let releases = 0;
  const novo = String(texto ?? "").replace(/^(\|\s*Tags\s*\|)([^|\n]*)(\|.*)$/gim, (l, a, v, b) => {
    const ts = normalizarTags(v);
    if (!ts.includes(de)) return l;
    releases++;
    return a + " " + trocarTag(ts, de, para).join(", ") + " " + b;
  });
  return { texto: novo, releases };
}

// a distância de Damerau-Levenshtein (a troca de duas letras vizinhas conta 1)
function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    const c = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// o singular de cada palavra (relatorios → relatorio, acoes → acao, papeis → papel), para comparar
const singular = (p) => p.replace(/oes$/, "ao").replace(/aes$/, "ao").replace(/eis$/, "el").replace(/(r|z|s)es$/, "$1").replace(/s$/, "");
const raiz = (t) => t.split("-").map(singular).join("-");
const palavras = (t) => t.split("-").map(singular).sort().join("-");

/** Por que `a` e `b` (já normalizadas) parecem a mesma tag; null se não parecem. Na ordem: o singular e o plural, as
 *  mesmas palavras em outra ordem, a digitação (nenhuma letra nas tags de até 3, 1 nas de até 5, 2 nas maiores) e o
 *  começo (uma é o começo da outra, com 4 letras ou mais). */
export function motivoDeParecida(a, b) {
  if (!a || !b || a === b) return null;
  if (raiz(a) === raiz(b)) return "singular-plural";
  if (a.includes("-") && palavras(a) === palavras(b)) return "ordem";
  const curta = Math.min(a.length, b.length), limite = curta <= 3 ? 0 : curta <= 5 ? 1 : 2;
  if (limite && Math.abs(a.length - b.length) <= limite && distancia(a, b) <= limite) return "digitacao";
  const [c, l] = a.length < b.length ? [a, b] : [b, a];
  if (c.length >= 4 && l.startsWith(c) && (l[c.length] === "-" || l.length - c.length >= 3)) return "comeco";
  return null;
}
const ORDEM = ["singular-plural", "ordem", "digitacao", "comeco"];

/** As tags gravadas que parecem `nova` (até 3: pelo motivo e, no empate, as mais usadas). A própria tag já gravada
 *  não tem parecida: não é nova. `existentes` é a saída de `tagsEmUso`. → [{ tag, itens, motivo }] */
export function tagsParecidas(nova, existentes, max = 3) {
  const t = normalizarTag(nova);
  if (!t || existentes.some((e) => e.tag === t)) return [];
  return existentes.map((e) => ({ ...e, motivo: motivoDeParecida(t, e.tag) })).filter((e) => e.motivo)
    .sort((a, b) => ORDEM.indexOf(a.motivo) - ORDEM.indexOf(b.motivo) || uso(b) - uso(a)).slice(0, max);
}

/** Os pares de tags gravadas que parecem a mesma (para juntar): a menos usada aponta para a mais usada.
 *  → [{ de, para, motivo }] */
export function paresParecidos(existentes) {
  const out = [];
  existentes.forEach((a, i) => existentes.slice(i + 1).forEach((b) => {
    const motivo = motivoDeParecida(a.tag, b.tag);
    if (motivo) out.push(uso(b) > uso(a) ? { de: a.tag, para: b.tag, motivo } : { de: b.tag, para: a.tag, motivo });
  }));
  return out;
}

/** Confere a lista que a pessoa quer gravar: o limite de tags e, das novas (as que ninguém usa ainda), as que têm
 *  parecida e não vieram em `confirmadas`. → { tags, novas, pendentes: [{ tag, parecidas }] }; lança se passou do limite. */
export function conferirTags(pedidas, existentes, confirmadas = []) {
  const tags = normalizarTags(pedidas), ok = new Set(normalizarTags(confirmadas));
  if (tags.length > MAX_TAGS) throw new Error(`até ${MAX_TAGS} tags por item`);
  const novas = tags.filter((t) => !existentes.some((e) => e.tag === t));
  const pendentes = novas.filter((t) => !ok.has(t)).map((tag) => ({ tag, parecidas: tagsParecidas(tag, existentes) })).filter((x) => x.parecidas.length);
  return { tags, novas, pendentes };
}

/** A mensagem da tag nova com parecida, para a recusa do servidor e para o agente. */
export const textoDasPendentes = (pendentes) => pendentes.map((p) => `"${p.tag}" parece ${p.parecidas.map((x) => `"${x.tag}" (${usoDaTag(x)})`).join(" ou ")}`).join("; ")
  + ": use a que já existe ou confirme a nova";

/** Troca a tag `de` por `para` na lista (sem repetir). */
export const trocarTag = (tags, de, para) => normalizarTags(normalizarTags(tags).map((t) => (t === de ? para : t)));

// O campo de tags no navegador: enquanto a pessoa digita, mostra em `caixa`, para cada tag nova com parecidas, as
// parecidas (o clique troca pela que já existe) e o "criar a nova" (que a confirma). Nunca troca sozinho.
// → { tags(), confirmadas(), pendentes() }
function ligarCampoDeTags(input, caixa, existentes) {
  const conf = new Set(), esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const tags = () => normalizarTags(input.value);
  const novas = () => tags().filter((t) => !existentes.some((e) => e.tag === t));
  const pendentes = () => novas().filter((t) => !conf.has(t)).map((tag) => ({ tag, parecidas: tagsParecidas(tag, existentes) })).filter((x) => x.parecidas.length);
  const desenhar = () => {
    const ps = pendentes();
    caixa.hidden = !ps.length;
    caixa.innerHTML = ps.map((p) => '<li><b>' + esc(p.tag) + "</b> parece " + p.parecidas.map((x) => '<button type="button" class="tag-usar" data-de="' + esc(p.tag) + '" data-para="' + esc(x.tag) + '">' + esc(x.tag) + " <small>" + usoDaTag(x) + "</small></button>").join(" ")
      + ' · <button type="button" class="tag-nova" data-tag="' + esc(p.tag) + '">criar a nova</button></li>').join("");
  };
  caixa.addEventListener("click", (e) => {
    const u = e.target.closest(".tag-usar"), n = e.target.closest(".tag-nova");
    if (u) input.value = normalizarTags(tags().map((t) => (t === u.dataset.de ? u.dataset.para : t))).join(", ");
    else if (n) conf.add(n.dataset.tag);
    else return;
    desenhar(); input.focus();
  });
  input.addEventListener("input", desenhar);
  input.addEventListener("change", desenhar);
  desenhar();
  return { tags, confirmadas: () => novas().filter((t) => conf.has(t)), pendentes };
}

/** O <script> das tags no navegador: `window.sabiaTags` com a normalização, as parecidas e o campo (a mesma regra que o
 *  servidor confere antes de gravar). */
export const scriptDasTags = () => `window.sabiaTags = (() => {\nconst MAX_TAG = ${MAX_TAG}, ORDEM = ${JSON.stringify(ORDEM)};\n`
  + `const singular = ${singular.toString()}, raiz = ${raiz.toString()}, palavras = ${palavras.toString()}, uso = ${uso.toString()}, usoDaTag = ${usoDaTag.toString()};\n`
  + [normalizarTag, normalizarTags, distancia, motivoDeParecida, tagsParecidas, ligarCampoDeTags].map((f) => f.toString()).join("\n")
  + "\nreturn { normalizarTag, normalizarTags, tagsParecidas, ligarCampoDeTags, usoDaTag };\n})();";
