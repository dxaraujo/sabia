// `sabia metricas`: as métricas do fluxo num cálculo só, pelas linhas das sprints e pelo backlog.md (só lê arquivos, sem
// GitLab). Da sprint: conclusão, vazão por trabalho contra a prevista, lead time, SLE, reserva de capacidade e a
// tabela das entregas — é o que vai na seção `## Métricas` do `sprint-<nn>.md`. Do histórico: a vazão de cada sprint
// fechada, a média das três últimas (a base da capacidade do próximo planejamento) e a duração por tamanho (P, M, G).
// Nada é guardado à parte: o histórico é sempre derivado das sprints. A página da retrospectiva usa os mesmos números.
import fs from "node:fs";
import path from "node:path";
import { tabela, semValor, lerTexto, trabalhoDe, pastasDaSpec } from "./status.mjs";
import { revisaoDaExecucao } from "./loop.mjs";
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
    return inicio && inicio <= x.concluida_em ? [{ id: x.Item, dias: dias(inicio, x.concluida_em), concluida_em: x.concluida_em }] : [];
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
  // a capacidade com 85% de chance: o Monte Carlo das linhas planejáveis de todas as sprints fechadas (o P15 de uma
  // sprint); com menos de 3 sprints fechadas, nula, e vale a média
  const linhas = porSprint.filter((s) => !s.aberta).map((s) => s.vazao.planejavel), mcL = linhas.length >= MINIMO.scrumban.minimo ? monteCarlo(linhas) : null;
  return { sprints: porSprint, vazao_media: { sprints: ultimas.map((s) => s.chave), ...Object.fromEntries(["planejavel", ...TRABALHOS].map((t) => [t, media(ultimas.map((s) => s.vazao[t]))])) },
    capacidade_85: mcL ? { sprints: linhas.length, ...mcL.quantos(1) } : null,
    duracao_por_tamanho: Object.fromEntries(Object.entries(duracoes).sort().map(([t, v]) => [t, { itens: v.length, mediana: percentil(v, 50), p85: percentil(v, 85) }])) };
}

/** A segunda-feira da semana de `d` (AAAA-MM-DD), em UTC. */
export const semanaDe = (d) => { const t = new Date(d + "T00:00:00Z"), k = (t.getUTCDay() + 6) % 7; return new Date(t - k * 86400000).toISOString().slice(0, 10); };
const maisDias = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

/** O que a previsão conta (D13): as fatias e os bugs concluídos, a mesma unidade do que falta na release. */
const ENTREGA = new Set(["fatia", "bug"]);
/** O mínimo de períodos para haver previsão e o recomendado (abaixo dele, o aviso de pouco histórico), por modo. */
export const MINIMO = { scrumban: { minimo: 3, recomendado: 6, unidade: "sprint" }, kanban: { minimo: 4, recomendado: 8, unidade: "semana" } };
const SPRINT = /^\d{4}\/Sprint \d+$/;

/** A amostra da previsão (D13 e D22). No `scrumban` (as sprints em `ciclos`), um período por sprint fechada, desde a
 *  primeira: as entregas com `concluida_em` do início dela até a véspera do início da seguinte (o fim de semana entra
 *  na sprint que acabou). No `kanban` (o ciclo do `kanban.md`), um por semana fechada (segunda a domingo), da primeira
 *  com entrega à anterior à de `hoje`. O período sem entrega conta zero. `itens`, os do backlog ({ tipo, concluida_em }).
 *  `aPartirDe` (a sprint `AAAA/Sprint nn`, só no scrumban, ou a data): o que vem antes fica `fora` do sorteio; se depois
 *  dele sobra menos que o mínimo, vale o histórico todo, com aviso. → { modo, unidade, periodos: [{ periodo, inicio,
 *  fim, vazao, fora }] (do mais antigo ao mais novo), amostras, pouco (abaixo do mínimo), curto (abaixo do
 *  recomendado), avisos, calendario }. */
