// node --test   (nesta pasta)
import assert from "node:assert/strict";
import { test } from "node:test";
import { htmlDoGantt, legendaDoGantt } from "../painel/navegador/gantt.mjs";
import { roadmapDaEquipe } from "./roadmap.mjs";
import { amostraDaPrevisao, farolDe, historicoDe, monteCarlo } from "./metricas.mjs";
import { estadoDaRelease, lerRoadmap, prazoDaRelease, releasesDosItens } from "../projeto/releases.mjs";

const COM_COLUNA = `# Roadmap

## R1

| Campo | Valor |
|---|---|
| Objetivos | cliente consulta o extrato sozinho · reduzir chamados em 30% |
| Início | 2026-11-02 |
| Fim | 2026-12-18 |
| Concluída em | |

## R2

| Campo | Valor |
|---|---|
| Objetivos | cobrança |
| Início | 2027-01-04 |
| Fim | 2027-01-15 |
| Concluída em | |
`;

// três sprints fechadas (vazão 2, 4 e 3) e a aberta, de duas semanas
const linha = (Item, concluida_em, Trabalho = "desenvolvimento") => ({ Item, Trabalho, concluida_em, iniciada_em: concluida_em });
const sprints = [
  { chave: "2026/Sprint 24", inicio: "2026-12-14", fim: "2026-12-25", aberta: true, itens: [] },
  { chave: "2026/Sprint 23", inicio: "2026-11-30", fim: "2026-12-11", aberta: false, itens: [linha("A", "2026-12-01"), linha("B", "2026-12-02"), linha("C", "2026-12-03", "atendimento")] },
  { chave: "2026/Sprint 22", inicio: "2026-11-16", fim: "2026-11-27", aberta: false, itens: [linha("D", "2026-11-17"), linha("E", "2026-11-18"), linha("F", "2026-11-19", "especificação"), linha("G", "2026-11-20")] },
  { chave: "2026/Sprint 21", inicio: "2026-11-02", fim: "2026-11-13", aberta: false, itens: [linha("H", "2026-11-03"), linha("I", "2026-11-04"), linha("J", "2026-11-05")] },
];
const itens = [
  { id: "pab-ep-03", tipo: "épico", status: "concluida" }, { id: "pab-ft-030", tipo: "fatia", pai: "pab-ep-03", status: "concluida" }, { id: "pab-ft-031", tipo: "fatia", pai: "pab-ep-03", status: "concluida" }, { id: "pab-ft-032", tipo: "fatia", pai: "pab-ep-03", status: "concluida" },
  { id: "pab-ep-04", titulo: "Extrato", tipo: "épico", status: "fatiado", tags: ["extrato"] }, { id: "pab-ft-040", tipo: "fatia", pai: "pab-ep-04", status: "concluida" }, { id: "pab-ft-041", tipo: "fatia", pai: "pab-ep-04", status: "elegivel" },
  { id: "pab-ft-042", tipo: "fatia", pai: "pab-ep-04", status: "cancelada" }, { id: "pab-ft-060", tipo: "fatia", pai: "pab-ep-04", status: "aceita" },
  { id: "pab-ft-050", tipo: "bug", status: "nova" }, { id: "pab-at-012", tipo: "sustentação", status: "nova" },
  { id: "pab-ep-05", tipo: "épico", status: "a-moldar" }, { id: "pab-ep-06", tipo: "épico", status: "a-moldar" }, { id: "pab-ft-070", tipo: "fatia", status: "nova" }, { id: "pab-ft-071", tipo: "fatia", status: "concluida" },
  // as entregas (fatias e bugs concluídos) que a previsão conta: 2 na Sprint 21 (uma no sábado, que fica nela), 4 na 22, 3 na 23; a sustentação não conta
  ...[["2026-11-05", "fatia"], ["2026-11-14", "bug"], ["2026-11-17", "fatia"], ["2026-11-18", "fatia"], ["2026-11-20", "bug"], ["2026-11-26", "fatia"], ["2026-12-01", "fatia"], ["2026-12-03", "fatia"], ["2026-12-09", "bug"], ["2026-12-02", "sustentação"]]
    .map(([concluida_em, tipo], k) => ({ id: `pab-ft-9${String(k).padStart(2, "0")}`, tipo, status: "concluida", concluida_em })),
];

