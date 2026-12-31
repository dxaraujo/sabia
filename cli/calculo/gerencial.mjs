// Os números do Acompanhamento, a tela gerencial de todas as equipes: o avanço de cada uma no mês (30 dias), na quinzena
// (15) ou na semana (7), sempre até hoje e comparado com o período anterior do mesmo tamanho. A foto de uma data passada é
// recalculada com o que havia nela (o escopo, os concluídos e a previsão); nada é gravado à parte. Puro, sem arquivo.
import { burnupDoProjeto, comCrescimento, crescimentoDe, fotoDe } from "./burnup.mjs";
import { fimDoCritico, planejadoNoDia } from "./cronograma.mjs";
import { historicoDe, previsaoDe } from "./metricas.mjs";
import { periodosDoProjeto } from "./periodos.mjs";
import { ehData, somarDias } from "../projeto/datas.mjs";
import { umaCasa } from "./numeros.mjs";
import { CONCLUIDO, TERMINAL } from "../projeto/backlog.mjs";

const JANELAS = { mes: 30, quinzena: 15, semana: 7 };

/** O trabalho como era no dia `d`: só as sprints e as linhas que já tinham começado, com o fim posterior apagado. */
const ciclosEm = (ciclos, d) => ciclos.filter((c) => c.kanban || c.inicio <= d).map((c) => ({ ...c, ...(c.kanban ? {} : { aberta: c.fim >= d }),
  itens: c.itens.filter((x) => ehData(x.iniciada_em) && x.iniciada_em <= d).map((x) => (ehData(x.concluida_em) && x.concluida_em > d ? { ...x, concluida_em: "" } : x)) }));

/** O acompanhamento de uma equipe. `itens`, as linhas do backlog (id, tipo, status, entrou_em, concluida_em, motivo);
 *  `ciclos`, o trabalho dela. → { inicio, feitos, total, pct, plan, unidade, media, previsao, farol, precisa, janelas:
 *  { mes | quinzena | semana: { de, feitos, anterior, entraram, pct, p85 } }, entregas: { mes, quinzena, semana: [{ inicio,
 *  fim, n }] }, curva: [{ mes, em, pct, plan }] }. No escopo aberto não há percentual do projeto, planejado nem curva. Com
 *  `cenarios` (`cenariosDoBurnup`), o percentual, o total e a previsão vão em cenários; as janelas e as entregas, em itens. */
