// O Publicar: grava a seção no arquivo da sprint, com commit.
import { aviso, enviar } from "./sala.mjs";
import { $, D } from "../comum.mjs";

export function ligarPublicar() {
  // publicar: o popup pede a mensagem do commit, já preenchida; sem commit possível, o botão só grava o arquivo
  $("#publicar")?.addEventListener("click", async () => {
    if (D.publicar.ok) { $("#erro-publicar").hidden = true; $("#modal").showModal(); $("#mensagem").select(); return; }
    const r = await enviar({ tipo: "publicar" });
    if (r) aviso(`Gravado no ${r.gravado}`);
  });
  $("#cancelar").addEventListener("click", () => $("#modal").close());
  $("#form-publicar").addEventListener("submit", async (e) => {
    e.preventDefault();
    const botao = $("#confirmar"); botao.disabled = true;
    const r = await enviar({ tipo: "publicar", mensagem: $("#mensagem").value });
    botao.disabled = false;
    if (r) { $("#modal").close(); aviso(`Publicado: ${r.commit}`); }
    else { $("#erro-publicar").textContent = $("#aviso").textContent; $("#erro-publicar").hidden = false; }
  });
}
