// `sabia metricas`: as métricas do fluxo num cálculo só, pelas linhas das sprints e pelo backlog.md (só lê arquivos, sem
// GitLab). Da sprint: conclusão, vazão por trabalho contra a prevista, lead time, SLE, reserva de capacidade e a
// tabela das entregas — é o que vai na seção `## Métricas` do `sprint-<nn>.md`. Do histórico: a vazão de cada sprint
// fechada, a média das três últimas (a base da capacidade do próximo planejamento) e a duração por tamanho (P, M, G).
// Nada é guardado à parte: o histórico é sempre derivado das sprints. A página da retrospectiva usa os mesmos números.
import fs from "node:fs";
import path from "node:path";
import { tabela, semValor, lerTexto, trabalhoDe } from "./status.mjs";
import { modoDe, escopoDe } from "./modo.mjs";
import { equipeDoCli, equipesDe, planDe } from "./equipes.mjs";

const TRABALHOS = ["especificação", "desenvolvimento", "atendimento"];
// a vazão planejável: o trabalho do time de desenvolvimento (desenvolvimento, com a revisão e a verificação nas
// tarefas da linha, e especificação). É a base da capacidade; o atendimento fica de fora e tem a reserva
const PLANEJAVEIS = ["desenvolvimento", "especificação"];

/** O desenvolvimento de cada item, como um todo: para o item cuja linha de desenvolvimento foi concluída em `linhas`,
 *  os dias do primeiro início das linhas de especificação e de desenvolvimento dele (em qualquer sprint de `todas`)
 *  até a conclusão do desenvolvimento. É o tempo que a tarefa levou, a base do lead time, do SLE e da duração por
 *  tamanho. */
export function desenvolvimentoDosItens(linhas, todas) {
  const tudo = todas.flatMap((s) => s.itens);
  return linhas.filter((x) => x.Trabalho === "desenvolvimento" && ehData(x.concluida_em)).flatMap((x) => {
    const inicio = tudo.filter((y) => y.Item === x.Item && PLANEJAVEIS.includes(y.Trabalho) && ehData(y.iniciada_em)).map((y) => y.iniciada_em).sort()[0];
    return inicio && inicio <= x.concluida_em ? [{ id: x.Item, dias: dias(inicio, x.concluida_em) }] : [];
  });
}
const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const media = (v) => (v.length ? Math.round(10 * v.reduce((a, b) => a + b, 0) / v.length) / 10 : null);
// o percentil pelo método do posto mais próximo: o valor abaixo do qual está p% das medidas
const percentil = (v, p) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[Math.max(0, Math.ceil(p / 100 * o.length) - 1)] : null; };

/** Os números do ciclo pelas linhas da sprint: por trabalho, quantas linhas, as concluídas até o fim da sprint, as
 *  concluídas depois, as abertas e o lead time médio (concluida_em − iniciada_em). */
export function numerosDaSprint(sprint) {
  return ["especificação", "desenvolvimento", "atendimento"].map((trabalho) => {
    const ls = sprint.itens.filter((x) => x.Trabalho === trabalho), fechadas = ls.filter((x) => ehData(x.concluida_em));
    const leads = fechadas.filter((x) => ehData(x.iniciada_em)).map((x) => dias(x.iniciada_em, x.concluida_em));
    return { trabalho, linhas: ls.length, no_prazo: fechadas.filter((x) => x.concluida_em <= sprint.fim).length, depois: fechadas.filter((x) => x.concluida_em > sprint.fim).length,
      abertas: ls.length - fechadas.length, lead_medio: leads.length ? Math.round(10 * leads.reduce((a, b) => a + b, 0) / leads.length) / 10 : null };
  }).filter((n) => n.linhas);
}

/** O resumo do ciclo para o painel da retro: conclusão (linhas concluídas sobre as da sprint), o que fechou até o
 *  fim da sprint, a vazão por trabalho, o lead time médio do desenvolvimento, o SLE medido nas linhas de
 *  desenvolvimento e atendimento, os dias além do fim e a parte do atendimento contra a reserva de capacidade. */
