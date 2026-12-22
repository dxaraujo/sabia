// O roadmap da equipe: o `roadmap.md` lido (o formato de agora, uma seção por release, e o antigo, a tabela
// `Release | Objetivo | Épicos | Previsão`, com aviso) e o que se calcula dele com o backlog e as sprints: o avanço de
// cada release, o estado da barra, o prazo (atrasada, em risco) e a previsão pela vazão. Nada disso se grava: o
// arquivo só guarda o que a pessoa decide (objetivos, datas, itens, a conclusão).
import path from "node:path";
import { ID_ITEM, equipeDoCli, planDe } from "./equipes.mjs";
import { celulas, lerTexto, semValor, statusColuna, tabela, trabalhoDe } from "./status.mjs";
import { farolDe, previsaoDe } from "./metricas.mjs";
import { aPartirDe, tipoDe } from "./modo.mjs";
import { MAX_TAGS, normalizarTags } from "./tags.mjs";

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
  if (r.concluida_em || !r.fim) return null;
  if (r.fim < hoje) return "atrasada";
  return r.previsao?.data && r.previsao.data > r.fim ? "em risco" : null;
}

/** O texto do `roadmap.md` em releases, sem o que o backlog sabe: → { formato, releases: [{ release, dentro_de,
 *  objetivos, tags, inicio, fim, concluida_em, itens: [id], previsao_escrita }], avisos }, na ordem do arquivo. O
 *  formato de agora: `## <release>`, a tabela `Campo | Valor` (Dentro de, Objetivos, Tags, Início, Fim, Concluída em)
 *  e a lista `### Itens`. A sub-release é a seção com `Dentro de` (o nome da release dela): um nível só, logo depois
 *  da release; a release com sub-releases não tem itens próprios. O antigo continua lido, sem sub-release e sem tags. */
