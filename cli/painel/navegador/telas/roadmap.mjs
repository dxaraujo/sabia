// A tela Roadmap, que responde "vamos terminar no prazo?": os números, o burn-up (escopo fechado) e o calendário das releases ou o
// quadro delas; no fim, quem espera quem.
import { htmlDoGantt, legendaDoGantt } from "../gantt.mjs";
import { conferencia } from "./burnup.mjs";
import { BASE, DOC, aberta, dia, md, pl } from "./dados.mjs";
import { bloco, cab, nada, ponto } from "./pecas.mjs";
import { projetoFechado, releaseComPrazo } from "./projeto-fechado.mjs";
import { detalheDaRelease, quadroDasReleases, tabelaDosItens } from "./roadmap-itens.mjs";
import { SETA, esc } from "../texto.mjs";

const { burnup, precedencias } = DOC, comPrazo = DOC.com_prazo || [], fechado = DOC.escopo === "fechado";
const roadmap = DOC.roadmap || { releases: [], avisos: [], setas: [] }, { releases } = roadmap, semRelease = roadmap.sem_release || [];
/** As releases que recebem item: a que tem sub-releases dá lugar a elas. */
const folhas = () => releases.flatMap((r) => (r.subs && r.subs.length ? r.subs : [r]));

const deOndeVem = () => [`<code>${esc(DOC.arquivos.roadmap)}</code> (os objetivos${fechado ? "" : ", as datas"} e a conclusão) e a coluna <code>release</code> do <code>backlog.md</code> (os itens)`,
  "<code>sa-planejamento.inicial</code> (as releases) e a página do item (a release dele), por quem tem produto",
  fechado ? "100% são as fatias e os bugs do backlog, sem os cancelados; a sustentação fica fora, e quando entra item o percentual cai. O início e o fim de cada release são calculados pelas datas dos itens dela: as reais e, do que falta, as do <code>cronograma.md</code>. As setas saem da coluna <code>depende de</code>."
    : "No escopo aberto, o início e o fim são declarados; só a release com Fim tem previsão. Não há burn-up nem percentual: os itens vão surgindo, e falta o total."];

/** A frase do topo: a pergunta que a tela responde ou, sem prazo nem total, a conta das releases; e o que pede atenção. */
function frase() {
  const quantas = (prazo) => folhas().filter((r) => r.prazo === prazo).length, atrasadas = quantas("atrasada"), emRisco = quantas("em risco"), concluidas = releases.filter((r) => r.concluida_em).length;
  const alertas = (atrasadas ? ` · ${pl(atrasadas, "atrasada", "atrasadas")}` : "") + (emRisco ? ` · ${emRisco} em risco` : "") + (semRelease.length ? ` · ${pl(semRelease.length, "item", "itens")} sem release` : "");
  if (burnup && burnup.total) return `<b>${DOC.prazo ? "Vamos terminar no prazo?" : "Quando terminamos?"}</b>${DOC.meta ? ` · ${esc(DOC.meta)}` : ""}${alertas}`;
  if (comPrazo.length) {
    const objetivos = comPrazo.length === 1 ? comPrazo[0].objetivos || [] : [];
    return `<b>Vamos cumprir a release?</b>${objetivos.length ? ` · ${objetivos.map(md).join(" · ")}` : ""}${alertas}`;
  }
  return `${releases.length ? `<b>${pl(releases.length, "release", "releases")}</b>` : "<b>Nenhuma release</b> ainda"}${concluidas ? ` · ${pl(concluidas, "concluída", "concluídas")}` : ""}${alertas}`;
}

const listaDeAvisos = (linhas) => (linhas.length ? `<ul class="velhas">${linhas.map(([nivel, html]) => `<li>${ponto(nivel)}<span>${html}</span></li>`).join("")}</ul>` : "");
const comAtencao = (avisos) => avisos.map((a) => ["atencao", md(a)]);
/** Os avisos da ordem entre os itens; o cronograma que ficou para trás só se diz junto de algum. */
function avisosDaOrdem() {
  if (!precedencias || !precedencias.avisos.length) return "";
  const atrasado = precedencias.velho ? [["neutro", "O cronograma ficou para trás: peça ao agente para refazer, ou rode <code>npx sabia cronograma --refazer</code>."]] : [];
  return listaDeAvisos([...comAtencao(precedencias.avisos), ...atrasado]);
}

/** O grafo das precedências, recolhido: só se desenha ao abrir (`telas.mjs`). */
function quemEsperaQuem() {
  if (!precedencias || precedencias.ciclo || !precedencias.itens.some((i) => i.deps.length)) return "";
  const { critico } = precedencias;
  const resumo = critico && critico.itens ? `caminho crítico: <b>${pl(critico.itens, "item", "itens em sequência")}</b>${critico.fim ? `, até ${dia(critico.fim)}, sem folga` : ""}` : "a ordem entre os itens";
  return `<details class="grafico espera"><summary>${SETA}<h2>Quem espera quem</h2><span>${resumo}</span></summary><div data-grafo></div></details>`;
}

/** As releases, no calendário ou no quadro, com o botão que troca de vista. */
function asReleases(noCalendario) {
  const grupos = [{ releases, prazo: DOC.prazo, setas: roadmap.setas }];
  const botao = (vista, texto) => `<button type="button" data-vista-r="${vista}" aria-pressed="${aberta.roadmap === vista}">${texto}</button>`;
  const vista = noCalendario ? htmlDoGantt(grupos, { hoje: roadmap.hoje, periodos: roadmap.periodos || [], detalhe: detalheDaRelease }) : quadroDasReleases(folhas(), semRelease);
  return `<section class="grafico"><header><h2>Releases</h2><span>${fechado ? "início e fim calculados pelas datas dos itens" : "início e fim declarados por uma pessoa"}</span>`
    + `<div class="dir">${noCalendario ? legendaDoGantt(grupos) : ""}<div class="seg" role="group" aria-label="Vista do roadmap">${botao("gantt", "Calendário")}${botao("quadro", "Quadro")}</div></div></header>${vista}</section>`;
}

// o relatório para a direção: qualquer pessoa gera, numa aba nova, para imprimir
const botaoDoRelatorio = () => `<p class="rel-bt"><a class="btn" href="${BASE}/relatorio" target="_blank" rel="noopener">Relatório para a direção</a></p>`;

export function telaRoadmap() {
  const topo = cab(frase(), ...deOndeVem()) + botaoDoRelatorio() + listaDeAvisos(comAtencao(roadmap.avisos)) + avisosDaOrdem()
    + (burnup ? projetoFechado(burnup) : comPrazo.map(releaseComPrazo).join("")) + (DOC.conferencia ? conferencia(DOC.conferencia) : "");
  const foraDasReleases = () => (semRelease.length ? bloco("Sem release", semRelease.length, "preencha a coluna <code>release</code> do item no backlog", tabelaDosItens(semRelease), !releases.length) : "");
  if (!releases.length) return topo + quemEsperaQuem() + (foraDasReleases() || nada("O roadmap ainda não tem release: a <code>sa-planejamento.inicial</code> monta as releases."));
  // no quadro, os itens sem release já são uma coluna
  const noCalendario = aberta.roadmap !== "quadro";
  return topo + asReleases(noCalendario) + quemEsperaQuem() + (noCalendario ? foraDasReleases() : "");
}
