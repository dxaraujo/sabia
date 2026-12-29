// molde.mjs — o molde da migração: em que grupo (a fase ou o fluxo) e em que categoria (a etapa) entra cada parte da extração. Os
// nomes são do projeto, nunca do Sabiá. A grade grupo × categoria mostra a casa vazia, que é pergunta, e a grande demais.
import { idsDoTexto } from "./reversa.mjs";
import { tabela, valorSemMarcas } from "../projeto/tabela.mjs";
import { plural } from "../projeto/texto.mjs";

const chave = (x) => valorSemMarcas(x).toLowerCase();
/** De onde podem vir os grupos. */
export const MODOS = { "processo no destino": "os processos e módulos do sistema novo", "processo na origem": "as partes da extração", "arquivos no destino": "o Onde do confronto", "arquivos na origem": "a evidência de cada regra" };
const modoDe = (x) => Object.keys(MODOS).find((m) => chave(m) === chave(x)) ?? null;
/** O arquivo de um lugar ("src/LimiteService.java:18, X:3" → "LimiteService.java"). */
const arquivoDe = (lugar) => { const p = valorSemMarcas(lugar).split(/[\s,;()]+/).find((x) => /^[\w$./-]*[A-Za-z][\w$.-]*(?::\d|\.\w|$)/.test(x) && /[./:]|[a-z][A-Z]/.test(x)); return p ? p.replace(/:.*$/, "").split("/").filter(Boolean).at(-1) ?? "" : ""; };

/** → { modo, grupos: [{ nome, depende, leva }], categorias: [{ nome, depende, oque }], partes: [{ parte, grupo, categoria }],
 *  vazias: [{ grupo, categoria, resposta }] } */
export function lerMolde(texto) {
  const nomesDe = (x) => valorSemMarcas(x).split(/,\s*/).filter(Boolean);
  return { modo: valorSemMarcas(/^\*\*Agrupar por:\*\*\s*(.+)$/m.exec(texto)?.[1]).toLowerCase() || null,
    grupos: tabela(texto, "Grupo").filter((l) => valorSemMarcas(l.Grupo) && "Leva" in l).map((l) => ({ nome: valorSemMarcas(l.Grupo), depende: nomesDe(l["Depende de"]), leva: valorSemMarcas(l.Leva) })),
    categorias: tabela(texto, "Categoria").filter((l) => valorSemMarcas(l.Categoria) && "O que entra" in l).map((l) => ({ nome: valorSemMarcas(l.Categoria), depende: nomesDe(l["Depende de"]), oque: valorSemMarcas(l["O que entra"]) })),
    partes: tabela(texto, "Parte da extração").filter((l) => valorSemMarcas(l["Parte da extração"])).map((l) => ({ parte: valorSemMarcas(l["Parte da extração"]), grupo: valorSemMarcas(l.Grupo), categoria: valorSemMarcas(l.Categoria) })),
    vazias: tabela(texto, "Casa vazia").filter((l) => valorSemMarcas(l["Casa vazia"])).map((l) => { const [grupo, categoria] = valorSemMarcas(l["Casa vazia"]).split(/\s+·\s+/); return { grupo, categoria: categoria ?? "", resposta: valorSemMarcas(l.Resposta) }; }) };
}

/** As casas do molde com o id de cada uma: [{ id: "CASA-01", grupo, categoria }]. A que ainda não tem ganha o próximo livre. */
export function casasDoMolde(texto) {
  const m = lerMolde(texto), out = tabela(texto, "Casa").filter((l) => /^CASA-\d+$/i.test(valorSemMarcas(l.Casa))).map((l) => ({ id: valorSemMarcas(l.Casa).toUpperCase(), grupo: valorSemMarcas(l.Grupo), categoria: valorSemMarcas(l.Categoria) }));
  let n = Math.max(0, ...out.map((c) => Number(c.id.slice(5))));
  for (const g of m.grupos) for (const c of m.categorias) if (!out.some((x) => chave(x.grupo) === chave(g.nome) && chave(x.categoria) === chave(c.nome))) out.push({ id: `CASA-${String(++n).padStart(2, "0")}`, grupo: g.nome, categoria: c.nome });
  return out;
}
/** O molde com a tabela Casas em dia; null se já está. */
export function comIdNasCasas(texto) {
  const casas = casasDoMolde(texto), cel = (x) => x.replace(/(?<!\\)\|/g, "\\|");
  if (!casas.length || tabela(texto, "Casa").length === casas.length) return null;
  const linhas = `| Casa | Grupo | Categoria |\n|---|---|---|\n${casas.map((c) => `| ${c.id} | ${cel(c.grupo)} | ${cel(c.categoria)} |\n`).join("")}`;
  const ls = texto.split("\n"), i = ls.findIndex((l) => /^\|\s*Casa\s*\|/.test(l));
  if (i < 0) return `${texto.trimEnd()}\n\n## Casas\n\n${linhas}`;
  let f = i; while (ls[f + 1]?.trim().startsWith("|")) f++;
  ls.splice(i, f - i + 1, ...linhas.trimEnd().split("\n"));
  return ls.join("\n");
}

