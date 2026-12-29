// A página da review e da retrospectiva, a mesma para as duas: desenha, liga os controles e segue o servidor.
import { desenhar, desenharEsqueleto } from "./cerimonia/desenhar.mjs";
import { ligarEtapas } from "./cerimonia/etapas.mjs";
import { ligarItens } from "./cerimonia/itens.mjs";
import { ligarPublicar } from "./cerimonia/publicar.mjs";
import { desenharQuem, ligarQuem } from "./cerimonia/quem.mjs";
import { LEITURA, conectar, quandoMudar } from "./cerimonia/sala.mjs";
import { $, D } from "./comum.mjs";
import { dataBr, esc } from "./texto.mjs";

document.addEventListener("click", (e) => { const b = e.target.closest("[data-fechar]"); if (b) b.closest("dialog").close(); });
ligarQuem();
desenharEsqueleto();
ligarItens();
ligarEtapas();
ligarPublicar();

$("#ciclo").innerHTML = `<span class="quando">${dataBr(D.sprint.inicio)} → ${dataBr(D.sprint.fim)}</span>${D.sprint.meta ? `<span class="meta"><b>Meta:</b> ${esc(D.sprint.meta)}</span>` : ""}`;
$("#gerado").textContent = `Aberta em ${new Date(D.gerado_em).toLocaleString("pt-BR")}`;
// a sprint: a da cerimônia e as passadas, que abrem só para leitura (a cerimônia em curso segue no servidor)
const sp = $("#sprint");
sp.innerHTML = D.sprints.map((s) => `<option value="${esc(s.chave)}"${s.chave === D.sprint.chave ? " selected" : ""}>${esc(s.chave)}${s.chave === D.atual ? " (atual)" : ""}</option>`).join("");
sp.closest(".campo").hidden = D.sprints.length < 2;
sp.addEventListener("change", () => { location.href = sp.value === D.atual ? "./" : `./?sprint=${encodeURIComponent(sp.value)}`; });
quandoMudar(desenhar);
desenharQuem();
desenhar();
if (!LEITURA) conectar();