// a release de cada item, na coluna do backlog
const REL = { "pab-ep-04": "R1", "pab-ft-050": "r1", "pab-at-012": "R1", "pab-ep-05": "R2", "pab-ft-060": "R2" }, naColuna = itens.map((x) => ({ ...x, release: REL[x.id] ?? null }));

test("lerRoadmap: uma seção por release, os objetivos separados por ·, e as datas; o que falta vira aviso", () => {
  const r = lerRoadmap(COM_COLUNA);
  assert.deepEqual(r.releases.map((x) => [x.release, x.objetivos, x.inicio, x.fim, x.concluida_em]), [
    ["R1", ["cliente consulta o extrato sozinho", "reduzir chamados em 30%"], "2026-11-02", "2026-12-18", null],
    ["R2", ["cobrança"], "2027-01-04", "2027-01-15", null]]);
  assert.deepEqual(r.avisos, []);
  // no escopo fechado as datas são calculadas: a release sem elas está certa
  assert.deepEqual(lerRoadmap("## R9\n| Campo | Valor |\n|---|---|\n| Objetivos | x |\n", { fechado: true }).avisos, []);
  assert.deepEqual(lerRoadmap("# Roadmap\n\n## R9\n\n| Campo | Valor |\n|---|---|\n| Início | 2027-02-01 |\n| Fim | 2027-01-01 |\n").avisos, ["R9 sem Objetivos"]);
  assert.deepEqual(lerRoadmap("## R9\n| Campo | Valor |\n|---|---|\n| Objetivos | x |\n| Início | 2027-02-01 |\n| Fim | 2027-01-01 |\n").avisos, ["R9: o Início (2027-02-01) depois do Fim (2027-01-01)"]);
  assert.deepEqual(lerRoadmap("# Roadmap\n").releases, []);
  // o marco da migração (Prova, Pré-requisitos, Portão, Fonte): texto, e null sem a linha
  const m = lerRoadmap("## R1\n| Campo | Valor |\n|---|---|\n| Objetivos | x |\n| Prova | 12 cenários de parity_tests/ |\n| Pré-requisitos | R0 |\n| Portão | os cenários da release passando |\n| Fonte | parity_tests/ |\n").releases[0];
  assert.deepEqual([m.prova, m.prerequisitos, m.portao, m.fonte], ["12 cenários de parity_tests/", "R0", "os cenários da release passando", "parity_tests/"]);
  assert.deepEqual([r.releases[0].prova, r.releases[0].prerequisitos, r.releases[0].portao, r.releases[0].fonte], [null, null, null, null]);
});

test("estado e prazo da release: as regras do sabia-app", () => {
  const hoje = "2026-12-21";
  assert.deepEqual([
    { inicio: "2026-12-01", fim: "2027-01-10" }, { inicio: "2027-01-01", fim: "2027-02-01" }, { inicio: "2026-11-01", fim: "2026-12-20" },
    { fim: "2026-12-20", concluida_em: "2026-12-20" }, { fim: "2026-12-20", concluida_em: "2026-12-10" }, { fim: "2026-12-20", concluida_em: "2026-12-21" }].map((r) => estadoDaRelease(r, hoje)),
  ["andamento", "futura", "passou", "prazo", "antes", "depois"]);
  assert.deepEqual([prazoDaRelease({ fim: "2026-12-20" }, hoje), prazoDaRelease({ fim: "2027-01-10", previsao: { data: "2027-01-22" } }, hoje), prazoDaRelease({ fim: "2027-01-10", previsao: { data: "2027-01-08" } }, hoje),
    prazoDaRelease({ fim: "2026-12-20", concluida_em: "2026-12-25" }, hoje)], ["atrasada", "em risco", null, null]);
});