export function acompanhamentoDaEquipe({ itens, ciclos, hoje, fechado = false, prazo = null, aPartirDe = null, base: linhaDeBase = null, acordos = null, cenarios = null }) {
  const peso = cenarios ? (x) => cenarios.get(x.id)?.length ?? 0 : undefined;
  const conta = itens.filter((x) => x.tipo === "fatia" || x.tipo === "bug"), foto = fotoDe(conta, { cenarios }), fins = conta.filter((x) => CONCLUIDO.has(x.status) && ehData(x.concluida_em)).map((x) => x.concluida_em);
  const inicio = periodosDoProjeto(ciclos, conta, hoje, hoje)[0]?.inicio ?? hoje, prev = previsaoDe(ciclos, itens, hoje, { aPartirDe, peso });
  const medidas = fechado ? historicoDe(ciclos, itens).duracao_por_tamanho : null, piso = (xs, cs, d, p) => fimDoCritico(xs, cs, d, { acordos, medidas, pouco: p?.pouco ?? true });
  const B = fechado ? burnupDoProjeto({ itens, ciclos, hoje, prazo, prev, base: linhaDeBase, piso: (xs) => piso(xs, ciclos, hoje, prev), cenarios }) : null, pct = (f) => (f.escopo ? umaCasa(100 * f.feitos / f.escopo) : 0), entre = (a, b) => fins.filter((d) => d > a && d <= b).length;
  // a previsão que se tinha no dia `d`
  const p85Em = (d) => {
    if (!fechado || d < inicio) return null;
    const f = foto(d), falta = f.escopo - f.feitos, cs = ciclosEm(ciclos, d), xs = itens.map((x) => (ehData(x.concluida_em) && x.concluida_em > d ? { ...x, concluida_em: "", status: "em-andamento" } : x)), p = falta ? previsaoDe(cs, xs, d, { aPartirDe, peso }) : null;
    return p?.mc ? [p.calendario.fimEm(p.mc.periodos(comCrescimento(falta, crescimentoDe(itens, linhaDeBase, d, { cenarios }))).p85), piso(xs.filter((x) => !ehData(x.entrou_em) || x.entrou_em <= d), cs, d, p)].filter(Boolean).sort().at(-1) : null;
  };
  const janelas = Object.fromEntries(Object.entries(JANELAS).map(([k, n]) => { const a = somarDias(hoje, -n);
    return [k, { de: somarDias(a, 1), feitos: entre(a, hoje), anterior: entre(somarDias(a, -n), a), entraram: conta.filter((x) => ehData(x.entrou_em) && x.entrou_em > a && x.entrou_em <= hoje).length, pct: fechado ? pct(foto(a)) : null, p85: p85Em(a) }]; }));
  // as entregas: os 8 últimos meses do calendário, as 6 últimas quinzenas e as 8 últimas semanas, contadas até hoje
  const blocos = (n, q) => Array.from({ length: q }, (_, k) => somarDias(hoje, -n * (q - 1 - k))).filter((b) => b >= inicio).map((b) => ({ inicio: somarDias(b, 1 - n), fim: b, n: entre(somarDias(b, -n), b) }));
  const mesesAte = (fim) => { const out = []; for (let m = inicio.slice(0, 7); m <= fim.slice(0, 7);) { out.push(m); const [a, k] = m.split("-").map(Number); m = k === 12 ? `${a + 1}-01` : `${a}-${String(k + 1).padStart(2, "0")}`; } return out; };
  const fimDoMes = (m) => somarDias(somarDias(`${m}-01`, 32).slice(0, 8) + "01", -1);
  const entregas = { mes: mesesAte(hoje).slice(-8).map((m) => ({ inicio: `${m}-01`, fim: fimDoMes(m) < hoje ? fimDoMes(m) : hoje, n: fins.filter((d) => d.startsWith(m) && d <= hoje).length })), quinzena: blocos(15, 6), semana: blocos(7, 8) };
  const comum = { inicio, feitos: fins.length, unidade: ciclos.some((c) => c.kanban) ? "semana" : "sprint", media: prev?.amostras?.length ? umaCasa(prev.amostras.reduce((a, b) => a + b, 0) / prev.amostras.length) : null, janelas, entregas };
  if (!B) return { ...comum, total: null, pct: null, plan: null, previsao: null, farol: null, precisa: null, curva: [] };
  const agora = foto(hoje);
  return { ...comum, plano: B.plano, feitos: B.feitos, total: B.total, pct: pct(agora), plan: planejadoNoDia(B.plano, hoje), previsao: B.previsao, farol: B.farol, precisa: B.precisa, concluido_em: B.concluido_em,
    curva: mesesAte(hoje).map((m) => { const em = fimDoMes(m) < hoje ? fimDoMes(m) : hoje; return { mes: m, em, pct: pct(foto(em)), plan: planejadoNoDia(B.plano, em) }; }) };
}

/** Os itens parados de cada equipe, com os que esperam outra. `equipes`: [{ sigla, itens }], as linhas do backlog com o
 *  `motivo`; `porDe`, o leitor de quem impede. → Map(sigla → { total, por_outra, liberados }): `por_outra`, os que esperam
 *  item de outra equipe ainda aberto; `liberados`, os que esperavam e já podem voltar. */
export function paradosDe(equipes, quemImpede) {
  const status = new Map(equipes.flatMap((e) => e.itens.map((x) => [x.id.toLowerCase(), x.status])));
  return new Map(equipes.map((e) => {
    const meus = new Set(e.itens.map((x) => x.id.toLowerCase())), parados = e.itens.filter((x) => x.status === "impedida" || x.status === "impedido"), o = { total: parados.length, por_outra: 0, liberados: 0 };
    for (const x of parados) {
      const fora = quemImpede(x).filter((id) => !meus.has(id.toLowerCase()) && status.has(id.toLowerCase()));
      if (!fora.length) continue;
      if (fora.every((id) => TERMINAL.has(status.get(id.toLowerCase())))) o.liberados++; else o.por_outra++;
    }
    return [e.sigla, o];
  }));
}