function errosDoMolde(m) {
  const erros = [], tem = (xs, n) => xs.some((x) => chave(x.nome) === chave(n));
  if (!modoDe(m.modo)) erros.push(`Agrupar por: ${m.modo ?? "falta"} (é um destes: ${Object.keys(MODOS).join(" · ")})`);
  for (const [nome, xs] of [["grupo", m.grupos], ["categoria", m.categorias]]) {
    if (!xs.length) erros.push(`o molde não tem ${nome === "grupo" ? "os grupos" : "as categorias"}`);
    for (const x of xs) {
      if (xs.filter((y) => chave(y.nome) === chave(x.nome)).length > 1 && xs.find((y) => chave(y.nome) === chave(x.nome)) === x) erros.push(`${nome} ${x.nome} aparece duas vezes`);
      for (const d of x.depende) if (!tem(xs, d)) erros.push(`${x.nome} depende de ${d}, que não é ${nome === "grupo" ? "um grupo" : "uma categoria"}`);
      const anda = (n, visto) => visto.includes(chave(n)) ? chave(n) === chave(x.nome) : (xs.find((y) => chave(y.nome) === chave(n))?.depende ?? []).some((d) => anda(d, [...visto, chave(n)]));
      if (anda(x.nome, [])) erros.push(`${x.nome} depende de si mesmo, em volta`);
    }
  }
  const vistas = new Set();
  for (const p of m.partes) {
    if (vistas.has(chave(p.parte))) erros.push(`${p.parte} aparece duas vezes em Onde cada parte entra`);
    vistas.add(chave(p.parte));
    if (!tem(m.grupos, p.grupo)) erros.push(`${p.parte}: o grupo ${p.grupo || "(vazio)"} não existe`);
    if (!tem(m.categorias, p.categoria)) erros.push(`${p.parte}: a categoria ${p.categoria || "(vazia)"} não existe`);
  }
  return erros;
}

/** Em que casa cai cada regra: a linha com o id dela vence a do arquivo (o do destino ou o da origem), que vence a da parte da
 *  extração. → { casas: Map("grupo · categoria" → [regra]), de: Map(id → { grupo, categoria }), sem: [regra], desconhecidas: [parte] } */
export function classificar(ext, molde) {
  const porId = new Map(), porArquivo = new Map(), porUnit = new Map(), units = new Set(ext.units.map((u) => chave(u.nome))), usadas = new Set();
  const regras = ext.regras.filter((r) => !r.riscada), ids = new Set(regras.map((r) => r.id));
  for (const p of molde.partes) {
    const nome = chave(p.parte), dela = [p.parte, ...idsDoTexto(p.parte)].flatMap((x) => (ids.has(x) ? [x] : (ext.apelidos.get(x) ?? []).filter((y) => ids.has(y))));
    if (units.has(nome) || nome === "sem unit") porUnit.set(nome, p);
    else if (dela.length) { usadas.add(p); for (const id of dela) porId.set(id, p); }
    else porArquivo.set(chave(arquivoDe(p.parte) || p.parte).replace(/\.\w+$/, ""), p);
  }
  const casas = new Map(), de = new Map(), sem = [], doArquivo = (x) => porArquivo.get(chave(arquivoDe(x)).replace(/\.\w+$/, ""));
  for (const r of regras) {
    const p = porId.get(r.id) ?? (r.destino?.onde && doArquivo(r.destino.onde)) ?? (r.evidencia && doArquivo(r.evidencia)) ?? null, q = p || porUnit.get(chave(r.unit ?? "sem unit"));
    if (!q) { sem.push(r); continue; }
    usadas.add(q);
    const g = molde.grupos.find((x) => chave(x.nome) === chave(q.grupo)), c = molde.categorias.find((x) => chave(x.nome) === chave(q.categoria));
    if (!g || !c) { sem.push(r); continue; }
    const casa = `${g.nome} · ${c.nome}`;
    casas.set(casa, [...(casas.get(casa) ?? []), r]); de.set(r.id, { grupo: g.nome, categoria: c.nome });
  }
  return { casas, de, sem, desconhecidas: molde.partes.filter((p) => !usadas.has(p) && !(units.has(chave(p.parte)) || chave(p.parte) === "sem unit")).map((p) => p.parte) };
}

/** A grade: { erros, linhas: [{ grupo, casas: [n], total }], categorias, vazias: ["grupo · categoria"] (as sem resposta), grandes, sem,
 *  desconhecidas, casas, de }. Grande é a casa com mais de 40 regras e mais que o dobro da média das outras. */
