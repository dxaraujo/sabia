// As etapas: quem apresenta libera a próxima.
import { sel } from "./desenhar.mjs";
import { abrirGrupo } from "./itens.mjs";
import { abrir, aviso, exigeNome, noModal, sala } from "./sala.mjs";
import { $, D } from "../comum.mjs";

// a faixa das etapas: liberar a próxima (com a confirmação, porque não há volta) e agrupar os pontos marcados
let deEtapa = null;
export function ligarEtapas() {
  $("#etapas")?.addEventListener("click", (e) => {
    if (e.target.closest("#liberar")) {
      if (!exigeNome()) return;
      const k = D.etapas.findIndex((x) => x.id === sala.estado.etapa), prox = D.etapas[k + 1];
      deEtapa = sala.estado.etapa;
      $("#etapa-titulo").textContent = prox.liberar; $("#etapa-sub").textContent = prox.confirma; $("#etapa-ok").textContent = prox.liberar;
      return abrir($("#modal-etapa"));
    }
    if (!e.target.closest("#agrupar") || !exigeNome()) return;
    const itens = [...sel].map((id) => sala.estado.itens.find((i) => i.id === id)).filter(Boolean), grupos = itens.filter((i) => i.agrupa);
    if (new Set(itens.map((i) => i.grupo)).size > 1) return aviso("O grupo junta pontos da mesma categoria", true);
    if (grupos.length > 1) return aviso("Marque um grupo só, com os pontos que entram nele", true);
    abrirGrupo(grupos[0]?.id ?? null, [...(grupos[0] ? sala.estado.itens.filter((m) => m.em_grupo === grupos[0].id) : []), ...itens.filter((i) => !i.agrupa)]);
  });
  $("#form-etapa")?.addEventListener("submit", (e) => { e.preventDefault(); noModal($("#modal-etapa"), { tipo: "avancar", de: deEtapa }); });
}
