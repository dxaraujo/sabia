// O que a pessoa muda nas colunas: a ordem, o nome, o recolhido e a cor. Tudo vai para o rascunho.
import { $, porAbaixo } from "../comum.mjs";
import { CHAVE_DO_GRUPO, COR_PADRAO, NOMES_COR, arranjo, chaveCor, col, corDe, raiasDoGrupo, exportar, grupoDaRaia, nomeDoGrupo, recolhidos, servido } from "./colunas.mjs";
import { desenhar, mudou, quadro } from "./desenhar.mjs";
import { gravar, local } from "./estado.mjs";
import { esc } from "../texto.mjs";

// a ordem: as colunas soltas e o bloco de cada grupo num nível; as colunas de um grupo, entre si, noutro
export function mover(id, alvo, depois) {
  const g = grupoDaRaia(id), dentro = Object.fromEntries(["@epico", "@espec", "@grupo"].map((x) => [x, raiasDoGrupo(x).map((c) => c.id)])), topo = [];
  for (const c of arranjo.cfg.colunas) { const x = grupoDaRaia(c.id) ?? c.id; if (!topo.includes(x)) topo.push(x); }
  const ordem = g ? dentro[g] : topo, de = ordem.indexOf(id);
  if (de < 0 || id === alvo || !ordem.includes(alvo)) return;
  ordem.splice(de, 1); ordem.splice(ordem.indexOf(alvo) + (depois ? 1 : 0), 0, id);
  const por = Object.fromEntries(arranjo.cfg.colunas.map((c) => [c.id, c]));
  arranjo.cfg.colunas = topo.flatMap((x) => (dentro[x] ? dentro[x].map((y) => por[y]) : [por[x]]));
  mudou(id);
}
export function passo(id, d) {
  const nivel = [...quadro.querySelectorAll(grupoDaRaia(id) ? ".coluna.sub" : ".grupo,.coluna:not(.sub)")].map((e) => e.dataset.id).filter((x) => grupoDaRaia(x) === grupoDaRaia(id));
  const v = nivel[nivel.indexOf(id) + d];
  if (v) mover(id, v, d > 0);
}
export function renomear(id) {
  const h = quadro.querySelector(`[data-id="${CSS.escape(id)}"] h2`), atual = id[0] === "@" ? nomeDoGrupo(id) : col(id).nome;
  const i = Object.assign(document.createElement("input"), { className: "renomear", value: atual, maxLength: 40 });
  i.setAttribute("aria-label", `Nome da coluna ${atual}`);
  h.closest(".cab").draggable = false;
  h.replaceWith(i); i.focus(); i.select();
  let fim = (ok) => {
    fim = () => {};
    const v = i.value.trim();
    if (ok && v && v !== atual) { if (id[0] === "@") arranjo.cfg[CHAVE_DO_GRUPO[id]] = v; else col(id).nome = v; }
    mudou(id);
  };
  i.addEventListener("keydown", (e) => { if (e.key === "Enter") fim(true); else if (e.key === "Escape") fim(false); });
  i.addEventListener("blur", () => fim(true));
}
export function dobrar(g) {
  recolhidos[g] = !recolhidos[g]; local.grupos = { ...recolhidos };
  gravar(); desenhar(); quadro.querySelector(`.grupo[data-id="${g}"] .dobra`).focus();
}

// a cor da raia: a lista fixa, no botão do cabeçalho; entra no rascunho como a ordem e o nome
const coresMenu = $("#cores-menu");
let corDaRaia = null;
export function abrirCores(b) {
  corDaRaia = b.dataset.corDe;
  const atual = corDe(corDaRaia), padrao = COR_PADRAO[chaveCor(corDaRaia)] ?? "nenhuma";
  coresMenu.innerHTML = `<h3>Cor de ${esc(corDaRaia[0] === "@" ? nomeDoGrupo(corDaRaia) : col(corDaRaia).nome)}</h3>${Object.entries(NOMES_COR).map(([id, n]) => `<button type="button" role="menuitemradio" data-cor="${id}" aria-checked="${atual === id}"><i></i>${n}${padrao === id ? "<small>padrão</small>" : ""}</button>`).join("")}`;
  const r = b.getBoundingClientRect();
  coresMenu.style.top = r.bottom + 6 + "px"; coresMenu.style.left = `${Math.max(8, Math.min(r.left - 90, innerWidth - 228))}px`;
  coresMenu.showPopover(); coresMenu.querySelector('[aria-checked="true"]')?.focus();
}
/** As cores, o nome pelos dois cliques, as colunas ocultas e o copiar ou descartar do rascunho. */
export function ligarColunas() {
  coresMenu.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cor]");
    if (!b) return;
    coresMenu.hidePopover();
    arranjo.cfg.cores = { ...arranjo.cfg.cores, [chaveCor(corDaRaia)]: b.dataset.cor };
    mudou();
    quadro.querySelector(`[data-cor-de="${CSS.escape(corDaRaia)}"]`)?.focus();
  });
  quadro.addEventListener("dblclick", (e) => { const h = e.target.closest(".cab h2"); if (h) renomear(h.closest("[data-id]").dataset.id); });
  $("#ocultas").addEventListener("click", (e) => {
    const id = e.target.closest("[data-mostrar]")?.dataset.mostrar;
    if (id) { $("#ocultas").hidePopover(); col(id).oculta = false; mudou(id); }
  });
  $("#ocultas").addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    porAbaixo(e.target, $("#ocultas-btn"), 260);
  });
  $("#copiar").addEventListener("click", async (e) => {
    const json = `${JSON.stringify(exportar(arranjo.cfg), null, 2)}\n`;
    try { await navigator.clipboard.writeText(json); e.target.textContent = "Copiado"; setTimeout(() => { e.target.textContent = "Copiar JSON"; }, 2000); }
    catch { prompt("Copie o JSON:", json); }
  });
  $("#descartar").addEventListener("click", () => { arranjo.cfg = structuredClone(servido); mudou(); });
}
