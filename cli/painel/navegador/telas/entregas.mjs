// A tela Entregas: o que foi entregue e em que ritmo, por sprint ou, no kanban, por semana. O histórico é da review; os números são
// os da `sabia metricas`; quando termina fica no Roadmap.
import { UM_PERIODO, desenhoDosPeriodos, periodos, releaseDa } from "./entregas-periodos.mjs";
import { DOC, ehKanban, metricas, n, pl } from "./dados.mjs";
import { CFD, cfd } from "./fluxo.mjs";
import { cab, nada, numeros, tile } from "./pecas.mjs";
import { esc } from "../texto.mjs";

/** Os percentuais inteiros de cada parte, que somam 100: a sobra do arredondamento vai para as maiores frações. */
function percentuais(partes) {
  const total = partes.reduce((t, x) => t + x, 0), crus = partes.map((x) => 100 * x / total), inteiros = crus.map(Math.floor), sobra = 100 - inteiros.reduce((t, x) => t + x, 0);
  const maioresFracoes = partes.map((_, k) => k).sort((a, b) => crus[b] % 1 - crus[a] % 1).slice(0, sobra);
  for (const k of maioresFracoes) inteiros[k]++;
  return inteiros;
}

const SITUACOES_DO_REQUISITO = ["implementados", "aprovados, falta implementar", "falta aprovar"];
/** A posição do requisito nas três situações acima. */
function situacaoDoRequisito({ estado, aprovado }) {
  if (estado === "implementado") return 0;
  return estado === "aprovado" || (estado === "em-desenvolvimento" && aprovado) ? 1 : 2;
}

/** Os requisitos já escritos: implementados (o que subiu ao ELM conta aqui), aprovados sem implementar e sem aprovação. Só no
 *  escopo fechado: no aberto eles vão surgindo, e o percentual cairia sem a equipe ter piorado. */
function barraDeRequisitos() {
  const { requisitos } = DOC;
  if (DOC.escopo !== "fechado" || !requisitos || !(requisitos.linhas.length + requisitos.no_elm)) return "";
  const contas = [requisitos.no_elm, 0, 0];
  for (const l of requisitos.linhas) contas[situacaoDoRequisito(l)]++;
  const total = contas[0] + contas[1] + contas[2], pct = percentuais(contas), sem = requisitos.fatias_sem.length;
  const nota = `${pl(total, "escrito", "escritos")} até hoje${requisitos.equipes > 1 ? ` no projeto, somadas as ${requisitos.equipes} equipes` : ""}${sem ? ` · ${pl(sem, "fatia ainda sem requisito", "fatias ainda sem requisito")}` : ""}`;
  const faixas = contas.map((x, k) => (x ? `<i class="r${k + 1}" style="flex:${x}"></i>` : "")).join("");
  const legenda = SITUACOES_DO_REQUISITO.map((x, k) => `<span><i class="r${k + 1}"></i><b>${pct[k]}%</b> ${x} <small>${contas[k]}</small></span>`).join("");
  return `<section class="grafico"><header><h2>Requisitos</h2><span>${nota}</span><div class="dir"><a href="#backlog" data-ver-req>ver a lista</a></div></header>`
    + `<div class="requisitos-b" role="img" aria-label="${SITUACOES_DO_REQUISITO.map((x, k) => `${pct[k]}% ${x}`).join("; ")}">${faixas}</div><p class="requisitos-l">${legenda}</p></section>`;
}

