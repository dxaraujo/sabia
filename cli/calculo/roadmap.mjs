// O roadmap da equipe: o `roadmap.md` lido (uma seção por release) e o que se calcula dele com o backlog e as sprints: o avanço de
// cada release, o estado da barra, o prazo (atrasada, em risco) e a previsão pela vazão. Nada disso se grava: o
// arquivo só guarda o que a pessoa decide (objetivos, datas, a conclusão). Os itens de uma release são os que a citam na
// coluna `release` do backlog.md. No escopo fechado, o início e o fim da release são calculados pelos itens dela.
import path from "node:path";
import { equipeDoCli, planDe } from "../projeto/equipes.mjs";
import { comCrescimento, crescimentoDe, pesoNoDia } from "./burnup.mjs";
import { lerCronograma } from "./cronograma.mjs";
import { farolDe, previsaoDe } from "./metricas.mjs";
import { aPartirDe, tipoDe } from "../projeto/modo.mjs";
import { normalizarTags } from "../projeto/tags.mjs";
import { semValor, tabela } from "../projeto/tabela.mjs";
import { CANCELADO, CONCLUIDO, lerDepende, statusColuna, TERMINAL } from "../projeto/backlog.mjs";
import { lerTexto } from "../projeto/texto.mjs";
import { trabalhoDe } from "../projeto/ciclo.mjs";
import { periodosDoProjeto } from "./periodos.mjs";
import { redeDe, setasDe } from "./rede.mjs";
import { estadoDaRelease, lerRoadmap, prazoDaRelease, releasesDosItens, valor } from "../projeto/releases.mjs";
import { dataLegivel, diasEntre, somarDias } from "../projeto/datas.mjs";


/** O roadmap com o backlog e as sprints: cada release com os itens (fatias, bugs e o que mais a citar), os épicos dela,
 *  o avanço, o estado, o prazo e a previsão; os itens abertos sem release; e os avisos. `itens` são os cards (id, titulo,
 *  tipo, status, pai, release, tags, responsavel, iniciada_em, concluida_em). No escopo aberto, a release sem o Fim
 *  declarado, ou com épico por dividir, fica sem previsão. Com `fechado`, o Início e o Fim saem dos itens (`calculada`):
 *  o real e, do que falta, o da previsão; e quem tem farol é o projeto, não a release. `planejado`
 *  (o `onde` do cronograma.md): o período de cada item, de onde sai o Fim calculado quando todos os que faltam têm um. `crescimento`, o do
 *  escopo fechado (`crescimentoDe`), entra na previsão. As `setas` são as das releases que esperam outra. Com `cenarios`
 *  (`cenariosDoBurnup`), cada release ganha `cenarios` e `concluidos` (os das fatias dela) e `fatias` e `prontas`; com `semFatia`
 *  (`semFatiaDosEpicos`), `semFatia`, as regras sem destino dos épicos dela. */
