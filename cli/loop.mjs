// O loop de um item (.sabia/local/loop-<id>.json, na raiz do projeto, fora do git): os passos dos fluxos do item, um por
// vez, com o início, o fim, a saída e o fecho, em toda autonomia. Só o CLI grava (npx sabia loop iniciar|fechar|mostrar|
// resumo|apagar), contra o framework da versão instalada e os overrides do projeto; as durações e as contagens são
// calculadas. Cada fluxo guarda a sua autonomia (a da codificação vem do status.md; a da especificação, da linha
// Especificação da ficha, pelo --autonomia). Na IA autopilot dos fluxos do desenvolvimento, o disjuntor do acordos.json
// da equipe para o item (código 3); o sa-desenvolver.encerrar, que é da pessoa, fica fora dele.
import fs from "node:fs";
import path from "node:path";
import { carregar, partes, SUBAGENTE } from "./compilar.mjs";
import { frameworkDoProjeto } from "./framework.mjs";
import { ID_ITEM, mesmoId, nomeDoId, planDe } from "./equipes.mjs";
import { AUTONOMIAS, raizDoPerfil } from "./perfil.mjs";

export const SCHEMA_LOOP = "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/loop.schema.json";
export const FASES = ["—", "implementando", "revisando", "verificando", "pr-aberto", "retrabalho"];
export const TETOS = ["tentativas", "horas", "reprovacoes"];
export const FECHOS = ["ANALISE: OK", "ANALISE: AJUSTAR", "VEREDITO: APROVADO", "VEREDITO: REVISAR", "VEREDITO: AMBIENTE",
  "VERIFICACAO: ACEITO", "VERIFICACAO: REJEITADO", "VERIFICACAO: AMBIENTE"];
const REPROVA = ["ANALISE: AJUSTAR", "VEREDITO: REVISAR", "VERIFICACAO: REJEITADO"];
const ZERA = ["ANALISE: OK", "VEREDITO: APROVADO", "VERIFICACAO: ACEITO"];
/** O fecho de cada subagente de papel: a revisão (do plano, ANALISE; do código, VEREDITO) e a verificação. */
const FECHO_DE = { "sa-revisar.revisar": ["ANALISE:", "VEREDITO:"], "sa-verificar.verificar": ["VERIFICACAO:"] };
const DISJUNTOR = { reprovacoes: 2, paralelo: 1 };
/** Código de saída do disjuntor: o teto, ou o paralelo. */
export const PAROU = 3;
const AUTOPILOT = "IA autopilot";
/** Os fluxos do desenvolvimento: só neles a IA autopilot conta para o disjuntor e o paralelo. */
export const doDesenvolvimento = (fluxo) => /^sa-(?:desenvolver|plano)\./.test(fluxo);
/** Os fluxos do desenvolvimento feitos com a pessoa em toda autonomia: o encerrar fica fora do disjuntor e do paralelo;
 *  as horas deles (e as do iniciar) não contam no teto de horas. */
const DA_PESSOA = ["sa-desenvolver.encerrar"], SEM_HORAS = ["sa-desenvolver.iniciar", ...DA_PESSOA];
/** O fluxo está na IA autopilot do desenvolvimento (o disjuntor vale). */
const noDisjuntor = (f) => f?.autonomia === AUTOPILOT && doDesenvolvimento(f.fluxo) && !DA_PESSOA.includes(f.fluxo);
const TAREFA = /^(?:\d+(?:\.\d+)?|R\d+)$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const ID_FLUXO = /^sa-[a-z]+\.[a-z][a-z-]*$/, ID_PASSO = /^[a-z][a-z0-9-]*$/, ID_SUB = /^sa-[a-z]+\.[a-z][a-z-]*(?:\.[a-z][a-z0-9-]*)?$/;

const lerTexto = (f) => fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
const celulas = (l) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const vazio = (x) => !x || x === "—";
/** As linhas da primeira tabela cujo cabeçalho começa com `coluna` (como a do status.mjs). */
function linhas(texto, coluna) {
  const ls = texto.split("\n"), i = ls.findIndex((l) => l.trim().startsWith("|") && celulas(l)[0] === coluna);
  if (i < 0) return [];
  const cab = celulas(ls[i]), out = [];
  for (let j = i + 2; j < ls.length && ls[j].trim().startsWith("|"); j++) out.push(Object.fromEntries(celulas(ls[j]).map((v, k) => [cab[k], v])));
  return out;
}
const ehObjeto = (x) => typeof x === "object" && x !== null && !Array.isArray(x);
const inteiro = (x, min = 1) => Number.isInteger(x) && x >= min;

/** A data com o fuso local: 2026-12-18T16:10:00-03:00. */
export function iso(d) {
  const o = -d.getTimezoneOffset(), p = (n) => String(Math.floor(Math.abs(n))).padStart(2, "0");
  return `${new Date(d.getTime() + o * 60000).toISOString().slice(0, 19)}${o >= 0 ? "+" : "-"}${p(o / 60)}:${p(o % 60)}`;
}
const ms = (x) => Date.parse(x);

