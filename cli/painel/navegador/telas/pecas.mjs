// As peças que as telas repetem: o cabeçalho, o bloco que abre e fecha, os cartões de número, a grade e a lista.
import { aberta } from "./dados.mjs";
import { SETA, esc } from "../texto.mjs";

export const CERTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
export const cab = (resumo, fonte, quem, nota) => `<header class="cab-tela"><h1>${esc(aberta.titulo)}</h1><p class="resumo">${resumo}</p><details class="fonte-btn"><summary>De onde vem · só leitura</summary><dl><dt>Fonte</dt><dd>${fonte}`
  + `</dd><dt>Quem altera</dt><dd>${quem}</dd>${nota ? `<dt>Nota</dt><dd>${nota}</dd>` : ""}</dl></details></header>`;
// o bloco que abre e fecha: o título, a conta ao lado dele e a nota (`nota` e `corpo` já vêm em HTML)
export const bloco = (titulo, conta, nota, corpo, aberto) => `<details class="bloco"${aberto === false ? "" : " open"}><summary>${SETA}<h2>${esc(titulo)}</h2>${conta == null || conta === "" ? "" : `<span class="n">${esc(conta)}</span>`}`
  + `${nota ? `<span>${nota}</span>` : ""}</summary><div class="rola">${corpo}</div></details>`;
/** O traço da célula sem valor. */
export const VAZIO = '<span class="geral">—</span>';
export const nada = (texto) => `<p class="nada">${texto}</p>`;
export const ponto = (nivel) => `<span class="ponto ${nivel}"></span>`;
export const med = (p, cls) => `<div class="med ${cls || ""}" role="img" aria-label="${p}%"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
// o painel e os cartões de número: o rótulo, o valor, a barra, o estado (`[nível, texto]`) e a linha de baixo
export const tile = (rot, val, sub, o) => `<div class="tile"><p class="rot">${rot}</p><p class="val${o && o.texto ? " txt" : ""}">${val}</p>${o && o.med != null ? med(o.med, o.cls) : ""}${o && o.estado ? `<p class="estado">${ponto(o.estado[0])}${o.estado[1]}</p>` : ""}`
  + `${sub ? `<p class="sub">${sub}</p>` : ""}</div>`;
export const painel = (titulo, nota, tiles, depois) => `<section class="painel"><header><h2>${esc(titulo)}</h2>${nota ? `<span>${nota}</span>` : ""}</header><div class="tiles">${tiles.join("")}</div>${depois || ""}</section>`;
// a grade de 12 colunas da tela: cada célula diz quantas ocupa; abaixo de 1100px, todas empilham
export const g = (...cels) => `<div class="g">${cels.filter((c) => c && c[1]).map(([span, html]) => `<div class="c${span}">${html}</div>`).join("")}</div>`;
export const lista = (pares) => `<dl class="lista-def">${pares.filter((p) => p && p[1] != null && p[1] !== "").map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;
export const peq = (q, a, b) => `${q} <small>${q === 1 ? a : b}</small>`, numeros = (tiles) => `<section class="painel"><div class="tiles">${tiles.filter(Boolean).join("")}</div></section>`;
