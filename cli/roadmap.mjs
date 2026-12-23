// O roadmap da equipe: o `roadmap.md` lido (o formato de agora, uma seção por release, e o antigo, a tabela
// `Release | Objetivo | Épicos | Previsão`, com aviso) e o que se calcula dele com o backlog e as sprints: o avanço de
// cada release, o estado da barra, o prazo (atrasada, em risco) e a previsão pela vazão. Nada disso se grava: o
// arquivo só guarda o que a pessoa decide (objetivos, datas, a conclusão). Os itens de uma release são os que a citam na
// coluna `release` do backlog.md. No escopo fechado, o início e o fim da release são calculados pelos itens dela.
import path from "node:path";
import { ID_ITEM, equipeDoCli, planDe } from "./equipes.mjs";
import { celulas, lerTexto, semValor, statusColuna, tabela, trabalhoDe } from "./status.mjs";
import { periodosDoProjeto } from "./burnup.mjs";
import { lerCronograma, lerDepende, redeDe, setasDe } from "./cronograma.mjs";
import { farolDe, previsaoDe } from "./metricas.mjs";
import { aPartirDe, tipoDe } from "./modo.mjs";
import { normalizarTags } from "./tags.mjs";

const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "") && !Number.isNaN(Date.parse(x));
const ehId = (x) => ID_ITEM.test(x ?? "");
const maisDias = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const TERMINAL = new Set(["concluida", "concluido", "cancelada", "cancelado"]), CANCELADO = new Set(["cancelada", "cancelado"]), CONCLUIDO = new Set(["concluida", "concluido"]);
const valor = (x) => { const v = String(x ?? "").trim(); return semValor(v) ? null : v; };

/** O estado da barra, só pelas datas e pela conclusão declarada (as regras do sabia-app): `andamento`, `futura`,
 *  `passou` (passou do Fim sem concluir), `prazo` (concluída no Fim), `antes`, `depois`. Sem Fim, nulo. */
export function estadoDaRelease(r, hoje) {
  const c = r.concluida_em;
  if (!r.fim) return null;
  if (c) return c > r.fim ? "depois" : c < r.fim ? "antes" : "prazo";
  if (r.fim < hoje) return "passou";
  return r.inicio && r.inicio > hoje ? "futura" : "andamento";
}

/** `atrasada`: passou do Fim sem concluir; `em risco`: a previsão (o P85 do Monte Carlo) depois do Fim. A concluída, nenhum. */
export function prazoDaRelease(r, hoje) {
  if (r.calculada) return null; // a data calculada não é compromisso
  if (r.concluida_em || !r.fim) return null;
  if (r.fim < hoje) return "atrasada";
  return r.previsao?.data && r.previsao.data > r.fim ? "em risco" : null;
}

/** O texto do `roadmap.md` em releases, sem o que o backlog sabe: → { formato, releases: [{ release, dentro_de,
 *  objetivos, tags, inicio, fim, concluida_em, itens: [id], previsao_escrita }], avisos }, na ordem do arquivo. O
 *  formato de agora: `## <release>`, a tabela `Campo | Valor` (Dentro de, Objetivos, Tags, Início, Fim, Concluída em)
 *  e a lista `### Itens`. A sub-release é a seção com `Dentro de` (o nome da release dela): um nível só, logo depois
 *  da release; a release com sub-releases não tem itens próprios. O antigo continua lido, sem sub-release e sem tags. */