export const arquivoDoLoop = (raiz, id) => path.join(raizDoPerfil(raiz), ".sabia/local", `loop-${String(id).toLowerCase()}.json`);
const rel = (id) => `.sabia/local/loop-${String(id).toLowerCase()}.json`;

// ---------------------------------------------------------------- o arquivo

/** O que está errado no loop (o schemas/loop.schema.json, conferido à mão). */
export function errosDoLoop(l) {
  if (!ehObjeto(l)) return ["um objeto"];
  const erros = [], e = (m) => erros.push(m);
  const fechado = (o, chaves, onde) => { const fora = Object.keys(o).filter((k) => !chaves.includes(k)); if (fora.length) e(`${onde}: chave desconhecida ${fora.join(", ")}`); };
  fechado(l, ["$schema", "id", "pasta", "branch", "status", "fase", "disjuntor", "fluxos"], "loop");
  if (typeof l.id !== "string" || !ID_ITEM.test(l.id)) e("id: o id do item");
  if (typeof l.pasta !== "string" || !l.pasta) e("pasta: relativa à raiz do projeto");
  if (l.branch !== null && typeof l.branch !== "string") e("branch: texto ou null");
  if (typeof l.status !== "string" || !l.status) e("status: o do backlog.md");
  if (!FASES.includes(l.fase)) e(`fase: ${FASES.join(", ")}`);
  const d = l.disjuntor;
  if (!ehObjeto(d)) e("disjuntor: {tentativas, horas, reprovacoes, paralelo}");
  else {
    fechado(d, ["tentativas", "horas", "reprovacoes", "paralelo"], "disjuntor");
    if (d.tentativas !== null && !inteiro(d.tentativas)) e("disjuntor.tentativas: inteiro ≥ 1 ou null");
    if (d.horas !== null && !(typeof d.horas === "number" && d.horas > 0)) e("disjuntor.horas: número > 0 ou null");
    if (!inteiro(d.reprovacoes)) e("disjuntor.reprovacoes: inteiro ≥ 1");
    if (!inteiro(d.paralelo)) e("disjuntor.paralelo: inteiro ≥ 1");
  }
  if (!Array.isArray(l.fluxos)) { e("fluxos: lista"); return erros; }
  l.fluxos.forEach((f, i) => {
    const onde = `fluxos[${i}]`;
    if (!ehObjeto(f)) return e(`${onde}: objeto`);
    fechado(f, ["fluxo", "autonomia", "tentativas"], onde);
    if (typeof f.fluxo !== "string" || !ID_FLUXO.test(f.fluxo)) e(`${onde}.fluxo: <skill>.<fluxo>`);
    if (!AUTONOMIAS.includes(f.autonomia)) e(`${onde}.autonomia: ${AUTONOMIAS.join(", ")}`);
    if (!Array.isArray(f.tentativas) || !f.tentativas.length) return e(`${onde}.tentativas: lista com uma tentativa ou mais`);
    f.tentativas.forEach((t, j) => {
      const ot = `${onde}.tentativas[${j}]`;
      if (!ehObjeto(t)) return e(`${ot}: objeto`);
      fechado(t, ["n", "retomada", "teto", "passos"], ot);
      if (t.n !== j + 1) e(`${ot}.n: ${j + 1}`);
      if (typeof t.retomada !== "boolean") e(`${ot}.retomada: true ou false`);
      if (t.teto !== null && !TETOS.includes(t.teto)) e(`${ot}.teto: null, ${TETOS.join(", ")}`);
      if (!Array.isArray(t.passos) || !t.passos.length) return e(`${ot}.passos: lista com um passo ou mais`);
      t.passos.forEach((p, k) => {
        const op = `${ot}.passos[${k}]`;
        if (!ehObjeto(p)) return e(`${op}: objeto`);
        fechado(p, ["passo", "tarefa", "fase", "subagente", "inicio", "fim", "saida", "fecho"], op);
        if (typeof p.passo !== "string" || !ID_PASSO.test(p.passo)) e(`${op}.passo: o id do passo`);
        if (p.tarefa !== null && !(typeof p.tarefa === "string" && TAREFA.test(p.tarefa))) e(`${op}.tarefa: N.M, R<n> ou null`);
        if (!FASES.includes(p.fase)) e(`${op}.fase: ${FASES.join(", ")}`);
        if (p.subagente !== null && !(typeof p.subagente === "string" && ID_SUB.test(p.subagente))) e(`${op}.subagente: <skill>.<fluxo>[.<passo>] ou null`);
        if (typeof p.inicio !== "string" || !ISO.test(p.inicio)) e(`${op}.inicio: data ISO com fuso`);
        if (p.fim !== null && !(typeof p.fim === "string" && ISO.test(p.fim))) e(`${op}.fim: data ISO com fuso ou null`);
        if (p.saida !== null && !(typeof p.saida === "string" && p.saida)) e(`${op}.saida: a chave da saída ou null`);
        if (p.fecho !== null && !FECHOS.includes(p.fecho)) e(`${op}.fecho: ${FECHOS.join(", ")} ou null`);
      });
    });
  });
  return erros;
}