test("amostra da previsão: no scrum, fatias e bugs por sprint fechada; no kanban, por semana; o ponto de partida e os mínimos", () => {
  const a = amostraDaPrevisao(sprints, itens, "2026-12-21");
  assert.deepEqual([a.modo, a.periodos.map((p) => [p.periodo, p.vazao]), a.pouco, a.curto], ["scrum", [["2026/Sprint 21", 2], ["2026/Sprint 22", 4], ["2026/Sprint 23", 3]], false, true]);
  // a data: o fim da sprint aberta e o passo do timebox (14 dias)
  assert.deepEqual([a.calendario.fimEm(1), a.calendario.fimEm(3)], ["2026-12-25", "2027-01-22"]);
  // o ponto de partida: a sprint ou a data; se sobra menos que o mínimo (3 sprints), vale tudo, com aviso
  const c = amostraDaPrevisao(sprints, itens, "2026-12-21", { aPartirDe: "2026/Sprint 22" });
  assert.deepEqual([c.amostras, c.periodos.map((p) => p.fora), c.pouco], [[2, 4, 3], [false, false, false], false]);
  assert.match(c.avisos[0], /ignorado: depois de 2026\/Sprint 22 há 2 de 3 sprints/);
  const mais = [{ chave: "2026/Sprint 25", inicio: "2026-12-28", fim: "2027-01-08", aberta: true, itens: [] }, { ...sprints[0], aberta: false }, ...sprints.slice(1)];
  const d = amostraDaPrevisao(mais, itens, "2026-12-28", { aPartirDe: "2026-11-16" });
  assert.deepEqual([d.periodos.map((p) => [p.periodo, p.fora]), d.amostras, d.avisos], [[["2026/Sprint 21", true], ["2026/Sprint 22", false], ["2026/Sprint 23", false], ["2026/Sprint 24", false]], [4, 3, 0], []]);
  assert.match(amostraDaPrevisao(sprints, itens, "2026-12-21", { aPartirDe: "2026/Sprint 09" }).avisos[0], /não há a sprint fechada 2026\/Sprint 09/);
  // kanban: por semana fechada, da primeira com entrega até a anterior à de hoje; a data é a sexta
  const k = amostraDaPrevisao([{ chave: "Kanban", kanban: true, aberta: true, inicio: null, fim: null, itens: [] }], itens, "2026-12-21");
  assert.deepEqual([k.modo, k.periodos.map((p) => [p.periodo, p.vazao]), k.pouco, k.curto], ["kanban",
    [["2026-11-02", 1], ["2026-11-09", 1], ["2026-11-16", 3], ["2026-11-23", 1], ["2026-11-30", 2], ["2026-12-07", 1], ["2026-12-14", 0]], false, true]);
  assert.deepEqual([k.calendario.fimEm(1), k.calendario.fimEm(2)], ["2026-12-25", "2027-01-01"]);
  const ks = amostraDaPrevisao([{ chave: "Kanban", kanban: true, aberta: true, itens: [] }], itens, "2026-12-21", { aPartirDe: "2026/Sprint 22" });
  assert.match(ks.avisos[0], /no kanban, informe uma data/);
  const kd = amostraDaPrevisao([{ chave: "Kanban", kanban: true, aberta: true, itens: [] }], itens, "2026-12-21", { aPartirDe: "2026-11-18" });
  assert.deepEqual(kd.periodos.filter((p) => p.fora).map((p) => p.periodo), ["2026-11-02", "2026-11-09"]);
});

test("Monte Carlo: com a semente fixa, a mesma previsão; vazão constante dá a conta exata; só zeros não prevê", () => {
  const um = monteCarlo([2, 3, 4, 0, 5, 3]), dois = monteCarlo([2, 3, 4, 0, 5, 3]);
  assert.deepEqual(um.periodos(30), dois.periodos(30));
  const w = um.periodos(30);
  assert.ok(w.p50 <= w.p85 && w.p85 <= w.p95);
  assert.deepEqual(monteCarlo([3, 3, 3]).periodos(9), { p50: 3, p85: 3, p95: 3 });
  assert.deepEqual(monteCarlo([3, 3, 3]).quantos(4), { p50: 12, p85: 12, p95: 12 });
  const q = um.quantos(4);
  assert.ok(q.p95 <= q.p85 && q.p85 <= q.p50);
  assert.equal(monteCarlo([0, 0]), null);
  // o farol: verde com o P85 no prazo, amarelo só com o P50, vermelho sem; cinza sem previsão
  assert.deepEqual([farolDe({ p50: "2027-01-01", p85: "2027-01-10" }, "2027-01-10"), farolDe({ p50: "2027-01-01", p85: "2027-01-11" }, "2027-01-10"),
    farolDe({ p50: "2027-01-11", p85: "2027-01-20" }, "2027-01-10"), farolDe(null, "2027-01-10")], ["verde", "amarelo", "vermelho", "cinza"]);
});

