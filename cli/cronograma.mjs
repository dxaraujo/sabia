// As precedências dos itens (a coluna `depende de` do backlog.md) e o cronograma do projeto de escopo fechado: quem espera
// quem, o caminho crítico com a folga de cada item, e a distribuição do que falta nas sprints ou semanas. O
// `cronograma.md` guarda o plano (o período de cada item) e a linha de base, que não muda ao replanejar. O cálculo é puro;
// só o `cronogramaDoProjeto`, do comando `sabia cronograma`, lê e grava arquivo.
import fs from "node:fs";
import path from "node:path";
import { lerTexto, semValor, statusColuna, tabela, trabalhoDe } from "./status.mjs";
import { lerSecao } from "./cerimonia.mjs";
import { equipeDoCli, mesmoId, planDe } from "./equipes.mjs";
import { historicoDe, previsaoDe } from "./metricas.mjs";
import { tipoDe } from "./modo.mjs";
import { lerRoadmap, releasesDosItens } from "./roadmap.mjs";
import { periodosDoProjeto } from "./burnup.mjs";

const ehData = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x ?? "");
const mais = (d, q) => new Date(Date.parse(d + "T00:00:00Z") + q * 864e5).toISOString().slice(0, 10);
const util = (d) => ![0, 6].includes(new Date(d + "T00:00:00Z").getUTCDay());
const um = (x) => Math.round(x * 10) / 10, k_ = (id) => String(id).toLowerCase();
const CONCLUIDO = new Set(["concluida", "concluido"]), CANCELADO = new Set(["cancelada", "cancelado"]), TERMINAL = new Set([...CONCLUIDO, ...CANCELADO]), CONTA = new Set(["fatia", "bug"]);
/** Os dias úteis de cada tamanho até haver histórico (o `dias_por_tamanho` do acordos.json troca). */
export const DIAS = { P: 1, M: 2, G: 3 };
const TETO = 260; // períodos à frente

