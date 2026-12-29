// Ler e escrever texto do mesmo jeito em qualquer sistema: a marca de ordem, o fim de linha, a seção de um Markdown.
import fs from "node:fs";

export const norma = (x) => String(x ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** O corpo da seção `## <titulo>` do .md (as linhas entre o título e o próximo `## `), sem as vazias. */
export function lerSecao(texto, titulo) {
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim() === `## ${titulo}`);
  if (i < 0) return [];
  let fim = ls.findIndex((l, k) => k > i && /^## /.test(l));
  if (fim < 0) fim = ls.length;
  return ls.slice(i + 1, fim).filter((l) => l.trim());
}

/** Lê um texto do projeto sempre com LF e sem BOM: no Windows o git (core.autocrlf) entrega os arquivos com CRLF, e as
 *  tabelas, as seções e o front-matter contam com \n. */
export const lerTexto = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

/** O texto que vai para o disco com o fim de linha que o arquivo já tinha (CRLF fica CRLF): o commit só leva a linha que mudou. */
export const comFimDeLinha = (novo, antes) => (antes && antes.includes("\r\n") ? novo.replace(/\r?\n/g, "\r\n") : novo);

/** O texto para dentro de uma célula: sem barra vertical, sem quebra de linha e sem o separador das partes do motivo. */
export const limpo = (x, max = 300) => String(x ?? "").replace(/[|\r\n]+/g, " ").replace(/ · /g, " - ").replace(/\s+/g, " ").trim().slice(0, max);

/** `1 item`, `3 itens`. */
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Em minúsculas, para comparar sem contar a caixa; o que falta vira texto vazio. */
export const minusculas = (x) => String(x ?? "").toLowerCase();

/** O título em até cinco palavras, sem acento, para o nome do arquivo. */
export const slugDe = (titulo) => titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").slice(0, 5).join("-") || "item";

/** Um CSV (o `CT.csv`: separador `;`, campo entre aspas com quebra de linha e `""`) em cabeçalho e linhas; a linha
 *  vazia não conta. Sem `;` no cabeçalho, o separador é a vírgula. */
export function lerCsv(texto) {
  const t = String(texto ?? "").replace(/^﻿/, "").replace(/\r\n?/g, "\n"), sep = (t.split("\n")[0] ?? "").includes(";") ? ";" : ",", linhas = [];
  let campo = "", linha = [], aspas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) { if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false; else campo += c; }
    else if (c === '"' && !campo) aspas = true;
    else if (c === sep) { linha.push(campo); campo = ""; }
    else if (c === "\n") { linha.push(campo); linhas.push(linha); campo = ""; linha = []; }
    else campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  const cheias = linhas.map((l) => l.map((x) => x.trim())).filter((l) => l.some(Boolean));
  return { cab: cheias[0] ?? [], linhas: cheias.slice(1) };
}
