// O que toda página do painel usa no navegador: os dados embutidos, o pedido de gravação e o servidor que fecha.
import { esc } from "./texto.mjs";

export const $ = (s) => document.querySelector(s);
/** Os dados que o servidor embutiu na página, no `<script id="dados">`. */
export const D = JSON.parse($("#dados").textContent);
/** O token que só a página conhece: sem ele o servidor recusa a gravação. */
export const TOKEN = $('meta[name="sabia-token"]')?.content ?? "";

/** Manda uma ação ao servidor (`base` é o prefixo da equipe) e devolve a resposta; lança o motivo quando ele não gravou. */
export async function gravarAcao(base, acao) {
  const r = await (await fetch(`${base}/acao`, { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": TOKEN }, body: JSON.stringify(acao) })).json();
  if (!r.ok) throw new Error(r.erro || "não gravou");
  return r;
}

/** Troca o conteúdo do modal pela confirmação do que foi gravado; ao fechar, a página recarrega. */
export function mostrarGravado(modal, titulo, r, botao) {
  modal.innerHTML = `<form method="dialog"><h2 id="modal-titulo">${titulo}</h2><p class="sub">Commit “${esc(r.commit)}”, enviado para a branch base.</p>`
    + `${r.avisos?.length ? `<ul>${r.avisos.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}<div class="botoes"><button type="submit" class="btn pri">${botao}</button></div></form>`;
  modal.addEventListener("close", () => location.reload(), { once: true });
  modal.querySelector("button").focus();
}

/** Põe um menu logo abaixo do botão que o abriu, sem passar da borda direita (`largura` é a do menu). */
export function porAbaixo(menu, botao, largura, folga = 4) {
  const r = botao.getBoundingClientRect();
  menu.style.top = r.bottom + folga + "px"; menu.style.left = `${Math.min(r.left, innerWidth - largura)}px`;
}

/** O servidor fechou (Ctrl+C): a página sai; se ele voltar na mesma porta, recarrega. */
export function seguirServidor() {
  const vivo = new EventSource("/vivo");
  vivo.onerror = () => { $("#fora").hidden = false; };
  vivo.onopen = () => { if (!$("#fora").hidden) location.reload(); };
}