export function amostraDaPrevisao(ciclos, itens, hoje, { aPartirDe = null } = {}) {
  const modo = ciclos.some((c) => c.kanban) ? "kanban" : "scrumban", M = MINIMO[modo], avisos = [];
  const datas = itens.filter((x) => ENTREGA.has(x.tipo) && ehData(x.concluida_em)).map((x) => x.concluida_em);
  const conta = (de, ate) => datas.filter((d) => d >= de && d <= ate).length;
  let periodos = [];
  if (modo === "scrumban") {
    const todas = ciclos.filter((s) => s.inicio && s.fim).sort((a, b) => a.inicio.localeCompare(b.inicio));
    periodos = todas.flatMap((s, k) => (s.aberta ? [] : [{ periodo: s.chave, inicio: s.inicio, fim: s.fim, vazao: conta(s.inicio, todas[k + 1] ? maisDias(todas[k + 1].inicio, -1) : s.fim), fora: false }]));
  } else {
    const atual = semanaDe(hoje), primeira = datas.map(semanaDe).filter((w) => w < atual).sort()[0];
    if (primeira) for (let w = primeira; w < atual; w = maisDias(w, 7)) periodos.push({ periodo: w, inicio: w, fim: maisDias(w, 6), vazao: conta(w, maisDias(w, 6)), fora: false });
  }
  if (aPartirDe) {
    let k = -1;
    if (SPRINT.test(aPartirDe)) {
      if (modo === "kanban") avisos.push(`previsao.a_partir_de: no kanban, informe uma data (${aPartirDe} é uma sprint)`);
      else if ((k = periodos.findIndex((p) => p.periodo === aPartirDe)) < 0) avisos.push(`previsao.a_partir_de: não há a sprint fechada ${aPartirDe}`);
    } else if (ehData(aPartirDe)) {
      const de = modo === "kanban" ? semanaDe(aPartirDe) : aPartirDe;
      k = periodos.findIndex((p) => p.inicio >= de);
      if (k < 0) k = periodos.length;
    }
    if (k > 0) {
      if (periodos.length - k < M.minimo) avisos.push(`previsao.a_partir_de ignorado: depois de ${aPartirDe} há ${periodos.length - k} de ${M.minimo} ${M.unidade}s, e vale o histórico todo`);
      else periodos.forEach((p, i) => { p.fora = i < k; });
    }
  }
  const dentro = periodos.filter((p) => !p.fora), n = dentro.length;
  // o calendário: no scrumban, o fim da sprint aberta (sem ela, a que começaria hoje) e o passo do timebox; no kanban, a sexta
  const nova = ciclos.filter((s) => s.inicio && s.fim).sort((a, b) => b.inicio.localeCompare(a.inicio))[0], aberta = ciclos.find((s) => s.aberta && s.fim);
  const dura = nova ? Math.round((Date.parse(nova.fim) - Date.parse(nova.inicio)) / 86400000) : 0, passo = Math.max(1, Math.ceil((dura + 1) / 7)) * 7;
  const calendario = modo === "kanban"
    ? { fimEm: (k) => (k == null ? null : maisDias(semanaDe(hoje), 7 * (Math.max(1, k) - 1) + 4)), inicioDe: (fim) => maisDias(fim, -4) }
    : { fimEm: (k) => (k == null ? null : maisDias(aberta ? aberta.fim : maisDias(hoje, dura), passo * (Math.max(1, k) - 1))), inicioDe: (fim) => maisDias(fim, -dura) };
  return { modo, unidade: M.unidade, periodos, amostras: dentro.map((p) => p.vazao), pouco: n < M.minimo, curto: n >= M.minimo && n < M.recomendado, avisos, calendario };
}

/** O gerador pseudoaleatório com semente (mulberry32): o mesmo histórico dá sempre a mesma previsão. */
export function sorteio(semente = 1) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** O Monte Carlo da vazão por período (semana ou sprint): `rodadas` futuros sorteados dos períodos do histórico
 *  (`amostras`, a vazão de cada um), com a semente fixa. → `periodos(n)`: P50, P85 e P95 dos períodos até `n` unidades
 *  terminarem (nulo se passa de `teto`); `quantos(k)`: P50, P85 e P95 das unidades feitas em `k` períodos (o P85 é o que se faz com 85% de
 *  chance: o percentil 15 da distribuição). Sem amostra ou só com zeros, nulo. */
