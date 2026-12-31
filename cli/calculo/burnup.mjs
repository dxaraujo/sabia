// O burn-up do projeto de escopo fechado: que parte já foi feita, por sprint ou por semana, até 100%, com o planejado, a
// previsão e o que dá para fazer até o prazo. 100% são as fatias e os bugs do backlog, sem os cancelados; cada um vale 1
// (na migração com `.feature`, os cenários da fatia, e o bug 0), e a sustentação fica fora. Cada ponto usa o escopo daquele dia (`entrou_em`, `concluida_em` e o `desde` do cancelamento):
// quando entra item, a linha perde alguns pontos, e a marca diz por quê. Nada é guardado à parte. No escopo aberto não há
// 100%: só a release com o Fim declarado tem previsão (`releasesComPrazo`).
import { planoDoBurnup } from "./cronograma.mjs";
import { farolDe } from "./metricas.mjs";
import { CANCELADO, CONCLUIDO, CONTA, lerMotivo, rastroDe } from "../projeto/backlog.mjs";
import { semValor } from "../projeto/tabela.mjs";
import { ehData } from "../projeto/datas.mjs";
import { itensDaRede, redeDe } from "./rede.mjs";
import { periodosDoProjeto } from "./periodos.mjs";
import { umaCasa } from "./numeros.mjs";

 // períodos no gráfico

const quando = (prev, n) => { const w = prev.mc.periodos(n), f = prev.calendario.fimEm; return { p50: f(w.p50), p85: f(w.p85), p95: f(w.p95) }; };
/** Quantos períodos inteiros da previsão cabem até `data`. */
const cabem = (prev, data) => { let k = 0; while (k < 520 && prev.calendario.fimEm(k + 1) <= data) k++; return k; };

/** O que falta, com o que ainda deve entrar: `taxa`, o quanto o escopo cresceu até agora (`crescimentoDe`). */
export const comCrescimento = (n, taxa) => n + Math.round(n * taxa);

const fimDe = (x) => (CONCLUIDO.has(x.status) && ehData(x.concluida_em) ? x.concluida_em : null), ordem = (v) => v.filter(ehData).sort();
const saiu = (x) => (CANCELADO.has(x.status) ? /\bdesde (\d{4}-\d{2}-\d{2})/.exec(x.motivo ?? "")?.[1] ?? "0000" : null), entrou = (x) => ordem([x.entrou_em, fimDe(x)])[0] ?? "0000";
/** A foto das fatias e dos bugs (`conta`) num dia: (d) → { feitos, escopo }, com o que já tinha entrado e não tinha sido
 *  cancelado. O cancelado conta até o dia do cancelamento (sem a data, nunca contou); o item sem `entrou_em`, desde o
 *  início; e o concluído nunca fica fora do escopo. */
export function fotoDe(conta, { cenarios = null } = {}) {
  return (d) => {
    const dentro = conta.filter((x) => entrou(x) <= d && (saiu(x) == null || saiu(x) > d)), peso = pesoNoDia(cenarios, d);
    return { feitos: dentro.filter((x) => fimDe(x) && fimDe(x) <= d).reduce((n, x) => n + peso(x), 0), escopo: dentro.reduce((n, x) => n + peso(x), 0) };
  };
}
/** Quanto o item vale no dia `d`: 1, ou, com `cenarios` (`cenariosDoBurnup`), os cenários dele que já tinham entrado (o do item
 *  concluído até lá conta todo); o item fora do mapa, como o bug, vale 0. */
export const pesoNoDia = (cenarios, d) => (x) => (!cenarios ? 1 : fimDe(x) && fimDe(x) <= d ? (cenarios.get(x.id) ?? []).length : (cenarios.get(x.id) ?? []).filter((c) => c.em != null && c.em <= d).length);

/** Quanto o escopo cresceu da linha de base até o dia `d`: 0.2 é 20% a mais. Sem a linha de base não há plano com que
 *  comparar, e o escopo que diminuiu não conta: 0. */
