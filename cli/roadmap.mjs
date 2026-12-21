// O roadmap da equipe: o `roadmap.md` lido (o formato de agora, uma seção por release, e o antigo, a tabela
// `Release | Objetivo | Épicos | Previsão`, com aviso) e o que se calcula dele com o backlog e as sprints: o avanço de
// cada release, o estado da barra, o prazo (atrasada, em risco) e a previsão pela vazão. Nada disso se grava: o
// arquivo só guarda o que a pessoa decide (objetivos, datas, itens, a conclusão).
import path from "node:path";
import { ID_ITEM, equipeDoCli, planDe } from "./equipes.mjs";
import { celulas, lerTexto, semValor, sprintsDe, statusColuna, tabela } from "./status.mjs";
import { historicoDe } from "./metricas.mjs";
import { normalizarTags } from "./tags.mjs";

const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "") && !Number.isNaN(Date.parse(x));
const ehId = (x) => ID_ITEM.test(x ?? "");
const DIA = 864e5, maisDias = (d, n) => new Date(Date.parse(d) + n * DIA).toISOString().slice(0, 10);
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

/** `atrasada`: passou do Fim sem concluir; `em risco`: a previsão (a da vazão média) depois do Fim. A concluída, nenhum. */
export function prazoDaRelease(r, hoje) {
  if (r.concluida_em || !r.fim) return null;
  if (r.fim < hoje) return "atrasada";
  return r.previsao?.data && r.previsao.data > r.fim ? "em risco" : null;
}

/** O texto do `roadmap.md` em releases, sem o que o backlog sabe: → { formato, releases: [{ release, objetivos,
 *  inicio, fim, concluida_em, itens: [id], previsao_escrita }], avisos }. O formato de agora: `## <release>`, a
 *  tabela `Campo | Valor` (Objetivos, Início, Fim, Concluída em) e a lista `### Itens`. O antigo continua lido. */
