// O burn-up do projeto de escopo fechado: que parte já foi feita, por sprint ou por semana, até 100%, com o planejado, a
// previsão e o que dá para fazer até o prazo. 100% são as fatias e os bugs do backlog, sem os cancelados; cada um vale 1,
// e a sustentação fica fora. Cada ponto usa o escopo daquele dia (`entrou_em`, `concluida_em` e o `desde` do cancelamento):
// quando entra item, a linha perde alguns pontos, e a marca diz por quê. Nada é guardado à parte. No escopo aberto não há
// 100%: só a release com o Fim declarado tem previsão (`releasesComPrazo`).
import { planoDoBurnup } from "./cronograma.mjs";
import { farolDe, semanaDe } from "./metricas.mjs";

const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");
const mais = (d, q) => new Date(Date.parse(d + "T00:00:00Z") + q * 864e5).toISOString().slice(0, 10);
const dif = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const um = (x) => Math.round(x * 10) / 10, n2 = (x) => String(x).padStart(2, "0");
const CONCLUIDO = new Set(["concluida", "concluido"]), CANCELADO = new Set(["cancelada", "cancelado"]), CONTA = new Set(["fatia", "bug"]);
const TETO = 120; // períodos no gráfico

/** As sprints ou as semanas do projeto, da primeira à que contém `ate`: as sprints que existem, com as datas delas, e as
 *  futuras no passo da última; no kanban, as semanas de segunda a domingo. → [{ nome, longo, inicio, fim }] */
export function periodosDoProjeto(ciclos, itens, hoje, ate) {
  const out = [], kanban = ciclos.some((c) => c.kanban);
  if (kanban) {
    const datas = [...ciclos.flatMap((c) => c.itens.map((x) => x.iniciada_em)), ...itens.map((x) => x.concluida_em)].filter((d) => ehData(d) && d <= hoje).sort();
    for (let w = semanaDe(datas[0] ?? hoje); out.length < TETO && (w <= ate || w <= hoje); w = mais(w, 7)) {
      const [a, m, d] = w.split("-");
      out.push({ nome: `${d}/${m}`, longo: `Semana de ${d}/${m}/${a}`, inicio: w, fim: mais(w, 6) });
    }
    return out;
  }
  const todas = ciclos.filter((s) => ehData(s.inicio) && ehData(s.fim)).sort((a, b) => a.inicio.localeCompare(b.inicio));
  // o período vai até a véspera da sprint seguinte: o que fechou no intervalo entre as duas não se perde
  todas.forEach((s, k) => out.push({ nome: s.chave.replace(/^\d{4}\/Sprint (\d+)$/, "S$1"), longo: s.chave, inicio: s.inicio, fim: todas[k + 1] ? mais(todas[k + 1].inicio, -1) : s.fim }));
  const ult = todas.at(-1), dura = ult ? dif(ult.inicio, ult.fim) : 13, passo = Math.max(1, Math.ceil((dura + 1) / 7)) * 7;
  let [, ano, nn] = /^(\d{4})\/Sprint (\d+)$/.exec(ult?.chave ?? "") ?? [null, hoje.slice(0, 4), 0], ini = ult ? mais(ult.inicio, passo) : hoje;
  if (ult && ini <= ult.fim) ini = mais(ult.fim, 1);
  for (nn = Number(nn); out.length < TETO && (ini <= ate || ini <= hoje); ini = mais(ini, passo)) {
    if (ini.slice(0, 4) > ano) { ano = ini.slice(0, 4); nn = 0; }
    nn++;
    if (out.length) out.at(-1).fim = mais(ini, -1);
    out.push({ nome: `S${n2(nn)}`, longo: `${ano}/Sprint ${n2(nn)}`, inicio: ini, fim: mais(ini, dura) });
  }
  return out;
}

const quando = (prev, n) => { const w = prev.mc.periodos(n), f = prev.calendario.fimEm; return { p50: f(w.p50), p85: f(w.p85), p95: f(w.p95) }; };
/** Quantos períodos inteiros da previsão cabem até `data`. */
const cabem = (prev, data) => { let k = 0; while (k < 520 && prev.calendario.fimEm(k + 1) <= data) k++; return k; };

const fimDe = (x) => (CONCLUIDO.has(x.status) && ehData(x.concluida_em) ? x.concluida_em : null), ordem = (v) => v.filter(ehData).sort();
/** A foto das fatias e dos bugs (`conta`) num dia: (d) → { feitos, escopo }, com o que já tinha entrado e não tinha sido
 *  cancelado. O cancelado conta até o dia do cancelamento (sem a data, nunca contou); o item sem `entrou_em`, desde o
 *  início; e o concluído nunca fica fora do escopo. */
export function fotoDe(conta) {
  const saiu = (x) => (CANCELADO.has(x.status) ? /\bdesde (\d{4}-\d{2}-\d{2})/.exec(x.motivo ?? "")?.[1] ?? "0000" : null), entrou = (x) => ordem([x.entrou_em, fimDe(x)])[0] ?? "0000";
  return (d) => {
    const dentro = conta.filter((x) => entrou(x) <= d && (saiu(x) == null || saiu(x) > d));
    return { feitos: dentro.filter((x) => fimDe(x) && fimDe(x) <= d).length, escopo: dentro.length };
  };
}

