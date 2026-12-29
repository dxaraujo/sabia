// Os cliques do quadro: o menu do card, o menu da coluna e o clique que abre o item.
import { $, porAbaixo } from "../comum.mjs";
import { abrir } from "./acao.mjs";
import { col, recolhidos } from "./colunas.mjs";
import { mudou, quadro } from "./desenhar.mjs";
import { porId } from "./estado.mjs";
import { alternarTag } from "./filtros.mjs";
import { abrirCores, dobrar, passo, renomear } from "./mudar-colunas.mjs";
import { acoesDe } from "./raias.mjs";
import { esc } from "../texto.mjs";

// o menu da coluna: o caminho do teclado para o que o arrasto e os dois cliques fazem
const menu = $("#menu");
let menuDe = null;
export function ligarMenus() {
  quadro.addEventListener("click", (e) => {
    if (e.target.closest(".dobra")) return dobrar(e.target.closest(".grupo").dataset.id);
    const corB = e.target.closest(".cor-btn");
    if (corB) return abrirCores(corB);
    const cb = e.target.closest(".card-btn");
    if (cb) {
      const c = porId(cb.dataset.cardMenu);
      menuDe = null;
      menu.innerHTML = acoesDe(c).map(([t, r]) => `<button type="button" data-cacao="${t}" data-card="${esc(c.id)}">${r}</button>`).join("");
      porAbaixo(menu, cb, 220);
      menu.showPopover(); menu.querySelector("button").focus();
      return;
    }
    const tg = e.target.closest(".tag[data-tag]");
    if (tg) return alternarTag(tg.dataset.tag);
    const b = e.target.closest(".menu-btn");
    // o clique no card (fora dos links e dos botões dele) abre a página do item
    const cartaoDoClique = e.target.closest(".cartao[data-card]");
    if (!b && cartaoDoClique && !e.target.closest("a,button")) { location.href = `/item/${encodeURIComponent(cartaoDoClique.dataset.card)}`; return; }
    if (!b) return;
    menuDe = b.dataset.menu;
    menu.innerHTML = '<button type="button" data-acao="renomear">Renomear</button><button type="button" data-acao="esq">Mover para a esquerda</button><button type="button" data-acao="dir">Mover para a direita</button>'
      + (menuDe[0] === "@" ? `<button type="button" data-acao="dobrar">${recolhidos[menuDe] ? "Expandir" : "Recolher"}</button>` : '<button type="button" data-acao="ocultar">Ocultar coluna</button>');
    porAbaixo(menu, b, 200);
    menu.showPopover(); menu.querySelector("button").focus();
  });
  menu.addEventListener("click", (e) => {
    const ca = e.target.closest("[data-cacao]");
    if (ca) { menu.hidePopover(); return abrir(ca.dataset.cacao, porId(ca.dataset.card)); }
    const a = e.target.closest("[data-acao]")?.dataset.acao;
    if (!a) return;
    menu.hidePopover();
    if (a === "renomear") renomear(menuDe);
    else if (a === "esq") passo(menuDe, -1);
    else if (a === "dir") passo(menuDe, 1);
    else if (a === "dobrar") dobrar(menuDe);
    else { col(menuDe).oculta = true; mudou(); $("#ocultas-btn").focus(); }
  });
}
