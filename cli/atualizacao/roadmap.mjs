// O roadmap.md das equipes: a tabela vira uma seção por release, a lista de itens de cada release vai para a coluna do backlog, e as releases ganham o `Depende de`.
import { ID_ITEM } from "../projeto/ids.mjs";
import { normalizarTags } from "../projeto/tags.mjs";
import { celulas, editarTabela, semValor, tabela } from "../projeto/tabela.mjs";
import { lerRoadmap, releasesDosItens } from "../projeto/releases.mjs";
import { dependeDasReleases, redeDe } from "../calculo/rede.mjs";
import { minusculas } from "../projeto/texto.mjs";

/** O roadmap em tabela (Release | Objetivo | Épicos | Previsão): uma seção por release, com os épicos na lista `### Itens`, que o acerto
 *  seguinte leva ao backlog. O Início e o Fim ficam com a pessoa: a Previsão antiga era texto livre. → { texto, avisos } ou nulo. */
export function tabelaParaSecoes(texto) {
  const antigas = tabela(texto, "Release").filter((l) => !semValor(l.Release));
  if (!antigas.length) return null;
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === "Release"), avisos = [];
  let j = i; while (j < ls.length && ls[j].trim().startsWith("|")) j++;
  const secoes = antigas.map((l) => {
    const epicos = (l["Épicos"] ?? "").split(" · ").map((x) => x.trim()).filter((x) => x && !semValor(x)), ids = epicos.filter((x) => ID_ITEM.test(x)), soltos = epicos.filter((x) => !ID_ITEM.test(x));
    avisos.push(`${l.Release}: ponha o Início e o Fim${semValor(l["Previsão"]) ? "" : ` (a Previsão era "${l["Previsão"]}")`}${soltos.length ? `; saiu "${soltos.join(" · ")}", que não é item` : ""}`);
    return [`## ${l.Release}`, "", "| Campo | Valor |", "|---|---|", `| Objetivos | ${semValor(l.Objetivo) ? "" : l.Objetivo} |`, "| Início | |", "| Fim | |", "| Concluída em | |", "", ...(ids.length ? ["### Itens", ...ids.map((id) => `- ${id}`), ""] : [])].join("\n");
  });
  return { texto: [...ls.slice(0, i), ...secoes.flatMap((x) => x.split("\n")), ...ls.slice(j)].join("\n").replace(/\n{3,}/g, "\n\n").replace(/\n*$/, "\n"), avisos };
}

/** O que cada release tem no arquivo e não tem mais: → [{ release, ids, tags }]. */
function listasDe(roadmap) {
  const out = []; let r = null, naLista = false;
  for (const l of roadmap.split("\n")) {
    const h2 = l.match(/^## (.+?)\s*$/);
    if (h2) { r = { release: h2[1], ids: [], tags: [] }; out.push(r); naLista = false; continue; }
    if (/^### /.test(l)) { naLista = /^### itens\s*$/i.test(l); continue; }
    if (!r) continue;
    const id = naLista && idDaLista(l);
    if (id && ID_ITEM.test(id)) r.ids.push(id);
    else if (/^\|\s*tags\s*\|/i.test(l) && !semValor(celulas(l)[1])) r.tags = normalizarTags(celulas(l)[1]);
  }
  return out;
}
const daLista = (l) => l.replace(/^\s*[-*]\s+/, ""), idDaLista = (l) => (/^\s*[-*]\s/.test(l) ? daLista(l).split(/\s/)[0].replace(/[`*]/g, "") : null);

/** Os itens das releases passam das listas `### Itens` do roadmap.md para a coluna `release` do backlog.md (a fatia sem
 *  release própria recebe a do épico; o item em duas listas fica na primeira), e as listas e o campo Tags saem do roadmap. O que a lista
 *  cita e o backlog não tem, e o item da release que tem sub-releases, ficam nela. → { roadmap, backlog, por: [{ release, ids }],
 *  tags: [{ release, tags }], ficou: [ids e textos] } ou nulo quando não há o que passar. */
export function releasesParaColuna(roadmap, backlog) {
  if (!/^### itens\s*$/im.test(roadmap) && !/^\|\s*tags\s*\|/im.test(roadmap)) return null;
  const listas = listasDe(roadmap), tags = listas.filter((r) => r.tags.length).map(({ release, tags: ts }) => ({ release, tags: ts })), naLista = new Map();
  for (const r of listas) for (const id of r.ids) if (!naLista.has(minusculas(id))) naLista.set(minusculas(id), r.release);
  const linhas = tabela(backlog, "id"), { de } = releasesDosItens(lerRoadmap(roadmap), linhas.map((l) => ({ id: l.id, pai: semValor(l.pai) ? null : l.pai, release: semValor(l.release) ? naLista.get(minusculas(l.id)) ?? null : l.release })));
  const mudam = new Map(linhas.filter((l) => semValor(l.release) && de.has(minusculas(l.id))).map((l) => [l.id, de.get(minusculas(l.id))]));
  const novo = mudam.size ? editarTabela(backlog, "id", (ls) => { for (const l of ls) if (mudam.has(l.id)) l.release = mudam.get(l.id); }) : backlog;
  const passou = new Set(tabela(novo, "id").filter((l) => !semValor(l.release)).map((l) => minusculas(l.id))), ficou = [], out = [];
  let lista = null;
  const fecha = () => { if (lista?.resto.length) out.push(lista.titulo, ...lista.resto, ""); lista = null; };
  for (const l of roadmap.split("\n")) {
    if (/^### itens\s*$/i.test(l)) { fecha(); lista = { titulo: l, resto: [] }; continue; }
    if (lista && /^#{1,3} /.test(l)) fecha();
    if (lista) { if (l.trim() && !passou.has(minusculas(idDaLista(l)))) { lista.resto.push(l); ficou.push(daLista(l).trim()); } continue; }
    if (/^\|\s*tags\s*\|/i.test(l)) continue;
    out.push(l);
  }
  fecha();
  const por = listas.map((r) => ({ release: r.release, ids: [...mudam].filter(([, x]) => x === r.release).map(([id]) => id) })).filter((x) => x.ids.length);
  return { roadmap: out.join("\n").replace(/\n{3,}/g, "\n\n").replace(/\n*$/, "\n"), backlog: novo, por, tags, ficou };
}

/** O roadmap.md de antes da 3.8.1, sem nenhum `Depende de`: o campo de cada release, pelas precedências dos itens.
 *  `itens`: os da rede, com a `release`. → { texto, postos: [[release, [nomes]]] } ou nulo, sem o que preencher. */
export function preencherDependes(texto, releases, itens) {
  if (!releases.length || releases.some((r) => r.depende?.length)) return null;
  const rel = new Map(itens.map((x) => [x.id, x.release])), pares = [...redeDe(itens).deps].flatMap(([id, ds]) => ds.map((d) => [rel.get(d), rel.get(id)])).filter(([a, b]) => a && b && a !== b);
  const postos = [...dependeDasReleases(releases.map((r) => r.release), pares)].filter(([, ds]) => ds.length), por = new Map(postos.map(([r, ds]) => [minusculas(r), ds]));
  if (!postos.length) return null;
  let atual = null;
  const linhas = texto.split("\n").flatMap((l) => {
    const h = l.match(/^##\s+(.+?)\s*$/); if (h) atual = minusculas(h[1]);
    return /^\|\s*Objetivos\s*\|/i.test(l) && por.has(atual) ? [l, `| Depende de | ${por.get(atual).join(", ")} |`] : [l];
  });
  return { texto: linhas.join("\n"), postos };
}