export function roadmapDaEquipe(texto, { itens = [], sprints = [], hoje = new Date().toISOString().slice(0, 10), rodadas = 10000, aPartirDe = null, fechado = false, prazo = null, planejado = null, crescimento = 0, cenarios = null, semFatia = null } = {}) {
  const lido = lerRoadmap(texto, { fechado }), achadas = releasesDosItens(lido, itens), avisos = [...lido.avisos, ...achadas.avisos];
  const vivas = (id) => itens.filter((c) => c.pai && c.pai.toLowerCase() === id.toLowerCase() && !CANCELADO.has(c.status));
  // o início real do item: o do card ou o primeiro `iniciada_em` do desenvolvimento ou do atendimento dele
  const comecou = new Map();
  for (const l of sprints.flatMap((s) => s.itens ?? [])) if (l.Trabalho !== "especificação" && dataLegivel(l.iniciada_em) && !(comecou.get(l.Item) <= l.iniciada_em)) comecou.set(l.Item, l.iniciada_em);
  // o épico sem fatias pesa a mediana das fatias dos épicos concluídos (≈); sem épico concluído, a dos que têm fatias
  const contas = (f) => itens.filter((c) => c.tipo === "épico" && f(c)).map((c) => vivas(c.id).length).filter(Boolean).sort((a, b) => a - b);
  const base = contas((c) => CONCLUIDO.has(c.status)).length ? contas((c) => CONCLUIDO.has(c.status)) : contas(() => true);
  const mediana = base.length ? base[Math.floor((base.length - 1) / 2)] : 1;
  // a previsão: o Monte Carlo das fatias e bugs concluídos por sprint (scrum) ou por semana (kanban)
  const prev = previsaoDe(sprints, itens, hoje, { rodadas, aPartirDe }), mc = prev?.mc ?? null, U = prev?.unidade === "sprint" ? ["sprint", "sprints"] : ["semana", "semanas"];
  const usadas = prev ? prev.periodos.filter((p) => !p.fora).length : 0;
  const lida = prev && { unidade: prev.unidade, periodos: usadas, amostras: prev.amostras, media: Math.round(10 * prev.amostras.reduce((a, b) => a + b, 0) / Math.max(1, prev.amostras.length)) / 10, pouco: prev.pouco, curto: prev.curto };
  const quando = (n) => { const w = mc.periodos(comCrescimento(n, crescimento)), f = prev.calendario.fimEm; return { p50: f(w.p50), p85: f(w.p85), p95: f(w.p95) }; };
  if (lido.releases.length) {
    avisos.push(...(prev?.avisos ?? []));
    if (!prev) avisos.push("sem sprint fechada ou semana fechada com entrega: a previsão sai depois da primeira");
    else if (prev.pouco) avisos.push(`pouco histórico (${usadas} de ${prev.unidade === "sprint" ? 3 : 4} ${U[1]}): sem previsão, e o farol fica cinza até lá`);
    else if (!mc) avisos.push(`nenhuma fatia ou bug concluído nas ${U[1]} do histórico: sem previsão`);
    else if (prev.curto) avisos.push(`histórico curto (${usadas} ${U[1]}; o recomendado é ${prev.unidade === "sprint" ? 6 : 8}): a previsão ainda oscila`);
  }
  const doPlano = (id) => planejado?.get(id.toLowerCase()) ?? null;
  let acumulado = 0, aproximada = false;
  const peso = pesoNoDia(cenarios, hoje), emCenarios = (fs) => ({ cenarios: fs.reduce((n, c) => n + peso(c), 0), concluidos: fs.filter((c) => CONCLUIDO.has(c.status)).reduce((n, c) => n + peso(c), 0), fatias: fs.length, prontas: fs.filter((c) => CONCLUIDO.has(c.status)).length });
  const releases = lido.releases.map((r) => {
    const dela = itens.filter((c) => achadas.de.get(c.id.toLowerCase()) === r.release && !CANCELADO.has(c.status));
    const its = dela.filter((c) => c.tipo !== "épico").map((c) => ({ id: c.id, titulo: c.titulo ?? null, tipo: c.tipo ?? null, status: c.status ?? null, tags: c.tags ?? [], pai: c.pai ?? null, responsavel: c.responsavel ?? null,
      iniciada_em: c.iniciada_em ?? comecou.get(c.id) ?? null, concluida_em: c.concluida_em ?? null, periodo: TERMINAL.has(c.status) ? null : doPlano(c.id)?.nome ?? null, unidades: TERMINAL.has(c.status) || c.tipo === "sustentação" ? 0 : 1 }));
    // o épico não é entrega: conta pelas fatias. O que ainda não tem nenhuma está por dividir, e pesa a mediana
    const epicos = dela.filter((c) => c.tipo === "épico").map((c) => { const fs = vivas(c.id), por_dividir = !fs.length && !TERMINAL.has(c.status);
      return { id: c.id, titulo: c.titulo ?? null, status: c.status ?? null, fatias: fs.length, concluidas: fs.filter((x) => CONCLUIDO.has(x.status)).length, por_dividir, unidades: por_dividir ? mediana : 0 }; });
    const feitos = its.filter((x) => CONCLUIDO.has(x.status)).length, restam = [...its, ...epicos].reduce((s, x) => s + x.unidades, 0), estimado = epicos.some((x) => x.por_dividir), antes = acumulado;
    if (!r.concluida_em) { acumulado += restam; aproximada ||= estimado; }
    let previsao = null, { inicio, fim } = r;
    if (!r.concluida_em && mc && restam && (fechado || (r.fim && !estimado))) {
      let q = quando(acumulado);
      // a release que ainda não abriu não termina antes de começar: os itens dela contam do Início declarado
      if (!fechado && r.inicio > hoje && q.p50 && q.p50 < r.inicio) {
        const espera = diasEntre(hoje, r.inicio), so = quando(restam), depois = (k) => (q[k] && so[k] ? [q[k], somarDias(so[k], espera)].sort().at(-1) : null);
        q = { p50: depois("p50"), p85: depois("p85"), p95: depois("p95") };
      }
      // `data` é o P85 (o compromisso); `de` e `ate`, a faixa do P50 ao P95
      previsao = { data: q.p85, de: q.p50, ate: q.p95, p50: q.p50, p85: q.p85, p95: q.p95, unidades: restam, aproximada, farol: fechado ? null : farolDe(q, r.fim) };
    }
    if (fechado) {
      const inis = its.map((x) => x.iniciada_em ?? x.concluida_em).filter(dataLegivel).sort(), fins = its.map((x) => x.concluida_em).filter(dataLegivel).sort(), abre = previsao ? quando(antes + 1).p85 : null;
      fim = r.concluida_em ?? previsao?.p85 ?? (its.length && !restam ? fins.at(-1) : null) ?? r.fim;
      inicio = inis[0] ?? (abre ? prev.calendario.inicioDe(abre) : null) ?? r.inicio;
      const faltam = its.filter((x) => x.unidades), ps = faltam.map((x) => doPlano(x.id));
      if (!r.concluida_em && ps.length && ps.every(Boolean) && !estimado) {
        fim = [hoje, ...ps.map((p) => p.fim)].sort().at(-1);
        inicio = inis[0] ?? ps.map((p) => p.inicio).sort()[0];
      }
      if (inicio && fim && inicio > fim) inicio = fim;
    }
    const x = { release: r.release, dentro_de: r.dentro_de, objetivos: r.objetivos, inicio, fim, calculada: fechado, concluida_em: r.concluida_em, itens: its, epicos, total: its.length, feitos, previsao };
    if (cenarios) Object.assign(x, emCenarios(its.filter((c) => c.tipo === "fatia")));
    if (semFatia) x.semFatia = epicos.flatMap((e) => semFatia.get(e.id) ?? []);
    if (!r.concluida_em && its.length && feitos === its.length && !estimado) avisos.push(`${r.release}: todos os itens terminaram; quem tem produto conclui pela sa-planejamento.inicial`);
    return { ...x, estado: estadoDaRelease(x, hoje), prazo: prazoDaRelease(x, hoje) };
  });
  // a release com sub-releases: as subs dentro dela, o avanço somado, a previsão da última e o prazo pelas datas dela
  const topo = [];
  for (const r of releases) {
    r.subs = [];
    if (!r.dentro_de) { topo.push(r); continue; }
    const pai = releases.find((p) => p.release === r.dentro_de);
    pai.subs = pai.subs || []; pai.subs.push(r);
  }
  for (const r of topo) {
    if (!r.subs.length) continue;
    const abertas = r.subs.filter((s) => !s.concluida_em), ps = abertas.map((s) => s.previsao).filter(Boolean);
    r.total = r.subs.reduce((n, s) => n + s.total, 0);
    r.feitos = r.subs.reduce((n, s) => n + s.feitos, 0);
    if (cenarios) for (const k of ["cenarios", "concluidos", "fatias", "prontas"]) r[k] = r.subs.reduce((n, s) => n + s[k], 0);
    if (semFatia) r.semFatia = [...r.semFatia, ...r.subs.flatMap((s) => s.semFatia)];
    const maior = (k) => ps.map((p) => p[k]).sort().at(-1);
    if (r.concluida_em || !ps.length) r.previsao = null;
    else { const q = { p50: maior("p50"), p85: maior("p85"), p95: ps.some((p) => !p.p95) ? null : maior("p95") };
      r.previsao = { data: q.p85, de: q.p50, ate: q.p95, ...q, unidades: ps.reduce((n, p) => n + p.unidades, 0), aproximada: ps.some((p) => p.aproximada), farol: fechado ? null : farolDe(q, r.fim) }; }
    // no escopo fechado, as datas da release dividida são as das sub-releases
    if (fechado) { const d = (k) => r.subs.map((s) => s[k]).filter(Boolean).sort(); r.inicio = d("inicio")[0] ?? null; r.fim = r.concluida_em ?? d("fim").at(-1) ?? null; r.estado = estadoDaRelease(r, hoje); }
    r.prazo = prazoDaRelease(r, hoje);
    r.sub_atrasada = r.subs.some((s) => s.prazo === "atrasada") ? "atrasada" : r.subs.some((s) => s.prazo === "em risco") ? "em risco" : null;
    if (r.concluida_em && abertas.length) avisos.push(`${r.release} concluída com ${abertas.map((s) => s.release).join(", ")} aberta${abertas.length > 1 ? "s" : ""}: a release conclui depois das sub-releases`);
    else if (!r.concluida_em && !abertas.length) avisos.push(`${r.release}: todas as sub-releases concluídas; quem tem produto conclui a ${r.release} pela sa-planejamento.inicial`);
  }
  // a release em curso: a primeira não concluída; a seguinte, a seguir. Dentro dela, a primeira sub-release aberta
  const atual = topo.findIndex((r) => !r.concluida_em);
  topo.forEach((r, k) => {
    r.marca = r.concluida_em ? "concluída" : k === atual ? "em curso" : k === atual + 1 ? "a seguir" : null;
    const sa = r.subs.findIndex((s) => !s.concluida_em);
    r.subs.forEach((s, j) => { s.marca = s.concluida_em ? "concluída" : r.marca === "em curso" && j === sa ? "em curso" : r.marca === "em curso" && j === sa + 1 ? "a seguir" : null; });
  });
  // sem release: a fatia, o bug e o épico ainda por dividir, abertos (a sustentação não precisa de uma)
  const sem_release = itens.filter((c) => !TERMINAL.has(c.status) && c.tipo !== "sustentação" && !achadas.de.has(c.id.toLowerCase()) && !(c.tipo === "épico" && vivas(c.id).length))
    .map((c) => ({ id: c.id, titulo: c.titulo ?? null, tipo: c.tipo ?? null, status: c.status ?? null, tags: c.tags ?? [], pai: c.pai ?? null, responsavel: c.responsavel ?? null }));
  // o eixo do Gantt: as sprints ou as semanas, da primeira até seis semanas depois de hoje ou o fim da última release
  const limite = somarDias([somarDias(hoje, 35), prazo, ...topo.flatMap((r) => [r, ...r.subs]).flatMap((r) => [r.fim, r.previsao?.p85])].filter(dataLegivel).sort().at(-1), 7);
  const comRelease = itens.map((c) => ({ ...c, release: achadas.de.get(c.id.toLowerCase()) ?? null })), st = setasDe(comRelease, redeDe(comRelease), lido.releases);
  avisos.push(...st.avisos);
  return { releases: topo, setas: st.setas, sem_release, vazao: lida, avisos, hoje, periodos: periodosDoProjeto(sprints, itens.filter((x) => x.tipo === "fatia" || x.tipo === "bug"), hoje, limite) };
}

