// As precedências dos itens (a coluna `depende de` do backlog.md) e o cronograma do projeto de escopo fechado: quem espera
// quem, o caminho crítico com a folga de cada item, e a distribuição do que falta nas sprints ou semanas. O
// `cronograma.md` guarda o plano (o período de cada item) e a linha de base, que não muda ao replanejar. O cálculo é puro;
// só o `cronogramaDoProjeto`, do comando `sabia cronograma`, lê e grava arquivo.
import fs from "node:fs";
import path from "node:path";
import { equipeDoCli, mesmoId, planDe } from "../projeto/equipes.mjs";
import { historicoDe, previsaoDe } from "./metricas.mjs";
import { tipoDe } from "../projeto/modo.mjs";
import { semValor, tabela } from "../projeto/tabela.mjs";
import { CONCLUIDO, lerDepende, TERMINAL } from "../projeto/backlog.mjs";
import { lerSecao, lerTexto, minusculas } from "../projeto/texto.mjs";
import { trabalhoDe } from "../projeto/ciclo.mjs";
import { dataBr, ehData, somarDias } from "../projeto/datas.mjs";
import { periodosDoProjeto } from "./periodos.mjs";
import { caminhoCritico, itensDaRede, redeDe, setasDe } from "./rede.mjs";
import { lerRoadmap, releasesDosItens } from "../projeto/releases.mjs";
import { umaCasa } from "./numeros.mjs";

const util = (d) => ![0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay());
/** Os dias úteis de cada tamanho até haver histórico (o `dias_por_tamanho` do acordos.json troca). */
const DIAS = { P: 1, M: 2, G: 3 };
const TETO = 260; // períodos à frente


/** `n` dias úteis de trabalho a partir de `hoje`: a data em que terminam (com 0, a própria data). */
export function fimEmDias(hoje, n) { let d = hoje; for (let k = 0; k < n;) { if (util(d)) k++; if (k < n) d = somarDias(d, 1); } return d; }
/** Os dias úteis de `a` a `b`, os dois incluídos. */
const uteisEntre = (a, b) => { let n = 0; for (let d = a; d <= b; d = somarDias(d, 1)) if (util(d)) n++; return n; };

/** A duração de cada tamanho, em dias úteis: a medida (a mediana dos concluídos, com 3 ou mais e histórico bastante), a do
 *  acordos.json ou a padrão. O item sem tamanho vale M. */
export function duracoesDe({ acordos = null, medidas = null, pouco = true } = {}) {
  const out = { ...DIAS };
  for (const t of Object.keys(DIAS)) { const v = acordos?.dias_por_tamanho?.[t]; if (Number.isFinite(v) && v > 0) out[t] = v; }
  if (!pouco) for (const t of Object.keys(DIAS)) if (medidas?.[t]?.itens >= 3) out[t] = Math.max(1, Math.round(medidas[t].mediana * 5 / 7));
  return out;
}

/** O plano do que falta: os itens abertos nas sprints ou semanas, sem passar da vazão. O que está em curso fica no período
 *  atual; o resto, na ordem das releases e, em cada uma, primeiro o que segura a maior sequência de trabalho e depois a
 *  ordem do backlog. O item que uma release anterior espera vem com ela. `itens`: a rede com `release`; `ciclos`, o
 *  trabalho; `releases`, os nomes na ordem; `prev`, a previsão. → { unidade, vazao, medida, dias, erros, avisos, periodos: [{ nome, inicio,
 *  fim, itens }], onde: Map(id → período), critico, fim, manda } ; com erro, só `erros` e `avisos`. `manda`: a
 *  `precedência` (mais gente não ajuda) ou a `capacidade` (mais vazão ajuda). */
