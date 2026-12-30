// Os cenários da fatia, em Gherkin (`# language: pt`), no `.feature` da pasta dela. A ficha só diz o nome do arquivo; cada
// Cenário leva a tag `@CT-nnn`, a mesma da linha do `CT.csv`, e `@HF-<id>:<h.n>` quando vem de um critério da história.
import fs from "node:fs";
import path from "node:path";
import { lerTexto } from "./texto.mjs";

/** O nome do cenário pelo número: CT-001. */
export const nomeCt = (n) => `CT-${String(n).padStart(3, "0")}`;
/** As colunas do `CT.csv`, nesta ordem. */
const COLUNAS_DO_CT = ["ct", "cenario", "requisito", "resultado", "obtido", "massa", "mr", "responsavel", "data"];

const PASSO = /^(Dado|Dada|Dados|Dadas|Quando|Então|Entao|E|Mas|\*)\s+(.*)$/, CENARIO = /^(Cenário|Cenario|Exemplo|Esquema do Cenário|Esquema do Cenario|Delineação do Cenário|Delineacao do Cenario):\s*(.*)$/;
const FUNCIONALIDADE = /^(?:Funcionalidade|Característica|Caracteristica):\s*(.*)$/, FUNDO = /^(?:Contexto|Fundo|Cenário de Fundo|Cenario de Fundo|Regra):/, EXEMPLOS = /^(?:Exemplos|Cenários|Cenarios):/;
const celulas = (l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
/** A tag de requisito em texto: `@HF-credito-01:1.1` → `HF-credito-01 1.1`. */
const requisitoDaTag = (t) => t.slice(1).replace(":", " ");

/** O `.feature` em partes: { funcionalidade, tags, cenarios: [{ numero, cts, titulo, tags, requisito, esquema, passos: [{ palavra, texto, tabela?, docString? }],
 *  exemplos: { cab, linhas } | null }] }. A `tabela` de um passo são as linhas logo abaixo dele; a `docString`, o texto entre `"""`. O `numero` vem da tag `@CT-nnn` (null sem ela); `cts`, todas as tags `@CT-` do cenário, como
 *  estão escritas; o `requisito`, das tags de requisito (`@HF-…`, `@UC-…`, `@REG-…`), juntas por " · ". O Contexto, o Fundo e a Regra
 *  não são cenários: os passos e as tags deles ficam de fora, como o que não é Gherkin. A linha solta antes do primeiro passo é descrição.
 *  Os `comentarios` do cenário são as linhas `#` logo acima dele (entre as tags, sem linha em branco no meio). */
export function lerFeature(texto) {
  const out = { funcionalidade: "", tags: [], cenarios: [] };
  let tags = [], notas = [], atual = null, tabela = null, doc = null;
  for (const bruta of String(texto ?? "").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const l = bruta.trim();
    if (doc) { if (l === doc.marca) doc = null; else doc.passo && (doc.passo.docString = doc.passo.docString === undefined ? bruta : `${doc.passo.docString}\n${bruta}`); continue; }
    if (l === '"""' || l.startsWith("```")) { doc = { marca: l.startsWith("```") ? "```" : '"""', passo: atual?.passos.at(-1) ?? null }; continue; }
    if (!l) { notas = []; continue; }
    if (l.startsWith("#")) { notas.push(l.slice(1).trim()); continue; }
    if (l.startsWith("@")) { tags.push(...l.split(/\s+/).filter((t) => t.startsWith("@"))); continue; }
    if (l.startsWith("|")) { if (tabela?.passo) (tabela.passo.tabela ??= []).push(celulas(l)); else if (tabela) { if (tabela.cab) tabela.linhas.push(celulas(l)); else tabela.cab = celulas(l); } continue; }
    let m;
    const acima = notas; notas = [];
    if ((m = FUNCIONALIDADE.exec(l))) { out.funcionalidade = m[1].trim(); out.tags = tags; tags = []; continue; }
    if ((m = CENARIO.exec(l))) {
      const cts = tags.filter((t) => /^@CT-/i.test(t)), ct = cts.map((t) => /^@CT-(\d+)$/.exec(t)).find(Boolean), reqs = tags.filter((t) => /^@(HF|UC|REG|RF|RNF|MSG|EL)-/.test(t)).map(requisitoDaTag);
      atual = { numero: ct ? Number(ct[1]) : null, cts, titulo: m[2].trim(), tags, requisito: reqs.join(" · ") || undefined, comentarios: acima, esquema: /^(Esquema|Delinea)/.test(m[1]), passos: [], exemplos: null };
      out.cenarios.push(atual); tags = []; tabela = null; continue;
    }
    if (EXEMPLOS.test(l)) { tags = []; if (atual) atual.exemplos = tabela = { cab: null, linhas: [] }; continue; }
    if (FUNDO.test(l)) { atual = null; tabela = null; tags = []; continue; }
    if ((m = PASSO.exec(l)) && atual && (atual.passos.length || !["E", "Mas", "*"].includes(m[1]))) {
      const passo = { palavra: m[1], texto: m[2].trim() }; atual.passos.push(passo);
      tabela = { passo };
    }
  }
  for (const c of out.cenarios) if (c.exemplos && !c.exemplos.cab) c.exemplos = null;
  return out;
}

const tabelaGherkin = ({ cab, linhas }, recuo) => {
  const larg = cab.map((_, k) => Math.max(...[cab, ...linhas].map((l) => String(l[k] ?? "").length)));
  return [cab, ...linhas].map((l) => `${recuo}| ${cab.map((_, k) => String(l[k] ?? "").replace(/\|/g, "\\|").padEnd(larg[k])).join(" | ")} |`).join("\n");
};
/** O texto do `.feature`. `cenarios`: [{ numero, titulo, tags?, passos: [{ palavra, texto }], exemplos?, nota? }]; a tag `@CT-nnn`
 *  vem do `numero`; `nota` vira um comentário antes dos passos. */
export function escreverFeature({ id, titulo, descricao = "", cenarios }) {
  const corpo = cenarios.map((c) => {
    const tags = [nomeCt(c.numero), ...(c.tags ?? []).filter((t) => !/^@?CT-\d+$/i.test(t))].map((t) => (t.startsWith("@") ? t : `@${t}`)).join(" "), esquema = Boolean(c.exemplos?.cab?.length);
    const passo = (p) => [`    ${p.palavra} ${p.texto}`, ...(p.tabela ? [tabelaGherkin({ cab: p.tabela[0], linhas: p.tabela.slice(1) }, "      ")] : []), ...(p.docString !== undefined ? ['      """', p.docString, '      """'] : [])];
    return [`  ${tags}`, `  ${esquema ? "Esquema do Cenário" : "Cenário"}: ${c.titulo}`, ...(c.nota ? [`    # ${c.nota}`] : []), ...c.passos.flatMap(passo),
      ...(esquema ? ["", "    Exemplos:", tabelaGherkin(c.exemplos, "      ")] : [])].join("\n");
  });
  return [`# language: pt`, `@${id}`, `Funcionalidade: ${titulo}`, ...(descricao ? descricao.split("\n").map((l) => `  ${l}`) : []), "", corpo.join("\n\n"), ""].join("\n");
}

/** O `.feature` que a ficha cita, na pasta dela: { arquivo, feature } ou null sem o campo; `feature` é null quando o arquivo falta. */
export function featureDaFicha(raiz, arquivoDaFicha, doc) {
  if (typeof doc?.cenarios !== "string") return null;
  const arquivo = path.posix.join(path.posix.dirname(arquivoDaFicha.split(path.sep).join("/")), doc.cenarios), abs = path.isAbsolute(arquivo) ? arquivo : path.join(raiz, arquivo);
  return { arquivo, feature: fs.existsSync(abs) ? lerFeature(lerTexto(abs)) : null };
}

/** A ficha com os cenários do `.feature` no lugar do nome do arquivo (o que as telas e as conferências leem); sem o arquivo, [] e
 *  `semFeature` com o nome que a ficha cita. */
export function comCenarios(raiz, arquivoDaFicha, doc) {
  const f = featureDaFicha(raiz, arquivoDaFicha, doc);
  return f ? { ...doc, cenarios: f.feature?.cenarios ?? [], feature: f.arquivo, ...(f.feature ? {} : { semFeature: doc.cenarios }) } : doc;
}

const campoCsv = (x) => { const s = String(x ?? ""); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** O `CT.csv` em texto: o cabeçalho e uma linha por objeto com as `COLUNAS_DO_CT`. */
export const escreverCt = (linhas) => [COLUNAS_DO_CT.join(";"), ...linhas.map((l) => COLUNAS_DO_CT.map((c) => campoCsv(l[c])).join(";"))].join("\n") + "\n";