export function lerRoadmap(texto) {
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
    if (h2) { r = { release: h2[1], dentro_de: null, tags: [], objetivos: [], inicio: null, fim: null, concluida_em: null, itens: [], outros: [], previsao_escrita: null }; releases.push(r); naLista = false; continue; }
    if (!r) continue;
    if (h3) { naLista = /^itens$/i.test(h3[1]); continue; }
    if (naLista) { const m = l.match(/^\s*[-*]\s+(.+?)\s*$/); if (m) { const id = m[1].split(/\s/)[0].replace(/[`*]/g, ""); if (ehId(id)) r.itens.push(id); else r.outros.push(m[1]); } continue; }
    if (!l.trim().startsWith("|")) continue;
    const [campo, v] = celulas(l);
    const c = String(campo ?? "").toLowerCase();
    if (c === "dentro de") r.dentro_de = valor(v);
    else if (c === "tags") { r.tags = normalizarTags(semValor(v) ? "" : v); if (r.tags.length > MAX_TAGS) { avisos.push(`${r.release}: até ${MAX_TAGS} tags (ficam as ${MAX_TAGS} primeiras)`); r.tags = r.tags.slice(0, MAX_TAGS); } }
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
    for (const s of subs) if (s.inicio && s.fim && x.inicio && x.fim && (s.inicio < x.inicio || s.fim > x.fim)) avisos.push(`${s.release}: as datas (${s.inicio} a ${s.fim}) saem do período da ${x.release} (${x.inicio} a ${x.fim})`);
  }
  for (const x of releases) {
    const falta = [!x.objetivos.length && "Objetivos", !x.inicio && "Início", !x.fim && "Fim"].filter(Boolean);
    if (falta.length) avisos.push(`${x.release} sem ${falta.join(", ")}`);
    else if (x.inicio > x.fim) avisos.push(`${x.release}: o Início (${x.inicio}) depois do Fim (${x.fim})`);
  }
  return { formato: "novo", releases, avisos };
}

const segunda = (d) => { const t = new Date(d + "T00:00:00Z"); return maisDias(d, -((t.getUTCDay() + 6) % 7)); };

/** O burn-up de uma release: as datas de conclusão das unidades dela (a fatia e o bug; do épico, as fatias) somadas
 *  por semana, da semana do `inicio` (ou da primeira conclusão) à de `hoje`. → { escopo, semanas: [{ semana, feitas }] }
 *  (o acumulado, da mais antiga à mais nova) ou nulo sem unidade. */
export function burnupDe(its, { inicio = null, hoje, fatiasDe }) {
  const datas = [];
  let escopo = 0;
  for (const x of its) {
    if (x.fora || CANCELADO.has(x.status) || x.tipo === "sustentação") continue;
    if (x.tipo === "épico" && x.fatias) { const fs = fatiasDe(x.id); escopo += fs.length; for (const f of fs) if (CONCLUIDO.has(f.status) && ehData(f.concluida_em)) datas.push(f.concluida_em); continue; }
    escopo += x.tipo === "épico" ? x.unidades : 1;
    if (CONCLUIDO.has(x.status) && ehData(x.concluida_em)) datas.push(x.concluida_em);
  }
  if (!escopo) return null;
  const de = segunda([inicio, ...datas].filter(ehData).sort()[0] ?? hoje), ate = segunda(hoje), semanas = [];
  for (let w = de; w <= ate && semanas.length < 260; w = maisDias(w, 7)) semanas.push({ semana: w, feitas: datas.filter((d) => d <= maisDias(w, 6)).length });
  return { escopo, semanas };
}

/** O roadmap com o backlog e as sprints: cada release com os itens (título, tipo, status, tags e, do épico, as fatias),
 *  o avanço, o estado, o prazo e a previsão; os itens abertos sem release; e os avisos. `itens` são os cards (id,
 *  titulo, tipo, status, pai, tags, responsavel, iniciada_em, concluida_em). Um item numa release só: a segunda vez
 *  é recusada com aviso. A fatia que está numa release sai da conta do épico dela (a antecipada). */
export function roadmapDaEquipe(texto, { itens = [], sprints = [], hoje = new Date().toISOString().slice(0, 10), rodadas = 10000, aPartirDe = null, burnup = false } = {}) {
  const lido = lerRoadmap(texto), avisos = [...lido.avisos], porId = new Map(itens.map((c) => [c.id.toLowerCase(), c])), visto = new Map();
  for (const r of lido.releases) r.itens = r.itens.filter((id) => {
    const k = id.toLowerCase();
    if (visto.has(k)) { avisos.push(`${id} está em ${visto.get(k)} e em ${r.release}: um item fica numa release só (vale ${visto.get(k)})`); return false; }
    visto.set(k, r.release); return true;
  });
  const fatiasDe = (id) => itens.filter((c) => c.pai && c.pai.toLowerCase() === id.toLowerCase() && !CANCELADO.has(c.status) && !visto.has(c.id.toLowerCase()));
  // o épico sem fatias pesa a mediana das fatias dos épicos concluídos (≈); sem épico concluído, a dos que têm fatias
  const contas = (f) => itens.filter((c) => c.tipo === "épico" && f(c)).map((c) => itens.filter((x) => x.pai === c.id && !CANCELADO.has(x.status)).length).filter(Boolean).sort((a, b) => a - b);
  const base = contas((c) => CONCLUIDO.has(c.status)).length ? contas((c) => CONCLUIDO.has(c.status)) : contas(() => true);
  const mediana = base.length ? base[Math.floor((base.length - 1) / 2)] : 1;
  // a previsão: o Monte Carlo da vazão semanal (nos dois modos), pela concluida_em das tarefas
  // a previsão (D13): o Monte Carlo das fatias e bugs concluídos por sprint (scrumban) ou por semana (kanban)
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
  let acumulado = 0, aproximada = false;
  const releases = lido.releases.map((r) => {
    const its = r.itens.map((id) => {
      const c = porId.get(id.toLowerCase());
      if (!c) return { id, titulo: null, tipo: null, status: null, tags: [], fora: true, unidades: 0, fatias: 0, concluidas: 0 };
      const epico = c.tipo === "épico", fs = epico ? fatiasDe(c.id) : [], conc = fs.filter((x) => CONCLUIDO.has(x.status)).length;
      // a unidade é a da vazão (a linha de desenvolvimento ou de especificação concluída); a sustentação fica de fora
      const estimado = epico && !fs.length && !TERMINAL.has(c.status);
      const unidades = TERMINAL.has(c.status) || c.tipo === "sustentação" ? 0 : epico ? (fs.length ? fs.length - conc : mediana) : 1;
      return { id: c.id, titulo: c.titulo ?? null, tipo: c.tipo ?? null, status: c.status ?? null, tags: c.tags ?? [], responsavel: c.responsavel ?? null, iniciada_em: c.iniciada_em ?? null, concluida_em: c.concluida_em ?? null,
        prazo: c.prazo ?? null, fatias: fs.length, concluidas: conc, estimado, unidades };
    });
    // a semana em que o P50 prevê cada item que ainda não começou (o pontilhado do Gantt)
    if (!r.concluida_em && mc) {
      let k = acumulado;
      for (const x of its) {
        if (!x.unidades) continue;
        const ini = k + 1;
        k += x.unidades;
        if (!x.iniciada_em) { const fim = quando(k).p50, comeco = quando(ini).p50; if (fim && comeco) x.previsto = { inicio: prev.calendario.inicioDe(comeco), fim }; }
      }
    }
    const validos = its.filter((x) => !x.fora && !CANCELADO.has(x.status)), feitos = validos.filter((x) => CONCLUIDO.has(x.status)).length;
    const restam = its.reduce((s, x) => s + x.unidades, 0);
    let previsao = null;
    if (!r.concluida_em && mc) {
      acumulado += restam; aproximada ||= its.some((x) => x.estimado);
      const q = quando(acumulado);
      // `data` é o P85 (o compromisso); `de` e `ate`, a faixa do P50 ao P95
      previsao = { data: q.p85, de: q.p50, ate: q.p95, p50: q.p50, p85: q.p85, p95: q.p95, unidades: restam, aproximada, farol: farolDe(q, r.fim) };
    }
    // o burn-up (só em kanban + definido, D21): as unidades feitas por semana, do Início (ou da primeira conclusão) até
    // hoje, contra o escopo de agora; a linha de escopo com os degraus dos re-baselines vem depois (Etapa 5)
    const curva = burnup ? burnupDe(its, { inicio: r.inicio, hoje, fatiasDe }) : null;
    const x = { release: r.release, dentro_de: r.dentro_de, tags: r.tags, objetivos: r.objetivos, inicio: r.inicio, fim: r.fim, concluida_em: r.concluida_em, previsao_escrita: r.previsao_escrita, outros: r.outros,
      itens: its, total: validos.length, feitos, previsao, ...(curva ? { burnup: curva } : {}) };
    if (!r.concluida_em && validos.length && feitos === validos.length) avisos.push(`${r.release}: todos os itens terminaram; quem tem produto conclui pela sa-planejamento.inicial`);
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
      r.previsao = { data: q.p85, de: q.p50, ate: q.p95, ...q, unidades: ps.reduce((n, p) => n + p.unidades, 0), aproximada: ps.some((p) => p.aproximada), farol: farolDe(q, r.fim) }; }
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
  const sem_release = itens.filter((c) => !TERMINAL.has(c.status) && !visto.has(c.id.toLowerCase()) && !(c.pai && visto.has(c.pai.toLowerCase())))
    .map((c) => ({ id: c.id, titulo: c.titulo ?? null, tipo: c.tipo ?? null, status: c.status ?? null, tags: c.tags ?? [], pai: c.pai ?? null }));
  return { formato: lido.formato, releases: topo, sem_release, vazao: lida, avisos, hoje, sprints: sprints.filter((s) => !s.kanban).map((s) => ({ chave: s.chave, inicio: s.inicio, fim: s.fim, meta: s.meta ?? null, aberta: s.aberta })) };
}

/** A release de cada item (o id em minúsculas → a release ou a sub-release): a do próprio item ou, da fatia, a do
 *  épico pai. Vale com o `lerRoadmap` (as sub-releases na lista) e com o `roadmapDaEquipe` (dentro de `subs`). */
export function releaseDosItens(roadmap, itens = []) {
  const de = new Map();
  for (const r of (roadmap?.releases ?? []).flatMap((r) => [r, ...(r.subs ?? [])])) for (const x of r.itens) { const id = (typeof x === "string" ? x : x.id).toLowerCase(); if (!de.has(id)) de.set(id, r.release); }
  for (const c of itens) if (!de.has(c.id.toLowerCase()) && c.pai && de.has(c.pai.toLowerCase())) de.set(c.id.toLowerCase(), de.get(c.pai.toLowerCase()));
  return de;
}

/** Os itens do backlog como o roadmap os lê (o que o card do quadro traz e o roadmap usa). */
export const itensDoBacklog = (texto) => tabela(texto ?? "", "id").map((l) => ({ id: l.id, titulo: l["título"] || null, tipo: l.tipo || null, status: statusColuna(l.status), pai: l.pai || null,
  tags: normalizarTags(l.tags), responsavel: semValor(l["responsável"]) ? null : l["responsável"], concluida_em: ehData(l.concluida_em) ? l.concluida_em : null }));

/** `sabia roadmap --json`: o roadmap da equipe (`equipe`, a sigla; sem ela, a ativa) pela pasta desta máquina, como a
 *  `sabia metricas`. Sem `roadmap.md`, `roadmap` nulo. */
export function roadmapDoProjeto({ projeto = ".", agora = new Date(), equipe = null } = {}) {
  const raiz = path.resolve(projeto), eq = equipeDoCli(raiz, { equipe }), plan = eq?.planejamento ?? planDe(raiz), hoje = agora.toISOString().slice(0, 10);
  const ler = (f) => { try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
  const texto = ler("roadmap.md");
  return { versao: 1, projeto: path.basename(raiz), ...(eq ? { equipe: eq.sigla } : {}), gerado_em: agora.toISOString(),
    roadmap: texto == null ? null : roadmapDaEquipe(texto, { itens: itensDoBacklog(ler("backlog.md")), sprints: trabalhoDe(raiz, hoje, plan), hoje, aPartirDe: aPartirDe(ler("acordos.json")), burnup: tipoDe(raiz, plan).burnup }) };
}

/* O Gantt das releases, pelo ReleaseGantt do sabia-app: a coluna fixa (o selo, os objetivos e o prazo), um mês por
   coluna com o "hoje", a barra na cor do estado (o filete de 4px), a linha do Fim até hoje, a faixa da previsão com
   o ◆ e a legenda. O clique na barra abre os itens da release. */
export const CSS_GANTT = `
[data-estado]{--estado:var(--muted);--estado-fundo:color-mix(in srgb,var(--estado) 30%,var(--card));--estado-contorno:0 0 0 transparent}
[data-estado="andamento"]{--estado:var(--brand)}
[data-estado="futura"]{--estado-fundo:color-mix(in srgb,var(--muted) 12%,var(--card));--estado-contorno:inset 0 0 0 1px color-mix(in srgb,var(--muted) 35%,transparent)}
[data-estado="passou"]{--estado:color-mix(in srgb,var(--atencao) 85%,var(--title))}
[data-modo="escuro"] [data-estado="passou"]{--estado:var(--atencao)}
[data-estado="antes"]{--estado:var(--bom,#2E8B57)}
[data-estado="prazo"]{--estado:#484dd2}
[data-modo="escuro"] [data-estado="prazo"]{--estado:#6572e4}
[data-estado="depois"]{--estado:var(--orange)}
.gantt-leg{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;margin:0 2px 12px;font-size:13px;color:var(--ink)}
.gantt-leg span{display:inline-flex;align-items:center;gap:6px}
.gantt-leg i,.gantt .g-amostra{display:inline-block;flex:none;width:22px;height:12px;border-radius:3px;background:var(--estado-fundo);box-shadow:inset 4px 0 0 var(--estado),var(--estado-contorno)}
.gantt-leg .g-prev-l{width:22px;height:8px;border-radius:4px;background:color-mix(in srgb,var(--title) 14%,transparent);box-shadow:none}
.flag{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:10px;font:600 11px/1 var(--body);white-space:nowrap;vertical-align:middle}
.flag.atrasada{background:color-mix(in srgb,var(--critico) 16%,var(--card));color:color-mix(in srgb,var(--critico) 75%,var(--title))}
.flag.risco{background:color-mix(in srgb,var(--atencao) 22%,var(--card));color:color-mix(in srgb,var(--atencao) 45%,var(--title))}
.gantt{overflow-x:auto;overflow-y:hidden;border-radius:var(--r);background:var(--card);box-shadow:var(--sombra)}
.gantt .g-gl{display:grid;width:max-content;border-top:1px solid var(--mesa)}
.gantt .g-gl.g-cab{border-top:0;box-shadow:0 1px 0 var(--mesa)}
.gantt .g-rot{position:sticky;left:0;z-index:3;min-width:0;padding:14px;background:var(--card);font-size:14px;line-height:20px;color:var(--title);box-shadow:1px 0 0 var(--mesa)}
.gantt .g-cab .g-rot{display:flex;align-items:flex-end;padding:10px 14px;font-size:13px;font-weight:600;color:var(--muted)}
.gantt .g-rot .g-sel{display:inline-flex;align-items:center;height:20px;padding:0 7px;margin-right:4px;border-radius:5px;background:var(--suave);font:600 12px/1 var(--body);color:var(--title);vertical-align:middle}
.gantt .g-rot small{display:block;margin-top:2px;font-size:12px;color:var(--muted)}
.gantt .g-meses{position:relative;display:grid}
.gantt .g-meses div{overflow:hidden;padding:10px 8px 2px;font:600 13px/16px var(--body);white-space:nowrap;color:var(--title);box-shadow:inset 1px 0 0 var(--mesa)}
.gantt .g-meses div span{display:block;margin-top:2px;font-size:11px;font-weight:400;color:var(--muted)}
.gantt .g-hoje-m{position:absolute;bottom:-8px;z-index:1;transform:translateX(-50%);padding:0 5px;border-radius:4px;background:var(--aba-ativa);font:600 10px/15px var(--body);color:#1a1a1a}
.gantt .g-pista{position:relative;min-height:52px}
.gantt .g-pista>i{position:absolute;top:0;bottom:0;width:1px;background:var(--mesa)}
.gantt .g-pista>i.g-hj{width:2px;background:var(--aba-ativa);opacity:.85}
.gantt .g-barra{position:absolute;top:12px;z-index:1;display:flex;align-items:center;height:28px;padding:0 4px 0 10px;overflow:hidden;border:0;border-radius:4px;background:var(--estado-fundo);box-shadow:inset 4px 0 0 var(--estado),var(--estado-contorno);font:500 13px/28px var(--body);white-space:nowrap;text-align:left;color:var(--title);cursor:pointer}
.gantt .g-barra:hover{filter:brightness(.95)}
.gantt .g-barra[aria-expanded="true"]{outline:2px solid var(--title);outline-offset:1px}
.gantt .g-barra span{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis}
.gantt .g-alem{position:absolute;top:25px;height:2px;background:var(--estado)}
.gantt .g-alem-f{position:absolute;top:21px;width:2px;height:10px;margin-left:-1px;background:var(--estado)}
.gantt .g-prev-f{position:absolute;top:42px;height:6px;border-radius:3px;background:color-mix(in srgb,var(--title) 14%,transparent)}
.gantt .g-losango{position:absolute;top:38px;z-index:2;transform:translateX(-50%);font-size:12px;line-height:14px;color:var(--title)}
.gantt .g-gl.g-it .g-rot{padding:6px 14px 6px 28px;font-size:13px}
.gantt .g-gl.g-it .g-pista{min-height:30px}
.gantt .g-gl.g-it .g-rot a{color:var(--title);font-weight:500}
.gantt .g-bi{position:absolute;top:8px;height:14px;border-radius:3px;background:var(--estado-fundo);box-shadow:inset 3px 0 0 var(--estado)}
.gantt .g-bi.g-prevista{background:none;box-shadow:none;border:1.5px dashed color-mix(in srgb,var(--muted) 70%,transparent)}
.gantt .g-gl.g-grupo .g-rot{padding:10px 14px;background:var(--raia);font:600 14px/20px var(--display)}
.gantt .g-gl.g-grupo .g-pista{min-height:0;background:var(--raia)}
.gantt .g-nota-g{color:var(--muted)}
.gantt .g-gl.g-grupo .g-rot small{display:inline;margin-left:6px;font:400 12px/20px var(--body);color:var(--muted)}
.gantt .g-gl.g-resumo .g-barra{top:16px;height:20px;line-height:20px;font-size:12px}
.gantt .g-gl.g-resumo .g-barra::before{content:"▾";margin-right:6px;font-size:10px}
.gantt .g-gl.g-resumo .g-barra[aria-expanded="false"]::before{content:"▸"}
.gantt .g-gl.g-resumo .g-barra[aria-expanded="true"]{outline:0}
.gantt .g-gl.g-sub .g-rot{padding-left:30px}
.gantt .g-gl.g-sub .g-rot .g-sel{background:color-mix(in srgb,var(--suave) 60%,var(--card))}
.gantt .g-gl.g-it.g-de-sub .g-rot{padding-left:46px}
.gantt .g-tag{display:inline-flex;align-items:center;height:18px;padding:0 6px;margin:2px 4px 0 0;border-radius:9px;background:var(--suave);font:500 11px/1 var(--body);color:var(--ink);vertical-align:middle}
.gantt .g-tags{display:block;margin-top:2px}
[data-sem-tags] .gantt .g-tags{display:none}
.gantt .g-vazio{position:sticky;left:0;margin:0;padding:16px 14px;color:var(--muted);font-size:14px}
`;

// O Gantt no navegador: html(grupos, { hoje, paraItem }) desenha; ligar(caixa) rola até hoje e abre e fecha os
// itens no clique da barra. `grupos`: [{ titulo, releases, sprints }] (um grupo só, sem título, no painel da equipe).
// A release com sub-releases (`subs`) tem a barra de resumo, e o clique nela abre e fecha as sub-releases.
function gantt() {
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"], PXD = 4, ROT = 300;
  const NOME = { andamento: "em andamento", futura: "ainda não começou", passou: "passou do Fim", prazo: "concluída no prazo", antes: "concluída antes", depois: "concluída depois do Fim" };
  const LEG = { andamento: "em andamento", futura: "não começou", passou: "passou do Fim", prazo: "concluída no prazo", antes: "concluída antes", depois: "concluída depois" };
  const esc = (x) => String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
  const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const meses = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 10); };
  const br = (d) => d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4);
  const flag = (p) => (p ? '<span class="flag ' + (p === "atrasada" ? "atrasada" : "risco") + '">' + esc(p) + "</span>" : "");
  const FEITO = ["concluida", "concluido"];
  function legenda() {
    return '<p class="gantt-leg">' + Object.keys(LEG).map((e) => '<span><i data-estado="' + e + '"></i>' + LEG[e] + "</span>").join("")
      + '<span><i class="g-prev-l"></i>◆ previsão P85 (a faixa: do P50 ao P95)</span>' + flag("atrasada") + '<span>' + flag("em risco") + "pela vazão</span></p>";
  }
  function html(grupos, { hoje, paraItem = (id) => "/item/" + encodeURIComponent(id), vazio = "Nenhuma release ainda." } = {}) {
    const todas = grupos.flatMap((g) => g.releases.flatMap((r) => [r, ...(r.subs || [])]));
    // o período: 6 meses para trás e 3 para a frente de hoje, e o que as releases e as previsões pedem além disso
    const datas = [meses(hoje, -6), meses(hoje, 3), ...todas.flatMap((r) => [r.inicio, r.fim, r.concluida_em, r.previsao && (r.previsao.ate || r.previsao.data)])].filter(Boolean).sort();
    const de = datas[0].slice(0, 8) + "01", ate = meses(datas.at(-1).slice(0, 8) + "01", 1);
    const lista = []; for (let m = de; m < ate; m = meses(m, 1)) lista.push(m);
    const larg = dias(de, ate) * PXD, x = (d) => Math.max(0, Math.min(larg, dias(de, d) * PXD)), col = ROT + "px " + larg + "px", xh = x(hoje);
    const linhas = lista.slice(1).map((m) => '<i style="left:' + x(m) + 'px"></i>').join("") + '<i class="g-hj" style="left:' + xh + 'px"></i>';
    const linha = (cls, rot, pista, extra) => '<div class="g-gl' + (cls ? " g-" + cls : "") + '" style="grid-template-columns:' + col + '"' + (extra || "") + '><div class="g-rot">' + rot + '</div><div class="g-pista">' + linhas + pista + "</div></div>";
    const cab = '<div class="g-gl g-cab" style="grid-template-columns:' + col + '"><div class="g-rot">Release</div><div class="g-meses" style="grid-template-columns:' + lista.map((m) => dias(m, meses(m, 1)) * PXD + "px").join(" ") + '">'
      + '<span class="g-hoje-m" style="left:' + xh + 'px">hoje</span>' + lista.map((m) => "<div>" + MESES[+m.slice(5, 7) - 1] + "<span>" + m.slice(0, 4) + "</span></div>").join("") + "</div></div>";
    const barra = (r, k, subs) => {
      if (!r.inicio || !r.fim) return "";
      const e = r.estado, esq = x(r.inicio), w = Math.max(8, x(r.fim) - esq), alem = r.concluida_em ? (r.concluida_em > r.fim ? r.concluida_em : null) : hoje > r.fim ? hoje : null;
      const p = r.previsao, tit = [r.release + " · " + (r.objetivos || []).join(" · ") + " — " + (NOME[e] || ""), "início " + br(r.inicio), "fim " + br(r.fim), r.concluida_em ? "concluída em " + br(r.concluida_em) : null,
        p ? "previsão " + (p.aproximada ? "≈ " : "") + br(p.data) + (p.de !== p.ate ? " (" + br(p.de) + " a " + (p.ate ? br(p.ate) : "sem fim, pela menor vazão") + ")" : "") : null, r.feitos + " de " + r.total + " itens", subs ? subs + (subs === 1 ? " sub-release" : " sub-releases") : null].filter(Boolean).join(" · ");
      return '<button type="button" class="g-barra" data-estado="' + esc(e) + (subs ? '" data-subs="' : '" data-abre="') + k + '" aria-expanded="' + !!subs + '" title="' + esc(tit) + '" style="left:' + esq + "px;width:" + w + 'px"><span>' + esc(r.release) + " · " + r.feitos + "/" + r.total + "</span></button>"
        + (alem ? '<span class="g-alem" data-estado="' + esc(e) + '" style="left:' + x(r.fim) + "px;width:" + (x(alem) - x(r.fim)) + 'px"></span><span class="g-alem-f" data-estado="' + esc(e) + '" style="left:' + x(alem) + 'px"></span>' : "")
        + (p ? '<span class="g-prev-f" style="left:' + x(p.de) + "px;width:" + Math.max(4, x(p.ate || p.data) - x(p.de)) + 'px"></span><span class="g-losango" style="left:' + x(p.data) + 'px" title="previsão ' + (p.aproximada ? "≈ " : "") + br(p.data) + '">◆</span>' : "");
    };
    // os itens da release: do início real ao fim real (ou hoje); o que não começou, pontilhado onde a vazão o prevê
    const item = (it, k, sub) => {
      const ini = it.iniciada_em, fim = it.concluida_em || (ini ? hoje : null), est = FEITO.includes(it.status) ? "antes" : ini ? "andamento" : "futura";
      const b = ini ? '<span class="g-bi" data-estado="' + est + '" style="left:' + x(ini) + "px;width:" + Math.max(6, x(fim) - x(ini)) + 'px" title="' + esc(br(ini) + " → " + (it.concluida_em ? br(it.concluida_em) : "hoje")) + '"></span>'
        : it.previsto ? '<span class="g-bi g-prevista" style="left:' + x(it.previsto.inicio) + "px;width:" + Math.max(6, x(it.previsto.fim) - x(it.previsto.inicio)) + 'px" title="previsto pela vazão até ' + esc(br(it.previsto.fim)) + '"></span>' : "";
      return linha("it" + (sub ? " g-de-sub" : ""), (it.fora || !paraItem ? esc(it.id) : '<a href="' + paraItem(it.id) + '">' + esc(it.id) + "</a>") + " " + esc(it.titulo || "") + "<small>" + esc([it.tipo, it.status].filter(Boolean).join(" · ")) + "</small>", b, ' data-de="' + k + '"' + (sub ? ' data-sub-de="' + sub + '"' : "") + " hidden");
    };
    const porInicio = (xs) => [...xs].sort((a, b) => String(a.inicio || "9").localeCompare(String(b.inicio || "9")));
    const tags = (r) => (r.tags && r.tags.length ? '<span class="g-tags">' + r.tags.map((t) => '<span class="g-tag">' + esc(t) + "</span>").join("") + "</span>" : "");
    const rotulo = (r) => '<span class="g-sel">' + esc(r.release) + "</span>" + esc((r.objetivos || []).join(" · ") || "sem objetivos") + " " + flag(r.prazo)
      + (r.sub_atrasada ? ' <span class="flag ' + (r.sub_atrasada === "atrasada" ? "atrasada" : "risco") + '" title="uma sub-release ' + esc(r.sub_atrasada) + '">sub-release ' + esc(r.sub_atrasada) + "</span>" : "") + tags(r);
    let n = 0;
    const corpo = grupos.map((g) => {
      const chave = () => (g.chave ? g.chave + "-" + n++ : String(n++));
      const rs = porInicio(g.releases).map((r) => { const k = chave(), subs = r.subs || [];
        if (!subs.length) return linha("rel", rotulo(r), barra(r, k), ' data-release="' + esc(r.release) + '"') + r.itens.map((it) => item(it, k)).join("");
        return linha("rel g-resumo", rotulo(r), barra(r, k, subs.length), ' data-release="' + esc(r.release) + '"')
          + porInicio(subs).map((s) => { const j = chave();
            return linha("rel g-sub", rotulo(s), barra(s, j), ' data-release="' + esc(s.release) + '" data-dentro-de="' + esc(r.release) + '" data-sub-de="' + k + '"') + s.itens.map((it) => item(it, j, k)).join(""); }).join(""); }).join("");
      return (g.titulo ? linha("grupo", g.titulo, "") : "") + (rs || (g.titulo ? (g.nota ? linha("it", '<span class="g-nota-g">' + esc(g.nota) + "</span>", "") : "") : '<p class="g-vazio">' + esc(vazio) + "</p>"));
    }).join("");
    return legenda() + '<div class="gantt" role="region" aria-label="Gantt das releases" tabindex="0" data-hoje="' + (xh - 0) + '">' + cab + corpo + "</div>";
  }
  function ligar(caixa) {
    const g = caixa.querySelector(".gantt");
    if (!g) return;
    // abre no dia de hoje, a dois terços da largura à vista
    g.scrollLeft = Math.max(0, +g.dataset.hoje - (g.clientWidth - ROT) * 2 / 3);
    g.addEventListener("click", (e) => {
      const b = e.target.closest(".g-barra");
      if (!b) return;
      const aberto = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(aberto));
      if (b.dataset.subs == null) { for (const l of g.querySelectorAll('[data-de="' + b.dataset.abre + '"]')) l.hidden = !aberto; return; }
      // a release com sub-releases: mostra ou esconde as linhas delas; ao fechar, fecha também os itens abertos
      for (const l of g.querySelectorAll('.g-sub[data-sub-de="' + b.dataset.subs + '"]')) { l.hidden = !aberto; if (!aberto) { const s = l.querySelector(".g-barra"); if (s) s.setAttribute("aria-expanded", "false"); } }
      if (!aberto) for (const l of g.querySelectorAll('.g-it[data-sub-de="' + b.dataset.subs + '"]')) l.hidden = true;
    });
  }
  return { html, ligar, legenda };
}

/** O <script> do Gantt: `window.sabiaGantt` = { html, ligar, legenda }. */
export const scriptDoGantt = () => `window.sabiaGantt = (${gantt})();`;