export function resumoDaSprint(sprint, { sle = null, reservaPct = null, todas = [sprint] } = {}) {
  const ls = sprint.itens, fechadas = ls.filter((x) => ehData(x.concluida_em)), pct = (a, b) => (b ? Math.round(100 * a / b) : null);
  const de = (t) => fechadas.filter((x) => x.Trabalho === t), media = (v) => (v.length ? Math.round(10 * v.reduce((a, b) => a + b, 0) / v.length) / 10 : null);
  const lead = (xs) => xs.filter((x) => ehData(x.iniciada_em)).map((x) => dias(x.iniciada_em, x.concluida_em));
  const noPrazo = fechadas.filter((x) => x.concluida_em <= sprint.fim).length, ultima = fechadas.map((x) => x.concluida_em).sort().at(-1) ?? null;
  // o desenvolvimento do item inteiro (especificação + desenvolvimento) e o atendimento: o lead time e o SLE
  const desenv = desenvolvimentoDosItens(fechadas, todas.some((s) => s.chave === sprint.chave) ? todas : [sprint, ...todas]).map((x) => x.dias);
  const medidos = [...desenv, ...lead(de("atendimento"))], atend = ls.filter((x) => x.Trabalho === "atendimento").length;
  return { linhas: ls.length, itens: new Set(ls.map((x) => x.Item)).size, concluidas: fechadas.length, no_prazo: noPrazo, depois: fechadas.length - noPrazo, abertas: ls.length - fechadas.length,
    pct_conclusao: pct(fechadas.length, ls.length), pct_no_prazo: pct(noPrazo, ls.length),
    vazao: { planejavel: PLANEJAVEIS.reduce((q, t) => q + de(t).length, 0), desenvolvimento: de("desenvolvimento").length, atendimento: de("atendimento").length, "especificação": de("especificação").length },
    lead_medio: { desenvolvimento: media(desenv), atendimento: media(lead(de("atendimento"))) },
    sle: sle && medidos.length ? { dias: sle.dias, alvo: sle.percentual, medidos: medidos.length, dentro: medidos.filter((d) => d <= sle.dias).length, pct: pct(medidos.filter((d) => d <= sle.dias).length, medidos.length) } : null,
    ultima_conclusao: ultima, dias_alem: ultima && ultima > sprint.fim ? dias(sprint.fim, ultima) : 0,
    atendimento: { linhas: atend, pct: pct(atend, ls.length), reserva_pct: reservaPct } };
}

/** As entregas da sprint: cada item com alguma linha concluída, com os dias de cada trabalho (concluida_em −
 *  iniciada_em), o lead time do item na sprint (da primeira linha iniciada à última concluída) e se tudo fechou até o
 *  fim da sprint. Tipo e tamanho vêm do backlog. */
