// A tela Acordos: os limites do time contra o quadro de agora, a definição de pronto, os tamanhos e as políticas.
import { DOC, Q, dia, ehKanban, emDias, md, metricas, n, pl, sprintAtual } from "./dados.mjs";
import { CERTO, bloco, cab, g, lista, nada, painel, tile } from "./pecas.mjs";
import { esc } from "../texto.mjs";
import { diasEntre } from "../../../projeto/datas.mjs";

// Cada limite sai como { cartao, resumo }: o cartão do painel Fluxo e, quando há o que dizer, a frase do topo da tela.

function timebox({ timebox_semanas: semanas }) {
  if (semanas == null) return [];
  const { hoje } = DOC, s = sprintAtual;
  const agora = !s ? "sem sprint" : hoje > s.fim ? `a sprint acabou em ${dia(s.fim)}` : hoje < s.inicio ? `a sprint começa em ${dia(s.inicio)}` : `sprint atual: dia ${diasEntre(s.inicio, hoje) + 1} de ${diasEntre(s.inicio, s.fim) + 1}`;
  return [{ cartao: tile("Timebox", `${n(semanas)} <small>${semanas === 1 ? "semana" : "semanas"}</small>`, agora) }];
}

function wip(w) {
  const cheio = w.atual === w.limite, estourado = w.atual > w.limite;
  const estado = estourado ? ["critico", "estourado: ninguém puxa"] : cheio ? ["atencao", "no limite: ninguém puxa"] : null;
  return { resumo: estourado ? `WIP de ${esc(w.nome)} <b>estourado</b>` : null,
    cartao: tile(`WIP · ${esc(w.nome)}`, `${esc(w.atual)} <small>de ${esc(w.limite)}</small>`, w.status === "em-revisao" ? "MR aberto conta aqui" : "conta fatia e bug",
      { med: w.limite ? Math.round(100 * w.atual / w.limite) : 0, cls: estourado ? "estourado" : cheio ? "cheio" : "", estado }) };
}

/** O SLE: o alvo e o que se mediu; no kanban, o cycle time de tudo; no scrum, os itens da sprint atual. */
function sle({ sle: alvo }) {
  if (!alvo || alvo.dias == null) return [];
  const medido = DOC.acordos.medido && DOC.acordos.medido.sle, compara = medido && alvo.percentual != null, abaixo = compara && medido.pct < alvo.percentual, ciclo = ehKanban && metricas && metricas.fluxo.cycle_time;
  const sub = ciclo && ciclo.itens ? `cycle time: P85 ${emDias(ciclo.p85)} (${pl(ciclo.itens, "item", "itens")})` : medido ? `na sprint atual: ${medido.pct}% (${medido.dentro} de ${pl(medido.medidos, "item", "itens")})` : "sem item medido na sprint atual";
  return [{ resumo: compara ? `SLE <b>${abaixo ? "abaixo do alvo" : "dentro do alvo"}</b>` : null,
    cartao: tile("SLE", `${alvo.percentual != null ? `${esc(alvo.percentual)}% ` : ""}<small>em até ${pl(alvo.dias, "dia", "dias")}</small>`, sub, { estado: compara ? (abaixo ? ["atencao", "abaixo do alvo"] : ["bom-s", "dentro do alvo"]) : null }) }];
}

/** A reserva de capacidade e a parte que o atendimento tomou da sprint atual. */
function reserva({ reserva_capacidade_pct: pct }) {
  if (pct == null) return [];
  const { medido } = DOC.acordos, usado = medido && medido.linhas ? medido.atendimento.pct : null, acima = usado != null && usado > pct;
  return [{ resumo: usado != null ? `reserva <b>${acima ? "acima" : "dentro"}</b>` : null,
    cartao: tile("Reserva de capacidade", `${esc(pct)}%`, usado != null ? `atendimento na sprint: ${usado}% das linhas` : "sem linha na sprint atual", { estado: usado == null ? null : acima ? ["atencao", "acima da reserva"] : ["bom-s", "dentro da reserva"] }) }];
}

function definicaoDePronto({ dod }) {
  if (!Array.isArray(dod) || !dod.length) return "";
  return bloco("Definição de pronto (DoD)", pl(dod.length, "item", "itens"), "", `<ul class="check">${dod.map((x) => `<li>${CERTO}<span>${md(x)}</span></li>`).join("")}</ul>`);
}

