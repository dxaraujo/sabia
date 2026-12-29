// O que se altera na própria página do item: o comentário, as tags, a release e as precedências.
import { ligarCampoDeTags } from "../campo-de-tags.mjs";
import { $, D } from "../comum.mjs";
import { post } from "./pedir.mjs";

function mostrarErro(f, texto) { const p = f.querySelector(".erro"); p.textContent = texto; p.hidden = false; }
/** Ao enviar, grava a ação que `acao()` montar (nula: nada a gravar) e recarrega; recusada, o motivo aparece no formulário e o botão volta. */
function gravarAoEnviar(f, acao) {
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const a = acao(), botao = f.querySelector('button[type="submit"]');
    if (!a) return;
    botao.disabled = true; f.querySelector(".erro").hidden = true;
    try { await post(`${D.base}/acao`, { ...a, id: D.id }); location.reload(); }
    catch (err) { mostrarErro(f, err.message); botao.disabled = false; }
  });
}
export function ligarFormularios() {
  // comentar: o texto vai para os comentários do documento do item, pelo /acao
  const cf = $("#comentar");
  if (cf) gravarAoEnviar(cf, () => { const texto = cf.elements.texto.value.trim(); return texto ? { tipo: "comentar", texto } : null; });
  // as tags: a lista inteira vai pelo /acao (etiquetar); a nova parecida com uma que já existe pede a escolha antes
  const tf = $("#tags-f");
  if (tf) {
    const campo = ligarCampoDeTags(tf.elements.tags, tf.querySelector(".parece-tag"), D.tags ?? []);
    $("#tags-editar").addEventListener("click", () => { tf.hidden = false; $("#tags-editar").hidden = true; tf.elements.tags.focus(); });
    tf.querySelector("[data-cancelar]").addEventListener("click", () => { tf.hidden = true; $("#tags-editar").hidden = false; });
    gravarAoEnviar(tf, () => {
      if (campo.pendentes().length) return void mostrarErro(tf, "Escolha, para cada tag nova parecida com uma que já existe, a que já existe ou criar a nova.");
      return { tipo: "etiquetar", tags: campo.tags(), confirmadas: campo.confirmadas() };
    });

  }
  // a release: a escolha vai pelo /acao; no épico, as fatias abertas da mesma release vão junto
  const rf = $("#release-f");
  if (rf) {
    const abre = (sim) => { rf.hidden = !sim; $("#release-editar").hidden = sim; };
    $("#release-editar").addEventListener("click", () => { abre(true); rf.elements.release.focus(); });
    rf.querySelector("[data-cancelar]").addEventListener("click", () => abre(false));
    gravarAoEnviar(rf, () => ({ tipo: "release", release: rf.elements.release.value }));

  }
  // as precedências: a lista inteira vai pelo /acao, que recusa o ciclo e o id que não existe
  const pf = $("#depende-f");
  if (pf) {
    const abre = (sim) => { pf.hidden = !sim; $("#depende-editar").hidden = sim; };
    $("#depende-editar").addEventListener("click", () => { abre(true); pf.elements.depende.focus(); });
    pf.querySelector("[data-cancelar]").addEventListener("click", () => abre(false));
    gravarAoEnviar(pf, () => ({ tipo: "depende", depende: pf.elements.depende.value }));

  }
}
