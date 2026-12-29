// O topo e a barra: a equipe, a sprint, a vista e o rodapé com quem está no quadro.
import { $, D } from "../comum.mjs";
import { desenhar } from "./desenhar.mjs";
import { BASE, gravacao, ehKanban, Q, sprints, grava, gravar, local, produto, ver } from "./estado.mjs";
import { esc } from "../texto.mjs";
import { TERMINAL } from "../../../projeto/backlog.mjs";

export function ligarEquipe() {
  // o seletor de equipe (só com várias): cada uma tem o quadro e as telas dela; a aba aberta continua na troca
  const eqSel = $("#equipe-sel");
  if (eqSel) eqSel.addEventListener("change", () => { location.href = `${eqSel.value}/${eqSel.value === "/acompanhamento" ? "" : location.hash}`; });
}
export function ligarSprint() {
  // a sprint do topo: a atual e as passadas
  const sel = $("#sprint");
  sel.innerHTML = sprints.map((sp, i) => `<option value="${i}">${esc(sp.chave)}${i === 0 && sp.aberta ? " (atual)" : ""}</option>`).join("");
  sel.closest(".campo").hidden = ehKanban || !sprints.length;
  sel.addEventListener("change", () => { ver.sprint = +sel.value; desenhar(); });
  // o ⋯ da sprint: a review e a retrospectiva dela (páginas próprias do painel); a sprint passada abre só para leitura
  const maisSp = $("#sprint-mais"), menuSp = $("#sprint-menu");
  maisSp.hidden = ehKanban || !sprints.length;
  menuSp.addEventListener("beforetoggle", (e) => {
    if (e.newState !== "open") return;
    const sp = sprints[ver.sprint], q = ver.sprint === 0 && sp.aberta ? "" : `?sprint=${encodeURIComponent(sp.chave)}`, r = maisSp.getBoundingClientRect();
    menuSp.innerHTML = [["review", "Review"], ["retrospectiva", "Retrospectiva"]].map(([c, n]) => `<a role="menuitem" href="${BASE}/${c}/${q}">${n} da ${esc(sp.chave)}</a>`).join("");
    menuSp.style.top = r.bottom + 4 + "px"; menuSp.style.left = `${r.left}px`;
  });
}
export function ligarVista() {
  const seg = $("#vista"), marcar = () => seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === ver.vista)));
  seg.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) { ver.vista = local.vista = b.dataset.v; gravar(); marcar(); desenhar(); } });
  marcar();
}
export function mostrarQuemEsta() {
  // quem está no quadro e o que pode: sem `produto`, só os itens em que a pessoa é a responsável da tarefa em curso
  const meus = Q.itens.filter((c) => c.pode && !TERMINAL.has(c.status)).length;
  // na barra, só o que muda o uso: "Só leitura" (o motivo no title). Quem grava e o que pode vai no rodapé
  const quem = !gravacao ? "" : !grava ? `Só leitura: ${gravacao.motivo}`
    : (gravacao.usuario.nome ?? gravacao.usuario.usuario) + (produto ? " (produto)" : meus ? ` · só os seus itens (${meus})` : " · sem item seu em aberto");
  $("#gravacao").textContent = gravacao && !grava ? "Só leitura" : "";
  $("#gravacao").title = gravacao && !grava ? gravacao.motivo : "";
  $("#gravacao").hidden = !gravacao || grava;
  const g = new Date(D.gerado_em), p2 = (x) => String(x).padStart(2, "0");
  $("#gerado").textContent = `Gerado em ${p2(g.getDate())}/${p2(g.getMonth() + 1)}/${g.getFullYear()} ${p2(g.getHours())}:${p2(g.getMinutes())}:${p2(g.getSeconds())}${quem ? ` · ${quem}` : ""}`;
}