export function planejar({ itens, ciclos, hoje, releases = [], prev = null, acordos = null, medidas = null, vazao: fixa = null }) {
  const rede = redeDe(itens), avisos = [...rede.avisos], pouco = prev?.pouco ?? true, dias = duracoesDe({ acordos, medidas, pouco }), dura = (x) => dias[x.tamanho] ?? dias.M;
  const conta = itens.filter((x) => rede.deps.has(x.id)), abertos = conta.filter((x) => !TERMINAL.has(x.status)), sem = abertos.filter((x) => !dias[x.tamanho]).map((x) => x.id);
  if (sem.length) avisos.push(`sem tamanho, ${sem.length === 1 ? "conta" : "contam"} como M: ${sem.slice(0, 8).join(", ")}${sem.length > 8 ? ` e mais ${sem.length - 8}` : ""}`);
  const porDividir = itens.filter((x) => x.tipo === "épico" && !TERMINAL.has(x.status) && !conta.some((c) => c.pai && mesmoId(c.pai, x.id))).map((x) => x.id);
  if (porDividir.length) avisos.push(`épico ainda sem fatias, fora do cronograma: ${porDividir.join(", ")}`);
  const medida = !pouco && prev.amostras.length ? umaCasa(prev.amostras.reduce((a, b) => a + b, 0) / prev.amostras.length) : null, inicial = Number.isFinite(acordos?.vazao_inicial) && acordos.vazao_inicial > 0 ? acordos.vazao_inicial : null, vazao = fixa || medida || inicial;
  const erros = rede.erros.map((e) => e.texto);
  if (abertos.length && !vazao) erros.push("sem vazão medida: grave a `vazao_inicial` (itens por sprint ou semana) no acordos.json");
  const kanban = ciclos.some((c) => c.kanban), base = { unidade: kanban ? "semana" : "sprint", vazao, medida: medida != null, dias, erros, avisos };
  if (erros.length) return base;
  const critico = caminhoCritico(itens, rede, dura), todos = periodosDoProjeto(ciclos, conta, hoje, somarDias(hoje, 7 * TETO)), a = Math.max(0, todos.findIndex((p) => hoje <= p.fim)), ult = ciclos.filter((c) => ehData(c.fim)).sort((x, y) => x.inicio.localeCompare(y.inicio)).at(-1), extensao = ult ? (Date.parse(ult.fim) - Date.parse(ult.inicio)) / 864e5 : 13;
  // o período do burn-up vai até a véspera do seguinte; aqui, a sprint acaba no dia dela
  const per = todos.slice(a).map((p) => ({ ...p, fim: kanban ? p.fim : [p.fim, somarDias(p.inicio, extensao)].sort()[0] }));
  const linhas = kanban ? [] : ciclos.filter((c) => c.inicio === per[0].inicio).flatMap((c) => c.itens), daSprint = new Set(linhas.filter((l) => !ehData(l.concluida_em) && l.Trabalho === "desenvolvimento").map((l) => minusculas(l.Item)));
  const emCurso = (x) => x.status === "em-andamento" || daSprint.has(minusculas(x.id)), jaFechou = conta.some((x) => ehData(x.concluida_em) && x.concluida_em >= per[0].inicio);
  // o peso é o trabalho que vem atrás; a ordem da release é a da primeira que precisa do item
  const ordem = new Map(releases.map((r, k) => [r, k])), peso = new Map(), ordR = new Map();
  const P = (id) => { if (!peso.has(id)) peso.set(id, critico.itens.get(id).dias + Math.max(0, ...critico.depois.get(id).map(P))); return peso.get(id); };
  const R = (x) => { if (!ordR.has(x.id)) ordR.set(x.id, Math.min(ordem.get(x.release) ?? 999, ...critico.depois.get(x.id).map((s) => R(abertos.find((y) => y.id === s))))); return ordR.get(x.id); };
  const pos = new Map(abertos.map((x, k) => [x.id, k])), atuais = abertos.filter(emCurso);
  // o tempo em dias úteis contados de hoje: o fim de cada período
  const ate = []; let soma = 0, d0 = hoje;
  for (const p of per) { soma += uteisEntre(d0, p.fim); ate.push(soma); if (p.fim >= d0) d0 = somarDias(p.fim, 1); }
  const distribuir = (ritmo) => {
    const em = per.map(() => []), termina = new Map();
    let resto = abertos.filter((x) => !atuais.includes(x)), feitos = 0;
    for (const x of atuais) { em[0].push(x.id); termina.set(x.id, Math.min(ate[0], critico.itens.get(x.id).dias)); }
    // sem nada em curso nem entregue no período atual, ele ainda recebe a vazão inteira
    for (let k = atuais.length || jaFechou ? 1 : 0, j = 1; resto.length && k < per.length; k++, j++) {
      const teto = ritmo === Infinity ? Infinity : Math.floor(ritmo * j + 1e-9), comeca = k ? ate[k - 1] : 0;
      while (feitos < teto) {
        const prontos = resto.filter((x) => rede.deps.get(x.id).every((d) => !critico.itens.has(d) || termina.has(d))).map((x) => {
          const livre = Math.max(0, ...rede.deps.get(x.id).map((d) => termina.get(d) ?? 0)), n = critico.itens.get(x.id).dias, f = Math.max(livre, comeca) + n;
          // na semana do kanban o item pode ter começado antes; na sprint, só o que é maior que ela
          return [x, f <= ate[k] ? f : (kanban || n > ate[k] - comeca) && livre + n <= ate[k] ? ate[k] : null];
        }).filter(([, f]) => f != null).sort(([x], [y]) => R(x) - R(y) || P(y.id) - P(x.id) || pos.get(x.id) - pos.get(y.id));
        if (!prontos.length) break;
        const [x, f] = prontos[0];
        em[k].push(x.id); termina.set(x.id, f); resto = resto.filter((y) => y !== x); feitos++;
      }
      // a vaga que a precedência deixou sem uso não passa para o período seguinte
      if (teto !== Infinity) feitos = teto;
    }
    return { em, resto, ultimo: em.findLastIndex((x) => x.length) };
  };
  const D = distribuir(vazao);
  if (D.resto.length) return { ...base, erros: [`não coube em ${per.length} períodos: ${D.resto.slice(0, 5).map((x) => x.id).join(", ")}`] };
  const periodos = per.slice(0, D.ultimo + 1).map((p, k) => ({ ...p, itens: D.em[k] }));
  return { ...base, periodos, onde: new Map(periodos.flatMap((p) => p.itens.map((id) => [id, p]))), critico: { dias: critico.total, caminho: critico.caminho, fim: critico.caminho.length ? fimEmDias(hoje, critico.total) : null, itens: critico.itens }, fim: periodos.length ? ultimoUtil(periodos.at(-1).fim) : null,
    // com vazão sem limite, o fim seria outro? Se não, quem manda é a precedência
    manda: !abertos.length ? null : critico.caminho.length && distribuir(Infinity).ultimo === D.ultimo ? "precedência" : "capacidade" };
}

