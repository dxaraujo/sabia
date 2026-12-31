// node --test   (nesta pasta) — os números do Acompanhamento, conferidos à mão.
import assert from "node:assert/strict";
import { test } from "node:test";
import { planejadoNoDia, planoDoBurnup } from "./cronograma.mjs";
import { acompanhamentoDaEquipe, paradosDe } from "./gerencial.mjs";

const mais = (d, q) => new Date(Date.parse(d) + q * 864e5).toISOString().slice(0, 10);
// kanban desde 05/10 (segunda): 2 itens por semana, na quarta e na quinta, por 10 semanas; hoje, quarta 16/12
const hoje = "2026-12-16", INI = "2026-10-05";
const feitos = Array.from({ length: 10 }, (_, k) => [2, 3].map((d) => mais(INI, 7 * k + d))).flat().map((concluida_em, k) => ({ id: `pab-ft-${100 + k}`, tipo: "fatia", status: "concluida", entrou_em: INI, concluida_em }));
const abertos = Array.from({ length: 10 }, (_, k) => ({ id: `pab-ft-${200 + k}`, tipo: "fatia", status: "nova", entrou_em: k < 8 ? INI : "2026-12-10" }));
const itens = [...feitos, ...abertos, { id: "pab-at-1", tipo: "sustentação", status: "concluida", entrou_em: "2026-12-01", concluida_em: "2026-12-02" }, { id: "pab-ep-1", tipo: "épico", status: "fatiado", entrou_em: INI }];
const ciclos = [{ kanban: true, itens: feitos.map((x) => ({ Item: x.id, Trabalho: "desenvolvimento", iniciada_em: mais(x.concluida_em, -1), concluida_em: x.concluida_em })) }];

test("acompanhamento: os itens do período, os do anterior e os novos, sem a sustentação e sem o épico", () => {
  const a = acompanhamentoDaEquipe({ itens, ciclos, hoje });
  // semana (10 a 16/12): só a quinta 10/12; na anterior (03 a 09/12), a quinta 03 e a quarta 09
  assert.deepEqual(a.janelas.semana, { de: "2026-12-10", feitos: 1, anterior: 2, entraram: 2, pct: null, p85: null });
  // quinzena (02 a 16/12): 02, 03, 09 e 10; na anterior (17/11 a 01/12), 18, 19, 25 e 26
  assert.deepEqual([a.janelas.quinzena.feitos, a.janelas.quinzena.anterior, a.janelas.mes.feitos], [4, 4, 8]);
  assert.deepEqual(a.entregas.mes.map((x) => [x.inicio, x.n]), [["2026-10-01", 8], ["2026-11-01", 8], ["2026-12-01", 4]]);
  assert.deepEqual([a.entregas.semana.length, a.entregas.semana.at(-1).n, a.entregas.quinzena.at(-1).n], [8, 1, 4]);
  // no escopo aberto não há percentual do projeto, planejado nem previsão
  assert.deepEqual([a.feitos, a.total, a.pct, a.plan, a.previsao, a.curva], [20, null, null, null, null, []]);
});

test("acompanhamento no escopo fechado: o percentual, o planejado, a previsão e como ela era antes", () => {
  const a = acompanhamentoDaEquipe({ itens, ciclos, hoje, fechado: true, prazo: "2027-02-15" });
  assert.deepEqual([a.inicio, a.feitos, a.total, a.pct, a.unidade], [INI, 20, 30, 66.7, "semana"]);
  // 72 dos 133 dias do início ao prazo
  assert.equal(a.plan, 54.1);
  // há sete dias (09/12): 19 de 28; os dois que entraram em 10/12 ainda não existiam
  assert.equal(a.janelas.semana.pct, 67.9);
  // 10 itens a 2 por semana: a previsão é depois da que se tinha com 9 itens uma semana antes
  assert.ok(a.previsao.p85 > hoje && a.janelas.semana.p85 && a.previsao.p85 >= a.janelas.semana.p85);
  assert.equal(a.farol, "verde");
  assert.deepEqual(a.curva.map((x) => [x.em, x.pct]), [["2026-10-31", 28.6], ["2026-11-30", 57.1], ["2026-12-16", 66.7]]);
  // antes do início não há previsão; sem prazo não há planejado
  assert.equal(acompanhamentoDaEquipe({ itens, ciclos, hoje: "2026-10-20", fechado: true }).janelas.mes.p85, null);
  const reta = planoDoBurnup(INI, { prazo: "2027-02-15" });
  assert.deepEqual([planejadoNoDia(null, hoje), planejadoNoDia(reta, "2027-03-01"), planejadoNoDia(reta, "2026-01-01")], [null, 100, 0]);
  // uma sequência longa que falta segura a previsão: 10 itens G em fila, a partir de hoje, são 30 dias úteis
  const fila = itens.map((x) => (/^pab-ft-20/.test(x.id) ? { ...x, tamanho: "G", "depende de": x.id === "pab-ft-200" ? "" : `pab-ft-${Number(x.id.slice(7)) - 1}` } : x));
  assert.equal(acompanhamentoDaEquipe({ itens: fila, ciclos, hoje, fechado: true }).previsao.p85, "2027-01-26");
});

test("acompanhamento por cenários: o total, o percentual e a previsão em cenários; as entregas continuam em itens", () => {
  // cada fatia vale 2 cenários; o bug, que não está no mapa, não conta
  const cenarios = new Map(itens.filter((x) => x.tipo === "fatia").map((x) => [x.id, [{ em: INI }, { em: INI }]]));
  const a = acompanhamentoDaEquipe({ itens, ciclos, hoje, fechado: true, prazo: "2027-02-15", cenarios }), b = acompanhamentoDaEquipe({ itens, ciclos, hoje, fechado: true, prazo: "2027-02-15" });
  assert.deepEqual([a.total, a.feitos, a.pct, a.entregas.semana.at(-1).n], [60, 40, 66.7, b.entregas.semana.at(-1).n]);
  // a vazão dobra com o que falta: a previsão é a mesma
  assert.equal(a.previsao.p85, b.previsao.p85);
});

test("parados: o que espera outra equipe, o que já pode voltar e o parado por fora", () => {
  const por = { "cor-1": ["pag-1"], "cor-2": ["pag-2"], "cor-3": [], "cor-4": ["pag-2", "pag-1"], "cor-5": ["cor-1"] };
  const m = paradosDe([{ sigla: "cor", itens: Object.keys(por).map((id) => ({ id, status: "impedida" })) }, { sigla: "pag", itens: [{ id: "pag-1", status: "em-andamento" }, { id: "PAG-2", status: "concluida" }] }], (x) => por[x.id]);
  assert.deepEqual([m.get("cor"), m.get("pag")], [{ total: 5, por_outra: 2, liberados: 1 }, { total: 0, por_outra: 0, liberados: 0 }]);
});