export function gradeDe(ext, molde) {
  const erros = errosDoMolde(molde), c = classificar(ext, molde), n = (g, k) => c.casas.get(`${g.nome} · ${k.nome}`)?.length ?? 0;
  const linhas = molde.grupos.map((g) => ({ grupo: g.nome, casas: molde.categorias.map((k) => n(g, k)), total: molde.categorias.reduce((a, k) => a + n(g, k), 0) }));
  const respondida = (g, k) => molde.vazias.some((v) => v.resposta && chave(v.grupo) === chave(g.nome) && (!v.categoria || v.categoria === "*" || chave(v.categoria) === chave(k.nome)));
  const vazias = molde.grupos.flatMap((g) => molde.categorias.filter((k) => !n(g, k) && !respondida(g, k)).map((k) => `${g.nome} · ${k.nome}`)), cheias = [...c.casas].map(([casa, rs]) => [casa, rs.length]);
  const grandes = cheias.filter(([casa, q]) => { const outras = cheias.filter(([x]) => x !== casa); return q > 40 && outras.length && q > 2 * outras.reduce((a, [, y]) => a + y, 0) / outras.length; }).map(([casa, q]) => ({ casa, regras: q }));
  return { erros, modo: molde.modo, categorias: molde.categorias.map((k) => k.nome), linhas, vazias, grandes, sem: c.sem, desconhecidas: c.desconhecidas, casas: c.casas, de: c.de };
}

/** O que a extração e o destino oferecem para agrupar, pelos quatro modos: { recomendado, modos: { modo: [{ nome, regras }] } }. Sem
 *  o módulo novo no confronto, `processo no destino` traz os nomes, sem a conta. */
export function sugestoesDe(ext, alvo) {
  const vivas = ext.regras.filter((r) => !r.riscada), conta = (f) => [...vivas.reduce((m, r) => { const k = f(r); return k ? m.set(k, (m.get(k) ?? 0) + 1) : m; }, new Map())].map(([nome, regras]) => ({ nome, regras })).sort((a, b) => b.regras - a.regras);
  const modos = { "processo no destino": [...new Set((alvo?.modulos ?? []).map((m) => m.para).filter((p) => p && !p.startsWith("(")))].map((nome) => ({ nome, regras: null })), "processo na origem": conta((r) => r.unit ?? "sem unit"), "arquivos no destino": conta((r) => arquivoDe(r.destino?.onde ?? "")), "arquivos na origem": conta((r) => arquivoDe(r.evidencia)) };
  return { recomendado: ext.destino || modos["processo no destino"].length ? "processo no destino" : "processo na origem", modos };
}

export function textoDaGrade(g) {
  if (g.erros.length) return g.erros.map((e) => `✗ ${e}`).join("\n");
  const linhas = [["", ...g.categorias, "total"], ...g.linhas.map((l) => [l.grupo, ...l.casas.map((n) => n || "·"), l.total])], larg = linhas[0].map((_, i) => Math.max(...linhas.map((l) => String(l[i]).length)));
  const porParte = [...g.sem.reduce((m, r) => m.set(r.unit ?? "sem unit", (m.get(r.unit ?? "sem unit") ?? 0) + 1), new Map())];
  return [`Agrupado por ${g.modo}`, "", ...linhas.map((l) => l.map((c, i) => (i ? String(c).padStart(larg[i]) : String(c).padEnd(larg[i]))).join("  ").trimEnd()), "",
    ...g.vazias.map((v) => `? ${v}: não muda nada aqui, ou ninguém olhou?`), ...g.grandes.map((x) => `! ${x.casa} tem ${x.regras} regras: divida a categoria antes de fazer os itens`),
    ...(g.sem.length ? [`✗ ${plural(g.sem.length, "regra", "regras")} fora do molde: ${porParte.map(([u, n]) => `${u} (${n})`).join(", ")}`] : []), ...(g.desconhecidas.length ? [`! no molde e não na extração: ${g.desconhecidas.join(", ")}`] : [])].join("\n").trimEnd();
}

export function textoDasSugestoes(s, { modo = null } = {}) {
  if (modo && !modoDe(modo)) throw new Error(`agrupar por "${modo}" não existe: ${Object.keys(MODOS).join(" · ")}`);
  const mostra = modo ? [modoDe(modo)] : Object.keys(MODOS), max = modo ? 200 : 12;
  return [`Sem o molde ainda. Recomendado: agrupar por ${s.recomendado}`, ...mostra.flatMap((m) => ["", `${m} — ${MODOS[m]}`, ...(s.modos[m].length ? s.modos[m].slice(0, max).map((x) => `  ${x.nome}${x.regras == null ? "" : ` (${x.regras})`}`) : ["  a extração não diz: pergunte à pessoa"]), ...(s.modos[m].length > max ? [`  … e mais ${s.modos[m].length - max}: --por "${m}"`] : [])]),
    "", "escreva o molde em <planejamento>/molde-migracao.md (template sa-planejamento/molde-migracao.md) e rode de novo"].join("\n");
}