/** O último dia útil até `dia`: o período acaba no domingo, mas a entrega sai até a sexta. */
export const ultimoUtil = (dia) => { const s = new Date(`${dia}T00:00:00Z`).getUTCDay(); return s === 6 ? somarDias(dia, -1) : s === 0 ? somarDias(dia, -2) : dia; };

/** O plano que não cabe no prazo: o que resolveria. → { vazao: a menor que cabe (nulo: nem com mais vazão, a sequência não
 *  deixa), data: o fim do plano, itens: os que ficam depois do prazo, que sairiam do escopo, inteiro: sem vazão que caiba, o fim do
 *  período em que a sequência acaba, quando ela sozinha caberia (o prazo cai no meio dele) }. `com` planeja com outra vazão. */
function saidasDe(plano, prazo, com) {
  const cabe = (v) => { const p = com(v); return !p.erros.length && p.fim <= prazo; };
  // de meio em meio item, até a vazão que põe tudo no primeiro período
  let a = Math.floor(plano.vazao * 2), b = Math.max(a + 1, 2 * plano.periodos.reduce((n, p) => n + p.itens.length, 0));
  const teto = cabe(b / 2);
  while (teto && b - a > 1) { const m = Math.floor((a + b) / 2); if (cabe(m / 2)) b = m; else a = m; }
  const curto = teto || !(plano.critico.fim == null || plano.critico.fim <= prazo) ? null : com(b / 2);
  return { vazao: teto ? b / 2 : null, inteiro: curto?.fim ?? null, data: plano.fim, itens: plano.periodos.filter((p) => ultimoUtil(p.fim) > prazo).flatMap((p) => p.itens) };
}

