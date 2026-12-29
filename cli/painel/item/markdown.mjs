// O texto dos arquivos do item em HTML: o Markdown, a linha, o CSV e a separação do frontmatter. Tudo sai escapado.
import { ehData } from "../../projeto/datas.mjs";
import { ID_FONTE } from "../../projeto/ids.mjs";
import { celulas } from "../../projeto/tabela.mjs";
import { CERTO, esc } from "../html.mjs";

/** A data como a pessoa lê, já segura para o HTML: o que não é data sai escapado. */
export const dataBr = (d) => (ehData(d) ? `${d.slice(8)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : esc(d ?? "—"));

/** Texto de uma linha: escapa e desenha `código`, **forte** e os ids de item (com o link para a página deles). */
export function emLinha(texto, ids = null) {
  let h = esc(texto).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  if (ids) h = h.replace(new RegExp(`\\b${ID_FONTE}\\b(?![^<]*<\\/code>)`, "g"), (m) => (ids.has(m) ? `<a href="/item/${m}">${m}</a>` : m));
  return h;
}

/** Markdown do corpo de uma seção para HTML: parágrafos, listas (com caixa de marcar), tabelas, `###` e blocos de
 *  código. O que não reconhece vira parágrafo: nunca falha. Com `documento` (o leitor dos arquivos da spec e dos
 *  requisitos, que são arquivos inteiros): os títulos de `#` a `######`, a lista numerada, a linha `---` e o ` \` do fim
 *  da linha (a quebra que o ELM usa), que sai do texto. */
export function mdParaHtml(texto, ids = null, { documento = false } = {}) {
  const ls = String(texto ?? "").replace(/<!--[\s\S]*?-->/g, "").split("\n"), out = [];
  const ehTitulo = (l) => (documento ? /^#{1,6}\s/ : /^#{3,}\s/).test(l), ehLista = (l) => /^\s*[-*]\s/.test(l), ehNumerada = (l) => documento && /^\s*\d{1,3}[.)]\s+\S/.test(l);
  const ehFio = (l) => documento && /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(l), limpa = (l) => (documento ? l.replace(/\s*\\$/, "") : l).trim();
  let i = 0;
  while (i < ls.length) {
    const l = ls[i];
    if (!l.trim()) { i++; continue; }
    if (l.trim().startsWith("```")) {
      const b = [];
      for (i++; i < ls.length && !ls[i].trim().startsWith("```"); i++) b.push(ls[i]);
      i++; out.push(`<pre>${esc(b.join("\n"))}</pre>`); continue;
    }
    // no documento, o `#` do arquivo é o título da folha: os níveis descem um (h2 a h5)
    if (ehTitulo(l)) { const n = documento ? Math.min(l.match(/^#+/)[0].length + 1, 5) : 3; out.push(`<h${n}>${emLinha(l.replace(/^#+\s*/, ""), ids)}</h${n}>`); i++; continue; }
    if (ehFio(l)) { out.push("<hr>"); i++; continue; }
    if (l.trim().startsWith("|") && /^\s*\|[\s:|-]+\|\s*$/.test(ls[i + 1] ?? "")) {
      const cab = celulas(l), linhas = [];
      for (i += 2; i < ls.length && ls[i].trim().startsWith("|"); i++) linhas.push(celulas(ls[i]));
      out.push(linhas.length ? `<table><thead><tr>${cab.map((c) => `<th>${emLinha(c)}</th>`).join("")}</tr></thead><tbody>${linhas.map((r) => `<tr>${r.map((c) => `<td>${emLinha(c, ids)}</td>`).join("")}</tr>`).join("")}</tbody></table>` : "");
      continue;
    }
    if (ehLista(l)) {
      const itens = [];
      for (; i < ls.length && (ehLista(ls[i]) || (/^\s{2,}\S/.test(ls[i]) && itens.length && !ehNumerada(ls[i]))); i++) {
        if (ehLista(ls[i])) itens.push(limpa(ls[i].replace(/^\s*[-*]\s+/, ""))); else itens[itens.length - 1] += " " + limpa(ls[i]);
      }
      const caixa = (x) => /^\[[ xX]\]\s/.test(x);
      if (itens.every(caixa)) out.push(`<ul class="dor">${itens.map((x) => { const ok = /^\[[xX]\]/.test(x); return `<li class="${ok ? "ok" : ""}"><span class="cx">${ok ? CERTO : ""}</span><span>${emLinha(x.slice(4), ids)}</span></li>`; }).join("")}</ul>`);
      // no documento, a lista que mistura caixa e item comum (as tarefas com o detalhe embaixo) mostra a caixa no texto
      else out.push(`<ul>${itens.map((x) => `<li>${documento && caixa(x) ? `${/^\[[xX]\]/.test(x) ? "☑" : "☐"} ${emLinha(x.slice(4), ids)}` : emLinha(x, ids)}</li>`).join("")}</ul>`);
      continue;
    }
    if (ehNumerada(l)) {
      const itens = [], n = +l.match(/\d+/)[0];
      for (; i < ls.length && (ehNumerada(ls[i]) || (/^\s{2,}\S/.test(ls[i]) && itens.length && !ehLista(ls[i]))); i++) {
        if (ehNumerada(ls[i])) itens.push(limpa(ls[i].replace(/^\s*\d+[.)]\s+/, ""))); else itens[itens.length - 1] += " " + limpa(ls[i]);
      }
      out.push(`<ol${n === 1 ? "" : ` start="${n}"`}>${itens.map((x) => `<li>${emLinha(x, ids)}</li>`).join("")}</ol>`);
      continue;
    }
    // a primeira linha entra sempre: a que parece tabela e não tem a linha `|---|` embaixo é texto, e o laço anda
    const p = [limpa(ls[i++])];
    for (; i < ls.length && ls[i].trim() && !ehLista(ls[i]) && !ehNumerada(ls[i]) && !ehFio(ls[i]) && !ls[i].trim().startsWith("|") && !ehTitulo(ls[i]) && !ls[i].trim().startsWith("```"); i++) p.push(limpa(ls[i]));
    out.push(`<p>${p.map((x) => emLinha(x, ids)).join("<br>")}</p>`);
  }
  return out.join("\n");
}

/** O pitch e o PRD, em Markdown livre: o título e as seções `##`; o texto antes da primeira fica sem título. */
export function lerDocumento(texto) {
  const secoes = [{ titulo: "", linhas: [] }];
  let titulo = null, codigo = false;
  for (const l of String(texto ?? "").replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
    if (/^\s*```/.test(l)) codigo = !codigo;
    if (!codigo && titulo === null && /^#\s/.test(l)) titulo = l.replace(/^#\s*/, "").trim();
    else if (!codigo && /^##\s/.test(l)) secoes.push({ titulo: l.replace(/^##\s*/, "").trim(), linhas: [] });
    else secoes.at(-1).linhas.push(l);
  }
  return { titulo, secoes: secoes.map((s) => ({ titulo: s.titulo, texto: s.linhas.join("\n").trim() })).filter((s) => s.titulo || s.texto) };
}