/** O combinado de cada tamanho (o P em horas, os outros em dias) ao lado do que ele leva de verdade. */
function tamanhos({ tamanhos: combinados }) {
  const pares = Object.entries(combinados || {}), real = DOC.acordos.duracao_por_tamanho || {};
  if (!pares.length) return "";
  const combinado = (k, v) => (typeof v !== "number" ? md(v) : `até ${k === "P" ? `${n(v)} h` : pl(v, "dia", "dias")}`);
  const linha = ([k, v]) => `<tr><td class="id">${esc(k)}</td><td class="tit">${combinado(k, v)}</td><td class="nw">${real[k] ? `real: ${emDias(real[k].mediana)}` : '<span class="geral">sem medida</span>'}</td></tr>`;
  return bloco("Tamanhos", pares.map(([k]) => k).join(" · "), "maior que G é épico", `<table><tbody>${pares.map(linha).join("")}</tbody></table>`);
}

const junta = (partes) => partes.filter(Boolean).join(" · ");
function urgente({ classes_de_servico: classes }) {
  if (!classes || !classes.urgente) return null;
  const passa = classes.urgente_passa_wip;
  return ["Urgente", md(classes.urgente) + (passa === true ? " · passa por cima do WIP" : passa === false ? " · respeita o WIP" : "")];
}
function disjuntor({ disjuntor: d }) {
  if (!d || typeof d !== "object") return null;
  const limites = junta([d.tentativas != null && pl(d.tentativas, "tentativa", "tentativas"), d.horas != null && `${n(d.horas)} h`, pl(d.reprovacoes ?? 2, "reprovação seguida", "reprovações seguidas")]);
  return ["Disjuntor da IA autopilot", `${limites} por item · ${pl(d.paralelo ?? 1, "item", "itens")} em paralelo nesta máquina`];
}
function alertas({ alertas: a }) {
  if (!a || typeof a !== "object") return null;
  const partes = [["mr_parado_dias", "MR parado"], ["impedimento_dias", "impedido"], ["publicacao_pendente_dias", "publicação pendente"]].map(([campo, nome]) => a[campo] != null && `${nome} há ${pl(a[campo], "dia", "dias")}`);
  return partes.some(Boolean) ? ["Alertas", junta(partes)] : null;
}
function rastreabilidade({ id_no_commit: idNoCommit, ct_no_teste: ctNoTeste }) {
  const doId = { true: "id da tarefa do EWM no commit", false: "sem id no commit" }, doCt = { true: "marca <code>CT-nn</code> no teste", false: "sem marca de CT no teste" };
  const partes = [typeof idNoCommit === "boolean" && doId[idNoCommit], typeof ctNoTeste === "boolean" && doCt[ctNoTeste]];
  return partes.some(Boolean) ? ["Rastreabilidade", junta(partes)] : null;
}
/** O resto do acordos.json que rege o quadro e o agente: cada linha só com o campo no arquivo. */
function politicas(acordos) {
  const linhas = [urgente, disjuntor, alertas, rastreabilidade].map((f) => f(acordos)).filter(Boolean);
  return linhas.length ? bloco("Políticas", "", "o resto do <code>acordos.json</code>", lista(linhas)) : "";
}

/** As colunas dos blocos se ajustam ao que existe: os três lado a lado, dois meio a meio ou um na largura toda. */
const LARGURAS = { 1: [12], 2: [6, 6], 3: [5, 3, 4] };

export function telaAcordos() {
  const acordos = DOC.acordos.valores, arquivo = esc(DOC.arquivos.acordos);
  const limites = [...timebox(acordos), ...Q.wip.map(wip), ...sle(acordos), ...reserva(acordos)], resumos = limites.map((x) => x.resumo).filter(Boolean);
  const blocos = [definicaoDePronto(acordos), tamanhos(acordos), politicas(acordos)].filter(Boolean);
  const fluxo = limites.length ? painel("Fluxo", `os limites contra o quadro de agora${sprintAtual ? ` · sprint atual, ${esc(sprintAtual.chave)}` : ""}`, limites.map((x) => x.cartao)) : "";
  return cab(`Os limites do time contra o quadro de agora${resumos.length ? ` · ${resumos.join(", ")}` : ""}`, `<code>${arquivo}</code>`, "<code>sa-planejamento.retrospectiva</code>, com o ok de quem tem produto")
    + (Object.keys(acordos).length ? "" : nada(`O <code>${arquivo}</code> está vazio: a <code>sa-planejamento.inicial</code> grava os acordos do time; até lá valem só os padrões abaixo.`))
    + g([12, fluxo], ...blocos.map((b, k) => [LARGURAS[blocos.length][k], b]));
}
