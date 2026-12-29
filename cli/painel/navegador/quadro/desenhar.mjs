// Desenha o quadro inteiro (ou a lista) com o que está à vista agora.
import { $, D } from "../comum.mjs";
import { ponto } from "./cartao.mjs";
import { coluna, grupo } from "./coluna.mjs";
import { NO_EPICO, arranjo, raiasDoGrupo, exportar, grupoDaRaia, igual, servido } from "./colunas.mjs";
import { ehKanban, Q, sprints, gravar, local, ver } from "./estado.mjs";
import { lista } from "./lista.mjs";
import { passa, raia } from "./raias.mjs";
import { dataBr, esc } from "../texto.mjs";
import { diasEntre } from "../../../projeto/datas.mjs";

export const quadro = $("#quadro");
export function desenhar() {
  $("#quadro").hidden = ver.vista === "lista"; $("#lista").hidden = ver.vista !== "lista";
  if (ver.vista === "lista") $("#lista").innerHTML = lista();
  else {
    const mapa = {};
    for (const c of Q.itens) { const r = passa(c) && raia(c); if (r) (mapa[r] ??= []).push(c); }
    const feitos = new Set();
    // na vista Épicos, as raias do épico e as três do fim; no quadro, todas menos as do épico
    const FIM = ["concluida", "impedida", "cancelada"], daVista = arranjo.cfg.colunas.filter((c) => (ver.vista === "epicos" ? NO_EPICO.has(c.id) || FIM.includes(c.id) : !NO_EPICO.has(c.id)));
    quadro.innerHTML = daVista.map((c) => { const g = grupoDaRaia(c.id); return g && g !== "@epico" ? (feitos.has(g) ? "" : (feitos.add(g), grupo(g, raiasDoGrupo(g), mapa))) : c.oculta ? "" : coluna(c, mapa); }).join("");
  }
  const ocultas = arranjo.cfg.colunas.filter((c) => c.oculta && (ver.vista === "epicos" || !NO_EPICO.has(c.id))), mudado = !igual(exportar(arranjo.cfg), servido);
  $("#ocultas-btn").hidden = !ocultas.length || ver.vista === "lista";
  $("#ocultas-btn").textContent = `Colunas ocultas (${ocultas.length})`;
  $("#ocultas").innerHTML = ocultas.map((c) => `<button type="button" data-mostrar="${esc(c.id)}">Mostrar ${esc(c.nome)}</button>`).join("");
  $("#rascunho").hidden = $("#descartar").hidden = !mudado;
  // o Copiar JSON só aparece com coluna alterada: sem isso não há o que gravar
  $("#copiar").hidden = !mudado;
  ciclo();
}
function ciclo() {
  const sp = sprints[ver.sprint], hoje = D.gerado_em.slice(0, 10);
  let h = `<span class="quando">${ehKanban ? "Kanban: sem sprint" : "sem sprint: o quadro mostra o backlog inteiro"}</span>`;
  if (sp && !ehKanban) {
    const total = diasEntre(sp.inicio, sp.fim) + 1, n = diasEntre(sp.inicio, hoje) + 1;
    h = `<span class="quando">${dataBr(sp.inicio)} → ${dataBr(sp.fim)} · ${n < 1 ? "ainda não começou" : n > total ? "encerrada" : `dia ${n} de ${total}`}</span>`
      + (sp.meta ? `<span class="meta"><b>Meta:</b> ${esc(sp.meta)}</span>` : "");
  }
  $("#ciclo").innerHTML = h + (Q.alertas.length ? `<ul aria-label="Alertas do quadro">${Q.alertas.map((a) => `<li>${ponto(a.nivel)}${esc(a.mensagem)}</li>`).join("")}</ul>` : "");
}
export function mudou(foco) {
  local.rascunho = igual(exportar(arranjo.cfg), servido) ? undefined : exportar(arranjo.cfg);
  gravar(); desenhar();
  if (foco) quadro.querySelector(`[data-menu="${CSS.escape(foco)}"]`)?.focus();
}