export function entregasDaSprint(sprint, backlog) {
  return [...new Set(sprint.itens.map((x) => x.Item))].flatMap((id) => {
    const ls = sprint.itens.filter((x) => x.Item === id), fechadas = ls.filter((x) => ehData(x.concluida_em));
    if (!fechadas.length) return [];
    const item = backlog.find((l) => l.id === id) ?? {}, de = (t) => { const v = fechadas.filter((x) => x.Trabalho === t && ehData(x.iniciada_em)).map((x) => dias(x.iniciada_em, x.concluida_em)); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
    const inicio = ls.map((x) => x.iniciada_em).filter(ehData).sort()[0], fim = fechadas.map((x) => x.concluida_em).sort().at(-1);
    return [{ id, tipo: item.tipo || null, tamanho: semValor(item.tamanho) ? null : item.tamanho, dias: Object.fromEntries(TRABALHOS.map((t) => [t, de(t)])), lead_time: inicio ? dias(inicio, fim) : null,
      aberto: fechadas.length < ls.length, no_prazo: fechadas.every((x) => x.concluida_em <= sprint.fim) }];
  });
}

/** O histórico da equipe pelas sprints (da mais nova para a mais antiga): por sprint, a vazão por trabalho e a
 *  planejável (desenvolvimento + especificação), a prevista
 *  (do cabeçalho `**Capacidade:**`) e o lead time médio do desenvolvimento; a média da vazão nas três últimas sprints
 *  fechadas; e a duração do desenvolvimento por tamanho (quantas, mediana e percentil 85, em dias). */
export function historicoDe(sprints, backlog) {
  const fechou = (s, t) => s.itens.filter((x) => x.Trabalho === t && ehData(x.concluida_em));
  const porSprint = sprints.map((s) => ({ chave: s.chave, inicio: s.inicio, fim: s.fim, aberta: s.aberta, prevista: s.capacidade?.prevista ?? null,
    vazao: { planejavel: PLANEJAVEIS.reduce((q, t) => q + fechou(s, t).length, 0), ...Object.fromEntries(TRABALHOS.map((t) => [t, fechou(s, t).length])) }, lead_medio: media(desenvolvimentoDosItens(s.itens, sprints).map((x) => x.dias)) }));
  const ultimas = porSprint.filter((s) => !s.aberta).slice(0, 3);
  // a duração por tamanho: o desenvolvimento do item inteiro (especificação + desenvolvimento), item concluído
  const duracoes = {};
  for (const s of sprints) for (const x of desenvolvimentoDosItens(s.itens, sprints)) {
    const tam = backlog.find((l) => l.id === x.id)?.tamanho;
    if (!semValor(tam)) (duracoes[tam] ??= []).push(x.dias);
  }
  return { sprints: porSprint, vazao_media: { sprints: ultimas.map((s) => s.chave), ...Object.fromEntries(["planejavel", ...TRABALHOS].map((t) => [t, media(ultimas.map((s) => s.vazao[t]))])) },
    duracao_por_tamanho: Object.fromEntries(Object.entries(duracoes).sort().map(([t, v]) => [t, { itens: v.length, mediana: percentil(v, 50), p85: percentil(v, 85) }])) };
}

/** A segunda-feira da semana de `d` (AAAA-MM-DD), em UTC. */
export const semanaDe = (d) => { const t = new Date(d + "T00:00:00Z"), k = (t.getUTCDay() + 6) % 7; return new Date(t - k * 86400000).toISOString().slice(0, 10); };
const maisDias = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

/** A vazão por semana (segunda a domingo), nos dois modos: as linhas planejáveis (desenvolvimento e especificação)
 *  concluídas em cada semana fechada, da primeira semana com conclusão até a anterior à de `hoje`; as semanas sem
 *  conclusão contam zero. Só as `max` últimas. → [{ semana, vazao }], da mais antiga para a mais nova. */
export function vazaoSemanal(ciclos, hoje, { max = 26 } = {}) {
  const conta = new Map();
  for (const x of ciclos.flatMap((c) => c.itens)) if (PLANEJAVEIS.includes(x.Trabalho) && ehData(x.concluida_em)) { const w = semanaDe(x.concluida_em); conta.set(w, (conta.get(w) ?? 0) + 1); }
  const atual = semanaDe(hoje), primeira = [...conta.keys()].filter((w) => w < atual).sort()[0];
  if (!primeira) return [];
  const out = [];
  for (let w = primeira; w < atual; w = maisDias(w, 7)) out.push({ semana: w, vazao: conta.get(w) ?? 0 });
  return out.slice(-max);
}

/** O gerador pseudoaleatório com semente (mulberry32): o mesmo histórico dá sempre a mesma previsão. */
export function sorteio(semente = 1) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** O Monte Carlo da vazão semanal: `rodadas` futuros sorteados das semanas do histórico (`amostras`, a vazão de cada
 *  uma), com a semente fixa. → `semanas(n)`: P50, P85 e P95 das semanas até `n` unidades terminarem (nulo se passa
 *  de `teto`); `quantos(k)`: P50, P85 e P95 das unidades feitas em `k` semanas (o P85 é o que se faz com 85% de
 *  chance: o percentil 15 da distribuição). Sem amostra ou só com zeros, nulo. */
export function monteCarlo(amostras, { rodadas = 10000, semente = 1, teto = 520 } = {}) {
  if (!amostras.length || !amostras.some((v) => v > 0)) return null;
  const rnd = sorteio(semente), trilhas = Array.from({ length: rodadas }, () => [0]);
  const estender = (n) => { for (const t of trilhas) while (t.at(-1) < n && t.length <= teto) t.push(t.at(-1) + amostras[Math.floor(rnd() * amostras.length)]); };
  const pct = (v, p) => v[Math.min(v.length - 1, Math.max(0, Math.ceil(p / 100 * v.length) - 1))];
  return {
    semanas(n) {
      if (!(n > 0)) return { p50: 0, p85: 0, p95: 0 };
      estender(n);
      const v = trilhas.map((t) => { let lo = 0, hi = t.length - 1; if (t[hi] < n) return Infinity; while (lo < hi) { const m = (lo + hi) >> 1; if (t[m] >= n) hi = m; else lo = m + 1; } return lo; }).sort((a, b) => a - b);
      const q = (p) => (Number.isFinite(pct(v, p)) ? pct(v, p) : null);
      return { p50: q(50), p85: q(85), p95: q(95) };
    },
    quantos(k) {
      const rk = sorteio(semente + 1), v = Array.from({ length: rodadas }, () => { let s = 0; for (let i = 0; i < k; i++) s += amostras[Math.floor(rk() * amostras.length)]; return s; }).sort((a, b) => a - b);
      return { p50: pct(v, 50), p85: pct(v, 15), p95: pct(v, 5) };
    },
  };
}

/** A previsão por semana de `hoje`: o Monte Carlo do histórico semanal, com o aviso de pouco histórico (menos de
 *  `minimo` semanas). → { semanas, amostras, mc, pouco } ou nulo sem semana fechada com conclusão. */
export function previsaoSemanal(ciclos, hoje, { minimo = 3, rodadas = 10000, semente = 1 } = {}) {
  const semanas = vazaoSemanal(ciclos, hoje);
  if (!semanas.length) return null;
  const amostras = semanas.map((w) => w.vazao);
  return { semanas, amostras, pouco: semanas.length < minimo, mc: semanas.length < minimo ? null : monteCarlo(amostras, { rodadas, semente }) };
}

/** A data em que terminam `n` semanas a partir de `hoje` (o domingo da semana em que a última termina). */
export const dataEmSemanas = (hoje, n) => (n == null ? null : maisDias(semanaDe(hoje), 7 * Math.max(1, n) - 1));

/** O farol do prazo pela previsão: verde (P85 ≤ Fim), amarelo (P50 ≤ Fim < P85), vermelho (P50 > Fim); cinza sem
 *  previsão (pouco histórico) ou sem o Fim. */
export function farolDe(previsao, fim) {
  if (!fim || !previsao?.p50) return "cinza";
  return previsao.p85 && previsao.p85 <= fim ? "verde" : previsao.p50 <= fim ? "amarelo" : "vermelho";
}

/** As métricas de fluxo por semana, nos dois modos (D13), pelas linhas de todos os ciclos (as sprints ou o kanban.md):
 *  a vazão semanal, o "quantos em 4 semanas" do Monte Carlo (sem ele com menos de 3 semanas), o cycle time do
 *  desenvolvimento (P50 e P85, em dias) e a duração por tamanho. */
export function fluxoDe(ciclos, backlog, hoje, { rodadas = 10000 } = {}) {
  const prev = previsaoSemanal(ciclos, hoje, { rodadas }), tudo = ciclos.flatMap((c) => c.itens);
  const ct = desenvolvimentoDosItens(tudo, ciclos).map((x) => x.dias), h = historicoDe(ciclos, backlog);
  return { semanas: prev?.semanas ?? [], pouco: prev ? prev.pouco : true, media_semanal: prev ? media(prev.amostras) : null,
    em_4_semanas: prev?.mc ? prev.mc.quantos(4) : null,
    cycle_time: { itens: ct.length, p50: percentil(ct, 50), p85: percentil(ct, 85) }, duracao_por_tamanho: h.duracao_por_tamanho };
}

/** As métricas da equipe (`equipe`, a sigla; sem ela, a do `equipeDoCli`): a sprint pedida (`chave`, ex.
 *  "2026/Sprint 03"; sem ela, a aberta) e o histórico. Com `todas`, uma entrada por equipe, lado a lado, sem somar
 *  a vazão de equipes diferentes. */
export function metricasDoProjeto({ projeto = ".", agora = new Date(), chave = null, equipe = null, todas = false } = {}) {
  if (todas) return { versao: 1, projeto: path.basename(path.resolve(projeto)), gerado_em: agora.toISOString(),
    equipes: equipesDe(path.resolve(projeto)).map((e) => ({ sigla: e.sigla, ...metricasDoProjeto({ projeto, agora, chave, equipe: e.sigla }) })) };
  const eq = equipeDoCli(path.resolve(projeto), { equipe }), plan = eq?.planejamento ?? planDe(projeto);
  const hoje = agora.toISOString().slice(0, 10), modo = modoDe(projeto, plan), escopo = escopoDe(projeto, plan), sprints = trabalhoDe(projeto, hoje, plan);
  const ler = (f) => { try { return lerTexto(path.join(projeto, f)); } catch { return ""; } };
  const backlog = tabela(ler(`${plan}/backlog.md`), "id"), cab = { versao: 1, projeto: path.basename(path.resolve(projeto)), ...(eq ? { equipe: eq.sigla } : {}), modo, escopo, gerado_em: agora.toISOString() };
  if (modo === "kanban") {
    if (chave) throw new Error("a equipe está no modo kanban: não há sprint");
    return { ...cab, sprint: null, fluxo: fluxoDe(sprints, backlog, hoje) };
  }
  const sprint = chave ? sprints.find((s) => s.chave === chave) : sprints[0];
  if (!sprint) throw new Error(chave ? `não há a sprint ${chave}` : "não há sprint: planeje pela sa-planejamento.sprint");
  let acordos = {};
  try { acordos = JSON.parse(ler(`${plan}/acordos.json`)); } catch { /* sem acordos, sem SLE nem reserva em % */ }
  const sle = acordos.sle?.dias ? { dias: acordos.sle.dias, percentual: acordos.sle.percentual } : null;
  return { ...cab,
    sprint: { chave: sprint.chave, inicio: sprint.inicio, fim: sprint.fim, meta: sprint.meta, aberta: sprint.aberta, arquivo: sprint.arquivo, capacidade: sprint.capacidade ?? null, reserva: sprint.reserva ?? null,
      numeros: numerosDaSprint(sprint), resumo: resumoDaSprint(sprint, { sle, reservaPct: acordos.reserva_capacidade_pct ?? null, todas: sprints }), entregas: entregasDaSprint(sprint, backlog) },
    historico: historicoDe(sprints, backlog), fluxo: fluxoDe(sprints, backlog, hoje) };
}

/** As linhas da seção `## Métricas` do `sprint-<nn>.md` (template sa-planejamento/sprint.md): o retrato da sprint no dia
 *  da medida. "meta atingida" não sai daqui: é resposta de quem tem `produto`. */
export function secaoMetricas(m) {
  if (!m.sprint) throw new Error("a equipe está no modo kanban: não há sprint (as métricas de fluxo saem no JSON)");
  const s = m.sprint, r = s.resumo, n = (x) => (x == null ? "—" : String(x).replace(".", ",")), d = (x) => (x == null ? "—" : `${n(x)} ${x === 1 ? "dia" : "dias"}`);
  const linhas = [`- Medida em: ${m.gerado_em.slice(0, 10)}`,
    `- Conclusão: ${r.concluidas} de ${r.linhas} ${r.linhas === 1 ? "linha" : "linhas"} (${r.pct_conclusao ?? 0}%) · no prazo ${r.no_prazo} · depois ${r.depois} · em aberto ${r.abertas}`,
    `- Vazão: ${r.vazao.planejavel}${s.capacidade ? ` (prevista ${s.capacidade.prevista})` : ""} · desenvolvimento ${r.vazao.desenvolvimento} · especificação ${r.vazao["especificação"]} · atendimento ${r.vazao.atendimento} (fora da vazão)`,
    `- Lead time médio: desenvolvimento ${d(r.lead_medio.desenvolvimento)} (do primeiro início à conclusão do item) · atendimento ${d(r.lead_medio.atendimento)}`];
  if (r.sle) linhas.push(`- SLE: ${r.sle.pct}% em até ${d(r.sle.dias)} (alvo ${r.sle.alvo}%)`);
  if (s.reserva != null) linhas.push(`- Reserva de capacidade: ${r.atendimento.linhas} de ${s.reserva} ${s.reserva === 1 ? "item" : "itens"}`);
  if (s.entregas.length) linhas.push("", "| Entrega | Tipo | Tam. | Especificação (d) | Desenvolvimento (d) | Atendimento (d) | Lead time (d) | No prazo |", "|---|---|---|---|---|---|---|---|",
    ...s.entregas.map((e) => `| ${e.id} | ${e.tipo ?? ""} | ${e.tamanho ?? ""} | ${e.dias["especificação"] ?? ""} | ${e.dias.desenvolvimento ?? ""} | ${e.dias.atendimento ?? ""} | ${e.lead_time ?? ""} | ${e.aberto ? "em aberto" : e.no_prazo ? "sim" : "não"} |`));
  return linhas;
}