/** O loop do item; sem o arquivo, null. Inválido, lança dizendo o que está errado. */
export function lerLoop(raiz, id) {
  const f = arquivoDoLoop(raiz, id);
  if (!fs.existsSync(f)) return null;
  let l;
  try { l = JSON.parse(lerTexto(f)); } catch (e) { throw new Error(`${rel(id)}: ${e.message}`); }
  const erros = errosDoLoop(l);
  if (erros.length) throw new Error(`${rel(id)}: ${erros.join("; ")} — o arquivo é só do CLI: não o edite à mão (apague com npx sabia loop apagar ${id})`);
  return l;
}

function gravarLoop(raiz, l) {
  const erros = errosDoLoop(l);
  if (erros.length) throw new Error(`loop de ${l.id}: ${erros.join("; ")}`);  // nunca grava fora do schema
  const f = arquivoDoLoop(raiz, l.id);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ $schema: SCHEMA_LOOP, ...l }, null, 2) + "\n");
}

// ---------------------------------------------------------------- contas

/** Os passos do loop em ordem de início, com o fluxo e a tentativa de cada um. */
const cronologia = (l) => l.fluxos.flatMap((f) => f.tentativas.flatMap((t) => t.passos.map((p) => ({ f, t, p })))).sort((a, b) => ms(a.p.inicio) - ms(b.p.inicio));
const inicioDe = (t) => ms(t.passos[0].inicio);
/** Quando a tentativa parou: o fim do último passo (o teto é gravado nele). */
const quando = (t) => { const p = t.passos.at(-1); return ms(p.fim ?? p.inicio); };
const duracao = (p) => (p.fim ? Math.max(0, ms(p.fim) - ms(p.inicio)) : 0);
/** O passo mais recente do loop (null sem passo). */
export const ultimoPasso = (l) => cronologia(l).at(-1) ?? null;
/** O item tem um passo aberto agora: o mais recente, sem fim. */
export const rodando = (l) => Boolean(l && ultimoPasso(l) && ultimoPasso(l).p.fim === null);
/** O passo mais recente dos fluxos do desenvolvimento na IA autopilot (null sem ele). */
const ultimoNoAutopilot = (l) => cronologia(l).filter(({ f }) => noDisjuntor(f)).at(-1) ?? null;
/** O item está rodando na IA autopilot do desenvolvimento: o passo mais recente dela está aberto (é o que o paralelo
 *  conta e o que a página do item espera). */
export const rodandoNoAutopilot = (l) => Boolean(l && ultimoNoAutopilot(l)?.p.fim === null);

/** Desde quando o disjuntor conta: o início da última tentativa retomada (o novo pedido da pessoa) nos fluxos do
 *  desenvolvimento; sem ela, tudo. */
function janela(l) {
  const r = l.fluxos.filter((f) => doDesenvolvimento(f.fluxo)).flatMap((f) => f.tentativas.filter((t) => t.retomada)).map(inicioDe);
  return r.length ? Math.max(...r) : -Infinity;
}

/** As contas do disjuntor desde a última retomada: as tentativas do fluxo, as horas dos passos fechados (de todos os
 *  fluxos do desenvolvimento, menos os feitos com a pessoa: o iniciar e o encerrar) e as reprovações seguidas no fluxo. */
export function contas(l, fluxo) {
  const desde = janela(l), f = l.fluxos.find((x) => x.fluxo === fluxo);
  const tentativas = f ? f.tentativas.filter((t) => inicioDe(t) >= desde).length : 0;
  const passos = cronologia(l).filter(({ f: g, p }) => ms(p.inicio) >= desde && (doDesenvolvimento(g.fluxo) || g.fluxo === fluxo));
  const horas = passos.filter(({ f: g }) => !SEM_HORAS.includes(g.fluxo)).reduce((s, { p }) => s + duracao(p), 0) / 3600000;
  let reprovacoes = 0;
  for (const { f: g, p } of passos) if (g.fluxo === fluxo) { if (REPROVA.includes(p.fecho)) reprovacoes++; else if (ZERA.includes(p.fecho)) reprovacoes = 0; }
  return { tentativas, horas, reprovacoes };
}

/** A tentativa terminou: com teto, ou o último passo fechou numa saída com destino `fim`. `destino(fluxo, passo, saida)`. */
const encerrada = (fluxo, t, destino) => {
  const p = t.passos.at(-1);
  return t.teto !== null || (p.fim !== null && p.saida !== null && destino(fluxo, p.passo, p.saida) === "fim");
};

/** Onde o item parou na IA autopilot do desenvolvimento: a tentativa mais recente com teto, ou o passo mais recente
 *  fechado numa saída com destino `fim`. → { fluxo, passo, motivo } ou null. `destino` sem o framework: toda saída conta. */
export function paradaDoLoop(l, destino = () => "fim") {
  const u = l ? ultimoNoAutopilot(l) : null;
  if (!u) return null;
  const NOME = { tentativas: "teto de tentativas", horas: "teto de horas", reprovacoes: "teto de reprovações" };
  if (u.t.teto) return { fluxo: u.f.fluxo, passo: u.p.passo, motivo: NOME[u.t.teto] };
  if (u.p.fim !== null && u.p.saida !== null && destino(u.f.fluxo, u.p.passo, u.p.saida) === "fim") return { fluxo: u.f.fluxo, passo: u.p.passo, motivo: u.p.saida };
  return null;
}