/** O que abre no período que contém `dia` (ou no primeiro depois dele): { periodo, atrasados, previstos }, cada item com
 *  { id, titulo, tamanho, status, espera }. Atrasado é o que devia ter terminado antes e ainda não começou. */
function aAbrir(lido, itens, rede, dia) {
  const p = lido?.periodos.find((x) => x.fim >= dia);
  if (!lido) return null;
  const vale = itens.filter((x) => rede.deps.has(x.id) && !TERMINAL.has(x.status) && x.status !== "em-andamento"), de = (x) => ({ id: x.id, titulo: x.titulo, tamanho: x.tamanho, status: x.status, espera: rede.espera.get(x.id) ?? [] });
  const por = (f) => lido.periodos.filter(f).flatMap((q) => q.itens).map((id) => vale.find((x) => minusculas(x.id) === minusculas(id))).filter(Boolean).map(de);
  return { periodo: p ? { nome: p.nome, inicio: p.inicio, fim: p.fim } : null, atrasados: por((q) => q.fim < (p?.inicio ?? dia)), previstos: por((q) => q === p) };
}

/** O `cronograma.md` lido: { periodos: [{ nome, inicio, fim, itens }], onde: Map(id minúsculo → período), base: { em,
 *  itens, fim, serie: [{ nome, fim, ate }] } ou nulo }. */
