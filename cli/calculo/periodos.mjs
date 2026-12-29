// Os períodos do projeto: as sprints ou, no Kanban, as semanas.
import { diasEntre, ehData, somarDias } from "../projeto/datas.mjs";
import { semanaDe } from "./metricas.mjs";

const n2 = (x) => String(x).padStart(2, "0");

const TETO = 120;

/** As sprints ou as semanas do projeto, da primeira à que contém `ate`: as sprints que existem, com as datas delas, e as
 *  futuras no passo da última; no kanban, as semanas de segunda a domingo. → [{ nome, longo, inicio, fim }] */
export function periodosDoProjeto(ciclos, itens, hoje, ate) {
  const out = [], kanban = ciclos.some((c) => c.kanban);
  if (kanban) {
    const datas = [...ciclos.flatMap((c) => c.itens.map((x) => x.iniciada_em)), ...itens.map((x) => x.concluida_em)].filter((d) => ehData(d) && d <= hoje).sort();
    for (let w = semanaDe(datas[0] ?? hoje); out.length < TETO && (w <= ate || w <= hoje); w = somarDias(w, 7)) {
      const [a, m, d] = w.split("-");
      out.push({ nome: `${d}/${m}`, longo: `Semana de ${d}/${m}/${a}`, inicio: w, fim: somarDias(w, 6) });
    }
    return out;
  }
  const todas = ciclos.filter((s) => ehData(s.inicio) && ehData(s.fim)).sort((a, b) => a.inicio.localeCompare(b.inicio));
  // o período vai até a véspera da sprint seguinte: o que fechou no intervalo entre as duas não se perde
  todas.forEach((s, k) => out.push({ nome: s.chave.replace(/^\d{4}\/Sprint (\d+)$/, "S$1"), longo: s.chave, inicio: s.inicio, fim: todas[k + 1] ? somarDias(todas[k + 1].inicio, -1) : s.fim }));
  const ult = todas.at(-1), dura = ult ? diasEntre(ult.inicio, ult.fim) : 13, passo = Math.max(1, Math.ceil((dura + 1) / 7)) * 7;
  let [, ano, nn] = /^(\d{4})\/Sprint (\d+)$/.exec(ult?.chave ?? "") ?? [null, hoje.slice(0, 4), 0], ini = ult ? somarDias(ult.inicio, passo) : hoje;
  if (ult && ini <= ult.fim) ini = somarDias(ult.fim, 1);
  for (nn = Number(nn); out.length < TETO && (ini <= ate || ini <= hoje); ini = somarDias(ini, passo)) {
    if (ini.slice(0, 4) > ano) { ano = ini.slice(0, 4); nn = 0; }
    nn++;
    if (out.length) out.at(-1).fim = somarDias(ini, -1);
    out.push({ nome: `S${n2(nn)}`, longo: `${ano}/Sprint ${n2(nn)}`, inicio: ini, fim: somarDias(ini, dura) });
  }
  return out;
}