export function lerRoadmap(texto) {
  const t = String(texto ?? ""), avisos = [];
  const antiga = tabela(t, "Release");
  if (antiga.length || !/^## /m.test(t)) {
    const releases = antiga.filter((l) => !semValor(l.Release)).map((l) => {
      const partes = (l["Épicos"] ?? "").split(" · ").map((x) => x.trim()).filter(Boolean);
      return { release: l.Release, objetivos: valor(l.Objetivo) ? [l.Objetivo.trim()] : [], inicio: null, fim: null, concluida_em: null, itens: partes.filter(ehId), outros: partes.filter((x) => !ehId(x)), previsao_escrita: valor(l["Previsão"]) };
    });
    if (releases.length) avisos.push("o roadmap.md está no formato antigo (Release | Objetivo | Épicos | Previsão): a sa-planejamento.inicial converte, com o Início e o Fim de cada release");
    return { formato: releases.length ? "antigo" : "vazio", releases, avisos };
  }
  const releases = [];
  let r = null, naLista = false;
  for (const l of t.split("\n")) {
    const h2 = l.match(/^## (.+?)\s*$/), h3 = l.match(/^### (.+?)\s*$/);
    if (h2) { r = { release: h2[1], objetivos: [], inicio: null, fim: null, concluida_em: null, itens: [], outros: [], previsao_escrita: null }; releases.push(r); naLista = false; continue; }
    if (!r) continue;
    if (h3) { naLista = /^itens$/i.test(h3[1]); continue; }
    if (naLista) { const m = l.match(/^\s*[-*]\s+(.+?)\s*$/); if (m) { const id = m[1].split(/\s/)[0].replace(/[`*]/g, ""); if (ehId(id)) r.itens.push(id); else r.outros.push(m[1]); } continue; }
    if (!l.trim().startsWith("|")) continue;
    const [campo, v] = celulas(l);
    const c = String(campo ?? "").toLowerCase();
    if (c === "objetivos" || c === "objetivo") r.objetivos = String(v ?? "").split(" · ").map((x) => x.trim()).filter((x) => x && !semValor(x));
    else if (c === "início" || c === "inicio") r.inicio = ehData(v) ? v : null;
    else if (c === "fim") r.fim = ehData(v) ? v : null;
    else if (c === "concluída em" || c === "concluida em") r.concluida_em = ehData(v) ? v : null;
  }
  for (const x of releases) {
    const falta = [!x.objetivos.length && "Objetivos", !x.inicio && "Início", !x.fim && "Fim"].filter(Boolean);
    if (falta.length) avisos.push(`${x.release} sem ${falta.join(", ")}`);
    else if (x.inicio > x.fim) avisos.push(`${x.release}: o Início (${x.inicio}) depois do Fim (${x.fim})`);
  }
  return { formato: "novo", releases, avisos };
}

/** A vazão das três últimas sprints fechadas (a planejável, a da aba Métricas): → { sprints, min, max, media, passo,
 *  dura } ou nulo sem sprint fechada. `passo` é o intervalo entre os inícios das sprints e `dura`, a duração (dias). */
export function vazaoDasSprints(sprints) {
  const h = historicoDe(sprints, []), fechadas = h.sprints.filter((s) => !s.aberta).slice(0, 3);
  if (!fechadas.length) return null;
  const v = fechadas.map((s) => s.vazao.planejavel), s0 = sprints[0];
  const dura = Math.round((Date.parse(s0.fim) - Date.parse(s0.inicio)) / DIA);
  return { sprints: fechadas.map((s) => s.chave), min: Math.min(...v), max: Math.max(...v), media: Math.round(10 * v.reduce((a, b) => a + b, 0) / v.length) / 10,
    passo: Math.max(1, Math.ceil((dura + 1) / 7)) * 7, dura };
}

/** O fim da sprint em que `n` unidades terminam a `porSprint` por sprint, contando da aberta (a que ainda tem dias),
 *  e as seguintes, com o passo do calendário da equipe. */
function fimEm(n, porSprint, base, hoje) {
  if (!(porSprint > 0)) return null;
  const k = Math.max(1, Math.ceil(n / porSprint));
  // a primeira sprint: a aberta; sem ela, a que começaria hoje
  let fim = base.aberta ? base.fim : maisDias(hoje, base.dura);
  for (let i = 1; i < k; i++) fim = maisDias(fim, base.passo);
  return fim;
}

/** O roadmap com o backlog e as sprints: cada release com os itens (título, tipo, status, tags e, do épico, as fatias),
 *  o avanço, o estado, o prazo e a previsão; os itens abertos sem release; e os avisos. `itens` são os cards (id,
 *  titulo, tipo, status, pai, tags, responsavel, iniciada_em, concluida_em). Um item numa release só: a segunda vez
 *  é recusada com aviso. A fatia que está numa release sai da conta do épico dela (a antecipada). */
export function roadmapDaEquipe(texto, { itens = [], sprints = [], hoje = new Date().toISOString().slice(0, 10) } = {}) {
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
  const vazao = vazaoDasSprints(sprints), aberta = sprints.find((s) => s.aberta);
  const cal = vazao && { aberta: Boolean(aberta), fim: aberta?.fim, passo: vazao.passo, dura: vazao.dura };
  if (!vazao && lido.releases.length) avisos.push("sem sprint fechada, sem vazão: a previsão sai depois da primeira sprint");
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
    const validos = its.filter((x) => !x.fora && !CANCELADO.has(x.status)), feitos = validos.filter((x) => CONCLUIDO.has(x.status)).length;
    const restam = its.reduce((s, x) => s + x.unidades, 0);
    let previsao = null;
    if (!r.concluida_em && vazao) {
      acumulado += restam; aproximada ||= its.some((x) => x.estimado);
      previsao = { data: fimEm(acumulado, vazao.media, cal, hoje), de: fimEm(acumulado, vazao.max, cal, hoje), ate: fimEm(acumulado, vazao.min, cal, hoje), unidades: restam, aproximada };
    }
    const x = { release: r.release, objetivos: r.objetivos, inicio: r.inicio, fim: r.fim, concluida_em: r.concluida_em, previsao_escrita: r.previsao_escrita, outros: r.outros,
      itens: its, total: validos.length, feitos, previsao };
    if (!r.concluida_em && validos.length && feitos === validos.length) avisos.push(`${r.release}: todos os itens terminaram; quem tem produto conclui pela sa-planejamento.inicial`);
    return { ...x, estado: estadoDaRelease(x, hoje), prazo: prazoDaRelease(x, hoje) };
  });
  // a release em curso: a primeira não concluída; a seguinte, a seguir
  const atual = releases.findIndex((r) => !r.concluida_em && !(r.total && r.feitos === r.total && lido.formato === "antigo"));
  releases.forEach((r, k) => { r.marca = r.concluida_em ? "concluída" : k === atual ? "em curso" : k === atual + 1 ? "a seguir" : null; });
  const sem_release = itens.filter((c) => !TERMINAL.has(c.status) && !visto.has(c.id.toLowerCase()) && !(c.pai && visto.has(c.pai.toLowerCase())))
    .map((c) => ({ id: c.id, titulo: c.titulo ?? null, tipo: c.tipo ?? null, status: c.status ?? null, tags: c.tags ?? [], pai: c.pai ?? null }));
  return { formato: lido.formato, releases, sem_release, vazao, avisos, hoje };
}

/** A release de cada item (o id em minúsculas → a release): a do próprio item ou, da fatia, a do épico pai. */
export function releaseDosItens(roadmap, itens = []) {
  const de = new Map();
  for (const r of roadmap?.releases ?? []) for (const x of r.itens) de.set(x.id.toLowerCase(), r.release);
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
    roadmap: texto == null ? null : roadmapDaEquipe(texto, { itens: itensDoBacklog(ler("backlog.md")), sprints: sprintsDe(raiz, hoje, plan), hoje }) };
}
