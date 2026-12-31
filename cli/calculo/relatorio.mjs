// O relatório para a direção (`sabia relatorio` e o botão do Andamento): uma página só, com o que o Sabiá já calcula para o
// painel (o burn-up, a previsão, as releases, as perguntas, as métricas e a carga de revisão). Sai sob pedido, para qualquer
// pessoa; nada se grava no planejamento. Não leva id de regra, de fatia nem nome de pessoa.
import { MINIMO } from "./metricas.mjs";
import { dataBr, diasEntre, ehData } from "../projeto/datas.mjs";
import { plural } from "../projeto/texto.mjs";

const pctDe = (r) => (r.concluida_em ? 100 : r.cenarios ? Math.round(100 * r.concluidos / r.cenarios) : r.total ? Math.round(100 * r.feitos / r.total) : 0);
const previsaoDe = (r) => (r.previsao ? { p50: r.previsao.p50, p85: r.previsao.p85 } : null);

/** A release como o relatório mostra: a frase (os objetivos), o prazo declarado (no escopo aberto), o fim estimado pelo
 *  conteúdo dela (no fechado), a previsão, o percentual e a marca (concluída, em curso, a seguir). O "atrasado" e o "em risco"
 *  do escopo fechado ficam só no cabeçalho. */
function releaseDe(r, fechado) {
  return { nome: r.release, frase: r.objetivos.join(" · ") || null, prazo: fechado ? null : r.fim, fim: fechado ? r.fim : null, previsao: previsaoDe(r), pct: pctDe(r),
    marca: r.marca ?? null, alerta: fechado ? null : r.prazo ?? null, concluida_em: r.concluida_em };
}

const p85 = (v) => { const o = [...v].sort((a, b) => a - b); return o[Math.max(0, Math.ceil(0.85 * o.length) - 1)]; };
const naRelease = (rs, prev) => (rs.length === 1 ? `segura a release ${rs[0]}${prev ? `, prevista para ${dataBr(prev)}` : ""}` : `segura as releases ${rs.join(", ")}`);

/** O que está pegando, no máximo 5 linhas { texto, efeito }, sem id nem nome: as perguntas vencidas que seguram release (uma
 *  linha por release); a etapa (o Trabalho) com item aberto há mais dias que o P85 das já concluídas dela (só com pelo menos
 *  o MINIMO de medidas do modo; sem, a linha não sai); a revisão acima da capacidade (item 26); e os riscos abertos do portão
 *  da última release (`riscos`, os do `lerAlvo`). `linhas`, as do trabalho (`trabalhoDe`). */
