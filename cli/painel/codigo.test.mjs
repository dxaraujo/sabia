// node --test   (nesta pasta) — o que o painel serve ao navegador: cada página acha os seus arquivos, cada módulo acha os que
// importa, e nada além deles sai da máquina.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { TEMA, arquivoDoPainel, dadosDaPagina, estilos, modulo } from "./codigo.mjs";
import { esc as escDoServidor } from "./html.mjs";
import { dataBr, esc } from "./navegador/texto.mjs";
import { dataBr as dataBrDoItem } from "./item/markdown.mjs";

const enderecos = (html) => [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]);
/** O módulo e todos os que ele importa, pelo caminho do endereço, como o navegador faz. */
function seguir(url, vistos = new Set()) {
  if (vistos.has(url)) return vistos;
  vistos.add(url);
  const a = arquivoDoPainel(url);
  assert.ok(a, `${url} não é servido`);
  for (const [, de] of a.corpo.matchAll(/^import .* from "([^"]+)";$/gm)) { assert.match(de, /^\.\.?\//, `${url} importa ${de}`); seguir(path.posix.join(path.posix.dirname(url), de), vistos); }
  return vistos;
}

test("código do painel: cada módulo de página e tudo o que ele importa é servido, e o tipo é o do arquivo", () => {
  for (const nome of ["quadro", "telas", "item", "cerimonia", "inicio", "acompanhamento"]) seguir(enderecos(modulo(nome))[0]);
  assert.ok(seguir(enderecos(modulo("quadro"))[0]).size > 12);
  assert.equal(arquivoDoPainel(enderecos(TEMA)[0]).tipo, "text/javascript; charset=utf-8");
  for (const url of enderecos(estilos("comum", "telas", "gantt", "grafo", "quadro", "item", "cerimonia", "inicio", "acompanhamento"))) assert.equal(arquivoDoPainel(url).tipo, "text/css; charset=utf-8");
});

test("código do painel: só sai o que é do navegador", () => {
  for (const url of ["/_codigo/projeto/equipes.mjs", "/_codigo/package.json", "/_codigo/painel/painel.mjs", "/_codigo/painel/navegador/../painel.mjs", "/_codigo/painel/navegador/%2e%2e/painel.mjs", "/_codigo/", "/painel/navegador/quadro.mjs"]) assert.equal(arquivoDoPainel(url), null, url);
});

test("código do painel: do projeto/ só saem os módulos puros, os que o navegador usa", () => {
  const servidos = fs.readdirSync(new URL("../projeto/", import.meta.url)).filter((f) => arquivoDoPainel(`/_codigo/projeto/${f}`));
  assert.deepEqual(servidos.sort(), ["backlog.mjs", "datas.mjs", "ids.mjs", "tabela.mjs", "tags.mjs"]);
});

test("código do painel: os dados embutidos não fecham o script", () => {
  const html = dadosDaPagina({ titulo: "</script><script>alert(1)</script>" });
  assert.equal(html.match(/<\/script>/g).length, 1);
  assert.deepEqual(JSON.parse(html.slice(html.indexOf(">") + 1, html.lastIndexOf("<"))), { titulo: "</script><script>alert(1)</script>" });
});

test("código do painel: o texto seguro, o mesmo no servidor e no navegador, escapa o que abre etiqueta, atributo e entidade", () => {
  assert.equal(esc, escDoServidor); assert.equal(esc(`<a href="x" id='y'>&</a>`), "&#60;a href=&#34;x&#34; id=&#39;y&#39;&#62;&#38;&#60;/a&#62;"); assert.equal(esc(null), "");
});

test("código do painel: a data que não é data sai segura para o HTML", () => {
  assert.equal(dataBr("2026-12-21"), "21/12/2026"); assert.equal(dataBr(null), "");
  assert.equal(dataBrDoItem("2026-12-21"), "21/12/2026"); assert.equal(dataBrDoItem("<img src=x onerror=1>"), "&#60;img src=x onerror=1&#62;");
  assert.equal(dataBr("<img src=x onerror=1>"), "&#60;img src=x onerror=1&#62;"); assert.equal(dataBr("2026-12-21<img>"), "21/12/2026");
});