/** O burn-up do projeto. `itens`, as linhas do backlog.md; `ciclos`, o trabalho da equipe (`trabalhoDe`); `prev`, a
 *  previsão (`previsaoDe`) ou nulo; `base`, a linha de base do cronograma.md, de onde sai o planejado (sem ela, a reta do
 *  início ao prazo); `piso`, o fim do caminho crítico. → { unidade, prazo, periodos, atual, pontos: [{ k, em, feitos, escopo, pct, entraram }], plano: [[data, %]],
 *  total, feitos, falta, base, depois, concluido_em, media, previsao, farol, ate_prazo: { periodos, itens, pct }, precisa,
 *  sem_fatias }. */
export function burnupDoProjeto({ itens, ciclos, hoje, prazo = null, prev = null, base: linhaDeBase = null, piso = null }) {
  const kanban = ciclos.some((c) => c.kanban), conta = itens.filter((x) => CONTA.has(x.tipo)), vivos = conta.filter((x) => !CANCELADO.has(x.status));
  const total = vivos.length, feitos = vivos.filter((x) => CONCLUIDO.has(x.status)).length, falta = total - feitos;
  // o sorteio só conhece a vazão: a data nunca fica antes do fim do caminho crítico (`piso`)
  const previsao = prev?.mc && falta ? Object.fromEntries(Object.entries(quando(prev, falta)).map(([k, d]) => [k, d && piso > d ? piso : d])) : null;
  const limite = ordem([hoje, prazo, previsao?.p95 ?? previsao?.p85, linhaDeBase?.fim]).at(-1), periodos = periodosDoProjeto(ciclos, conta, hoje, limite);
  const atual = Math.max(0, periodos.findIndex((p) => hoje <= p.fim)), foto = fotoDe(conta);
  const pontos = [];
  // o plano do início: o que já estava no backlog no primeiro dia ou, se não havia nada, no fim do primeiro período com item
  let base = foto(periodos[0].inicio).escopo, antes = base;
  periodos.slice(0, atual + 1).forEach((p, k) => {
    const em = k === atual ? hoje : p.fim, f = foto(em);
    if (!base) antes = base = f.escopo;
    pontos.push({ k, em, ...f, pct: f.escopo ? um(100 * f.feitos / f.escopo) : 0, entraram: f.escopo - antes });
    antes = f.escopo;
  });
  const media = prev?.amostras.length ? um(prev.amostras.reduce((a, b) => a + b, 0) / prev.amostras.length) : null;
  let ate = null, precisa = null;
  if (prazo && prev && falta) {
    const k = prazo < hoje ? 0 : cabem(prev, prazo), q = k && prev.mc ? prev.mc.quantos(k).p85 : k ? null : 0;
    ate = { periodos: k, itens: q == null ? null : Math.min(falta, q), pct: q == null ? null : Math.min(100, Math.floor(100 * (feitos + q) / total)) };
    precisa = k ? Math.ceil(10 * falta / k) / 10 : null;
  }
  const comFatia = new Set(conta.map((x) => x.pai).filter(Boolean));
  return { unidade: kanban ? "semana" : "sprint", prazo, periodos, atual, pontos, plano: planoDoBurnup(periodos[0].inicio, { base: linhaDeBase, prazo }), linha_de_base: linhaDeBase ? { em: linhaDeBase.em, itens: linhaDeBase.itens, fim: linhaDeBase.fim } : null, total, feitos, falta, base, depois: total - base, media, previsao, ate_prazo: ate, precisa,
    concluido_em: total && !falta ? ordem(vivos.map(fimDe)).at(-1) ?? null : null, farol: prazo ? farolDe(previsao, prazo) : null,
    // o épico aberto sem fatias não entra na conta: a tela avisa
    sem_fatias: itens.filter((x) => x.tipo === "épico" && !CONCLUIDO.has(x.status) && !CANCELADO.has(x.status) && !comFatia.has(x.id)).map((x) => x.id) };
}

/** No escopo aberto, as releases (ou sub-releases) abertas com o Fim declarado: o que falta, quanto cabe até o Fim e quando
 *  terminam. A que tem épico ainda sem fatias não
 *  tem previsão: não se sabe o tamanho dela. `roadmap`, o do `roadmapDaEquipe`. */
export function releasesComPrazo(roadmap, prev) {
  if (!prev?.mc) return [];
  return (roadmap?.releases ?? []).flatMap((r) => (r.subs?.length ? r.subs : [r])).filter((r) => !r.concluida_em && r.fim && r.previsao?.p85).map((r) => {
    const k = cabem(prev, r.fim);
    return { release: r.release, objetivos: r.objetivos, fim: r.fim, feitos: r.feitos, falta: r.total - r.feitos, total: r.total, periodos: k, unidade: prev.unidade,
      cabem: k ? prev.mc.quantos(k).p85 : 0, p50: r.previsao.p50, p85: r.previsao.p85, farol: r.previsao.farol };
  });
}