test("releasesDosItens: a coluna e a do épico pai; a que não existe e a que tem sub-releases viram aviso", () => {
  const r = releasesDosItens(lerRoadmap(COM_COLUNA), naColuna);
  assert.deepEqual(["pab-ep-04", "pab-ft-041", "pab-ft-050", "pab-ft-060", "pab-ft-070"].map((x) => r.de.get(x) ?? null), ["R1", "R1", "R1", "R2", null]);
  assert.deepEqual(r.avisos, []);
  const s = releasesDosItens(lerRoadmap(COM_COLUNA + "\n## R2.1\n\n| Campo | Valor |\n|---|---|\n| Dentro de | R2 |\n| Objetivos | x |\n| Início | 2027-01-04 |\n| Fim | 2027-01-15 |\n"), [{ id: "A", release: "R7" }, { id: "B", release: "R7" }, { id: "C", release: "R2" }, { id: "D", release: "r2.1" }]);
  assert.deepEqual([[...s.de], s.avisos], [[["d", "R2.1"]], ["A, B: a release R7 não existe no roadmap.md", "C: a R2 tem sub-releases, e o item vai numa delas"]]);
});

test("roadmapDaEquipe no escopo aberto: o avanço pelos itens, a previsão da que tem Fim e o épico por dividir sem previsão", () => {
  const r = roadmapDaEquipe(COM_COLUNA, { itens: naColuna, sprints, hoje: "2026-12-21" });
  const [r1, r2] = r.releases;
  // R1: as fatias do pab-ep-04 (a cancelada não conta e a pab-ft-060 é da R2), o bug e a sustentação, que não pesa na previsão
  assert.deepEqual(r1.itens.map((x) => [x.id, x.unidades]), [["pab-ft-040", 0], ["pab-ft-041", 1], ["pab-ft-050", 1], ["pab-at-012", 0]]);
  assert.deepEqual(r1.epicos.map((x) => [x.id, x.fatias, x.concluidas, x.por_dividir]), [["pab-ep-04", 3, 1, false]]);
  assert.deepEqual([r1.total, r1.feitos, r1.estado, r1.prazo, r1.marca], [4, 1, "passou", "atrasada", "em curso"]);
  // 2 unidades pelo Monte Carlo das 3 sprints fechadas (2, 4 e 3 entregas): cabem na aberta; o Fim já passou, farol vermelho
  assert.deepEqual(r1.previsao, { data: "2026-12-25", de: "2026-12-25", ate: "2026-12-25", p50: "2026-12-25", p85: "2026-12-25", p95: "2026-12-25", unidades: 2, aproximada: false, farol: "vermelho" });
  assert.deepEqual(r.vazao, { unidade: "sprint", periodos: 3, amostras: [2, 4, 3], media: 3, pouco: false, curto: true });
  assert.ok(r.avisos.includes("histórico curto (3 sprints; o recomendado é 6): a previsão ainda oscila"));
  // R2: o pab-ep-05 ainda não foi dividido: não se sabe o tamanho, e não há previsão
  assert.deepEqual([r2.itens.map((x) => x.id), r2.epicos.map((x) => [x.id, x.por_dividir, x.unidades]), r2.previsao, r2.estado, r2.prazo, r2.marca], [["pab-ft-060"], [["pab-ep-05", true, 3]], null, "futura", null, "a seguir"]);
  // dividido, a previsão aparece: 2 da R1, a pab-ft-060 e as 3 dele, 6 acumuladas: 2 sprints no P50 (08/01), 3 no P85 (22/01); o Fim (15/01) entre os dois
  const div = [...naColuna, ...["pab-ft-081", "pab-ft-082", "pab-ft-083"].map((id) => ({ id, tipo: "fatia", status: "nova", pai: "pab-ep-05" }))], d2 = roadmapDaEquipe(COM_COLUNA, { itens: div, sprints, hoje: "2026-12-21" }).releases[1];
  assert.deepEqual([d2.previsao.unidades, d2.previsao.p50, d2.previsao.p85, d2.previsao.farol, d2.prazo], [4, "2027-01-08", "2027-01-22", "amarelo", "em risco"]);
  // sem o Fim, nada de previsão
  assert.equal(roadmapDaEquipe(COM_COLUNA.replace("| Fim | 2027-01-15 |", "| Fim | |"), { itens: div, sprints, hoje: "2026-12-21" }).releases[1].previsao, null);
  assert.deepEqual(r.sem_release.map((x) => x.id), ["pab-ep-06", "pab-ft-070"]);
  // o eixo do Gantt: as sprints que existem e as seguintes, até seis semanas depois do último fim
  assert.deepEqual([r.periodos[0].nome, r.periodos.find((p) => p.inicio === "2026-12-28").longo], ["S21", "2026/Sprint 25"]);
  // sem sprint fechada, sem previsão; com menos de 3 sprints, pouco histórico (farol cinza)
  const s = roadmapDaEquipe(COM_COLUNA, { itens: naColuna, sprints: [sprints[0]], hoje: "2026-12-21" });
  assert.deepEqual([s.releases[0].previsao, s.vazao], [null, null]);
  assert.match(s.avisos.at(-1), /sem sprint fechada ou semana fechada com entrega/);
  const p = roadmapDaEquipe(COM_COLUNA, { itens: naColuna, sprints: sprints.slice(0, 3), hoje: "2026-12-21" });
  assert.deepEqual([p.releases[0].previsao, p.vazao.pouco], [null, true]);
  assert.match(p.avisos.at(-1), /pouco histórico \(2 de 3 sprints\)/);
  // sprints fechadas sem nenhuma fatia ou bug concluído: sem previsão
  const z = roadmapDaEquipe(COM_COLUNA, { itens: naColuna.filter((x) => !x.concluida_em), sprints, hoje: "2026-12-21" });
  assert.deepEqual(z.releases.map((x) => x.previsao), [null, null]);
  assert.ok(z.avisos.includes("nenhuma fatia ou bug concluído nas sprints do histórico: sem previsão"));
});