export function monteCarlo(amostras, { rodadas = 10000, semente = 1, teto = 520 } = {}) {
  if (!amostras.length || !amostras.some((v) => v > 0)) return null;
  const rnd = sorteio(semente), trilhas = Array.from({ length: rodadas }, () => [0]);
  const estender = (n) => { for (const t of trilhas) while (t.at(-1) < n && t.length <= teto) t.push(t.at(-1) + amostras[Math.floor(rnd() * amostras.length)]); };
  const pct = (v, p) => v[Math.min(v.length - 1, Math.max(0, Math.ceil(p / 100 * v.length) - 1))];
  return {
    periodos(n) {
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

/** A previsão: a amostra (`amostraDaPrevisao`) e, com o mínimo de períodos, o Monte Carlo dela. → { ...amostra, mc }
 *  ou nulo sem período fechado. */
export function previsaoDe(ciclos, itens, hoje, { aPartirDe = null, rodadas = 10000, semente = 1 } = {}) {
  const a = amostraDaPrevisao(ciclos, itens, hoje, { aPartirDe });
  if (!a.periodos.length) return null;
  return { ...a, mc: a.pouco ? null : monteCarlo(a.amostras, { rodadas, semente }) };
}

/** A linha de corte no backlog ordenado ("quanto até a data", o escopo aberto): quantos períodos cabem até `ate` (pelo
 *  calendário da previsão; sem `ate`, 4 semanas no kanban ou 1 sprint no scrumban) e quantas fatias e bugs abertos,
 *  na ordem do backlog, terminam com 85% e com 50% de chance (o P15 e o P50 do "quantos"). `itens`, na ordem do
 *  backlog.md ({ id, tipo, status }). → { ate, periodos, p85: { itens, ate_id }, p50: { itens, ate_id } } ou nulo sem
 *  previsão. */
export function corteDoBacklog(prev, itens, { ate = null } = {}) {
  if (!prev?.mc) return null;
  let k = prev.modo === "kanban" ? 4 : 1;
  if (ate) { k = 0; while (k < 520 && prev.calendario.fimEm(k + 1) <= ate) k++; }
  if (!k) return null;
  const q = prev.mc.quantos(k), abertos = itens.filter((x) => ENTREGA.has(x.tipo) && !["concluida", "concluido", "cancelada", "cancelado"].includes(x.status));
  const ponto = (n) => ({ itens: n, ate_id: n > 0 ? abertos[Math.min(n, abertos.length) - 1]?.id ?? null : null });
  return { ate: prev.calendario.fimEm(k), periodos: k, unidade: prev.unidade, abertos: abertos.length, p85: ponto(q.p85), p50: ponto(q.p50) };
}

/** O farol do prazo pela previsão: verde (P85 ≤ Fim), amarelo (P50 ≤ Fim < P85), vermelho (P50 > Fim); cinza sem
 *  previsão (pouco histórico) ou sem o Fim. */
export function farolDe(previsao, fim) {
  if (!fim || !previsao?.p50) return "cinza";
  return previsao.p85 && previsao.p85 <= fim ? "verde" : previsao.p50 <= fim ? "amarelo" : "vermelho";
}

/** O tempo em revisão e o retrabalho (D10, indicativos): das linhas Execução dos itens concluídos ({ id, linha }), as
 *  que têm MR. → { itens, p50_horas, p85_horas, voltas_media, taxa_retrabalho } (a taxa: % com pelo menos uma volta)
 *  ou nulo sem nenhuma. */
export function revisaoDosItens(execucoes) {
  const r = execucoes.map((e) => revisaoDaExecucao(e.linha)).filter(Boolean);
  if (!r.length) return null;
  const h = r.map((x) => x.horas).filter((x) => x != null), um = (x) => (x == null ? null : Math.round(x * 10) / 10);
  return { itens: r.length, p50_horas: um(percentil(h, 50)), p85_horas: um(percentil(h, 85)), voltas_media: media(r.map((x) => x.voltas)),
    taxa_retrabalho: Math.round(100 * r.filter((x) => x.voltas > 0).length / r.length) };
}

/** As linhas Execução dos itens concluídos do backlog, pelo `status.md` da spec na branch base (a do projeto ou a
 *  arquivada do OpenSpec). A trivial (sem status.md) fica fora. → [{ id, linha }]. */
export function execucoesDe(raiz, backlog) {
  const out = [];
  for (const l of backlog) {
    if (!["concluida", "concluido"].includes(l.status) || !l.id) continue;
    for (const { pasta, origem } of pastasDaSpec(raiz, l.id)) {
      if (origem === "worktree") continue;
      let t = ""; try { t = lerTexto(path.join(raiz, pasta, "status.md")); } catch { continue; }
      const linha = t.split("\n").find((x) => /^\|\s*Execução\s*\|/.test(x));
      if (linha) { out.push({ id: l.id, linha }); break; }
    }
  }
  return out;
}

/** As métricas de fluxo, nos dois modos (D13): a amostra da previsão (por sprint ou por semana, em fatias e bugs), o
 *  "quantos" do Monte Carlo (na próxima sprint ou em 4 semanas; sem ele abaixo do mínimo), o cycle time do
 *  desenvolvimento (P50 e P85, em dias) e a duração por tamanho. `backlog`, as linhas do backlog.md. */
export function fluxoDe(ciclos, backlog, hoje, { aPartirDe = null, rodadas = 10000, execucoes = [] } = {}) {
  const p = previsaoDe(ciclos, backlog, hoje, { aPartirDe, rodadas }), a = p ?? amostraDaPrevisao(ciclos, backlog, hoje, { aPartirDe });
  const pontos = desenvolvimentoDosItens(ciclos.flatMap((c) => c.itens), ciclos), ct = pontos.map((x) => x.dias), h = historicoDe(ciclos, backlog), k = a.modo === "kanban" ? 4 : 1;
  return { modo: a.modo, unidade: a.unidade, periodos: a.periodos, pouco: a.pouco, curto: a.curto, avisos: a.avisos, media: media(a.amostras),
    quantos: p?.mc ? { periodos: k, ...p.mc.quantos(k) } : null,
    cycle_time: { itens: ct.length, p50: percentil(ct, 50), p85: percentil(ct, 85) }, duracao_por_tamanho: h.duracao_por_tamanho,
    revisao: revisaoDosItens(execucoes),
    // a dispersão do cycle time (os 60 mais novos) e o envelhecimento: a idade de cada item em andamento, do primeiro
    // início até hoje, com o status do backlog (o SLE fica no acordos.json)
    dispersao: pontos.sort((x, y) => x.concluida_em.localeCompare(y.concluida_em)).slice(-60), envelhecimento: envelhecimentoDe(ciclos, backlog, hoje) };
}

/** A idade dos itens em andamento: as linhas de desenvolvimento sem `concluida_em`, do primeiro início do item (nas
 *  linhas planejáveis) até hoje. → [{ id, dias, status }], o mais velho primeiro. */
export function envelhecimentoDe(ciclos, backlog, hoje) {
  const tudo = ciclos.flatMap((c) => c.itens), st = new Map(backlog.map((l) => [String(l.id ?? "").toLowerCase(), l.status])), visto = new Set(), out = [];
  for (const x of tudo) {
    if (x.Trabalho !== "desenvolvimento" || ehData(x.concluida_em) || visto.has(x.Item)) continue;
    const inicio = tudo.filter((y) => y.Item === x.Item && PLANEJAVEIS.includes(y.Trabalho) && ehData(y.iniciada_em)).map((y) => y.iniciada_em).sort()[0];
    const status = st.get(String(x.Item).toLowerCase()) ?? null;
    if (!inicio || inicio > hoje || ["concluida", "concluido", "cancelada", "cancelado"].includes(status)) continue;
    visto.add(x.Item); out.push({ id: x.Item, dias: dias(inicio, hoje), status });
  }
  return out.sort((a, b) => b.dias - a.dias);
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
  let acordos = {};
  try { acordos = JSON.parse(ler(`${plan}/acordos.json`)); } catch { /* sem acordos, sem SLE nem reserva em % */ }
  if (modo === "kanban") {
    if (chave) throw new Error("a equipe está no modo kanban: não há sprint");
    return { ...cab, sprint: null, fluxo: fluxoDe(sprints, backlog, hoje, { aPartirDe: acordos.previsao?.a_partir_de ?? null, execucoes: execucoesDe(projeto, backlog) }) };
  }
  const sprint = chave ? sprints.find((s) => s.chave === chave) : sprints[0];
  if (!sprint) throw new Error(chave ? `não há a sprint ${chave}` : "não há sprint: planeje pela sa-planejamento.sprint");
  const sle = acordos.sle?.dias ? { dias: acordos.sle.dias, percentual: acordos.sle.percentual } : null;
  return { ...cab,
    sprint: { chave: sprint.chave, inicio: sprint.inicio, fim: sprint.fim, meta: sprint.meta, aberta: sprint.aberta, arquivo: sprint.arquivo, capacidade: sprint.capacidade ?? null, reserva: sprint.reserva ?? null,
      numeros: numerosDaSprint(sprint), resumo: resumoDaSprint(sprint, { sle, reservaPct: acordos.reserva_capacidade_pct ?? null, todas: sprints }), entregas: entregasDaSprint(sprint, backlog) },
    historico: historicoDe(sprints, backlog), fluxo: fluxoDe(sprints, backlog, hoje, { aPartirDe: acordos.previsao?.a_partir_de ?? null, execucoes: execucoesDe(projeto, backlog) }) };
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