function pegandoDe(doc, { hoje, linhas = [], riscos = [], topo }) {
  const out = [], rel = doc.release_de ?? {}, prevDe = new Map(topo.flatMap((r) => [r, ...(r.subs ?? [])]).map((r) => [r.release, r.previsao?.p85 ?? null]));
  const vencidas = (doc.migracao?.perguntas ?? []).filter((p) => p.situacao === "vencida"), porRelease = new Map();
  for (const p of vencidas) for (const r of new Set(p.segura.map((id) => rel[id]).filter(Boolean))) porRelease.set(r, (porRelease.get(r) ?? 0) + 1);
  for (const [r, n] of porRelease) out.push({ texto: `${plural(n, "pergunta passou", "perguntas passaram")} do prazo sem resposta`, efeito: naRelease([r], prevDe.get(r)) });
  // a etapa: a mesma linha (item e trabalho) pode repetir de uma sprint para a outra; vale a que tem conclusão, ou a última
  const uma = new Map();
  for (const l of linhas) if (l.Trabalho && ehData(l.iniciada_em)) { const k = `${l.Item}|${l.Trabalho}`, j = uma.get(k); if (!j || ehData(l.concluida_em) || !ehData(j.concluida_em)) uma.set(k, l); }
  const minimo = MINIMO[doc.modo === "kanban" ? "kanban" : "scrum"].minimo;
  for (const t of [...new Set([...uma.values()].map((l) => l.Trabalho))]) {
    const ls = [...uma.values()].filter((l) => l.Trabalho === t), feitas = ls.filter((l) => ehData(l.concluida_em)).map((l) => diasEntre(l.iniciada_em, l.concluida_em));
    if (feitas.length < minimo) continue;
    const normal = p85(feitas), lentas = ls.filter((l) => !ehData(l.concluida_em) && l.iniciada_em <= hoje && diasEntre(l.iniciada_em, hoje) > normal);
    if (!lentas.length) continue;
    const rs = [...new Set(lentas.map((l) => rel[l.Item]).filter(Boolean))], maior = Math.max(...lentas.map((l) => diasEntre(l.iniciada_em, hoje)));
    out.push({ texto: `A etapa de ${t} está mais lenta que o normal: ${plural(lentas.length, "item", "itens")} há até ${maior} dias (o normal é até ${normal})`, efeito: rs.length ? naRelease(rs, rs.length === 1 ? prevDe.get(rs[0]) : null) : "pode empurrar o fim do projeto" });
  }
  const acima = doc.revisao?.acima ?? [];
  if (acima.length) out.push({ texto: `A revisão passa da capacidade da equipe em ${plural(acima.length, "período", "períodos")} (${acima.join(", ")})`, efeito: "o que não for revisado a tempo passa para o período seguinte" });
  const ultima = topo.at(-1);
  if (riscos.length && ultima && !ultima.concluida_em) {
    const graus = [...new Set(riscos.map((x) => x.grau).filter(Boolean))];
    out.push({ texto: `${plural(riscos.length, "risco aberto", "riscos abertos")} da troca${graus.length ? ` (${graus.join(", ")})` : ""}`, efeito: `${riscos.length === 1 ? "segura" : "seguram"} o portão da release ${ultima.release}` });
  }
  return out.slice(0, 5);
}

/** O relatório de `doc` (o `documentosDoProjeto`). `desde`: o início do que conta como entregue (sem ele, o do último período
 *  fechado); `nome`, o do projeto; `linhas` e `riscos`, para o que está pegando (`pegandoDe`). → { cabecalho: { projeto, data, prazo, farol, situacao }, andou: { pct, p50, p85, unidade } | null,
 *  releases, entregues, pegando, proximas }. */
export function relatorioDe(doc, { hoje = doc.hoje, desde = null, nome = null, linhas = [], riscos = [] } = {}) {
  const fechado = doc.escopo === "fechado", B = doc.burnup, topo = doc.roadmap?.releases ?? [];
  const acabou = B?.concluido_em ?? null, farol = B ? B.farol ?? (doc.prazo ? "cinza" : null) : null;
  const situacao = !fechado || !doc.prazo || acabou ? null : doc.prazo < hoje ? "atrasado" : farol === "amarelo" || farol === "vermelho" ? "em risco" : null;
  const periodos = B?.periodos ?? doc.roadmap?.periodos ?? [], fechados = periodos.filter((p) => p.fim < hoje);
  desde ??= fechados.at(-1)?.inicio ?? periodos[0]?.inicio ?? hoje;
  const releases = topo.map((r) => releaseDe(r, fechado)), todas = topo.flatMap((r) => [r, ...(r.subs ?? [])]);
  const emCurso = topo.findIndex((r) => !r.concluida_em);
  return {
    cabecalho: { projeto: nome, data: hoje, prazo: doc.prazo ?? null, farol, situacao },
    andou: B ? { pct: B.pontos.at(-1)?.pct ?? 0, p50: B.previsao?.p50 ?? null, p85: B.previsao?.p85 ?? null, unidade: B.unidade_de_conta === "cenário" ? "cenários" : "itens", concluido_em: acabou } : null,
    releases,
    desde,
    entregues: todas.filter((r) => r.concluida_em && r.concluida_em >= desde).sort((a, b) => a.concluida_em.localeCompare(b.concluida_em)).map((r) => ({ nome: r.release, frase: r.objetivos.join(" · ") || null, concluida_em: r.concluida_em })),
    pegando: pegandoDe(doc, { hoje, linhas, riscos, topo }),
    proximas: emCurso < 0 ? [] : releases.slice(emCurso + 1, emCurso + 4),
  };
}