/** Os ids da célula `depende de`, separados por vírgula. */
export const lerDepende = (celula) => (semValor(celula) ? [] : String(celula).split(",").map((x) => x.replace(/[`*]/g, "").trim()).filter((x) => x && !semValor(x)));
/** As linhas do backlog.md como as precedências as leem. */
export const itensDaRede = (linhas) => linhas.map((l) => ({ id: l.id, titulo: l["título"] || null, tipo: l.tipo || null, status: statusColuna(l.status), concluida_em: l.concluida_em || null, tamanho: semValor(l.tamanho) ? null : l.tamanho, pai: semValor(l.pai) ? null : l.pai, depende: lerDepende(l["depende de"]) }));

/** `n` dias úteis de trabalho a partir de `hoje`: a data em que terminam (com 0, a própria data). */
export function fimEmDias(hoje, n) { let d = hoje; for (let k = 0; k < n;) { if (util(d)) k++; if (k < n) d = mais(d, 1); } return d; }
/** Os dias úteis de `a` a `b`, os dois incluídos. */
const uteisEntre = (a, b) => { let n = 0; for (let d = a; d <= b; d = mais(d, 1)) if (util(d)) n++; return n; };

/** A rede das precedências. Depender de um épico é depender de todas as fatias dele, e a precedência do épico vale para as
 *  fatias dele. → { deps: Map(id → [ids de fatia e bug]), espera: Map(id → [ids ainda abertos, como foram escritos]),
 *  erros: [{ id, texto }], avisos: [texto] }. São erro: o id que não existe, a sustentação, o item que depende dele mesmo e
 *  o ciclo. */
export function redeDe(itens) {
  const por = new Map(itens.map((x) => [k_(x.id), x])), filhos = new Map(), erros = [], avisos = [], deps = new Map(), espera = new Map();
  for (const x of itens) if (x.pai && CONTA.has(x.tipo)) filhos.set(k_(x.pai), [...(filhos.get(k_(x.pai)) ?? []), x]);
  const vivas = (e) => (filhos.get(k_(e.id)) ?? []).filter((x) => !CANCELADO.has(x.status)), diretas = new Map();
  for (const x of itens) {
    const ds = [];
    for (const id of x.depende ?? []) {
      const d = por.get(k_(id));
      if (!d) erros.push({ id: x.id, texto: `${x.id} depende de ${id}, que não está no backlog` });
      else if (d === x) erros.push({ id: x.id, texto: `${x.id} depende dele mesmo` });
      else if ([x, d].some((y) => !CONTA.has(y.tipo) && y.tipo !== "épico")) erros.push({ id: x.id, texto: `${x.id} depende de ${d.id}: só fatia, bug e épico têm precedência` });
      else if ((x.pai && mesmoId(x.pai, d.id)) || (d.pai && mesmoId(d.pai, x.id))) erros.push({ id: x.id, texto: `${x.id} depende de ${d.id}: um épico e a fatia dele não esperam um pelo outro` });
      else {
        if (!TERMINAL.has(x.status) && CANCELADO.has(d.status)) avisos.push(`${x.id} depende de ${d.id}, que foi cancelado: tire a precedência ou troque`);
        if (!TERMINAL.has(x.status) && d.tipo === "épico" && !TERMINAL.has(d.status) && !vivas(d).length) avisos.push(`${x.id} depende do épico ${d.id}, que ainda não tem fatias: ele fica fora da conta`);
        if (!ds.includes(d)) ds.push(d);
      }
    }
    diretas.set(k_(x.id), ds);
  }
  for (const x of itens) {
    const pai = x.pai && CONTA.has(x.tipo) ? por.get(k_(x.pai)) : null, todas = [...new Set([...(diretas.get(k_(x.id)) ?? []), ...(pai ? diretas.get(k_(pai.id)) ?? [] : [])])];
    espera.set(x.id, TERMINAL.has(x.status) ? [] : todas.filter((d) => !TERMINAL.has(d.status) && d !== x).map((d) => d.id));
    if (CONTA.has(x.tipo) && !CANCELADO.has(x.status)) deps.set(x.id, [...new Set(todas.flatMap((d) => (d.tipo === "épico" ? vivas(d) : CANCELADO.has(d.status) ? [] : [d])))].filter((d) => d !== x).map((d) => d.id));
  }
  // o ciclo: o caminho que volta ao começo, dito uma vez
  const cor = new Map(), pilha = [];
  const visita = (id) => {
    cor.set(id, 1); pilha.push(id);
    for (const d of deps.get(id) ?? []) {
      if (cor.get(d) === 1) { const c = pilha.slice(pilha.indexOf(d)); erros.push({ id: c[0], ciclo: c, texto: `ciclo: ${[...c, c[0]].join(" espera ")}` }); }
      else if (!cor.has(d)) visita(d);
    }
    pilha.pop(); cor.set(id, 2);
  };
  for (const id of deps.keys()) if (!cor.has(id)) visita(id);
  return { deps, espera, erros, avisos };
}

/** O caminho crítico do que falta: a sequência mais longa de itens que esperam um pelo outro, em dias úteis. O concluído
 *  vale 0; o em andamento, a duração inteira. `dias(item)`, a duração. → { total, caminho: [ids], itens: Map(id → { dias,
 *  folga, critico, segura }) } ou nulo com ciclo. `segura`, quantos itens abertos vêm depois. Sem precedência entre itens
 *  abertos não há caminho. */
export function caminhoCritico(itens, rede, dias) {
  if (rede.erros.some((e) => e.ciclo)) return null;
  const por = new Map(itens.filter((x) => rede.deps.has(x.id) && !TERMINAL.has(x.status)).map((x) => [x.id, x])), dep = (id) => rede.deps.get(id).filter((d) => por.has(d)), depois = new Map([...por.keys()].map((id) => [id, []]));
  for (const id of por.keys()) for (const d of dep(id)) depois.get(d).push(id);
  const dur = new Map([...por].map(([id, x]) => [id, dias(x)])), cedo = new Map(), tarde = new Map();
  const EF = (id) => { if (!cedo.has(id)) cedo.set(id, dur.get(id) + Math.max(0, ...dep(id).map(EF))); return cedo.get(id); };
  const total = Math.max(0, ...[...por.keys()].map(EF));
  const LF = (id) => { if (!tarde.has(id)) tarde.set(id, Math.min(total, ...depois.get(id).map((s) => LF(s) - dur.get(s)))); return tarde.get(id); };
  const tem = [...depois.values()].some((v) => v.length), alcanca = (id, v = new Set()) => { for (const s of depois.get(id)) if (!v.has(s)) { v.add(s); alcanca(s, v); } return v; };
  const caminho = [];
  if (tem) for (let id = [...por.keys()].find((x) => EF(x) === total && dep(x).length) ?? [...por.keys()].find((x) => EF(x) === total); id; id = dep(id).find((d) => EF(d) === EF(id) - dur.get(id))) caminho.unshift(id);
  return { total, caminho, itens: new Map([...por.keys()].map((id) => [id, { dias: dur.get(id), folga: LF(id) - EF(id), critico: tem && LF(id) === EF(id), segura: alcanca(id).size }])), depois };
}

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
  const medida = !pouco && prev.amostras.length ? um(prev.amostras.reduce((a, b) => a + b, 0) / prev.amostras.length) : null, inicial = Number.isFinite(acordos?.vazao_inicial) && acordos.vazao_inicial > 0 ? acordos.vazao_inicial : null, vazao = fixa || medida || inicial;
  const erros = rede.erros.map((e) => e.texto);
  if (abertos.length && !vazao) erros.push("sem vazão medida: grave a `vazao_inicial` (itens por sprint ou semana) no acordos.json");
  const kanban = ciclos.some((c) => c.kanban), base = { unidade: kanban ? "semana" : "sprint", vazao, medida: medida != null, dias, erros, avisos };
  if (erros.length) return base;
  const critico = caminhoCritico(itens, rede, dura), todos = periodosDoProjeto(ciclos, conta, hoje, mais(hoje, 7 * TETO)), a = Math.max(0, todos.findIndex((p) => hoje <= p.fim)), ult = ciclos.filter((c) => ehData(c.fim)).sort((x, y) => x.inicio.localeCompare(y.inicio)).at(-1), extensao = ult ? (Date.parse(ult.fim) - Date.parse(ult.inicio)) / 864e5 : 13;
  // o período do burn-up vai até a véspera do seguinte; aqui, a sprint acaba no dia dela
  const per = todos.slice(a).map((p) => ({ ...p, fim: kanban ? p.fim : [p.fim, mais(p.inicio, extensao)].sort()[0] }));
  const linhas = kanban ? [] : ciclos.filter((c) => c.inicio === per[0].inicio).flatMap((c) => c.itens), daSprint = new Set(linhas.filter((l) => !ehData(l.concluida_em) && l.Trabalho === "desenvolvimento").map((l) => k_(l.Item)));
  const emCurso = (x) => x.status === "em-andamento" || daSprint.has(k_(x.id)), jaFechou = conta.some((x) => ehData(x.concluida_em) && x.concluida_em >= per[0].inicio);
  // o peso é o trabalho que vem atrás; a ordem da release é a da primeira que precisa do item
  const ordem = new Map(releases.map((r, k) => [r, k])), peso = new Map(), ordR = new Map();
  const P = (id) => { if (!peso.has(id)) peso.set(id, critico.itens.get(id).dias + Math.max(0, ...critico.depois.get(id).map(P))); return peso.get(id); };
  const R = (x) => { if (!ordR.has(x.id)) ordR.set(x.id, Math.min(ordem.get(x.release) ?? 999, ...critico.depois.get(x.id).map((s) => R(abertos.find((y) => y.id === s))))); return ordR.get(x.id); };
  const pos = new Map(abertos.map((x, k) => [x.id, k])), atuais = abertos.filter(emCurso);
  // o tempo em dias úteis contados de hoje: o fim de cada período
  const ate = []; let soma = 0, d0 = hoje;
  for (const p of per) { soma += uteisEntre(d0, p.fim); ate.push(soma); if (p.fim >= d0) d0 = mais(p.fim, 1); }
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
export const ultimoUtil = (dia) => { const s = new Date(`${dia}T00:00:00Z`).getUTCDay(); return s === 6 ? mais(dia, -1) : s === 0 ? mais(dia, -2) : dia; };

/** O plano que não cabe no prazo: o que resolveria. → { vazao: a menor que cabe (nulo: nem com mais vazão, a sequência não
 *  deixa), data: o fim do plano, itens: os que ficam depois do prazo, que sairiam do escopo, inteiro: sem vazão que caiba, o fim do
 *  período em que a sequência acaba, quando ela sozinha caberia (o prazo cai no meio dele) }. `com` planeja com outra vazão. */
export function saidasDe(plano, prazo, com) {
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
export function aAbrir(lido, itens, rede, dia) {
  const p = lido?.periodos.find((x) => x.fim >= dia);
  if (!lido) return null;
  const vale = itens.filter((x) => rede.deps.has(x.id) && !TERMINAL.has(x.status) && x.status !== "em-andamento"), de = (x) => ({ id: x.id, titulo: x.titulo, tamanho: x.tamanho, status: x.status, espera: rede.espera.get(x.id) ?? [] });
  const por = (f) => lido.periodos.filter(f).flatMap((q) => q.itens).map((id) => vale.find((x) => k_(x.id) === k_(id))).filter(Boolean).map(de);
  return { periodo: p ? { nome: p.nome, inicio: p.inicio, fim: p.fim } : null, atrasados: por((q) => q.fim < (p?.inicio ?? dia)), previstos: por((q) => q === p) };
}

/** O `cronograma.md` lido: { periodos: [{ nome, inicio, fim, itens }], onde: Map(id minúsculo → período), base: { em,
 *  itens, fim, serie: [{ nome, fim, ate }] } ou nulo }. */
export function lerCronograma(texto) {
  if (texto == null) return null;
  const antes = texto.split(/^## /m)[0], periodos = tabela(antes, "Período").filter((l) => ehData(l["Início"]) && ehData(l.Fim)).map((l) => ({ nome: l["Período"], inicio: l["Início"], fim: l.Fim, itens: lerDepende(l.Itens) }));
  const m = /^\*\*Linha de base:\*\*\s*(\d{4}-\d{2}-\d{2})\s*·\s*(\d+) (?:item|itens)\s*·\s*fim (\d{4}-\d{2}-\d{2})/m.exec(antes);
  const serie = tabela(lerSecao(texto, "Linha de base").join("\n"), "Período").filter((l) => ehData(l.Fim) && /^\d+$/.test(l["Itens previstos até aqui"] ?? "")).map((l) => ({ nome: l["Período"], fim: l.Fim, ate: Number(l["Itens previstos até aqui"]) }));
  return { periodos, onde: new Map(periodos.flatMap((p) => p.itens.map((id) => [k_(id), p]))), base: m && serie.length ? { em: m[1], itens: Number(m[2]), fim: m[3], serie } : null };
}

/** A linha de base de um plano: quantos itens previstos até o fim de cada período. `feitos`, os já concluídos. */
export function baseDe(plano, { hoje, feitos = 0 }) {
  let n = feitos;
  const serie = plano.periodos.map((p) => ({ nome: p.longo, fim: p.fim, ate: (n += p.itens.length) }));
  return { em: hoje, itens: n, fim: plano.fim, serie };
}

const linha = (...c) => `| ${c.join(" | ")} |`;
/** O texto do `cronograma.md`. */
export function escreverCronograma(periodos, base) {
  return ["# Cronograma", "", `**Linha de base:** ${base.em} · ${base.itens} ${base.itens === 1 ? "item" : "itens"} · fim ${base.fim}`, "", linha("Período", "Início", "Fim", "Itens"), "|---|---|---|---|",
    ...periodos.map((p) => linha(p.longo ?? p.nome, p.inicio, p.fim, p.itens.join(", ") || "—")), "", "## Linha de base", "", linha("Período", "Fim", "Itens previstos até aqui"), "|---|---|---|", ...base.serie.map((s) => linha(s.nome, s.fim, s.ate)), ""].join("\n");
}

/** O que muda do cronograma gravado para o plano novo: [{ id, de, para }], com o nome do período (nulo: não estava). */
export const mudancasDe = (lido, plano) => plano.periodos.flatMap((p) => p.itens.map((id) => ({ id, de: lido?.onde.get(k_(id)) ?? null, para: p }))).filter((x) => x.de?.inicio !== x.para.inicio).map((x) => ({ id: x.id, de: x.de?.nome ?? null, para: x.para.longo }));

/** O planejado do burn-up, em pontos [data, %]: a linha de base do cronograma ou, sem ela, a reta do início ao prazo (sem
 *  prazo, nulo). */
export function planoDoBurnup(inicio, { base = null, prazo = null } = {}) {
  if (base?.itens) return [[inicio, 0], ...base.serie.filter((s) => s.fim > inicio).map((s) => [s.fim, Math.min(100, um(100 * s.ate / base.itens))])];
  return prazo && prazo > inicio ? [[inicio, 0], [prazo, 100]] : null;
}
/** O planejado, em %, no dia `d`. */
export function planejadoNoDia(plano, d) {
  if (!plano) return null;
  const k = plano.findIndex(([x]) => x >= d);
  if (k <= 0) return k < 0 ? plano.at(-1)[1] : plano[0][1];
  const [a, u] = plano[k - 1], [b, v] = plano[k];
  return um(u + (v - u) * (Date.parse(d) - Date.parse(a)) / (Date.parse(b) - Date.parse(a)));
}

/** Os nomes das releases que uma release espera, por qualquer caminho, pelo campo `Depende de`: o da release vale para as
 *  sub-releases dela, e esperar uma release é esperar também as subs. `releases`: [{ release, dentro_de, depende }]. */
export function esperasDasReleases(releases) {
  const nomes = new Map(releases.map((r) => [k_(r.release), r])), feitas = new Map();
  const de = (r) => {
    if (feitas.has(r.release)) return feitas.get(r.release);
    const out = new Set(), fila = [r]; feitas.set(r.release, out);
    for (let x; (x = fila.shift());) {
      const pai = x.dentro_de && nomes.get(k_(x.dentro_de));
      for (const n of [...(x.depende ?? []), ...(pai?.depende ?? [])]) {
        const d = nomes.get(k_(n));
        for (const y of d ? [d, ...releases.filter((s) => s.dentro_de && k_(s.dentro_de) === k_(d.release))] : []) if (!out.has(y.release)) { out.add(y.release); fila.push(y); }
      }
    }
    return out;
  };
  for (const r of releases) de(r);
  return feitas;
}

/** As setas entre releases, em qualquer escopo: as do campo `Depende de` do roadmap.md, a fonte da precedência entre elas:
 *  [{ de, para, itens: [[id, espera]] }], com os itens que explicam cada uma, sem as que outra sequência já diz. A
 *  precedência dos itens não cria seta: o que o arquivo não diz, ou diz ao contrário, vira aviso. */
export function setasDe(itens, rede, releases = []) {
  const nomes = new Map(releases.map((r) => [k_(r.release), r.release])), item = new Map(itens.map((x) => [x.id, x])), pares = new Map(), avisos = [], es = [];
  for (const [id, ds] of rede.deps) for (const d of ds) {
    const a = item.get(d)?.release, b = item.get(id)?.release;
    if (!a || !b || a === b) continue;
    const c = JSON.stringify([a, b]); pares.set(c, [...(pares.get(c) ?? []), [d, id]]);
  }
  for (const r of releases) for (const n of r.depende ?? []) {
    const d = nomes.get(k_(n));
    if (!d) avisos.push(`${r.release}: Depende de ${n}, que não existe no roadmap.md`);
    else if (d !== r.release && !es.some(([a, b]) => a === d && b === r.release)) es.push([d, r.release]);
  }
  const espera = esperasDasReleases(releases), tem = (a, b) => espera.get(b)?.has(a) ?? false, vistos = new Set();
  for (const [a, b] of es) if (tem(b, a)) { const c = [a, b].sort().join(" e "); if (!vistos.has(c)) { vistos.add(c); avisos.push(`${c} esperam uma pela outra no roadmap.md`); } }
  // a precedência dos itens contra o arquivo: um aviso por release
  const falta = new Map();
  for (const [c, ps] of pares) {
    const [a, b] = JSON.parse(c), abertos = ps.filter(([, x]) => !TERMINAL.has(item.get(x).status));
    if (!abertos.length || !nomes.has(k_(a)) || !nomes.has(k_(b)) || tem(a, b)) continue;
    if (tem(b, a) || pares.has(JSON.stringify([b, a]))) avisos.push(`${b} tem item que espera a ${a}, contra a ordem das releases: ${abertos.slice(0, 4).map(([d, x]) => `${x} espera ${d}`).join("; ")}`);
    else falta.set(b, [...(falta.get(b) ?? []), [a, abertos[0]]]);
  }
  const pelosItens = falta.size ? dependeDasReleases(releases.map((r) => r.release), [...pares.keys()].map((c) => JSON.parse(c))) : null;
  for (const [b, fs_] of falta) {
    const diretas = fs_.filter(([a]) => pelosItens.get(b)?.includes(a)), quais = diretas.length ? diretas : fs_;
    avisos.push(`${b}: pelos itens, espera ${quais.map(([a]) => a).join(" e ")} (${quais.slice(0, 3).map(([, [d, x]]) => `${x} espera ${d}`).join("; ")}), e o roadmap.md não diz. Preencha o Depende de da release`);
  }
  // sai a seta que outra sequência já diz
  const setas = es.filter(([a, b]) => !es.some(([x, y]) => y === b && x !== a && tem(a, x) && !tem(x, a))).map(([de, para]) => ({ de, para, itens: pares.get(JSON.stringify([de, para])) ?? [] }));
  return { setas, avisos };
}

/** O `Depende de` de cada release nova, tirado das precedências dos itens: só as releases que vêm antes, e sem as que outra
 *  já diz. `ordem`: os nomes; `pares`: [[release esperada, release que espera]]. → Map(nome → [nomes]) */
export function dependeDasReleases(ordem, pares) {
  const pos = new Map(ordem.map((n, k) => [n, k])), out = new Map();
  for (const n of ordem) {
    const ds = [...new Set(pares.filter(([a, b]) => b === n && pos.has(a) && pos.get(a) < pos.get(n)).map(([a]) => a))];
    const alcanca = (de, alvo) => (out.get(de) ?? []).some((x) => x === alvo || alcanca(x, alvo));
    out.set(n, ds.filter((d) => !ds.some((x) => x !== d && alcanca(x, d))).sort((a, b) => pos.get(a) - pos.get(b)));
  }
  return out;
}

/** O roadmap.md de antes da 3.8.1, sem nenhum `Depende de`: o campo de cada release, pelas precedências dos itens.
 *  `itens`: os da rede, com a `release`. → { texto, postos: [[release, [nomes]]] } ou nulo, sem o que preencher. */
export function preencherDependes(texto, releases, itens) {
  if (!releases.length || releases.some((r) => r.depende?.length)) return null;
  const rel = new Map(itens.map((x) => [x.id, x.release])), pares = [...redeDe(itens).deps].flatMap(([id, ds]) => ds.map((d) => [rel.get(d), rel.get(id)])).filter(([a, b]) => a && b && a !== b);
  const postos = [...dependeDasReleases(releases.map((r) => r.release), pares)].filter(([, ds]) => ds.length), por = new Map(postos.map(([r, ds]) => [k_(r), ds]));
  if (!postos.length) return null;
  let atual = null;
  const linhas = texto.split("\n").flatMap((l) => {
    const h = l.match(/^##\s+(.+?)\s*$/); if (h) atual = k_(h[1]);
    return /^\|\s*Objetivos\s*\|/i.test(l) && por.has(atual) ? [l, `| Depende de | ${por.get(atual).join(", ")} |`] : [l];
  });
  return { texto: linhas.join("\n"), postos };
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
  const abertos = itens.filter((x) => rede.deps.has(x.id) && !TERMINAL.has(x.status)), p = (id) => lido.onde.get(k_(id)), lista = (xs) => `${xs.slice(0, 5).join(", ")}${xs.length > 5 ? ` e mais ${xs.length - 5}` : ""}`;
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
  const itens = itensDaRede(linhas).map((x) => ({ ...x, release: de.get(k_(x.id)) ?? null })), rede = redeDe(itens), escopo = tipoDe(raiz, plan).escopo, prazo = tipoDe(raiz, plan).prazo, lido = lerCronograma(ler("cronograma.md")), cabeca = { equipe: eq?.sigla ?? null, escopo, prazo, arquivo, lido, gravou: false };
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
  const ciclos = existem.length ? existem : [{ chave: `${(inicio ?? hoje).slice(0, 4)}/Sprint 01`, inicio: inicio ?? hoje, fim: mais(inicio ?? hoje, 7 * (acordos?.timebox_semanas || 2) - 1), itens: [] }];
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
    const rel = release && road.releases.find((r) => k_(r.release) === k_(release) && !comSubs.has(r.release))?.release;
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
  const br = (d) => d.split("-").reverse().join("/"), n = (x) => String(x).replace(".", ","), out = [...r.erros.map((e) => `✗ ${e}`), ...r.avisos.map((a) => `! ${a}`)], P = r.plano;
  if (r.abrir) {
    const A = r.abrir, l = (x) => `   ${x.id} · ${x.titulo ?? ""} · ${x.tamanho ?? "sem tamanho"} · ${x.status}${x.espera.length ? ` · espera ${x.espera.join(", ")}` : ""}`;
    return [...out, A.periodo ? `${A.periodo.nome}  ${br(A.periodo.inicio)} a ${br(A.periodo.fim)}` : "o cronograma já acabou: use --refazer", ...(A.atrasados.length ? ["atrasados, de períodos que já passaram:", ...A.atrasados.map(l)] : []), ...(A.previstos.length ? ["previstos:", ...A.previstos.map(l)] : A.periodo ? ["nada previsto que ainda não tenha começado"] : [])].join("\n");
  }
  if (r.efeito) {
    const e = r.efeito, igual = e.sem === e.com;
    return `${e.item ?? "+1 item"} · ${igual ? `o fim não muda (${br(e.com)})` : e.sem ? `fim de ${br(e.sem)} para ${br(e.com)}` : `fim em ${br(e.com)}`}${r.prazo ? ` · prazo ${br(r.prazo)}: ${e.cabe ? "cabe" : e.cabia ? "deixa de caber" : "já não cabia"}` : ""}`;
  }
  if (!P) return [...out, r.erros.length ? `${r.erros.length} ${r.erros.length === 1 ? "erro" : "erros"}: corrija a coluna \`depende de\` do backlog.md` : `✓ ${r.precedencias} ${r.precedencias === 1 ? "precedência conferida" : "precedências conferidas"}, sem ciclo`].join("\n");
  if (!P.periodos.length) return [...out, "✓ nada a planejar: não há item aberto"].join("\n");
  const muda = new Map(r.mudancas.map((m) => [m.id, m]));
  out.push(`${n(P.vazao)} por ${P.unidade} (${P.medida ? "medida" : "a vazao_inicial"}) · P ${P.dias.P} d, M ${P.dias.M} d, G ${P.dias.G} d`, "");
  for (const p of P.periodos) out.push(`${p.longo}  ${br(p.inicio)} a ${br(p.fim)}`, `   ${p.itens.map((id) => id + (P.critico.itens.get(id)?.critico ? "*" : "") + (r.lido && muda.has(id) ? ` (era ${muda.get(id).de ?? "sem período"})` : "")).join(", ") || "—"}`);
  out.push("", P.critico.caminho.length ? `* caminho crítico: ${P.critico.caminho.join(" → ")} (${P.critico.dias} dias úteis; sozinho, terminaria em ${br(P.critico.fim)})` : "sem precedência entre os itens abertos: não há caminho crítico");
  out.push(`fim do plano: ${br(P.fim)}${r.prazo ? ` · prazo ${br(r.prazo)}: ${r.cabe ? "cabe" : "não cabe"}` : ""} · quem manda no fim é a ${P.manda}${P.manda === "precedência" ? " (mais gente não antecipa)" : " (mais vazão antecipa)"}`);
  if (r.saidas) {
    const s = r.saidas;
    out.push("para caber no prazo, uma destas:", s.vazao ? `   vazão de ${n(s.vazao)} por ${P.unidade} (hoje ${n(P.vazao)})` : s.inteiro ? `   mais vazão não basta: o plano conta a ${P.unidade} inteira, e a do prazo só termina em ${br(s.inteiro)}` : "   mais vazão não resolve: a sequência de precedências passa do prazo sozinha", `   prazo em ${br(s.data)}`, `   tirar do escopo o que fica depois do prazo: ${s.itens.join(", ")}`);
  }
  if (r.lido) out.push(r.mudancas.length ? `${r.mudancas.length} ${r.mudancas.length === 1 ? "item muda" : "itens mudam"} de período; a linha de base fica` : "nada muda no cronograma gravado");
  out.push(r.gravou ? `✓ gravado em ${r.arquivo} (sem commit)` : "nada foi gravado: use --gravar");
  return out.join("\n");
}