export function crescimentoDe(itens, base, d, { cenarios = null } = {}) {
  if (!base || d <= base.em) return 0;
  const foto = fotoDe(itens.filter((x) => CONTA.has(x.tipo)), { cenarios }), antes = foto(base.em).escopo;
  return antes ? Math.max(0, foto(d).escopo / antes - 1) : 0;
}

/** O que entrou e o que saiu do escopo depois do dia `desde`, do mais novo para o mais antigo: [{ em, id, titulo, tipo, entrou,
 *  quem, origem, pai, motivo }]. Quem fez vem do rastro da `obs`, e o porquê da saída, da coluna `motivo`. */
function mudancasDoEscopo(conta, desde, hoje) {
  const no = (d) => d > desde && d <= hoje;
  return conta.flatMap((x) => {
    const r = rastroDe(x.obs), e = entrou(x), s = saiu(x), comum = { id: x.id, titulo: x["título"] || null, tipo: x.tipo }, fez = s && (r.cancelamento ?? (r.triagem?.data === s ? r.triagem : null));
    if (s && s <= e) return [];
    return [...(no(e) ? [{ em: e, ...comum, entrou: true, quem: r.cadastro?.quem ?? (semValor(x.relator) ? null : x.relator), origem: /(?:^| · )(?:origem|veio de) ([^·]+)/.exec(x.obs ?? "")?.[1].trim() ?? null, pai: semValor(x.pai) ? null : x.pai, motivo: null }] : []),
      ...(s && no(s) ? [{ em: s, ...comum, entrou: false, quem: fez?.quem ?? null, origem: null, pai: null, motivo: lerMotivo(x.motivo)?.texto || null }] : [])];
  }).sort((a, b) => b.em.localeCompare(a.em) || a.id.localeCompare(b.id));
}

/** O que tirar do escopo para a previsão de 85% caber no prazo: os últimos do backlog, sem o urgente, o que já começou e
 *  aquele de que outro item que fica depende. `cabe(n)`: se `n` itens (ou cenários, pelo `peso`) cabem; `piso(itens)`, o fim
 *  do caminho crítico. → { itens: [{ id, titulo }], basta }; `basta` é falso quando nem tirando esses cabe. */
function corteDe({ itens, abertos, prazo, cabe, piso, peso = () => 1 }) {
  const somado = abertos.reduce((s, x) => [...s, s.at(-1) + peso(x)], [0]);
  let a = 0, b = abertos.length; // o maior número dos primeiros abertos que cabe
  while (a < b) { const m = Math.ceil((a + b) / 2); if (cabe(somado[m])) a = m; else b = m - 1; }
  const { deps } = redeDe(itensDaRede(itens)), fora = new Set(), livre = (x) => !fora.has(x.id) && x.status !== "em-andamento" && x.prioridade !== "crítica" && !abertos.some((y) => !fora.has(y.id) && deps.get(y.id)?.includes(x.id));
  for (let x; fora.size < abertos.length - a && (x = abertos.findLast(livre));) fora.add(x.id);
  const fim = piso(itens.map((x) => (fora.has(x.id) ? { ...x, status: "cancelada" } : x)));
  return { itens: abertos.filter((x) => fora.has(x.id)).map((x) => ({ id: x.id, titulo: x["título"] || null })), basta: fora.size === abertos.length - a && !(fim > prazo) };
}

/** O burn-up do projeto. `itens`, as linhas do backlog.md; `ciclos`, o trabalho da equipe (`trabalhoDe`); `prev`, a
 *  previsão (`previsaoDe`) ou nulo; `base`, a linha de base do cronograma.md, de onde sai o planejado (sem ela, a reta do
 *  início ao prazo); `piso(itens)`, o fim do caminho crítico deles. → { unidade, prazo, periodos, atual, pontos: [{ k, em, feitos, escopo, pct, entraram }], plano: [[data, %]],
 *  total, feitos, falta, base, concluido_em, media, previsao, farol, precisa (o ritmo que o prazo pede), crescimento
 *  (`crescimentoDe`, já na previsão), escopo: { desde, antes, mudancas }, corte (`corteDe`, só quando a previsão passa do prazo),
 *  sem_fatias }. Com `cenarios` (`cenariosDoBurnup`), tudo em cenários, e `unidade_de_conta: "cenário"`. */
