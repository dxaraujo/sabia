// Os filtros da barra: tipos, só com aviso, tags, release e a busca.
import { $, gravarAcao, porAbaixo } from "../comum.mjs";
import { desenhar } from "./desenhar.mjs";
import { BASE, Q, comTags, desligados, filtroRel, filtroTags, grava, gravar, local, ver } from "./estado.mjs";
import { esc } from "../texto.mjs";

// as tags: o checkbox dos chips, o filtro (uma ou mais; vale o item com qualquer delas) e o juntar das parecidas
const chkTags = $("#ver-tags"), btnTags = $("#tags-btn"), menuTags = $("#tags-menu");
const aplicarTags = () => { if (comTags()) document.body.removeAttribute("data-sem-tags"); else document.body.setAttribute("data-sem-tags", ""); };
const rotuloTags = () => { btnTags.textContent = `Tags${filtroTags.size ? ` (${filtroTags.size})` : ""} ▾`; };
export function alternarTag(x) { if (filtroTags.has(x)) filtroTags.delete(x); else filtroTags.add(x); rotuloTags(); desenhar(); }
// o filtro da release: uma ou mais (vale o item de qualquer delas), e "sem release"
const btnRel = $("#rel-btn"), menuRel = $("#rel-menu"), RELS = Q.releases ?? [];
const rotuloRel = () => { btnRel.textContent = `Release${filtroRel.size ? ` (${filtroRel.size})` : ""} ▾`; };

export function ligarTipos() {
  const tipos = [...new Set(["fatia", "bug", "épico", "sustentação", ...Q.itens.map((c) => c.tipo)])].filter((t) => Q.itens.some((c) => c.tipo === t));
  const comAviso = Q.itens.filter((c) => c.avisos.length).length;
  $("#tipos").innerHTML = tipos.map((t) => `<button type="button" class="filtro" data-tipo="${esc(t)}" aria-pressed="true" title="Mostrar ou esconder ${esc(t)}"><i></i>${esc(t)}</button>`).join("")
    + (comAviso ? `<button type="button" class="filtro so critico" id="so-avisos" aria-pressed="false"><i></i>Só com aviso <b>${comAviso}</b></button>` : "");
  $("#tipos").addEventListener("click", (e) => {
    const b = e.target.closest(".filtro");
    if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    if (b.id === "so-avisos") ver.soAvisos = on; else if (on) desligados.delete(b.dataset.tipo); else desligados.add(b.dataset.tipo);
    desenhar();
  });
}
export function ligarTags() {
  chkTags.checked = comTags();
  aplicarTags();
  chkTags.addEventListener("change", () => { local.tags = chkTags.checked; gravar(); aplicarTags(); });
  btnTags.hidden = !(Q.tags ?? []).some((x) => x.itens);
  chkTags.closest("label").hidden = btnTags.hidden && !(Q.releases ?? []).length;
  menuTags.addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    const pares = Q.tags_parecidas ?? [];
    // o filtro é dos cards: só as tags que algum item usa (as só de release ficam no roadmap)
    menuTags.innerHTML = (Q.tags ?? []).filter((x) => x.itens).map((x) => `<label><input type="checkbox" data-filtra="${esc(x.tag)}"${filtroTags.has(x.tag) ? " checked" : ""}>${esc(x.tag)}<b>${x.itens}</b></label>`).join("")
      + (pares.length ? `<h3>Parecem a mesma</h3>${pares.map((p) => `<div class="par"><span>${esc(p.de)} → ${esc(p.para)}</span>${grava ? `<button type="button" data-de="${esc(p.de)}" data-para="${esc(p.para)}" title="Troca ${esc(p.de)} por ${esc(p.para)} em todos os itens, num commit">Juntar</button>` : ""}</div>`).join("")}` : "")
      + (filtroTags.size ? '<button type="button" data-limpar>Limpar o filtro</button>' : "");
    porAbaixo(menuTags, btnTags, 280);
  });
  menuTags.addEventListener("change", (e) => { const x = e.target.closest("[data-filtra]"); if (x) alternarTag(x.dataset.filtra); });
  menuTags.addEventListener("click", async (e) => {
    if (e.target.closest("[data-limpar]")) { filtroTags.clear(); rotuloTags(); desenhar(); menuTags.hidePopover(); return; }
    const j = e.target.closest("[data-de]");
    if (!j) return;
    if (!confirm(`Trocar a tag ${j.dataset.de} por ${j.dataset.para} em todos os itens?`)) return;
    j.disabled = true;
    try {
      await gravarAcao(BASE, { tipo: "juntar-tags", de: j.dataset.de, para: j.dataset.para });

      location.reload();
    } catch (x) { alert(x.message); j.disabled = false; }
  });
  $("#lista").addEventListener("click", (e) => { const tg = e.target.closest(".tag[data-tag]"); if (tg) alternarTag(tg.dataset.tag); });
}
export function ligarReleases() {
  btnRel.hidden = !RELS.length;
  menuRel.addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    // em árvore: a release e, recuadas logo abaixo, as sub-releases dela
    const arvore = RELS.filter((x) => !x.dentro_de).flatMap((x) => [x, ...RELS.filter((s) => s.dentro_de === x.release)]);
    menuRel.innerHTML = [...arvore.map((x) => [x.release, x.release, x.concluida_em ? "concluída" : "", x.dentro_de]), ["", "sem release", ""]].map(([v, rot, nota, sub]) => `<label${sub ? ` class="rel-sub" title="dentro de ${esc(sub)}"` : ""}><input type="checkbox" data-rel="${esc(v)}"${filtroRel.has(v) ? " checked" : ""}>${esc(rot)}${nota ? `<small>${nota}</small>` : ""}</label>`).join("");
    porAbaixo(menuRel, btnRel, 220);
  });
  menuRel.addEventListener("change", (e) => { const x = e.target.closest("[data-rel]"); if (!x) return; if (x.checked) filtroRel.add(x.dataset.rel); else filtroRel.delete(x.dataset.rel); rotuloRel(); desenhar(); });
  rotuloRel();
}
export function filtrarPeloEndereco() {
  // o link da tag na página do item (/#tag=<tag>) abre o quadro já filtrado
  const daPagina = /^#tag=(.+)$/.exec(location.hash);
  if (daPagina) filtroTags.add(decodeURIComponent(daPagina[1]));
  rotuloTags();
}
export function ligarBusca() {
  $("#busca").addEventListener("input", (e) => { ver.texto = e.target.value.trim().toLowerCase(); desenhar(); });
}
