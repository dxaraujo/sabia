// As telas de documentação: desenha as abas e, a cada troca (o `#<tela>` do endereço), a tela pedida. O quadro é a tela inicial e tem o módulo dele.
import { telasDe } from "./abas.mjs";
import { $ } from "./comum.mjs";
import { ligarGantt } from "./gantt.mjs";
import { ligarGrafo } from "./grafo.mjs";
import { telaAcordos } from "./telas/acordos.mjs";
import { telaBacklog } from "./telas/backlog.mjs";
import { dicaDo, larguraDe, refazer } from "./telas/burnup.mjs";
import { DOC, aberta, caixa, dia, elo, pl, situacao } from "./telas/dados.mjs";
import { telaEntregas } from "./telas/entregas.mjs";
import { telaEquipe } from "./telas/equipe.mjs";
import { filtrar, filtrarEntregas } from "./telas/filtrar.mjs";
import { cfd, ligarFluxo } from "./telas/fluxo.mjs";
import { telaMigracao } from "./telas/migracao.mjs";
import { telaProjeto } from "./telas/projeto.mjs";
import { telaRegras } from "./telas/regras.mjs";
import { telaRoadmap } from "./telas/roadmap.mjs";
import { esc } from "./texto.mjs";

const TELAS = { equipe: telaEquipe, acordos: telaAcordos, entregas: telaEntregas, roadmap: telaRoadmap, regras: telaRegras, backlog: telaBacklog, migracao: telaMigracao, projeto: telaProjeto };
const raiz = document.documentElement;
// as abas, na ordem do trabalho: [id, nome na aba, título da tela]; a `telasDe` diz quais o projeto tem
const ABAS = [["quadro", "Quadro", "Quadro Kanban"], ...telasDe(DOC).map(([id, nome]) => [id, nome, id !== "migracao" ? nome : DOC.migracao.tipo === "atualização" ? "Atualização da linguagem ou do framework" : "Migração do legado"])];
const titulo = (id) => ABAS.find(([x]) => x === id)[2];
const abas = $("#abas"), onde = $("#onde");
// a review e a retrospectiva são páginas próprias do painel: abrem pelo ⋯ da sprint, no quadro
abas.innerHTML = ABAS.map((a) => `<a href="#${a[0]}">${esc(a[1])}</a>`).join("");
abas.hidden = false;
let atual = null;
function ir() {
  const pedida = location.hash.slice(1), id = ABAS.some(([x]) => x === pedida) ? pedida : "quadro", rolagem = id === atual ? caixa.scrollTop : 0;
  atual = id;
  raiz.dataset.tela = id;
  for (const a of abas.querySelectorAll("a")) { if (a.getAttribute("href") === `#${id}`) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
  onde.firstChild.textContent = titulo(id);
  aberta.titulo = titulo(id);
  caixa.innerHTML = id === "quadro" ? "" : `<section class="tela" data-t="${id}" aria-label="${esc(titulo(id))}">${TELAS[id]()}</section>`;
  ajustarGraficos();
  caixa.scrollTop = rolagem;
  if (id === "roadmap") ligarGantt(caixa);
  // o grafo das precedências fica recolhido e só se desenha ao abrir
  const gf = caixa.querySelector("[data-grafo]");
  if (gf) gf.closest("details").addEventListener("toggle", () => ligarGrafo(gf, DOC.precedencias, { pl, dia, elo: (x) => elo(x), situacao }), { once: true });
  if (id === "entregas" && caixa.querySelector("[data-conta-e]")) filtrarEntregas();
}
// o gráfico que não saiu na largura da caixa dele (a coluna da aba Migração, a janela que mudou) é redesenhado
function ajustarGraficos() {
  const troca = (gr, html) => { const t = document.createElement("div"); t.innerHTML = html; const novo = t.querySelector(".burnup"); if (novo) gr.replaceWith(novo); };
  for (const gr of caixa.querySelectorAll("[data-burnup],[data-cfd]")) {
    const w = Math.max(640, Math.round(gr.clientWidth || 0));
    if (!gr.clientWidth || !gr.querySelector("svg") || Math.abs(larguraDe(gr) - w) < 4) continue;
    if (gr.dataset.burnup) troca(gr, refazer[gr.dataset.burnup](w)); else troca(gr, cfd());
  }
}

caixa.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.filtra) filtrar(e.target); });
caixa.addEventListener("change", (e) => { if (e.target.dataset && e.target.dataset.entregas) filtrarEntregas(); });
// a dica do burn-up: o período debaixo do ponteiro
caixa.addEventListener("pointermove", (e) => {
  for (const gr of caixa.querySelectorAll("[data-burnup]")) dicaDo(gr, DOC[gr.dataset.burnup], e);
});
ligarFluxo();
caixa.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest(".arvore button[data-doc]");
  // o "ver a lista" dos requisitos abre a subaba deles
  if (e.target.closest && e.target.closest("[data-ver-req]")) aberta.subaba = "requisitos";
  // a árvore das atas (tela Backlog) troca a ata desenhada ao lado
  if (b) { aberta.ata = b.dataset.doc; ir(); }
  // a vista do Roadmap, lembrada neste navegador
  const vr = e.target.closest && e.target.closest("[data-vista-r]");
  if (vr) { aberta.roadmap = vr.dataset.vistaR; try { localStorage.setItem("sabia-roadmap", aberta.roadmap); } catch {} ir(); return; }
  // as subabas do Backlog: itens, atas, glossário e requisitos
  const sb = e.target.closest && e.target.closest(".sub-abas button[data-sub]");
  if (sb) { aberta.subaba = sb.dataset.sub; ir(); return; }
  // os totais dos requisitos: um por vez; o das fatias sem requisito troca a tabela
  const rq = e.target.closest && e.target.closest("[data-req]");
  if (rq) { const k = rq.dataset.req, busca = caixa.querySelector(".busca[data-filtra]").value; aberta.requisitos = aberta.requisitos === k ? null : k; ir(); const c = caixa.querySelector(".busca[data-filtra]"); c.value = busca; filtrar(c); caixa.querySelector(`[data-req="${k}"]`).focus(); return; }
  const f = e.target.closest && e.target.closest(".filtro-d"), campo = caixa.querySelector(".busca[data-filtra]");
  // o chip da tag na tabela do backlog filtra por ela
  const tb = e.target.closest && e.target.closest(".tag-b");
  if (tb && campo) { campo.value = `tag:${tb.textContent}`; filtrar(campo); return; }
  if (f) { f.setAttribute("aria-pressed", String(f.getAttribute("aria-pressed") !== "true")); if (campo) filtrar(campo); }
  // o "De onde vem" fecha ao clicar fora dele
  for (const d of caixa.querySelectorAll(".fonte-btn[open]")) if (!d.contains(e.target)) d.open = false;
});
addEventListener("hashchange", ir);
// a janela mudou de largura: só os gráficos se redesenham; o que está aberto ou filtrado fica como está
let espera = null;
addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(ajustarGraficos, 150); });
ir();