export function burnupDoProjeto({ itens, ciclos, hoje, prazo = null, prev = null, base: linhaDeBase = null, piso = () => null, cenarios = null }) {
  const kanban = ciclos.some((c) => c.kanban), conta = itens.filter((x) => CONTA.has(x.tipo)), vivos = conta.filter((x) => !CANCELADO.has(x.status)), peso = pesoNoDia(cenarios, hoje);
  const soma = (xs) => xs.reduce((n, x) => n + peso(x), 0), total = soma(vivos), feitos = soma(vivos.filter((x) => CONCLUIDO.has(x.status))), falta = total - feitos;
  // o sorteio só conhece a vazão: a data nunca fica antes do fim do caminho crítico (`piso`)
  const crescimento = crescimentoDe(itens, linhaDeBase, hoje, { cenarios }), critico = piso(itens);
  const previsao = prev?.mc && falta ? Object.fromEntries(Object.entries(quando(prev, comCrescimento(falta, crescimento))).map(([k, d]) => [k, d && critico > d ? critico : d])) : null;
  const limite = ordem([hoje, prazo, previsao?.p95 ?? previsao?.p85, linhaDeBase?.fim]).at(-1), periodos = periodosDoProjeto(ciclos, conta, hoje, limite);
  const atual = Math.max(0, periodos.findIndex((p) => hoje <= p.fim)), foto = fotoDe(conta, { cenarios });
  const pontos = [];
  // o plano do início: o que já estava no backlog no primeiro dia ou, se não havia nada, no fim do primeiro período com item
  let base = foto(periodos[0].inicio).escopo, antes = base, desde = periodos[0].inicio;
  periodos.slice(0, atual + 1).forEach((p, k) => {
    const em = k === atual ? hoje : p.fim, f = foto(em);
    if (!base) { antes = base = f.escopo; desde = em; }
    pontos.push({ k, em, ...f, pct: f.escopo ? umaCasa(100 * f.feitos / f.escopo) : 0, entraram: f.escopo - antes });
    antes = f.escopo;
  });
  const media = prev?.amostras.length ? umaCasa(prev.amostras.reduce((a, b) => a + b, 0) / prev.amostras.length) : null;
  const k = prazo && prev && falta && prazo >= hoje ? cabem(prev, prazo) : 0, precisa = k ? Math.ceil(10 * comCrescimento(falta, crescimento) / k) / 10 : null;
  if (linhaDeBase) desde = linhaDeBase.em;
  const farol = prazo ? farolDe(previsao, prazo) : null, passa = prazo >= hoje && (farol === "amarelo" || farol === "vermelho");
  const comFatia = new Set(conta.map((x) => x.pai).filter(Boolean));
  return { unidade: kanban ? "semana" : "sprint", ...(cenarios ? { unidade_de_conta: "cenário" } : {}), prazo, periodos, atual, pontos, plano: planoDoBurnup(periodos[0].inicio, { base: linhaDeBase, prazo }), linha_de_base: linhaDeBase ? { em: linhaDeBase.em, itens: linhaDeBase.itens, fim: linhaDeBase.fim } : null, total, feitos, falta, base, crescimento, escopo: { desde, antes: foto(desde).escopo, mudancas: mudancasDoEscopo(conta, desde, hoje) }, media, previsao, precisa,
    concluido_em: total && !falta ? ordem(vivos.map(fimDe)).at(-1) ?? null : null, farol,
    corte: passa ? corteDe({ itens, abertos: vivos.filter((x) => !CONCLUIDO.has(x.status)), prazo, piso, peso, cabe: (n) => { const d = quando(prev, comCrescimento(n, crescimento)).p85; return d != null && d <= prazo; } }) : null,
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
