// O relatório para a direção (`sabia relatorio` e o botão do Andamento): uma página só, com o que o Sabiá já calcula para o
// painel (o burn-up, a previsão, as releases, as perguntas, as métricas e a carga de revisão). Sai sob pedido, para qualquer
// pessoa; nada se grava no planejamento. Não leva id de regra, de fatia nem nome de pessoa.

const pctDe = (r) => (r.concluida_em ? 100 : r.cenarios ? Math.round(100 * r.concluidos / r.cenarios) : r.total ? Math.round(100 * r.feitos / r.total) : 0);
const previsaoDe = (r) => (r.previsao ? { p50: r.previsao.p50, p85: r.previsao.p85 } : null);

/** A release como o relatório mostra: a frase (os objetivos), o prazo declarado (no escopo aberto), o fim estimado pelo
 *  conteúdo dela (no fechado), a previsão, o percentual e a marca (concluída, em curso, a seguir). O "atrasado" e o "em risco"
 *  do escopo fechado ficam só no cabeçalho. */
function releaseDe(r, fechado) {
  return { nome: r.release, frase: r.objetivos.join(" · ") || null, prazo: fechado ? null : r.fim, fim: fechado ? r.fim : null, previsao: previsaoDe(r), pct: pctDe(r),
    marca: r.marca ?? null, alerta: fechado ? null : r.prazo ?? null, concluida_em: r.concluida_em };
}

/** O relatório de `doc` (o `documentosDoProjeto`). `desde`: o início do que conta como entregue (sem ele, o do último período
 *  fechado); `nome`, o do projeto. → { cabecalho: { projeto, data, prazo, farol, situacao }, andou: { pct, p50, p85, unidade } | null,
 *  releases, entregues, pegando, proximas }. */
export function relatorioDe(doc, { hoje = doc.hoje, desde = null, nome = null } = {}) {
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
    pegando: [],
    proximas: emCurso < 0 ? [] : releases.slice(emCurso + 1, emCurso + 4),
  };
}