test("roadmapDaEquipe no escopo fechado: o início e o fim saem dos itens, sem farol por release", () => {
  const semDatas = COM_COLUNA.replace(/\| (Início|Fim) \| .* \|\n/g, ""), com = naColuna.map((x) => (x.id === "pab-ft-040" ? { ...x, iniciada_em: "2026-11-05", concluida_em: "2026-11-12" } : x));
  const r = roadmapDaEquipe(semDatas, { itens: com, sprints, hoje: "2026-12-21", fechado: true }), [r1, r2] = r.releases;
  assert.deepEqual(r.avisos.filter((x) => /sem Início|sem Fim/.test(x)), []);
  // R1: do primeiro item começado ao P85 do que falta; R2, do período em que a vez dela chega ao P85, com o épico por dividir pela mediana
  assert.deepEqual([r1.calculada, r1.inicio, r1.fim, r1.previsao.farol, r1.prazo], [true, "2026-11-05", "2026-12-25", null, null]);
  assert.deepEqual([r2.inicio >= "2026-12-14", r2.fim, r2.previsao.aproximada, r2.previsao.unidades, r2.prazo], [true, "2027-01-08", true, 4, null]);
  // mudar a coluna do item o leva à outra release, sem tocar no roadmap.md
  const m = roadmapDaEquipe(semDatas, { itens: com.map((x) => (x.id === "pab-ft-050" ? { ...x, release: "R2" } : x)), sprints, hoje: "2026-12-21", fechado: true });
  assert.deepEqual(m.releases.map((x) => x.total), [3, 2]);
});

test("roadmapDaEquipe: todos os itens terminados pede a conclusão; a concluída sai da conta da previsão", () => {
  const t = "## R1\n| Campo | Valor |\n|---|---|\n| Objetivos | a |\n| Início | 2026-11-01 |\n| Fim | 2026-12-01 |\n| Concluída em | 2026-11-30 |\n\n## R2\n| Campo | Valor |\n|---|---|\n| Objetivos | b |\n| Início | 2026-12-01 |\n| Fim | 2027-03-01 |\n| Concluída em | |\n";
  const r = roadmapDaEquipe(t, { itens: itens.map((x) => ({ ...x, release: { "pab-ft-071": "R1", "pab-ep-03": "R2" }[x.id] ?? null })), sprints, hoje: "2026-12-21" });
  assert.deepEqual(r.releases.map((x) => [x.release, x.estado, x.marca, x.feitos, x.previsao]), [["R1", "antes", "concluída", 1, null], ["R2", "andamento", "em curso", 3, null]]);
  assert.ok(r.avisos.includes("R2: todos os itens terminaram; quem tem produto conclui pela sa-planejamento.inicial"));
});