/** Os itens do backlog como o roadmap os lê (o que o card do quadro traz e o roadmap usa). */
export const itensDoBacklog = (texto) => tabela(texto ?? "", "id").map((l) => ({ id: l.id, titulo: l["título"] || null, tipo: l.tipo || null, status: statusColuna(l.status), pai: l.pai || null, release: valor(l.release), depende: lerDepende(l["depende de"]),
  tags: normalizarTags(l.tags), responsavel: semValor(l["responsável"]) ? null : l["responsável"], concluida_em: dataLegivel(l.concluida_em) ? l.concluida_em : null }));

/** `sabia roadmap --json`: o roadmap da equipe (`equipe`, a sigla; sem ela, a ativa) pela pasta desta máquina, como a
 *  `sabia metricas`. Sem `roadmap.md`, `roadmap` nulo. */
export function roadmapDoProjeto({ projeto = ".", agora = new Date(), equipe = null } = {}) {
  const raiz = path.resolve(projeto), eq = equipeDoCli(raiz, { equipe }), plan = eq?.planejamento ?? planDe(raiz), hoje = agora.toISOString().slice(0, 10);
  const ler = (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
  const texto = ler("roadmap.md"), cron = lerCronograma(ler("cronograma.md")), fechado = tipoDe(raiz, plan).escopo === "fechado";
  return { versao: 1, projeto: path.basename(raiz), ...(eq ? { equipe: eq.sigla } : {}), gerado_em: agora.toISOString(),
    roadmap: texto == null ? null : roadmapDaEquipe(texto, { itens: itensDoBacklog(ler("backlog.md")), sprints: trabalhoDe(raiz, hoje, plan), hoje, aPartirDe: aPartirDe(ler("acordos.json")), fechado, prazo: tipoDe(raiz, plan).prazo, planejado: cron?.onde, crescimento: fechado ? crescimentoDe(tabela(ler("backlog.md") ?? "", "id"), cron?.base, hoje) : 0 }) };
}
