// As abas do item e o leitor de documentos.
import { $ } from "../comum.mjs";
import { guardar, ler } from "./pedir.mjs";

// as abas, lembradas por navegador
const mostra = (a) => {
  document.querySelectorAll("[data-painel]").forEach((p) => { p.hidden = p.dataset.painel !== a; });
  document.querySelectorAll("[data-aba]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.aba === a)));
};
export function ligarAbas() {
  document.querySelectorAll("[data-aba]").forEach((b) => b.addEventListener("click", () => { mostra(b.dataset.aba); guardar("aba-item", b.dataset.aba); }));
  // a aba lembrada só vale se este item a tem (ELM e Spec não aparecem em todo item)
  mostra(document.querySelector(`[data-aba="${(ler("aba-item") ?? "").replace(/[^a-z]/g, "")}"]`)?.dataset.aba ?? "doc");
}

// o leitor: a linha da aba ELM ou Spec abre o documento, já formatado no <template> ao lado dela; Anterior e
// Próximo (e as setas) andam pela lista da aba aberta; o Esc e o clique fora fecham
export const leitor = $("#leitor");
export function ligarLeitor() {
  if (leitor) {
    let linhas = [], atual = 0;
    const abrir = (k) => {
      atual = (k + linhas.length) % linhas.length;
      const b = linhas[atual];
      $("#l-tit").textContent = b.dataset.titulo; $("#l-arq").textContent = b.dataset.arquivo;
      $("#l-est").innerHTML = b.querySelector(".arq-est").innerHTML;
      $("#l-corpo").innerHTML = b.nextElementSibling.innerHTML;
      $("#l-pos").textContent = atual + 1 + " de " + linhas.length;
      $("#l-ant").disabled = $("#l-prox").disabled = linhas.length < 2;
      $("#l-corpo").scrollTop = 0;
      if (!leitor.open) leitor.showModal();
    };
    document.querySelectorAll("[data-ler]").forEach((b) => b.addEventListener("click", () => { linhas = [...b.closest("[data-painel]").querySelectorAll("[data-ler]")]; abrir(linhas.indexOf(b)); }));
    $("#l-ant").addEventListener("click", () => abrir(atual - 1));
    $("#l-prox").addEventListener("click", () => abrir(atual + 1));
    $("#l-fechar").addEventListener("click", () => leitor.close());
    leitor.addEventListener("keydown", (e) => { if (linhas.length > 1 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); abrir(atual + (e.key === "ArrowLeft" ? -1 : 1)); } });
    leitor.addEventListener("click", (e) => { if (e.target === leitor) leitor.close(); });
  }
}
