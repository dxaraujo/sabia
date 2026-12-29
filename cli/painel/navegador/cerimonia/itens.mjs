// O que se faz com os itens: incluir, alterar, votar, agrupar e, na review, reordenar o backlog.
import { desenhar, opcoesDono, sel } from "./desenhar.mjs";
import { RETRO, abrir, enviar, exigeNome, noModal, sala } from "./sala.mjs";
import { $ } from "../comum.mjs";
import { esc } from "../texto.mjs";

// o popup do texto: alterar um ponto, uma ação, um feedback ou uma ideia, e a ação nova de um item
let pedido = null;
function abrirItem(acao, item) {
  const nova = acao.tipo === "incluir", cancela = acao.tipo === "cancelar", ehAcao = nova || item.grupo === "acao";
  pedido = acao;
  $("#item-rotulo").textContent = cancela ? "Motivo do cancelamento" : "Texto";
  $("#item-titulo").textContent = cancela ? `Cancelar ${item.id}` : nova ? "Nova ação" : ehAcao ? "Alterar a ação" : item.grupo === "licao" ? "Alterar a lição" : item.grupo === "ideia" ? "Alterar a ideia ou necessidade" : RETRO ? "Alterar o ponto" : "Alterar o feedback";
  $("#item-sub").textContent = cancela ? `${item.titulo || ""} — o cancelamento é gravado no Publicar` : nova ? `Para o item: ${item.texto}` : ""; $("#item-sub").hidden = !nova && !cancela;
  $("#item-texto").value = nova || cancela ? "" : item.texto;
  $("#item-dono-l").hidden = !ehAcao; $("#item-dono").innerHTML = opcoesDono; $("#item-dono").value = nova ? "" : item.dono || "";
  abrir($("#modal-item")); $("#item-texto").focus();
}
// o popup do grupo: o título começa pelo combo com os pontos e, escolhido um, fica no campo de texto para ajustar
let grupoId = null;
export function abrirGrupo(id, membros) {
  const g = id ? sala.estado.itens.find((i) => i.id === id) : null;
  grupoId = g ? g.id : null;
  $("#grupo-h").textContent = g ? "Alterar o grupo" : "Agrupar os pontos";
  $("#grupo-combo").innerHTML = `<option value="">Escolha entre os pontos…</option>${membros.map((m) => `<option>${esc(m.texto)}</option>`).join("")}`;
  $("#grupo-titulo").value = g ? g.texto : ""; $("#grupo-titulo-l").hidden = !g;
  $("#grupo-membros").innerHTML = `<legend>Pontos do grupo</legend>${membros.map((m) => `<label class="linha"><input type="checkbox" value="${esc(m.id)}" checked><span>${esc(m.texto)}${m.autor ? ` · ${esc(m.autor)}` : ""}</span></label>`).join("")}`;
  abrir($("#modal-grupo"));
}
// o backlog da review: subir, descer, cancelar com o motivo e desfazer; arrastar a linha solta antes da linha alvo
const idsDoBacklog = () => sala.estado.backlog.ordem || sala.estado.backlog.itens.map((i) => i.id);
let arrastado = null;
export function ligarItens() {
  $("#form-item")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const texto = $("#item-texto").value.trim();
    if (!texto) return $("#item-texto").focus();
    noModal($("#modal-item"), pedido.tipo === "cancelar" ? { ...pedido, motivo: texto } : { ...pedido, texto, dono: $("#item-dono-l").hidden ? null : $("#item-dono").value || null });
  });
  $("#grupo-combo")?.addEventListener("change", (e) => {
    if (!e.target.value) return;
    $("#grupo-titulo").value = e.target.value; $("#grupo-titulo-l").hidden = false; $("#grupo-titulo").focus();
  });
  $("#form-grupo")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const dlg = $("#modal-grupo"), erro = dlg.querySelector(".erro"), titulo = $("#grupo-titulo").value.trim(), ids = [...dlg.querySelectorAll("#grupo-membros input:checked")].map((c) => c.value);
    if (!titulo) { erro.textContent = "Escolha o título do grupo entre os pontos."; erro.hidden = false; return $("#grupo-combo").focus(); }
    const r = await noModal(dlg, grupoId ? { tipo: "editar-grupo", id: grupoId, ids, titulo } : { tipo: "agrupar", ids, titulo });
    if (r) { sel.clear(); desenhar(); }
  });
  $("#lista").addEventListener("change", (e) => {
    const c = e.target.closest(".sel");
    if (!c) return;
    const id = c.closest("tr").dataset.id;
    if (c.checked) sel.add(id); else sel.delete(id);
    desenhar();
  });
  $("#lista").addEventListener("dragstart", (e) => { const l = e.target.closest?.("tr[data-item]"); if (l) { arrastado = l.dataset.item; e.dataTransfer.effectAllowed = "move"; } });
  $("#lista").addEventListener("dragover", (e) => { if (arrastado && e.target.closest("tr[data-item]")) e.preventDefault(); });
  $("#lista").addEventListener("drop", (e) => {
    const l = e.target.closest("tr[data-item]"), id = arrastado;
    arrastado = null;
    if (!l || !id || l.dataset.item === id || !exigeNome()) return;
    e.preventDefault();
    enviar({ tipo: "ordenar", id, antes: l.dataset.item });
  });
  $("#lista").addEventListener("click", (e) => {
    const doBacklog = e.target.closest("tr[data-item]");
    if (doBacklog) {
      const b = e.target.closest("button:not(:disabled)"), id = doBacklog.dataset.item, ids = idsDoBacklog(), k = ids.indexOf(id);
      if (!b || !exigeNome()) return;
      if (b.classList.contains("sobe")) enviar({ tipo: "ordenar", id, antes: ids[k - 1] });
      else if (b.classList.contains("desce")) enviar({ tipo: "ordenar", id, depois: ids[k + 1] });
      else if (b.classList.contains("desfaz")) enviar({ tipo: "manter", id });
      else if (b.classList.contains("cancela")) abrirItem({ tipo: "cancelar", id }, sala.estado.backlog.itens.find((i) => i.id === id));
      return;
    }
    const linha = e.target.closest("tr[data-id]");
    if (!linha) return;
    const id = linha.dataset.id, item = sala.estado.itens.find((i) => i.id === id);
    if (e.target.closest(".voto")) { if (exigeNome()) enviar({ tipo: "votar", id }); return; }
    const resp = e.target.closest(".manter");
    if (resp) { if (exigeNome()) enviar({ tipo: "manter", id, valor: resp.getAttribute("aria-pressed") === "true" ? null : resp.dataset.v === "sim" }); return; }
    if (e.target.closest(".ed")) { if (item && exigeNome()) abrirItem({ tipo: "editar", id }, item); return; }
    if (e.target.closest(".mais")) { if (item && exigeNome()) abrirItem({ tipo: "incluir", grupo: "acao", sobre: id }, item); return; }
    if (e.target.closest(".gr-ed")) return abrirGrupo(id, sala.estado.itens.filter((m) => m.em_grupo === id));
    const rm = e.target.closest(".rm,.gr-rm");
    if (!rm || !exigeNome()) return;
    // remover e desfazer pedem o segundo clique: o primeiro arma o botão por alguns segundos
    const grupo = rm.classList.contains("gr-rm"), antes = rm.textContent;
    if (rm.dataset.armado) return void enviar({ tipo: grupo ? "desagrupar" : "remover", id });
    rm.dataset.armado = "1"; rm.textContent = grupo ? "Desfazer?" : "Remover?";
    setTimeout(() => { if (rm.isConnected) { delete rm.dataset.armado; rm.textContent = antes; } }, 4000);
  });
  $("#lista").addEventListener("submit", async (e) => {
    const f = e.target.closest(".novo");
    if (!f) return;
    e.preventDefault();
    if (!exigeNome()) return;
    const texto = f.elements.texto.value.trim();
    if (!texto) return f.elements.texto.focus();
    const r = await enviar({ tipo: "incluir", grupo: f.closest(".bloco").dataset.grupo, texto, dono: f.elements.dono?.value || null, autor: f.elements.autor?.value.trim() || null });
    if (r) { f.elements.texto.value = ""; f.elements.texto.focus(); }
  });
  $("#ordem")?.addEventListener("change", (e) => { sala.ordem = e.target.value; desenhar(); });
}