/** `h`h`mm` de uma quantidade de horas. */
const hhmm = (h) => { const min = Math.round(h * 60); return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`; };

/** A linha Execução do status.md (ou da mensagem do squash), dos fluxos do desenvolvimento (sem eles, de todos): o maior
 *  número de tentativas de um fluxo, as horas de todos os passos fechados, as reprovações e o teto mais recente. */
export function linhaExecucao(l) {
  const dev = l.fluxos.filter((f) => doDesenvolvimento(f.fluxo)), fluxos = dev.length ? dev : l.fluxos;
  const n = Math.max(0, ...fluxos.map((f) => f.tentativas.length));
  const todos = cronologia({ fluxos }), horas = todos.reduce((s, { p }) => s + duracao(p), 0) / 3600000;
  const reprov = todos.filter(({ p }) => REPROVA.includes(p.fecho)).length;
  const teto = fluxos.flatMap((f) => f.tentativas.filter((t) => t.teto)).sort((a, b) => inicioDe(a) - inicioDe(b)).at(-1)?.teto ?? "—";
  const pl = (k, um, varios) => `${k} ${k === 1 ? um : varios}`, r = revisaoDoLoop(l);
  const rev = r.aberto_em ? ` · ${pl(r.voltas, "volta", "voltas")} de revisão${r.mesclado_em ? ` · em revisão ${hhmm(Math.max(0, ms(r.mesclado_em) - ms(r.aberto_em)) / 3600000)}` : ""}` : "";
  return `| Execução | ${pl(n, "tentativa", "tentativas")} · ${hhmm(horas)} · ${pl(reprov, "reprovação", "reprovações")} · teto: ${teto}${rev} |`;
}

/** O MR pelo loop (D10): aberto no primeiro passo `mr` do codificar fechado sem saída (o MR abriu), mesclado no último
 *  `merge` do encerrar fechado sem saída; cada `mr` depois do primeiro é uma volta de revisão (o retrabalho atualiza o
 *  mesmo MR). → { aberto_em, mesclado_em, voltas } (as datas em ISO, ou nulas). */
export function revisaoDoLoop(l) {
  const ok = (fluxo, passo) => cronologia(l).filter(({ f, p }) => f.fluxo === fluxo && p.passo === passo && p.fim && p.saida === null);
  const mrs = ok("sa-desenvolver.codificar", "mr"), merge = ok("sa-desenvolver.encerrar", "merge").at(-1);
  const aberto_em = mrs[0]?.p.fim ?? null;
  return { aberto_em, mesclado_em: aberto_em && merge && ms(merge.p.fim) >= ms(aberto_em) ? merge.p.fim : null, voltas: Math.max(0, mrs.length - 1) };
}

/** A revisão de uma linha Execução (a do status.md ou a da mensagem do squash): → { voltas, horas } (horas nula sem o
 *  merge) ou nulo sem o MR. */
export function revisaoDaExecucao(linha) {
  const v = String(linha ?? "").match(/(\d+) voltas? de revisão(?: · em revisão (\d+)h(\d{2}))?/);
  return v ? { voltas: +v[1], horas: v[2] == null ? null : +v[2] + +v[3] / 60 } : null;
}

// ---------------------------------------------------------------- o fluxo no projeto

/** Os passos do fluxo `q` na ordem, com o que o projeto mudou (.sabia/fluxo/): origem sabia | projeto (corpo trocado) |
 *  inserido | removido. `aviso(texto)` recebe o inserir que não acha o 'depois'. → { fl, q, passos }; null sem o fluxo. */
export function passosDoFluxo(m, projeto, q, aviso = () => {}) {
  const fl = m.fluxos[String(q).replace("/", ".")];
  if (!fl) return null;
  const dir = path.join(projeto, ".sabia", "fluxo", fl.skill, fl.fluxo);
  const lerFm = (f) => (fs.existsSync(f) ? partes(lerTexto(f)).dados || {} : null);
  const ops = lerFm(path.join(dir, `${fl.fluxo}.md`)) || {};
  const doProjeto = (id) => path.join(dir, "passos", `${id}.md`);
  const passos = fl.passos.map((x) => {
    const base = lerFm(doProjeto(x.id));
    const origem = (ops.remover || []).includes(x.id) ? "removido" : base ? "projeto" : "sabia";
    return { ...x, origem, base: base?.base, arq: base ? doProjeto(x.id) : x.arq };
  });
  let falta = [...(ops.inserir || [])];
  while (falta.length) {  // em qualquer ordem, inclusive depois de outro inserido
    const prontos = falta.filter((o) => passos.some((x) => x.id === o.depois));
    if (!prontos.length) { aviso(`${q}: inserir ${falta.map((o) => `${o.id} depois de ${o.depois}`).join(", ")}: o 'depois' não existe`); break; }
    for (const o of prontos) {
      let i = passos.findIndex((x) => x.id === o.depois);
      while (passos[i + 1]?.depois === o.depois) i++;
      passos.splice(i + 1, 0, { id: o.id, depois: o.depois, origem: "inserido", arq: doProjeto(o.id) });
    }
    falta = falta.filter((o) => !prontos.includes(o));
  }
  return { fl, q: `${fl.skill}.${fl.fluxo}`, passos };
}

// ---------------------------------------------------------------- o estado do item

/** Os campos do status.md da pasta da spec do item, dentro da `pasta` (Kiro ou OpenSpec); sem ele, null. */
function statusMdDe(dir, id) {
  for (const raizSpec of [".kiro/specs", "openspec/changes"]) {
    const d = path.join(dir, ...raizSpec.split("/"));
    if (!fs.existsSync(d)) continue;
    for (const n of fs.readdirSync(d).sort()) {
      const f = path.join(d, n, "status.md");
      if (nomeDoId(n, id) && fs.existsSync(f)) {
        const c = Object.fromEntries(linhas(lerTexto(f), "Campo").map((x) => [x.Campo, x.Valor]));
        return { arquivo: path.relative(dir, f).split(path.sep).join("/"), fase: vazio(c.Fase) ? "—" : c.Fase.replace(/`/g, ""), autonomia: vazio(c.Autonomia) ? null : c.Autonomia.replace(/`/g, "") };
      }
    }
  }
  return null;
}

/** O disjuntor do acordos.json da equipe, com o padrão no que falta (reprovacoes 2, paralelo 1; sem teto de tentativas
 *  nem de horas). */
function disjuntorDe(raiz, plan) {
  const f = path.join(raiz, plan, "acordos.json");
  let d = {};
  if (fs.existsSync(f)) {
    try { d = JSON.parse(lerTexto(f))?.disjuntor ?? {}; } catch (e) { throw new Error(`${plan}/acordos.json: ${e.message}`); }
  }
  const ok = (x, cond, padrao) => (x === undefined || x === null ? padrao : cond(x) ? x : (() => { throw new Error(`${plan}/acordos.json: disjuntor com valor inválido (${JSON.stringify(x)})`); })());
  return { tentativas: ok(d.tentativas, (x) => inteiro(x), null), horas: ok(d.horas, (x) => typeof x === "number" && x > 0, null),
    reprovacoes: ok(d.reprovacoes, (x) => inteiro(x), DISJUNTOR.reprovacoes), paralelo: ok(d.paralelo, (x) => inteiro(x), DISJUNTOR.paralelo) };
}

/** A raiz do projeto, a pasta de trabalho (relativa a ela: a raiz do git onde se roda, dentro da worktree) e a branch. */
function ondeSeTrabalha(o, exec) {
  const dir = path.resolve(o.projeto || process.cwd()), raiz = raizDoPerfil(dir);
  const git = (...a) => { const r = exec("git", ["-C", dir, ...a]); return r?.status === 0 ? String(r.stdout ?? "").trim() || null : null; };
  const topo = git("rev-parse", "--show-toplevel"), trabalho = topo && path.resolve(topo).startsWith(raiz) ? path.resolve(topo) : dir;
  return { raiz, trabalho, pasta: path.relative(raiz, trabalho).split(path.sep).join("/") || ".", branch: git("branch", "--show-current") };
}

/** O status do backlog.md da equipe do item. */
function statusDoBacklog(raiz, plan, id) {
  const f = path.join(raiz, plan, "backlog.md");
  if (!fs.existsSync(f)) throw new Error(`${plan}/backlog.md não existe: rode na raiz de um projeto com o Sabiá configurado`);
  const l = linhas(lerTexto(f), "id").find((x) => mesmoId(x.id, id));
  if (!l) throw new Error(`${id} não está no ${plan}/backlog.md`);
  return { id: l.id, status: vazio(l.status) ? "nova" : l.status };
}

// ---------------------------------------------------------------- os comandos

/** O contexto de um comando: o framework (o da versão instalada, ou --framework), o fluxo resolvido e o loop. */
function contexto(id, o, exec) {
  if (!id || !ID_ITEM.test(id)) throw new Error(`diga o id do item (ex.: pab-ft-031) — use: sabia loop <iniciar|fechar|mostrar|resumo|apagar> <id>`);
  const onde = ondeSeTrabalha(o, exec);
  const fw = o.framework ? path.resolve(o.framework) : frameworkDoProjeto(onde.raiz);
  const m = carregar(fw), resolvidos = {};
  const resolver = (q) => (q in resolvidos ? resolvidos[q] : (resolvidos[q] = passosDoFluxo(m, onde.raiz, q)));
  const destino = (q, passo, saida) => resolver(q)?.passos.find((x) => x.id === passo)?.saidas?.[saida];
  return { ...onde, m, resolver, destino, loop: lerLoop(onde.raiz, id) };
}

/** O estado do item agora: o status do backlog, a Fase e a autonomia do status.md (dentro da pasta) e o disjuntor. */
function estado(c, id, o) {
  const plan = planDe(c.raiz, { id });
  const bl = statusDoBacklog(c.raiz, plan, id), md = statusMdDe(c.trabalho, id);
  if (md && !FASES.includes(md.fase)) throw new Error(`${md.arquivo}: Fase "${md.fase}" (use ${FASES.join(", ")})`);
  if (md?.autonomia && !AUTONOMIAS.includes(md.autonomia)) throw new Error(`${md.arquivo}: Autonomia "${md.autonomia}" (use ${AUTONOMIAS.join(", ")})`);
  return { ...bl, fase: md?.fase ?? "—", autonomiaMd: md?.autonomia ?? null, disjuntor: disjuntorDe(c.raiz, plan) };
}

const parou = (texto) => ({ codigo: PAROU, texto });

/** `sabia loop iniciar <id> --fluxo <skill.fluxo> --passo <passo> [--tarefa] [--subagente] [--autonomia] [--retomar]`:
 *  abre o passo, numa tentativa nova quando é a primeira, quando a última terminou ou caiu, ou com --retomar. */
export function iniciar(id, o = {}, { exec, agora = new Date() } = {}) {
  const c = contexto(id, o, exec);
  if (!o.fluxo) throw new Error("diga o fluxo: --fluxo <skill.fluxo> (ex.: sa-desenvolver.codificar)");
  if (!o.passo) throw new Error("diga o passo: --passo <id do passo>");
  const r = c.resolver(o.fluxo);
  if (!r) throw new Error(`fluxo ${o.fluxo} não existe no Sabiá instalado (use skill.fluxo, ex.: sa-desenvolver.codificar)`);
  const ativos = r.passos.filter((x) => x.origem !== "removido"), x = ativos.find((y) => y.id === o.passo);
  if (!x) throw new Error(`o passo ${o.passo} não é de ${r.q}${r.passos.some((y) => y.id === o.passo) ? " neste projeto (removido no .sabia/fluxo/)" : ""}: ${ativos.map((y) => y.id).join(", ")}`);
  const tarefa = o.tarefa ?? null;
  if (tarefa !== null && !TAREFA.test(tarefa)) throw new Error(`--tarefa "${tarefa}": o número da tarefa (N.M) ou R<n>`);
  const subagente = o.subagente ?? null;
  if (subagente !== null) {
    const papeis = [].concat(x.chama || []).filter((q) => c.m.fluxos[q]?.d.dono === SUBAGENTE);
    const proprio = x.subagente ? [`${r.q}.${x.id}`] : [];
    if (![...papeis, ...proprio].includes(subagente))
      throw new Error(`--subagente "${subagente}": o passo ${r.q}.${x.id} ${papeis.length || proprio.length ? `lança só ${[...papeis, ...proprio].join(" ou ")}` : "não lança subagente"}`);
  }
  if (o.autonomia !== undefined && !AUTONOMIAS.includes(o.autonomia)) throw new Error(`--autonomia "${o.autonomia}": use ${AUTONOMIAS.map((a) => `"${a}"`).join(", ")}`);
  const e = estado(c, id, o), dev = doDesenvolvimento(r.q);
  const l = c.loop ?? { id: e.id, pasta: c.pasta, branch: c.branch, status: e.status, fase: e.fase, disjuntor: e.disjuntor, fluxos: [] };
  let fl = l.fluxos.find((y) => y.fluxo === r.q);
  // a autonomia é do fluxo, gravada na primeira vez: o --autonomia vale sobre o status.md (a especificação sempre o
  // passa); sem ele, no desenvolvimento, o status.md ou a de outro fluxo do desenvolvimento do item (a trilha trivial)
  const doMd = dev ? e.autonomiaMd : null, irmao = dev ? l.fluxos.find((y) => doDesenvolvimento(y.fluxo))?.autonomia ?? null : null;
  const autonomia = fl?.autonomia ?? o.autonomia ?? doMd ?? irmao;
  if (!autonomia) throw new Error(dev ? `sem o status.md da spec na pasta ${c.pasta}, diga a autonomia na primeira vez: --autonomia ${AUTONOMIAS.map((a) => `"${a}"`).join(" | ")}`
    : `diga a autonomia de ${r.q} na primeira vez (a da linha Especificação da ficha): --autonomia ${AUTONOMIAS.map((a) => `"${a}"`).join(" | ")}`);
  if (fl && o.autonomia !== undefined && o.autonomia !== fl.autonomia) throw new Error(`a autonomia de ${id} em ${r.q} é "${fl.autonomia}" e não troca`);
  if (fl && doMd && doMd !== fl.autonomia) throw new Error(`a autonomia de ${id} em ${r.q} é "${fl.autonomia}" no loop e o status.md diz "${doMd}": a autonomia não troca`);

  Object.assign(l, { pasta: c.pasta, branch: c.branch, status: e.status, fase: e.fase, disjuntor: e.disjuntor });
  const ultima = fl?.tentativas.at(-1) ?? null, u = ultimoNoAutopilot(l);
  const caiu = Boolean(ultima?.passos.some((p) => p.fim === null));
  const nova = !ultima || o.retomar || caiu || encerrada(r.q, ultima, c.destino);
  const auto = noDisjuntor({ fluxo: r.q, autonomia });
  if (auto && !o.retomar) {
    // o teto gravado antes da última retomada (a pessoa retomou por outro fluxo) não prende mais
    const desde = janela(l), teto = [ultima, u?.t].find((t) => t?.teto && quando(t) >= desde);
    if (teto) return parou(`o disjuntor parou ${id} (teto: ${teto.teto}): só a pessoa retoma ("autopilot ${id}", com npx sabia loop iniciar … --retomar)`);
    if (nova && ultima) {
      const n = contas(l, r.q).tentativas;
      if (l.disjuntor.tentativas !== null && n + 1 > l.disjuntor.tentativas) {
        ultima.teto = "tentativas";
        gravarLoop(c.raiz, l);
        return parou(`o disjuntor parou ${id}: ${n} de ${l.disjuntor.tentativas} tentativas em ${r.q} (teto: tentativas) — grave o Retomar e pare com "precisa da pessoa"`);
      }
    }
  }
  // o paralelo conta quando o item começa (não no meio, entre um passo e o próximo): os outros da IA autopilot com passo aberto
  const comecando = !u || u.p.fim === null || o.retomar || encerrada(u.f.fluxo, u.t, c.destino);
  if (auto && comecando) {
    const dir = path.join(c.raiz, ".sabia/local"), outros = [];
    for (const n of fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^loop-.+\.json$/.test(f)).sort() : []) {
      const outro = n.slice(5, -5);
      if (mesmoId(outro, id)) continue;
      let ol = null;
      try { ol = lerLoop(c.raiz, outro); } catch { continue; }  // o ilegível não conta
      if (rodandoNoAutopilot(ol)) outros.push(ol.id);
    }
    if (outros.length >= l.disjuntor.paralelo)
      return parou(`o paralelo do disjuntor é ${l.disjuntor.paralelo} e já há ${outros.length} item(ns) da IA autopilot com passo aberto nesta máquina (${outros.join(", ")}): espere um terminar, ou feche o passo que caiu com npx sabia loop fechar <id>`);
  }
  if (!fl) l.fluxos.push((fl = { fluxo: r.q, autonomia, tentativas: [] }));
  if (nova) fl.tentativas.push({ n: fl.tentativas.length + 1, retomada: Boolean(o.retomar), teto: null, passos: [] });
  fl.tentativas.at(-1).passos.push({ passo: x.id, tarefa, fase: e.fase, subagente, inicio: iso(agora), fim: null, saida: null, fecho: null });
  gravarLoop(c.raiz, l);
  const t = fl.tentativas.at(-1);
  return { codigo: 0, texto: `${rel(id)}: ${r.q}.${x.id} aberto (tentativa ${t.n}${t.retomada && t.passos.length === 1 ? ", retomada" : ""}${caiu ? "; o passo anterior ficou interrompido" : ""})` };
}

/** `sabia loop fechar <id> [--fluxo <skill.fluxo>] [--saida "<chave>"] [--fecho "<linha>"]`: fecha o passo aberto (com
 *  --fluxo, o desse fluxo) e, na IA autopilot, confere o disjuntor (as reprovações seguidas e as horas). */
export function fechar(id, o = {}, { exec, agora = new Date() } = {}) {
  const c = contexto(id, o, exec), l = c.loop;
  if (!l) throw new Error(`${id} não tem loop: abra o passo com npx sabia loop iniciar ${id} --fluxo <skill.fluxo> --passo <passo>`);
  const q = o.fluxo ? c.resolver(o.fluxo)?.q ?? String(o.fluxo) : null;
  const aberto = cronologia(l).filter(({ f, p }) => p.fim === null && (!q || f.fluxo === q)).at(-1);
  if (!aberto) throw new Error(`${id} não tem passo aberto${q ? ` em ${q}` : ""}: abra com npx sabia loop iniciar`);
  const { f, t, p } = aberto, x = c.resolver(f.fluxo)?.passos.find((y) => y.id === p.passo);
  const saida = o.saida ?? null, fecho = o.fecho ?? null;
  if (saida !== null) {
    const chaves = Object.keys(x?.saidas ?? {});
    if (!chaves.includes(saida)) throw new Error(`--saida "${saida}": ${chaves.length ? `use uma chave exata das saídas de ${f.fluxo}.${p.passo}: ${chaves.map((k) => `"${k}"`).join(", ")}` : `o passo ${f.fluxo}.${p.passo} não tem saídas`}`);
  }
  if (fecho !== null) {
    const prefixos = FECHO_DE[p.subagente];
    if (!prefixos) throw new Error(`--fecho: só no passo com o subagente sa-revisar.revisar ou sa-verificar.verificar (o aberto é ${f.fluxo}.${p.passo}${p.subagente ? `, com ${p.subagente}` : ", sem subagente"})`);
    const validos = FECHOS.filter((k) => prefixos.some((pr) => k.startsWith(pr)));
    if (!validos.includes(fecho)) throw new Error(`--fecho "${fecho}": use a linha exata, ${validos.map((k) => `"${k}"`).join(", ")}`);
  }
  Object.assign(p, { fim: iso(agora), saida, fecho });
  try { const e = estado(c, id, o); Object.assign(l, { status: e.status, fase: e.fase }); } catch { /* o status e a Fase ficam os do início */ }
  let texto = `${rel(id)}: ${f.fluxo}.${p.passo} fechado (${hhmm(duracao(p) / 3600000)})${saida ? ` → ${saida}` : ""}`;
  if (noDisjuntor(f)) {
    const k = contas(l, f.fluxo), d = l.disjuntor;
    const teto = k.reprovacoes >= d.reprovacoes ? ["reprovacoes", `${k.reprovacoes} reprovações seguidas (limite ${d.reprovacoes})`]
      : d.horas !== null && k.horas > d.horas ? ["horas", `${hhmm(k.horas)} de ${d.horas}h`] : null;
    if (teto) {
      t.teto = teto[0];
      gravarLoop(c.raiz, l);
      return parou(`${texto}\no disjuntor parou ${id}: ${teto[1]} (teto: ${teto[0]}) — grave o Retomar, faça commit e push da branch e pare com "precisa da pessoa"`);
    }
  }
  gravarLoop(c.raiz, l);
  return { codigo: 0, texto };
}

/** `sabia loop mostrar <id> [--json]`: o loop com as durações, as contas do disjuntor e o passo interrompido. */
export function mostrar(id, o = {}, { exec } = {}) {
  const c = contexto(id, o, exec), l = c.loop;
  if (!l) throw new Error(`${id} não tem loop (${rel(id)})`);
  const u = ultimoPasso(l), uDev = cronologia(l).filter(({ f }) => doDesenvolvimento(f.fluxo) && !DA_PESSOA.includes(f.fluxo)).at(-1) ?? null;
  const fluxoAtual = uDev?.f.fluxo ?? null, k = fluxoAtual ? contas(l, fluxoAtual) : { tentativas: 0, horas: 0, reprovacoes: 0 };
  const interrompidos = cronologia(l).filter((y) => y.p.fim === null && y.p !== u?.p).map(({ f, p }) => `${f.fluxo}.${p.passo}`);
  const parada = paradaDoLoop(l, c.destino);
  if (o.json) return { codigo: 0, texto: JSON.stringify({ ...l, calculado: { fluxo: fluxoAtual ?? null, ...k, horas: Math.round(k.horas * 100) / 100, rodando: rodando(l), interrompidos, parada, execucao: linhaExecucao(l) } }, null, 2) };
  const d = l.disjuntor, lim = (n, x) => (x === null ? `${n}` : `${n}/${x}`);
  const out = [`${l.id} · ${l.status} · Fase ${l.fase} · ${l.pasta}${l.branch ? ` · ${l.branch}` : ""}`,
    `disjuntor${uDev && noDisjuntor(uDev.f) ? "" : " (só vale na IA autopilot do desenvolvimento)"}: ${lim(k.tentativas, d.tentativas)} tentativas em ${fluxoAtual ?? "—"} · ${hhmm(k.horas)}${d.horas === null ? "" : ` de ${d.horas}h`} · ${lim(k.reprovacoes, d.reprovacoes)} reprovações seguidas · paralelo ${d.paralelo}`];
  for (const f of l.fluxos) {
    out.push("", `${f.fluxo} · ${f.autonomia}`);
    for (const t of f.tentativas) {
      out.push(`  tentativa ${t.n}${t.retomada ? " (retomada)" : ""}${t.teto ? ` · teto: ${t.teto}` : ""}`);
      for (const p of t.passos) {
        const marca = p.fim !== null ? hhmm(duracao(p) / 3600000) : u && u.p === p ? "aberto" : "⚠ interrompido";
        out.push(`    ${p.passo}${p.tarefa ? ` #${p.tarefa}` : ""}${p.subagente ? ` ↳ ${p.subagente}` : ""}  ${p.inicio} · ${marca}${p.saida ? ` → ${p.saida}` : ""}${p.fecho ? ` · ${p.fecho}` : ""}`);
      }
    }
  }
  if (interrompidos.length) out.push("", `passo interrompido (a sessão caiu): ${interrompidos.join(", ")} — não conta nas horas`);
  if (parada) out.push("", `parado em ${parada.fluxo}.${parada.passo}: ${parada.motivo}`);
  return { codigo: 0, texto: out.join("\n") };
}

/** `sabia loop resumo <id>`: a linha Execução. */
export function resumo(id, o = {}, { exec } = {}) {
  const c = contexto(id, o, exec);
  if (!c.loop) throw new Error(`${id} não tem loop (${rel(id)})`);
  return { codigo: 0, texto: linhaExecucao(c.loop) };
}

/** `sabia loop apagar <id>`: no encerrar, depois do resumo. */
export function apagar(id, o = {}, { exec } = {}) {
  if (!id || !ID_ITEM.test(id)) throw new Error("diga o id do item — use: sabia loop apagar <id>");
  const f = arquivoDoLoop(path.resolve(o.projeto || process.cwd()), id);
  if (!fs.existsSync(f)) return { codigo: 0, texto: `${id} não tem loop: nada a apagar` };
  fs.rmSync(f);
  return { codigo: 0, texto: `${rel(id)} apagado` };
}

export const COMANDOS_LOOP = { iniciar, fechar, mostrar, resumo, apagar };
