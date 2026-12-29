// O desenho das raias: a coluna solta e o grupo, que recolhe.
import { PONTOS, cartao, ponto } from "./cartao.mjs";
import { corDe, grupoDaRaia, nomeDoGrupo, recolhidos } from "./colunas.mjs";
import { Q } from "./estado.mjs";
import { SETA, esc } from "../texto.mjs";

const chipWip = (w, rotulo) => `<span class="wip${w.atual > w.limite ? " estourado" : ""}" title="WIP do acordos.json: até ${w.limite} (conta fatias e bugs; no Scrum, a especificação só da sprint)">`
  + `${w.atual > w.limite ? ponto("critico") : ""}${esc(rotulo)} ${w.atual}/${w.limite}</span>`;
const cartoes = (cs, situ) => `<div class="cartoes">${cs.map((c) => cartao(c, situ)).join("") || '<p class="vazia">Nenhum item</p>'}</div>`;
const corBtn = (id, nome) => `<button type="button" class="cor-btn" data-cor-de="${esc(id)}" title="Cor da raia" aria-label="Cor da raia ${esc(nome)}"></button>`;
export function coluna(c, mapa) {
  const cs = mapa[c.id] ?? [], w = Q.wip.find((x) => x.colunas.length === 1 && x.colunas[0] === c.id);
  const cor = corDe(c.id);
  return `<section class="coluna${grupoDaRaia(c.id) ? " sub" : ""}" data-id="${esc(c.id)}"${cor !== "nenhuma" ? ` data-cor="${cor}"` : ""} aria-label="${esc(c.nome)}">`
    + `<header class="cab" draggable="true" data-arrasta="${esc(c.id)}"><h2 title="${esc(c.nome)} (dois cliques renomeiam)">${esc(c.nome)}</h2><span class="conta">${cs.length}</span>`
    + `${w ? chipWip(w, "WIP") : ""}${corBtn(c.id, c.nome)}<button type="button" class="menu-btn" data-menu="${esc(c.id)}" aria-label="Opções da coluna ${esc(c.nome)}">${PONTOS}</button></header>`
    + `${cartoes(cs, c.id === "backlog")}</section>`;
}
export function grupo(g, cols, mapa) {
  const fechado = recolhidos[g], nomeDoG = nomeDoGrupo(g), cor = corDe(g), w = g === "@espec" ? Q.wip.find((x) => x.colunas.includes("aceita")) : null;
  // o WIP do Em andamento não aparece no cabeçalho: o limite estourado vem nos alertas do quadro
  const cs = cols.flatMap((c) => mapa[c.id] ?? []);
  return `<section class="grupo${fechado ? " recolhido" : ""}" data-id="${g}"${cor !== "nenhuma" ? ` data-cor="${cor}"` : ""} aria-label="${esc(nomeDoG)}">`
    + `<header class="cab" draggable="true" data-arrasta="${g}"><button type="button" class="dobra" aria-expanded="${!fechado}" aria-label="${fechado ? "Expandir " : "Recolher "}${esc(nomeDoG)}">${SETA}`
    + `</button><h2 title="${esc(nomeDoG)} (dois cliques renomeiam)">${esc(nomeDoG)}</h2><span class="conta">${cs.length}</span>${w ? chipWip(w, "WIP") : ""}`
    + `${corBtn(g, nomeDoG)}<button type="button" class="menu-btn" data-menu="${g}" aria-label="Opções de ${esc(nomeDoG)}">${PONTOS}</button></header>`
    + `${fechado ? cartoes(cs, true) : `<div class="grupo-colunas">${cols.filter((c) => !c.oculta).map((c) => coluna(c, mapa)).join("")}</div>`}</section>`;
}