const desenhar = (texto, xs, o = {}, h = {}) => { const r = roadmapDaEquipe(texto, { itens: xs, sprints, hoje: "2026-12-21", ...o }); return [htmlDoGantt([{ releases: r.releases, prazo: o.prazo }], { hoje: r.hoje, periodos: r.periodos, ...h }), legendaDoGantt([{ releases: r.releases, prazo: o.prazo }])]; };

test("Gantt: uma barra por release com a parte feita, os períodos, o hoje, o prazo e os itens escondidos", () => {
  const [h, l] = desenhar(COM_COLUNA, naColuna, { prazo: "2027-02-26" }, { detalhe: (r) => `<b>itens da ${r.release}</b>` });
  assert.equal((h.match(/class="g-b( est)?"/g) || []).length, 2);
  assert.match(h, /1 de 4 itens · 02\/11 → 18\/12/);
  assert.match(h, /<i style="width:25%">/);
  assert.match(h, /class="s ag"[^>]*title="2026\/Sprint 24 · agora"/);
  assert.match(h, /g-v hj/);
  assert.match(h, /class="g-v pz"[^>]*title="prazo 26\/02\/2027"/);
  assert.match(h, /ponto critico/);
  assert.match(h, /<div class="g-it" hidden><b>itens da R1<\/b>/);
  assert.match(l, /prazo<\/span>/);
  assert.doesNotMatch(l, /soma das sub-releases/);
  // sem datas no escopo aberto: a linha pede as datas
  assert.match(desenhar(COM_COLUNA.replace("| Fim | 2027-01-15 |", "| Fim | |"), naColuna)[0], /0 de 1 item · sem datas: declare o início e o fim/);
});

test("lerRoadmap: a sub-release (Dentro de): um nível só, logo depois da release", () => {
  const s = (n, extra) => `## ${n}\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o |\n| Início | 2027-01-04 |\n| Fim | 2027-04-30 |\n`;
  const r = lerRoadmap(s("1", "") + s("1.1", "| Dentro de | 1 |\n")
    + s("1.2", "| Dentro de | 1.1 |\n") + s("2", "") + s("2.1", "| Dentro de | x |\n") + s("1.3", "| Dentro de | 1 |\n"));
  assert.deepEqual(r.releases.map((x) => [x.release, x.dentro_de]), [["1", null], ["1.1", "1"], ["1.2", null], ["2", null], ["2.1", null], ["1.3", "1"]]);
  assert.deepEqual(r.avisos, [
    "1.2: Dentro de 1.1, mas 1.1 já é uma sub-release (um nível só): lida como release",
    "2.1: Dentro de x, mas a release x não existe: lida como release",
    "1.3 fora de ordem: a sub-release fica logo depois da 1"]);
  // fora do período da release; o nome do Dentro de sem diferença de maiúsculas
  const p = lerRoadmap(s("R1", "") + s("R1-a", "| Dentro de | r1 |\n").replace("2027-04-30", "2027-05-10"));
  assert.deepEqual([p.releases[1].dentro_de, p.avisos], ["R1", ["R1-a: as datas (2027-01-04 a 2027-05-10) saem do período da R1 (2027-01-04 a 2027-04-30)"]]);
});

const sec = (n, extra, ini, fim) => `## ${n}\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o${n} |\n| Início | ${ini} |\n| Fim | ${fim} |\n\n`;
const SUBS = sec("1", "", "2026-11-02", "2027-03-31") + sec("1.1", "| Dentro de | 1 |\n", "2026-11-02", "2026-12-18") + sec("1.2", "| Dentro de | 1 |\n", "2027-01-04", "2027-03-31") + sec("2", "", "2027-04-01", "2027-05-28");
const comSubs = [...itens.map((x) => ({ ...x, release: { "pab-ep-04": "1.1", "pab-ft-050": "1.1", "pab-ep-05": "1.2", "pab-ft-060": "2" }[x.id] ?? null })), { id: "pab-ft-081", tipo: "fatia", status: "nova", pai: "pab-ep-05" }];

