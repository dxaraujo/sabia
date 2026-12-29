// Os filtros das telas: a busca com os botões e o da tela Entregas.
import { ehKanban, aberta, caixa, pl } from "./dados.mjs";

// o filtro de uma tela: esconde as linhas (`data-filtra`) sem o texto e diz quantas ficaram
// os botões de filtro (tela Backlog) somam à busca: a situação (aberto, fechado, urgente) e o tipo; dois de tipo valem um ou outro
export function filtrar(campo) {
  // `tag:<tag>` na busca filtra pela tag (várias somam: o item com qualquer delas); o resto é o texto
  const partes = campo.value.trim().toLowerCase().split(/\s+/).filter(Boolean), comTag = partes.filter((p) => p.startsWith("tag:")).map((p) => p.slice(4)).filter(Boolean);
  const q = partes.filter((p) => !p.startsWith("tag:")).join(" "), ls = [...caixa.querySelectorAll(campo.dataset.filtra)], conta = caixa.querySelector("[data-conta]");
  const on = [...caixa.querySelectorAll('.filtro-d[aria-pressed="true"]')].map((b) => b.dataset.f || "req"), tipos = on.filter((f) => f.startsWith("tipo:")).map((f) => f.slice(5));
  const passa = (l) => (!on.includes("aberto") || l.dataset.aberto === "true") && (!on.includes("fechado") || l.dataset.aberto === "false") && (!on.includes("urgente") || l.dataset.urgente === "true") && (!tipos.length || tipos.includes(l.dataset.tipo))
    && (!l.dataset.sit || !aberta.requisitos || aberta.requisitos === l.dataset.sit || (aberta.requisitos === "subir" && l.dataset.subir === "true")) && (!comTag.length || (l.dataset.tags || "").split(" ").some((x) => comTag.includes(x)));
  let vis = 0;
  for (const l of ls) { l.hidden = (Boolean(q) && !l.textContent.toLowerCase().includes(q)) || !passa(l); if (!l.hidden) vis++; }
  if (conta) conta.textContent = q || comTag.length || on.length ? ` · ${vis} de ${ls.length} no filtro` : "";
}
// o filtro da tela Entregas: a release e o tipo somam; a sprint ou a semana sem entrega no filtro some
export function filtrarEntregas() {
  const v = Object.fromEntries([...caixa.querySelectorAll("[data-entregas]")].map((x) => [x.dataset.entregas, x.value])), ligado = Boolean(v.r || v.g);
  let blocos = 0, itens = 0;
  for (const b of caixa.querySelectorAll(".ent")) {
    let vis = 0;
    for (const ul of b.querySelectorAll("ul[data-g]")) {
      let q = 0;
      for (const li of ul.children) { li.hidden = Boolean((v.g && ul.dataset.g !== v.g) || (v.r && li.dataset.r !== v.r)); if (!li.hidden) q++; }
      ul.hidden = !q; ul.previousElementSibling.hidden = !q; vis += q;
    }
    b.hidden = ligado && !vis;
    if (ligado && vis) b.open = true;
    if (!b.hidden) blocos++;
    itens += vis;
  }
  const U = ehKanban ? "semana" : "sprint";
  // com o filtro ligado, as antigas também aparecem
  const velhas = caixa.querySelector(".antigas");
  if (velhas && ligado) velhas.open = true;
  caixa.querySelector("[data-conta-e]").textContent = ligado ? `${pl(itens, "item", "itens")} em ${pl(blocos, U, `${U}s`)}` : "";
}