const grande = (q, um, muitos) => `${n(q)} <small>${q === 1 ? um : muitos}</small>`;
function voltaDaRevisao({ revisao }) {
  return revisao && revisao.itens ? tile("Volta da revisão", `${n(revisao.taxa_retrabalho)}%`, `dos ${pl(revisao.itens, "item", "itens")} com MR voltaram ao menos uma vez`) : "";
}
function previstoFeito({ pct, sprints, feita, prevista }) {
  const quais = sprints.length === 1 ? "a última sprint" : `as ${sprints.length} últimas`;
  return tile("Previsto × feito", pct != null ? `${pct}%` : "—", sprints.length ? `${feita} feitos de ${prevista} previstos · ${quais}` : "sem sprint fechada com a previsão");
}
/** Os números do topo: o ritmo, o tempo de um item e, no scrum, o previsto contra o feito; no kanban, o que volta da revisão. */
function numerosDoTopo() {
  const fluxo = metricas && metricas.fluxo;
  if (!fluxo) return "";
  const { media, cycle_time: ciclo } = fluxo;
  return numeros([
    tile("Entregas", media == null ? "—" : grande(media, `item por ${UM_PERIODO}`, `itens por ${UM_PERIODO}`), media == null ? `sem ${UM_PERIODO} fechada ainda` : "fatias e bugs, média desde o início"),
    tile("Tempo de um item", ciclo.itens ? grande(ciclo.p85, "dia ou menos", "dias ou menos") : "—", ciclo.itens ? `85% dos ${pl(ciclo.itens, "item", "itens")} · metade sai em ${ciclo.p50}` : "nenhum item concluído ainda"),
    ehKanban ? voltaDaRevisao(fluxo) : previstoFeito(metricas.previsto_feito),
  ]);
}

/** A faixa sobre a lista: os filtros de release e de tipo (só com mais de um valor) e a legenda das cores. */
function barraDaLista(lista) {
  const grupos = lista.flatMap((p) => p.grupos), releases = [...new Set(grupos.flatMap((gr) => gr.itens.map(releaseDa)).filter(Boolean))].sort(), tipos = [...new Set(grupos.map((gr) => gr.titulo))];
  const escolha = (rotulo, campo, todos, valores) => (valores.length > 1 ? `<label class="campo">${rotulo} <select data-entregas="${campo}"><option value="">${todos}</option>${valores.map((x) => `<option>${esc(x)}</option>`).join("")}</select></label>` : "");
  const legenda = `<span class="leg"><i class="p"></i>desenvolvimento<i class="a"></i>especificação<i class="d"></i>atendimento<span class="q">trabalhos feitos${ehKanban ? "" : " de previstos"}</span></span>`;
  return `<div class="barra-i"><h2>${ehKanban ? "Semana a semana" : "Sprint a sprint"}</h2>${escolha("Release", "r", "todas", releases)}${escolha("Tipo", "g", "todos", tipos)}<span class="conta" data-conta-e aria-live="polite"></span>${metricas ? legenda : ""}</div>`;
}

/** Quantos períodos aparecem de saída; os mais antigos ficam recolhidos. */
const VISTAS = 6;
function listaDosPeriodos(lista) {
  if (!lista.length) return nada(ehKanban ? "Nenhum item concluído ainda: cada item concluído entra na semana da <code>concluida_em</code>." : "Nenhuma sprint fechada ainda: a <code>sa-planejamento.review</code> grava as entregas da primeira.");
  const desenhos = desenhoDosPeriodos(lista), antigas = desenhos.slice(VISTAS);
  return barraDaLista(lista) + desenhos.slice(0, VISTAS).join("")
    + (antigas.length ? `<details class="antigas"><summary>${antigas.length === 1 ? "Ver a mais antiga" : `Ver as ${antigas.length} mais antigas`}</summary>${antigas.join("")}</details>` : "");
}

export function telaEntregas() {
  const lista = periodos(), quantos = lista.length ? ` · ${pl(lista.length, UM_PERIODO, `${UM_PERIODO}s`)}${ehKanban ? " com entrega" : " no histórico"}` : "";
  const [fonte, quem] = ehKanban ? [`<code>${esc(DOC.arquivos.backlog)}</code> e <code>kanban.md</code>`, "ninguém: é calculado, uma seção por semana"]
    : [`<code>${esc(DOC.arquivos.entregas)}</code>, <code>sprints/**/sprint-&lt;nn&gt;.md</code> e <code>backlog.md</code>`, "<code>sa-planejamento.review</code> (o histórico); os números são calculados (<code>sabia metricas</code>)"];
  return cab(`<b>O que já entregamos, e em que ritmo?</b>${quantos}`, fonte, quem) + numerosDoTopo() + barraDeRequisitos() + (CFD ? cfd() : "") + listaDosPeriodos(lista);
}