test("roadmapDaEquipe: as sub-releases dentro da release, a previsão em sequência, o avanço somado, o prazo e a conclusão", () => {
  const r = roadmapDaEquipe(SUBS, { itens: comSubs, sprints, hoje: "2026-12-21" });
  assert.deepEqual(r.releases.map((x) => [x.release, x.subs.map((y) => y.release)]), [["1", ["1.1", "1.2"]], ["2", []]]);
  const [um, dois] = r.releases, [a, b] = um.subs;
  // 1.1: pab-ft-041 e pab-ft-050; 1.2: a fatia do pab-ep-05; a 2: pab-ft-060 — em sequência
  assert.deepEqual([a.dentro_de, a.previsao.unidades, b.previsao.unidades, dois.previsao.unidades], ["1", 2, 1, 1]);
  assert.ok(b.previsao.data >= a.previsao.data && dois.previsao.data >= b.previsao.data);
  // a release: a soma das subs, a previsão da última, o prazo pelas datas dela e a marca da sub-release atrasada
  assert.deepEqual([um.total, um.feitos, um.previsao.data, um.previsao.unidades, um.prazo, um.sub_atrasada], [a.total + b.total, a.feitos + b.feitos, b.previsao.data, 3, null, "atrasada"]);
  assert.deepEqual([um.marca, a.marca, b.marca, dois.marca], ["em curso", "em curso", "a seguir", "a seguir"]);
  // concluir: a release só depois das subs
  const c = roadmapDaEquipe(SUBS.replace("| Fim | 2027-03-31 |\n\n## 1.1", "| Fim | 2027-03-31 |\n| Concluída em | 2026-12-20 |\n\n## 1.1"), { itens: comSubs, sprints, hoje: "2026-12-21" });
  assert.ok(c.avisos.includes("1 concluída com 1.1, 1.2 abertas: a release conclui depois das sub-releases"));
  const fim = (x) => x.replace(/(## 1\.\d\n[\s\S]*?\| Fim \| [\d-]+ \|\n)/g, "$1| Concluída em | 2026-12-20 |\n");
  assert.ok(roadmapDaEquipe(fim(SUBS), { itens: comSubs, sprints, hoje: "2026-12-21" }).avisos.includes("1: todas as sub-releases concluídas; quem tem produto conclui a 1 pela sa-planejamento.inicial"));
  // no escopo fechado, a dividida vai do começo da primeira sub-release ao fim da última
  const f = roadmapDaEquipe(SUBS, { itens: comSubs, sprints, hoje: "2026-12-21", fechado: true }).releases[0];
  assert.deepEqual([f.inicio, f.fim], [f.subs.map((x) => x.inicio).sort()[0], f.subs.map((x) => x.fim).sort().at(-1)]);
});

test("roadmapDaEquipe com cenários: a release soma os cenários e as fatias dela (sem o bug), e a dividida soma as subs", () => {
  const com = comSubs.map((x) => (x.id === "pab-ft-040" ? { ...x, concluida_em: "2026-11-12" } : x)), em = (d, n) => Array.from({ length: n }, () => ({ em: d }));
  const cenarios = new Map([["pab-ft-040", em("2026-11-01", 3)], ["pab-ft-041", [...em("2026-11-01", 2), { em: null }]], ["pab-ft-081", em("2026-12-01", 4)]]);
  const [um] = roadmapDaEquipe(SUBS, { itens: com, sprints, hoje: "2026-12-21", fechado: true, cenarios }).releases, [a, b] = um.subs, campos = (r) => [r.cenarios, r.concluidos, r.fatias, r.prontas];
  // o cenário que ainda não entrou (a especificação aberta) fica fora; o bug pab-ft-050 não é fatia
  assert.deepEqual([campos(a), campos(b), campos(um)], [[5, 3, 2, 1], [4, 0, 1, 0], [9, 3, 3, 1]]);
  assert.equal(a.total, 3);
  assert.equal(roadmapDaEquipe(SUBS, { itens: com, sprints, hoje: "2026-12-21", fechado: true }).releases[0].subs[0].cenarios, undefined);
  const sf = roadmapDaEquipe(SUBS, { itens: com, sprints, hoje: "2026-12-21", fechado: true, cenarios, semFatia: new Map([["pab-ep-04", ["EXT-01"]], ["pab-ep-05", ["EXT-02", "EXT-03"]]]) }).releases[0];
  assert.deepEqual([sf.subs.map((x) => x.semFatia), sf.semFatia], [[["EXT-01"], ["EXT-02", "EXT-03"]], ["EXT-01", "EXT-02", "EXT-03"]]);
});

test("o Gantt com sub-releases: a dividida é um colchete com a soma, sem datas, e as subs vêm recuadas logo abaixo", () => {
  const [h, l] = desenhar(SUBS, comSubs, {}, { detalhe: () => "" });
  assert.match(h, /class="g-soma"/);
  assert.match(h, /class="g-t st"[^>]*>1 · 1 de 4 itens</);
  assert.match(h, /class="g-l g-sub" data-release="1\.1"/);
  assert.ok(h.indexOf('data-release="1"') < h.indexOf('data-release="1.1"') && h.indexOf('data-release="1.1"') < h.indexOf('data-release="1.2"'));
  // a dividida não abre itens: eles estão nas sub-releases
  assert.equal((h.match(/aria-expanded="false"/g) || []).length, 3);
  assert.match(l, /soma das sub-releases/);
});

test("capacidade: a de 85% das sprints, com 3 fechadas", () => {
  // a capacidade (em linhas): com 3 sprints fechadas (3, 4 e 3 linhas planejáveis), o P15 de uma sprint; com 2, nula
  assert.deepEqual(historicoDe(sprints, []).capacidade_85, { sprints: 3, p50: 3, p85: 2, p95: 2 });
  assert.equal(historicoDe(sprints.slice(0, 3), []).capacidade_85, null);
});

test("escopo aberto: a release sem o Fim fica sem previsão, e os itens dela contam na das seguintes", () => {
  const rel = (nome, fim) => `## ${nome}\n| Campo | Valor |\n|---|---|\n| Objetivos | a |\n| Início | ${fim ? "2026-11-02" : ""} |\n| Fim | ${fim} |\n| Concluída em | |\n`, REL = { "pab-ft-041": "R1", "pab-ft-060": "R2" };
  const t = rel("R1", "") + rel("R2", "2027-02-26");
  const de = (o) => roadmapDaEquipe(t, { itens: itens.map((x) => ({ ...x, release: REL[x.id] ?? null })), sprints, hoje: "2026-12-21", ...o }).releases.map((r) => r.previsao);
  const [a, b] = de({ fechado: true }), [c, d] = de({});
  assert.ok(a?.p85 && b?.p85);
  assert.equal(c, null);
  assert.deepEqual([d.p50, d.p85, d.p95], [b.p50, b.p85, b.p95]);
});

test("roadmap: a release que ainda não abriu não termina antes de começar", () => {
  const f = (id, status, fim, release) => ({ id, titulo: id, tipo: "fatia", status, concluida_em: fim, release });
  const itens = [...["2026-10-12", "2026-10-19", "2026-10-26", "2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23", "2026-11-30"].map((d, i) => f(`pab-ft-0${i + 10}`, "concluida", d, "R1")), f("pab-ft-030", "aceita", null, "R2")];
  const texto = "# Roadmap\n\n## R1\n\n| Campo | Valor |\n|---|---|\n| Início | 2026-10-01 |\n| Fim | 2026-12-31 |\n\n## R2\n\n| Campo | Valor |\n|---|---|\n| Início | 2027-03-15 |\n| Fim | 2027-06-30 |\n";
  const r = roadmapDaEquipe(texto, { itens, sprints: [{ kanban: true, itens: [] }], hoje: "2026-12-23" });
  const r2 = r.releases.find((x) => x.release === "R2");
  assert.ok(r2.previsao, JSON.stringify(r.avisos)); assert.ok(r2.previsao.p50 >= "2027-03-15", r2.previsao.p50);
});