export function lerRoadmap(texto, { fechado = false } = {}) {
  const t = String(texto ?? ""), avisos = [];
  const antiga = tabela(t, "Release");
  if (antiga.length || !/^## /m.test(t)) {
    const releases = antiga.filter((l) => !semValor(l.Release)).map((l) => {
      const partes = (l["Épicos"] ?? "").split(" · ").map((x) => x.trim()).filter(Boolean);
      return { release: l.Release, dentro_de: null, tags: [], objetivos: valor(l.Objetivo) ? [l.Objetivo.trim()] : [], inicio: null, fim: null, concluida_em: null, itens: partes.filter(ehId), outros: partes.filter((x) => !ehId(x)), previsao_escrita: valor(l["Previsão"]) };
    });
    if (releases.length) avisos.push("o roadmap.md está no formato antigo (Release | Objetivo | Épicos | Previsão): a sa-planejamento.inicial converte, com o Início e o Fim de cada release");
    return { formato: releases.length ? "antigo" : "vazio", releases, avisos };
  }
  const releases = [];
  let r = null, naLista = false;
  for (const l of t.split("\n")) {
    const h2 = l.match(/^## (.+?)\s*$/), h3 = l.match(/^### (.+?)\s*$/);
    if (h2) { r = { release: h2[1], dentro_de: null, depende: [], tags: [], objetivos: [], inicio: null, fim: null, concluida_em: null, itens: [], outros: [], previsao_escrita: null }; releases.push(r); naLista = false; continue; }
    if (!r) continue;
    if (h3) { naLista = /^itens$/i.test(h3[1]); continue; }
    if (naLista) { const m = l.match(/^\s*[-*]\s+(.+?)\s*$/); if (m) { const id = m[1].split(/\s/)[0].replace(/[`*]/g, ""); if (ehId(id)) r.itens.push(id); else r.outros.push(m[1]); } continue; }
    if (!l.trim().startsWith("|")) continue;
    const [campo, v] = celulas(l);
    const c = String(campo ?? "").toLowerCase();
    if (c === "dentro de") r.dentro_de = valor(v);
    else if (c === "depende de") r.depende = lerDepende(v);
    else if (c === "tags") r.tags = normalizarTags(semValor(v) ? "" : v);
    else if (c === "objetivos" || c === "objetivo") r.objetivos = String(v ?? "").split(" · ").map((x) => x.trim()).filter((x) => x && !semValor(x));
    else if (c === "início" || c === "inicio") r.inicio = ehData(v) ? v : null;
    else if (c === "fim") r.fim = ehData(v) ? v : null;
    else if (c === "concluída em" || c === "concluida em") r.concluida_em = ehData(v) ? v : null;
  }
  // a sub-release: o Dentro de aponta para uma release (não para uma sub-release, nem para ela mesma, nem para o que não
  // existe; aí ela é lida como release). Fica logo depois da release dela, ou das irmãs
  const nomes = new Map(releases.map((x) => [x.release.toLowerCase(), x]));
  for (const x of releases) {
    if (!x.dentro_de) continue;
    const pai = nomes.get(x.dentro_de.toLowerCase());
    const erro = !pai ? `a release ${x.dentro_de} não existe` : pai === x ? "ela mesma" : pai.dentro_de ? `${pai.release} já é uma sub-release (um nível só)` : null;
    if (erro) { avisos.push(`${x.release}: Dentro de ${x.dentro_de}, mas ${erro}: lida como release`); x.dentro_de = null; }
    else x.dentro_de = pai.release;
  }
  releases.forEach((x, k) => {
    if (!x.dentro_de) return;
    const antes = releases[k - 1];
    if (!antes || (antes.release !== x.dentro_de && antes.dentro_de !== x.dentro_de)) avisos.push(`${x.release} fora de ordem: a sub-release fica logo depois da ${x.dentro_de}`);
  });
  for (const x of releases) {
    const subs = releases.filter((s) => s.dentro_de === x.release);
    if (!subs.length) continue;
    if (x.itens.length) { avisos.push(`${x.release} tem sub-releases: os itens dela (${x.itens.join(", ")}) vão para uma sub-release; até lá, ficam sem release`); x.itens = []; }
    for (const s of subs) if (!fechado && s.inicio && s.fim && x.inicio && x.fim && (s.inicio < x.inicio || s.fim > x.fim)) avisos.push(`${s.release}: as datas (${s.inicio} a ${s.fim}) saem do período da ${x.release} (${x.inicio} a ${x.fim})`);
  }
  for (const x of releases) {
    const falta = [!x.objetivos.length && "Objetivos", !fechado && !x.inicio && "Início", !fechado && !x.fim && "Fim"].filter(Boolean);
    if (falta.length) avisos.push(`${x.release} sem ${falta.join(", ")}`);
    else if (!fechado && x.inicio > x.fim) avisos.push(`${x.release}: o Início (${x.inicio}) depois do Fim (${x.fim})`);
  }
  if (releases.some((x) => x.itens.length)) avisos.push("os itens das releases ainda estão nas listas ### Itens: o sabia atualizar os passa para a coluna release do backlog.md");
  return { formato: "novo", releases, avisos };
}

/** A release de cada item: a coluna `release` do backlog; sem ela, a lista `### Itens` (o formato até a 3.0); sem
 *  nenhuma, a do épico pai. `lido`, o do `lerRoadmap`; `itens`, { id, pai, release }. → { de: Map(id minúsculo → release),
 *  avisos }. A release que não existe e a que tem sub-releases viram aviso, e o item fica sem release. */
export function releasesDosItens(lido, itens = []) {
  const de = new Map(), avisos = [], nomes = new Map((lido?.releases ?? []).map((r) => [r.release.toLowerCase(), r])), comSubs = new Set((lido?.releases ?? []).map((r) => r.dentro_de).filter(Boolean)), lista = new Map(), ruins = new Map();
  for (const r of lido?.releases ?? []) for (const id of r.itens) {
    const k = id.toLowerCase();
    if (lista.has(k)) avisos.push(`${id} está em ${lista.get(k)} e em ${r.release}: um item fica numa release só (vale ${lista.get(k)})`);
    else lista.set(k, r.release);
  }
  for (const c of itens) {
    const k = c.id.toLowerCase(), r = c.release ? nomes.get(c.release.toLowerCase()) : null;
    if (c.release && (!r || comSubs.has(r.release))) { const m = !r ? `a release ${c.release} não existe no roadmap.md` : `a ${r.release} tem sub-releases, e o item vai numa delas`; ruins.set(m, [...(ruins.get(m) ?? []), c.id]); }
    else if (r) de.set(k, r.release);
    else if (lista.has(k)) de.set(k, lista.get(k));
  }
  for (const [m, ids] of ruins) avisos.push(`${ids.slice(0, 5).join(", ")}${ids.length > 5 ? ` e mais ${ids.length - 5}` : ""}: ${m}`);
  for (const c of itens) { const k = c.id.toLowerCase(); if (!de.has(k) && !c.release && c.pai && de.has(c.pai.toLowerCase())) de.set(k, de.get(c.pai.toLowerCase())); }
  return { de, avisos };
}

/** O roadmap com o backlog e as sprints: cada release com os itens (fatias, bugs e o que mais a citar), os épicos dela,
 *  o avanço, o estado, o prazo e a previsão; os itens abertos sem release; e os avisos. `itens` são os cards (id, titulo,
 *  tipo, status, pai, release, tags, responsavel, iniciada_em, concluida_em). No escopo aberto, a release sem o Fim
 *  declarado, ou com épico por dividir, fica sem previsão. Com `fechado`, o Início e o Fim saem dos itens (`calculada`):
 *  o real e, do que falta, o da previsão; e quem tem farol é o projeto, não a release. `planejado`
 *  (o `onde` do cronograma.md): o período de cada item, de onde sai o Fim calculado quando todos os que faltam têm um. As
 *  `setas` são as das releases que esperam outra. */
export function roadmapDaEquipe(texto, { itens = [], sprints = [], hoje = new Date().toISOString().slice(0, 10), rodadas = 10000, aPartirDe = null, fechado = false, prazo = null, planejado = null } = {}) {
  const lido = lerRoadmap(texto, { fechado }), achadas = releasesDosItens(lido, itens), avisos = [...lido.avisos, ...achadas.avisos], doBacklog = new Set(itens.map((c) => c.id.toLowerCase()));
  const vivas = (id) => itens.filter((c) => c.pai && c.pai.toLowerCase() === id.toLowerCase() && !CANCELADO.has(c.status));
  // o início real do item: o do card ou o primeiro `iniciada_em` do desenvolvimento ou do atendimento dele
  const comecou = new Map();
  for (const l of sprints.flatMap((s) => s.itens ?? [])) if (l.Trabalho !== "especificação" && ehData(l.iniciada_em) && !(comecou.get(l.Item) <= l.iniciada_em)) comecou.set(l.Item, l.iniciada_em);
  // o épico sem fatias pesa a mediana das fatias dos épicos concluídos (≈); sem épico concluído, a dos que têm fatias
  const contas = (f) => itens.filter((c) => c.tipo === "épico" && f(c)).map((c) => vivas(c.id).length).filter(Boolean).sort((a, b) => a - b);
  const base = contas((c) => CONCLUIDO.has(c.status)).length ? contas((c) => CONCLUIDO.has(c.status)) : contas(() => true);
  const mediana = base.length ? base[Math.floor((base.length - 1) / 2)] : 1;
  // a previsão (D13): o Monte Carlo das fatias e bugs concluídos por sprint (scrum) ou por semana (kanban)
  const prev = previsaoDe(sprints, itens, hoje, { rodadas, aPartirDe }), mc = prev?.mc ?? null, U = prev?.unidade === "sprint" ? ["sprint", "sprints"] : ["semana", "semanas"];
  const usadas = prev ? prev.periodos.filter((p) => !p.fora).length : 0;
  const lida = prev && { unidade: prev.unidade, periodos: usadas, amostras: prev.amostras, media: Math.round(10 * prev.amostras.reduce((a, b) => a + b, 0) / Math.max(1, prev.amostras.length)) / 10, pouco: prev.pouco, curto: prev.curto };
  const quando = (n) => { const w = mc.periodos(n), f = prev.calendario.fimEm; return { p50: f(w.p50), p85: f(w.p85), p95: f(w.p95) }; };
  if (lido.releases.length) {
    avisos.push(...(prev?.avisos ?? []));
    if (!prev) avisos.push("sem sprint fechada ou semana fechada com entrega: a previsão sai depois da primeira");
    else if (prev.pouco) avisos.push(`pouco histórico (${usadas} de ${prev.unidade === "sprint" ? 3 : 4} ${U[1]}): sem previsão, e o farol fica cinza até lá`);
    else if (!mc) avisos.push(`nenhuma fatia ou bug concluído nas ${U[1]} do histórico: sem previsão`);
    else if (prev.curto) avisos.push(`histórico curto (${usadas} ${U[1]}; o recomendado é ${prev.unidade === "sprint" ? 6 : 8}): a previsão ainda oscila`);
  }
  const doPlano = (id) => planejado?.get(id.toLowerCase()) ?? null;
  let acumulado = 0, aproximada = false;
  const releases = lido.releases.map((r) => {
    const dela = itens.filter((c) => achadas.de.get(c.id.toLowerCase()) === r.release && !CANCELADO.has(c.status));
    const its = dela.filter((c) => c.tipo !== "épico").map((c) => ({ id: c.id, titulo: c.titulo ?? null, tipo: c.tipo ?? null, status: c.status ?? null, tags: c.tags ?? [], pai: c.pai ?? null, responsavel: c.responsavel ?? null,
      iniciada_em: c.iniciada_em ?? comecou.get(c.id) ?? null, concluida_em: c.concluida_em ?? null, periodo: TERMINAL.has(c.status) ? null : doPlano(c.id)?.nome ?? null, unidades: TERMINAL.has(c.status) || c.tipo === "sustentação" ? 0 : 1 }));
    // o épico não é entrega: conta pelas fatias. O que ainda não tem nenhuma está por dividir, e pesa a mediana
    const epicos = dela.filter((c) => c.tipo === "épico").map((c) => { const fs = vivas(c.id), por_dividir = !fs.length && !TERMINAL.has(c.status);
      return { id: c.id, titulo: c.titulo ?? null, status: c.status ?? null, fatias: fs.length, concluidas: fs.filter((x) => CONCLUIDO.has(x.status)).length, por_dividir, unidades: por_dividir ? mediana : 0 }; });
    // o id da lista antiga que o backlog não tem
    const outros = [...r.outros, ...r.itens.filter((id) => !doBacklog.has(id.toLowerCase()))];
    const feitos = its.filter((x) => CONCLUIDO.has(x.status)).length, restam = [...its, ...epicos].reduce((s, x) => s + x.unidades, 0), estimado = epicos.some((x) => x.por_dividir), antes = acumulado;
    if (!r.concluida_em) { acumulado += restam; aproximada ||= estimado; }
    let previsao = null, { inicio, fim } = r;
    if (!r.concluida_em && mc && restam && (fechado || (r.fim && !estimado))) {
      let q = quando(acumulado);
      // a release que ainda não abriu não termina antes de começar: os itens dela contam do Início declarado
      if (!fechado && r.inicio > hoje && q.p50 && q.p50 < r.inicio) {
        const espera = Math.round((Date.parse(r.inicio) - Date.parse(hoje)) / 86400000), so = quando(restam), depois = (k) => (q[k] && so[k] ? [q[k], maisDias(so[k], espera)].sort().at(-1) : null);
        q = { p50: depois("p50"), p85: depois("p85"), p95: depois("p95") };
      }
      // `data` é o P85 (o compromisso); `de` e `ate`, a faixa do P50 ao P95
      previsao = { data: q.p85, de: q.p50, ate: q.p95, p50: q.p50, p85: q.p85, p95: q.p95, unidades: restam, aproximada, farol: fechado ? null : farolDe(q, r.fim) };
    }
    if (fechado) {
      const inis = its.map((x) => x.iniciada_em ?? x.concluida_em).filter(ehData).sort(), fins = its.map((x) => x.concluida_em).filter(ehData).sort(), abre = previsao ? quando(antes + 1).p85 : null;
      fim = r.concluida_em ?? previsao?.p85 ?? (its.length && !restam ? fins.at(-1) : null) ?? r.fim;
      inicio = inis[0] ?? (abre ? prev.calendario.inicioDe(abre) : null) ?? r.inicio;
      const faltam = its.filter((x) => x.unidades), ps = faltam.map((x) => doPlano(x.id));
      if (!r.concluida_em && ps.length && ps.every(Boolean) && !estimado) {
        fim = [hoje, ...ps.map((p) => p.fim)].sort().at(-1);
        inicio = inis[0] ?? ps.map((p) => p.inicio).sort()[0];
      }
      if (inicio && fim && inicio > fim) inicio = fim;
    }
    const x = { release: r.release, dentro_de: r.dentro_de, objetivos: r.objetivos, inicio, fim, calculada: fechado, concluida_em: r.concluida_em, previsao_escrita: r.previsao_escrita, outros, itens: its, epicos, total: its.length, feitos, previsao };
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
  const atual = topo.findIndex((r) => !r.concluida_em && !(r.total && r.feitos === r.total && lido.formato === "antigo"));
  topo.forEach((r, k) => {
    r.marca = r.concluida_em ? "concluída" : k === atual ? "em curso" : k === atual + 1 ? "a seguir" : null;
    const sa = r.subs.findIndex((s) => !s.concluida_em);
    r.subs.forEach((s, j) => { s.marca = s.concluida_em ? "concluída" : r.marca === "em curso" && j === sa ? "em curso" : r.marca === "em curso" && j === sa + 1 ? "a seguir" : null; });
  });
  // sem release: a fatia, o bug e o épico ainda por dividir, abertos (a sustentação não precisa de uma)
  const sem_release = itens.filter((c) => !TERMINAL.has(c.status) && c.tipo !== "sustentação" && !achadas.de.has(c.id.toLowerCase()) && !(c.tipo === "épico" && vivas(c.id).length))
    .map((c) => ({ id: c.id, titulo: c.titulo ?? null, tipo: c.tipo ?? null, status: c.status ?? null, tags: c.tags ?? [], pai: c.pai ?? null, responsavel: c.responsavel ?? null }));
  // o eixo do Gantt: as sprints ou as semanas, da primeira até seis semanas depois de hoje ou o fim da última release
  const limite = maisDias([maisDias(hoje, 35), prazo, ...topo.flatMap((r) => [r, ...r.subs]).flatMap((r) => [r.fim, r.previsao?.p85])].filter(ehData).sort().at(-1), 7);
  const comRelease = itens.map((c) => ({ ...c, release: achadas.de.get(c.id.toLowerCase()) ?? null })), st = setasDe(comRelease, redeDe(comRelease), lido.releases);
  avisos.push(...st.avisos);
  return { formato: lido.formato, releases: topo, setas: st.setas, sem_release, vazao: lida, avisos, hoje, periodos: periodosDoProjeto(sprints, itens.filter((x) => x.tipo === "fatia" || x.tipo === "bug"), hoje, limite) };
}

/** Os itens do backlog como o roadmap os lê (o que o card do quadro traz e o roadmap usa). */
export const itensDoBacklog = (texto) => tabela(texto ?? "", "id").map((l) => ({ id: l.id, titulo: l["título"] || null, tipo: l.tipo || null, status: statusColuna(l.status), pai: l.pai || null, release: valor(l.release), depende: lerDepende(l["depende de"]),
  tags: normalizarTags(l.tags), responsavel: semValor(l["responsável"]) ? null : l["responsável"], concluida_em: ehData(l.concluida_em) ? l.concluida_em : null }));

/** `sabia roadmap --json`: o roadmap da equipe (`equipe`, a sigla; sem ela, a ativa) pela pasta desta máquina, como a
 *  `sabia metricas`. Sem `roadmap.md`, `roadmap` nulo. */
export function roadmapDoProjeto({ projeto = ".", agora = new Date(), equipe = null } = {}) {
  const raiz = path.resolve(projeto), eq = equipeDoCli(raiz, { equipe }), plan = eq?.planejamento ?? planDe(raiz), hoje = agora.toISOString().slice(0, 10);
  const ler = (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
  const texto = ler("roadmap.md");
  return { versao: 1, projeto: path.basename(raiz), ...(eq ? { equipe: eq.sigla } : {}), gerado_em: agora.toISOString(),
    roadmap: texto == null ? null : roadmapDaEquipe(texto, { itens: itensDoBacklog(ler("backlog.md")), sprints: trabalhoDe(raiz, hoje, plan), hoje, aPartirDe: aPartirDe(ler("acordos.json")), fechado: tipoDe(raiz, plan).escopo === "fechado", prazo: tipoDe(raiz, plan).prazo, planejado: lerCronograma(ler("cronograma.md"))?.onde }) };
}