export function lerCronograma(texto) {
  if (texto == null) return null;
  const antes = texto.split(/^## /m)[0], periodos = tabela(antes, "Período").filter((l) => ehData(l["Início"]) && ehData(l.Fim)).map((l) => ({ nome: l["Período"], inicio: l["Início"], fim: l.Fim, itens: lerDepende(l.Itens) }));
  const m = /^\*\*Linha de base:\*\*\s*(\d{4}-\d{2}-\d{2})\s*·\s*(\d+) (?:item|itens)\s*·\s*fim (\d{4}-\d{2}-\d{2})/m.exec(antes);
  const serie = tabela(lerSecao(texto, "Linha de base").join("\n"), "Período").filter((l) => ehData(l.Fim) && /^\d+$/.test(l["Itens previstos até aqui"] ?? "")).map((l) => ({ nome: l["Período"], fim: l.Fim, ate: Number(l["Itens previstos até aqui"]) }));
  return { periodos, onde: new Map(periodos.flatMap((p) => p.itens.map((id) => [minusculas(id), p]))), base: m && serie.length ? { em: m[1], itens: Number(m[2]), fim: m[3], serie } : null };
}

/** A linha de base de um plano: quantos itens previstos até o fim de cada período. `feitos`, os já concluídos. */
export function baseDe(plano, { hoje, feitos = 0 }) {
  let n = feitos;
  const serie = plano.periodos.map((p) => ({ nome: p.longo, fim: p.fim, ate: (n += p.itens.length) }));
  return { em: hoje, itens: n, fim: plano.fim, serie };
}

/** A carga de revisão de cada período: a soma do peso das fatias planejadas nele (`pesoDe(id)`: 2 na verificação reforçada, 1
 *  na padrão), contra a capacidade (o `revisoes_semana` dos desenvolvedores ativos, vezes as `semanas` do período). Só avisa: o
 *  cronograma e a previsão seguem pela vazão. → [{ periodo, carga, capacidade, acima }], ou nulo sem ninguém com o campo. */
export function cargaDeRevisao({ periodos, pesoDe = () => 1, membros = [], semanas = 1 }) {
  const quem = membros.filter((m) => m?.ativo !== false && m?.desenvolvedor && Number.isInteger(m.revisoes_semana));
  if (!quem.length) return null;
  const capacidade = quem.reduce((t, m) => t + m.revisoes_semana, 0) * semanas;
  return periodos.map((p) => { const carga = p.itens.reduce((t, id) => t + pesoDe(id), 0); return { periodo: p.longo ?? p.nome, carga, capacidade, acima: carga > capacidade }; });
}

const linha = (...c) => `| ${c.join(" | ")} |`;
/** O texto do `cronograma.md`. */
export function escreverCronograma(periodos, base) {
  return ["# Cronograma", "", `**Linha de base:** ${base.em} · ${base.itens} ${base.itens === 1 ? "item" : "itens"} · fim ${base.fim}`, "", linha("Período", "Início", "Fim", "Itens"), "|---|---|---|---|",
    ...periodos.map((p) => linha(p.longo ?? p.nome, p.inicio, p.fim, p.itens.join(", ") || "—")), "", "## Linha de base", "", linha("Período", "Fim", "Itens previstos até aqui"), "|---|---|---|", ...base.serie.map((s) => linha(s.nome, s.fim, s.ate)), ""].join("\n");
}

/** O que muda do cronograma gravado para o plano novo: [{ id, de, para }], com o nome do período (nulo: não estava). */
export const mudancasDe = (lido, plano) => plano.periodos.flatMap((p) => p.itens.map((id) => ({ id, de: lido?.onde.get(minusculas(id)) ?? null, para: p }))).filter((x) => x.de?.inicio !== x.para.inicio).map((x) => ({ id: x.id, de: x.de?.nome ?? null, para: x.para.longo }));

/** O planejado do burn-up, em pontos [data, %]: a linha de base do cronograma ou, sem ela, a reta do início ao prazo (sem
 *  prazo, nulo). */
export function planoDoBurnup(inicio, { base = null, prazo = null } = {}) {
  if (base?.itens) return [[inicio, 0], ...base.serie.filter((s) => s.fim > inicio).map((s) => [s.fim, Math.min(100, umaCasa(100 * s.ate / base.itens))])];
  return prazo && prazo > inicio ? [[inicio, 0], [prazo, 100]] : null;
}
/** O planejado, em %, no dia `d`. */
export function planejadoNoDia(plano, d) {
  if (!plano) return null;
  const k = plano.findIndex(([x]) => x >= d);
  if (k <= 0) return k < 0 ? plano.at(-1)[1] : plano[0][1];
  const [a, u] = plano[k - 1], [b, v] = plano[k];
  return umaCasa(u + (v - u) * (Date.parse(d) - Date.parse(a)) / (Date.parse(b) - Date.parse(a)));
}

/** O dia em que o caminho crítico do que falta termina, sozinho: a previsão nunca fica antes dele. `linhas`, as do
 *  backlog.md. Nulo sem precedência entre itens abertos ou com ciclo. */
export function fimDoCritico(linhas, ciclos, hoje, { acordos = null, pouco = true, medidas = null } = {}) {
  const itens = itensDaRede(linhas), dias = duracoesDe({ acordos, pouco, medidas }), c = caminhoCritico(itens, redeDe(itens), (x) => dias[x.tamanho] ?? dias.M);
  return c?.caminho.length ? fimEmDias(hoje, c.total) : null;
}

/** O que envelheceu no cronograma gravado: [texto]. O item aberto sem período, o que ficou antes de quem ele espera e o
 *  que passou do período sem terminar. */
export function conferirCronograma(lido, itens, rede, hoje) {
  if (!lido) return [];
  const abertos = itens.filter((x) => rede.deps.has(x.id) && !TERMINAL.has(x.status)), p = (id) => lido.onde.get(minusculas(id)), lista = (xs) => `${xs.slice(0, 5).join(", ")}${xs.length > 5 ? ` e mais ${xs.length - 5}` : ""}`;
  const fora = abertos.filter((x) => !p(x.id)).map((x) => x.id), tarde = abertos.filter((x) => p(x.id)?.fim < hoje).map((x) => x.id), abre = new Set(abertos.map((x) => x.id));
  const antes = abertos.filter((x) => p(x.id) && rede.deps.get(x.id).some((d) => abre.has(d) && p(d) && p(d).inicio > p(x.id).inicio)).map((x) => x.id);
  return [fora.length && `sem período no cronograma: ${lista(fora)}`, tarde.length && `${tarde.length === 1 ? "passou" : "passaram"} do período planejado: ${lista(tarde)}`, antes.length && `${antes.length === 1 ? "planejado" : "planejados"} antes de quem ${antes.length === 1 ? "espera" : "esperam"}: ${lista(antes)}`].filter(Boolean);
}

/** O `sabia cronograma`: valida as precedências, monta o plano do que falta e compara com o gravado. Só grava com `gravar`;
 *  a linha de base que existe fica, a não ser com `novaBase`. → { escopo, erros, avisos, plano, lido, mudancas, novos,
 *  arquivo, gravou }. */
export function cronogramaDoProjeto({ projeto = ".", equipe = null, agora = new Date(), validar = false, gravar = false, novaBase = false, inicio = null, abrir = false, efeito = null, release = null, textos = {} } = {}) {
  const raiz = path.resolve(projeto), eq = equipeDoCli(raiz, { equipe }), plan = eq?.planejamento ?? planDe(raiz), hoje = agora.toISOString().slice(0, 10), arquivo = `${plan}/cronograma.md`;
  // `textos`: o conteúdo que ainda não foi gravado (o `sabia projeto` planeja antes de escrever)
  const ler = (f) => { if (textos[f] != null) return textos[f]; try { return lerTexto(path.join(raiz, plan, f)); } catch { return null; } };
  const texto = ler("backlog.md");
  if (texto == null) throw new Error(`${plan}/backlog.md não existe`);
  const linhas = tabela(texto, "id"), road = lerRoadmap(ler("roadmap.md")), comSubs = new Set(road.releases.map((r) => r.dentro_de).filter(Boolean)), { de } = releasesDosItens(road, linhas.map((l) => ({ id: l.id, pai: l.pai || null, release: semValor(l.release) ? null : l.release })));
  const itens = itensDaRede(linhas).map((x) => ({ ...x, release: de.get(minusculas(x.id)) ?? null })), rede = redeDe(itens), escopo = tipoDe(raiz, plan).escopo, prazo = tipoDe(raiz, plan).prazo, lido = lerCronograma(ler("cronograma.md")), cabeca = { equipe: eq?.sigla ?? null, escopo, prazo, arquivo, lido, gravou: false };
  if (validar) return { ...cabeca, erros: rede.erros.map((e) => e.texto), avisos: [...rede.avisos, ...setasDe(itens, rede, road.releases).avisos, ...conferirCronograma(lido, itens, rede, hoje)], plano: null, mudancas: [], precedencias: itens.reduce((n, x) => n + x.depende.length, 0) };
  if (escopo !== "fechado") throw new Error("o cronograma é do projeto de escopo fechado: no aberto, use --validar para conferir as precedências");
  if (abrir && !lido) throw new Error(`${arquivo} não existe ainda: use --propor`);
  if (abrir) return { ...cabeca, erros: [], avisos: rede.avisos, plano: null, mudancas: [], abrir: aAbrir(lido, itens, rede, inicio ?? hoje) };
  let acordos = null; try { acordos = JSON.parse(ler("acordos.json")); } catch { /* sem acordos, valem os padrões */ }
  // o plano gravado que ainda não começou guarda a data dele: sem --inicio, vale ela, e não hoje
  const comecou = itens.some((x) => x.status === "em-andamento" || CONCLUIDO.has(x.status)), marcado = lido?.periodos[0]?.inicio;
  inicio ??= !comecou && marcado > hoje ? marcado : null;
  const existem = trabalhoDe(raiz, hoje, plan), comeca = inicio && inicio > hoje ? inicio : hoje;
  // a equipe do scrum que ainda não abriu sprint: a primeira começa no `inicio` (ou hoje), com o timebox do acordo
  const ciclos = existem.length ? existem : [{ chave: `${(inicio ?? hoje).slice(0, 4)}/Sprint 01`, inicio: inicio ?? hoje, fim: somarDias(inicio ?? hoje, 7 * (acordos?.timebox_semanas || 2) - 1), itens: [] }];
  const prev = previsaoDe(ciclos, linhas, hoje, { aPartirDe: acordos?.previsao?.a_partir_de ?? null });
  const monta = (its, vazao = null) => planejar({ itens: its, ciclos, hoje: comeca, releases: road.releases.filter((r) => !comSubs.has(r.release)).map((r) => r.release), prev, acordos, medidas: historicoDe(ciclos, linhas).duracao_por_tamanho, vazao });
  const plano = monta(itens);
  if (plano.erros.length) return { ...cabeca, erros: plano.erros, avisos: plano.avisos, plano: null, mudancas: [] };
  const out = { ...cabeca, erros: [], avisos: [...plano.avisos, ...setasDe(itens, rede, road.releases).avisos], plano, mudancas: lido ? mudancasDe(lido, plano) : [], cabe: prazo && plano.fim ? plano.fim <= prazo : null };
  if (out.cabe === false) out.saidas = saidasDe(plano, prazo, (v) => monta(itens, v));
  // o efeito de um item no fim: o tamanho de um que ainda não existe, ou o id de um que já está no backlog
  if (efeito) {
    const novo = /^[PMG]$/i.test(efeito), x = novo ? null : itens.find((i) => mesmoId(i.id, efeito));
    if (!novo && (!x || !rede.deps.has(x.id) || TERMINAL.has(x.status))) throw new Error(`${efeito}: diga o tamanho do item novo (P, M ou G) ou o id de uma fatia ou bug em aberto`);
    const rel = release && road.releases.find((r) => minusculas(r.release) === minusculas(release) && !comSubs.has(r.release))?.release;
    if (release && !rel) throw new Error(`a release ${release} não existe no roadmap.md, ou tem sub-releases`);
    const outro = monta(novo ? [...itens, { id: "novo", titulo: null, tipo: "fatia", status: "aceita", concluida_em: null, tamanho: efeito.toUpperCase(), pai: null, depende: [], release: rel ?? null }] : itens.filter((i) => i !== x).map((i) => ({ ...i, depende: i.depende.filter((d) => !mesmoId(d, x.id)) })));
    const [sem, com] = novo ? [plano, outro] : [outro, plano];
    out.efeito = { item: novo ? null : x.id, sem: sem.fim, com: com.fim, cabe: prazo ? com.fim <= prazo : null, cabia: prazo ? sem.fim == null || sem.fim <= prazo : null };
    return out;
  }
  if (plano.periodos.length) out.texto = escreverCronograma(plano.periodos, lido?.base && !novaBase ? lido.base : baseDe(plano, { hoje, feitos: itens.filter((x) => rede.deps.has(x.id) && CONCLUIDO.has(x.status)).length }));
  if (!gravar) return out;
  if (!plano.periodos.length) throw new Error("não há item aberto para planejar");
  const base = lido?.base && !novaBase ? lido.base : baseDe(plano, { hoje, feitos: itens.filter((x) => rede.deps.has(x.id) && CONCLUIDO.has(x.status)).length });
  fs.writeFileSync(path.join(raiz, arquivo), out.texto);
  return { ...out, gravou: true, base };
}

/** O que o `sabia cronograma` diz no terminal. */
export function textoDoCronograma(r) {
  const n = (x) => String(x).replace(".", ","), out = [...r.erros.map((e) => `✗ ${e}`), ...r.avisos.map((a) => `! ${a}`)], P = r.plano;
  if (r.abrir) {
    const A = r.abrir, l = (x) => `   ${x.id} · ${x.titulo ?? ""} · ${x.tamanho ?? "sem tamanho"} · ${x.status}${x.espera.length ? ` · espera ${x.espera.join(", ")}` : ""}`;
    return [...out, A.periodo ? `${A.periodo.nome}  ${dataBr(A.periodo.inicio)} a ${dataBr(A.periodo.fim)}` : "o cronograma já acabou: use --refazer", ...(A.atrasados.length ? ["atrasados, de períodos que já passaram:", ...A.atrasados.map(l)] : []), ...(A.previstos.length ? ["previstos:", ...A.previstos.map(l)] : A.periodo ? ["nada previsto que ainda não tenha começado"] : [])].join("\n");
  }
  if (r.efeito) {
    const e = r.efeito, igual = e.sem === e.com;
    return `${e.item ?? "+1 item"} · ${igual ? `o fim não muda (${dataBr(e.com)})` : e.sem ? `fim de ${dataBr(e.sem)} para ${dataBr(e.com)}` : `fim em ${dataBr(e.com)}`}${r.prazo ? ` · prazo ${dataBr(r.prazo)}: ${e.cabe ? "cabe" : e.cabia ? "deixa de caber" : "já não cabia"}` : ""}`;
  }
  if (!P) return [...out, r.erros.length ? `${r.erros.length} ${r.erros.length === 1 ? "erro" : "erros"}: corrija a coluna \`depende de\` do backlog.md` : `✓ ${r.precedencias} ${r.precedencias === 1 ? "precedência conferida" : "precedências conferidas"}, sem ciclo`].join("\n");
  if (!P.periodos.length) return [...out, "✓ nada a planejar: não há item aberto"].join("\n");
  const muda = new Map(r.mudancas.map((m) => [m.id, m]));
  out.push(`${n(P.vazao)} por ${P.unidade} (${P.medida ? "medida" : "a vazao_inicial"}) · P ${P.dias.P} d, M ${P.dias.M} d, G ${P.dias.G} d`, "");
  for (const p of P.periodos) out.push(`${p.longo}  ${dataBr(p.inicio)} a ${dataBr(p.fim)}`, `   ${p.itens.map((id) => id + (P.critico.itens.get(id)?.critico ? "*" : "") + (r.lido && muda.has(id) ? ` (era ${muda.get(id).de ?? "sem período"})` : "")).join(", ") || "—"}`);
  out.push("", P.critico.caminho.length ? `* caminho crítico: ${P.critico.caminho.join(" → ")} (${P.critico.dias} dias úteis; sozinho, terminaria em ${dataBr(P.critico.fim)})` : "sem precedência entre os itens abertos: não há caminho crítico");
  out.push(`fim do plano: ${dataBr(P.fim)}${r.prazo ? ` · prazo ${dataBr(r.prazo)}: ${r.cabe ? "cabe" : "não cabe"}` : ""} · quem manda no fim é a ${P.manda}${P.manda === "precedência" ? " (mais gente não antecipa)" : " (mais vazão antecipa)"}`);
  if (r.saidas) {
    const s = r.saidas;
    out.push("para caber no prazo, uma destas:", s.vazao ? `   vazão de ${n(s.vazao)} por ${P.unidade} (hoje ${n(P.vazao)})` : s.inteiro ? `   mais vazão não basta: o plano conta a ${P.unidade} inteira, e a do prazo só termina em ${dataBr(s.inteiro)}` : "   mais vazão não resolve: a sequência de precedências passa do prazo sozinha", `   prazo em ${dataBr(s.data)}`, `   tirar do escopo o que fica depois do prazo: ${s.itens.join(", ")}`);
  }
  if (r.lido) out.push(r.mudancas.length ? `${r.mudancas.length} ${r.mudancas.length === 1 ? "item muda" : "itens mudam"} de período; a linha de base fica` : "nada muda no cronograma gravado");
  out.push(r.gravou ? `✓ gravado em ${r.arquivo} (sem commit)` : "nada foi gravado: use --gravar");
  return out.join("\n");
}
