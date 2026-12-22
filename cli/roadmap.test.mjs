// node --test   (nesta pasta)
import assert from "node:assert/strict";
import { test } from "node:test";
import { CSS_GANTT, estadoDaRelease, lerRoadmap, prazoDaRelease, releaseDosItens, roadmapDaEquipe, scriptDoGantt } from "./roadmap.mjs";
import { farolDe, monteCarlo, vazaoSemanal } from "./metricas.mjs";

const NOVO = `# Roadmap

## R1

| Campo | Valor |
|---|---|
| Objetivos | cliente consulta o extrato sozinho · reduzir chamados em 30% |
| Início | 2026-11-02 |
| Fim | 2026-12-18 |
| Concluída em | |

### Itens
- EP-04
- FT-050
- AT-012

## R2

| Campo | Valor |
|---|---|
| Objetivos | cobrança |
| Início | 2027-01-04 |
| Fim | 2027-01-15 |
| Concluída em | |

### Itens
- EP-05
- FT-050
- FT-060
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
  { id: "EP-03", tipo: "épico", status: "concluida" }, { id: "FT-030", tipo: "fatia", pai: "EP-03", status: "concluida" }, { id: "FT-031", tipo: "fatia", pai: "EP-03", status: "concluida" }, { id: "FT-032", tipo: "fatia", pai: "EP-03", status: "concluida" },
  { id: "EP-04", titulo: "Extrato", tipo: "épico", status: "fatiado", tags: ["extrato"] }, { id: "FT-040", tipo: "fatia", pai: "EP-04", status: "concluida" }, { id: "FT-041", tipo: "fatia", pai: "EP-04", status: "elegivel" },
  { id: "FT-042", tipo: "fatia", pai: "EP-04", status: "cancelada" }, { id: "FT-060", tipo: "fatia", pai: "EP-04", status: "aceita" },
  { id: "FT-050", tipo: "bug", status: "nova" }, { id: "AT-012", tipo: "sustentação", status: "nova" },
  { id: "EP-05", tipo: "épico", status: "a-moldar" }, { id: "EP-06", tipo: "épico", status: "a-moldar" }, { id: "FT-070", tipo: "fatia", status: "nova" }, { id: "FT-071", tipo: "fatia", status: "concluida" },
];

test("lerRoadmap: uma seção por release, os objetivos separados por ·, as datas e a lista de itens; o que falta vira aviso", () => {
  const r = lerRoadmap(NOVO);
  assert.equal(r.formato, "novo");
  assert.deepEqual(r.releases.map((x) => [x.release, x.objetivos, x.inicio, x.fim, x.concluida_em, x.itens]), [
    ["R1", ["cliente consulta o extrato sozinho", "reduzir chamados em 30%"], "2026-11-02", "2026-12-18", null, ["EP-04", "FT-050", "AT-012"]],
    ["R2", ["cobrança"], "2027-01-04", "2027-01-15", null, ["EP-05", "FT-050", "FT-060"]]]);
  assert.deepEqual(r.avisos, []);
  assert.deepEqual(lerRoadmap("# Roadmap\n\n## R9\n\n| Campo | Valor |\n|---|---|\n| Início | 2027-02-01 |\n| Fim | 2027-01-01 |\n").avisos, ["R9 sem Objetivos"]);
  assert.deepEqual(lerRoadmap("## R9\n| Campo | Valor |\n|---|---|\n| Objetivos | x |\n| Início | 2027-02-01 |\n| Fim | 2027-01-01 |\n").avisos, ["R9: o Início (2027-02-01) depois do Fim (2027-01-01)"]);
  // o formato antigo continua lido, com o aviso da conversão
  const a = lerRoadmap("# Roadmap\n\n| Release | Objetivo | Épicos | Previsão |\n|---|---|---|---|\n| R1 | extrato | EP-04 · a moldar (sa-refinar.moldar) | 2026/Sprint 05 |\n");
  assert.deepEqual([a.formato, a.releases[0].itens, a.releases[0].outros, a.releases[0].previsao_escrita, a.releases[0].fim], ["antigo", ["EP-04"], ["a moldar (sa-refinar.moldar)"], "2026/Sprint 05", null]);
  assert.match(a.avisos[0], /formato antigo/);
  assert.deepEqual(lerRoadmap("# Roadmap\n").releases, []);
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

test("vazão semanal: a planejável (sem o atendimento) de cada semana fechada, zero na semana sem entrega", () => {
  assert.deepEqual(vazaoSemanal(sprints, "2026-12-21").map((w) => [w.semana, w.vazao]),
    [["2026-11-02", 3], ["2026-11-09", 0], ["2026-11-16", 4], ["2026-11-23", 0], ["2026-11-30", 2], ["2026-12-07", 0], ["2026-12-14", 0]]);
  // a semana de hoje ainda não fechou: não conta
  assert.deepEqual(vazaoSemanal(sprints, "2026-11-04"), []);
});

test("Monte Carlo: com a semente fixa, a mesma previsão; vazão constante dá a conta exata; só zeros não prevê", () => {
  const um = monteCarlo([2, 3, 4, 0, 5, 3]), dois = monteCarlo([2, 3, 4, 0, 5, 3]);
  assert.deepEqual(um.semanas(30), dois.semanas(30));
  const w = um.semanas(30);
  assert.ok(w.p50 <= w.p85 && w.p85 <= w.p95);
  assert.deepEqual(monteCarlo([3, 3, 3]).semanas(9), { p50: 3, p85: 3, p95: 3 });
  assert.deepEqual(monteCarlo([3, 3, 3]).quantos(4), { p50: 12, p85: 12, p95: 12 });
  const q = um.quantos(4);
  assert.ok(q.p95 <= q.p85 && q.p85 <= q.p50);
  assert.equal(monteCarlo([0, 0]), null);
  // o farol: verde com o P85 no prazo, amarelo só com o P50, vermelho sem; cinza sem previsão
  assert.deepEqual([farolDe({ p50: "2027-01-01", p85: "2027-01-10" }, "2027-01-10"), farolDe({ p50: "2027-01-01", p85: "2027-01-11" }, "2027-01-10"),
    farolDe({ p50: "2027-01-11", p85: "2027-01-20" }, "2027-01-10"), farolDe(null, "2027-01-10")], ["verde", "amarelo", "vermelho", "cinza"]);
});

test("roadmapDaEquipe: o avanço, a previsão em sequência, o épico sem fatias pela mediana (≈), o item repetido recusado e os sem release", () => {
  const r = roadmapDaEquipe(NOVO, { itens, sprints, hoje: "2026-12-21" });
  const [r1, r2] = r.releases;
  // R1: EP-04 tem 2 fatias que contam (FT-060 está na R2: é a antecipada e sai da conta), 1 concluída → falta 1; o bug, 1; a sustentação fica fora
  assert.deepEqual(r1.itens.map((x) => [x.id, x.fatias, x.concluidas, x.unidades]), [["EP-04", 2, 1, 1], ["FT-050", 0, 0, 1], ["AT-012", 0, 0, 0]]);
  assert.deepEqual([r1.total, r1.feitos, r1.estado, r1.prazo, r1.marca], [3, 0, "passou", "atrasada", "em curso"]);
  // 2 unidades pelo Monte Carlo das 7 semanas fechadas (3, 0, 4, 0, 2, 0, 0): o P85 é a data; o Fim já passou, farol vermelho
  assert.deepEqual(r1.previsao, { data: "2027-01-17", de: "2027-01-03", ate: "2027-01-31", p50: "2027-01-03", p85: "2027-01-17", p95: "2027-01-31", unidades: 2, aproximada: false, farol: "vermelho" });
  assert.deepEqual(r.vazao, { semanas: 7, amostras: [3, 0, 4, 0, 2, 0, 0], media: 1.3, pouco: false });
  // R2: o FT-050 já está na R1 (recusado, com aviso); o EP-05 sem fatias pesa 3 (a mediana dos concluídos); com o FT-060, 4, somadas às 2 da R1
  assert.deepEqual(r2.itens.map((x) => [x.id, x.unidades, x.estimado]), [["EP-05", 3, true], ["FT-060", 1, false]]);
  assert.deepEqual([r2.previsao.unidades, r2.previsao.aproximada, r2.previsao.p85 > r1.previsao.p85], [4, true, true]);
  // o P85 depois do Fim (2027-01-15): em risco
  assert.deepEqual([r2.estado, r2.prazo, r2.marca], ["futura", "em risco", "a seguir"]);
  assert.ok(r.avisos.includes("FT-050 está em R1 e em R2: um item fica numa release só (vale R1)"));
  // os abertos sem release: nem eles nem o épico pai estão no roadmap
  assert.deepEqual(r.sem_release.map((x) => x.id), ["EP-06", "FT-070"]);
  assert.equal(releaseDosItens(r, itens).get("ft-041"), "R1");
  // sem entrega numa semana fechada, sem previsão; com menos de 3 semanas, pouco histórico
  const s = roadmapDaEquipe(NOVO, { itens, sprints: [sprints[0]], hoje: "2026-12-21" });
  assert.deepEqual([s.releases[0].previsao, s.vazao], [null, null]);
  assert.match(s.avisos.at(-1), /sem tarefa concluída numa semana fechada/);
  const p = roadmapDaEquipe(NOVO, { itens, sprints: [sprints[1]], hoje: "2026-12-08" });
  assert.deepEqual([p.releases[0].previsao, p.vazao.pouco], [null, true]);
  assert.match(p.avisos.at(-1), /pouco histórico \(1 de 3 semanas\)/);
});

test("roadmapDaEquipe: todos os itens terminados pede a conclusão; a concluída sai da conta da previsão", () => {
  const t = "## R1\n| Campo | Valor |\n|---|---|\n| Objetivos | a |\n| Início | 2026-11-01 |\n| Fim | 2026-12-01 |\n| Concluída em | 2026-11-30 |\n### Itens\n- FT-071\n\n## R2\n| Campo | Valor |\n|---|---|\n| Objetivos | b |\n| Início | 2026-12-01 |\n| Fim | 2027-03-01 |\n| Concluída em | |\n### Itens\n- FT-071\n- EP-03\n";
  const r = roadmapDaEquipe(t.replace("- FT-071\n- EP-03", "- EP-03"), { itens, sprints, hoje: "2026-12-21" });
  assert.deepEqual(r.releases.map((x) => [x.release, x.estado, x.marca, x.previsao?.unidades ?? null]), [["R1", "antes", "concluída", null], ["R2", "andamento", "em curso", 0]]);
  assert.ok(r.avisos.includes("R2: todos os itens terminaram; quem tem produto conclui pela sa-planejamento.inicial"));
});

test("roadmapDaEquipe: o item que não começou ganha o previsto; a vazão zero não prevê", () => {
  const r = roadmapDaEquipe(NOVO, { itens, sprints, hoje: "2026-12-21" });
  const bug = r.releases[0].itens.find((x) => x.id === "FT-050");
  assert.ok(bug.previsto && bug.previsto.inicio <= bug.previsto.fim);
  assert.equal(r.releases[0].itens.find((x) => x.id === "AT-012").previsto, undefined);
  const zero = sprints.map((s) => (s.aberta ? s : { ...s, itens: [] }));
  const z = roadmapDaEquipe(NOVO, { itens, sprints: zero, hoje: "2026-12-21" });
  assert.deepEqual(z.releases.map((x) => x.previsao), [null, null]);
  assert.ok(z.avisos.includes("sem tarefa concluída numa semana fechada, sem vazão: a previsão sai depois da primeira semana com entrega"));
});

test("Gantt: o script desenha as barras, a previsão e os itens escondidos, sem a faixa das sprints", () => {
  const w = {};
  new Function("window", scriptDoGantt())(w);
  const r = roadmapDaEquipe(NOVO, { itens, sprints, hoje: "2026-12-21" });
  const h = w.sabiaGantt.html([{ releases: r.releases, sprints: r.sprints }], { hoje: r.hoje });
  assert.equal((h.match(/class="g-barra"/g) || []).length, 2);
  assert.match(h, /data-estado="passou"/);
  assert.match(h, /class="g-losango"/);
  assert.match(h, /class="g-bi g-prevista"/);
  assert.match(h, /data-de="0" hidden/);
  assert.doesNotMatch(h, /g-sprint/);
  assert.match(h, /flag atrasada/);
  assert.match(w.sabiaGantt.html([{ releases: [], sprints: [] }], { hoje: "2026-12-21" }), /Nenhuma release ainda/);
  assert.match(CSS_GANTT, /\.gantt \.g-barra/);
});

test("lerRoadmap: a sub-release (Dentro de) e as tags da release; um nível só, logo depois da release, e a release com sub-releases sem itens", () => {
  const s = (n, extra, its = "") => `## ${n}\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o |\n| Início | 2027-01-04 |\n| Fim | 2027-04-30 |\n### Itens\n${its}`;
  const r = lerRoadmap(s("1", "| Tags | Auto Atendimento, mobile |\n", "- FT-1\n") + s("1.1", "| Dentro de | 1 |\n| Tags | extrato |\n", "- FT-2\n")
    + s("1.2", "| Dentro de | 1.1 |\n") + s("2", "") + s("2.1", "| Dentro de | x |\n") + s("1.3", "| Dentro de | 1 |\n"));
  assert.deepEqual(r.releases.map((x) => [x.release, x.dentro_de, x.tags, x.itens]), [
    ["1", null, ["auto-atendimento", "mobile"], []], ["1.1", "1", ["extrato"], ["FT-2"]], ["1.2", null, [], []], ["2", null, [], []], ["2.1", null, [], []], ["1.3", "1", [], []]]);
  assert.deepEqual(r.avisos, [
    "1.2: Dentro de 1.1, mas 1.1 já é uma sub-release (um nível só): lida como release",
    "2.1: Dentro de x, mas a release x não existe: lida como release",
    "1.3 fora de ordem: a sub-release fica logo depois da 1",
    "1 tem sub-releases: os itens dela (FT-1) vão para uma sub-release; até lá, ficam sem release"]);
  // fora do período da release; o nome do Dentro de sem diferença de maiúsculas
  const p = lerRoadmap(s("R1", "") + s("R1-a", "| Dentro de | r1 |\n").replace("2027-04-30", "2027-05-10"));
  assert.deepEqual([p.releases[1].dentro_de, p.avisos], ["R1", ["R1-a: as datas (2027-01-04 a 2027-05-10) saem do período da R1 (2027-01-04 a 2027-04-30)"]]);
});

test("roadmapDaEquipe: as sub-releases dentro da release, a previsão em sequência, o avanço somado, o prazo e a conclusão", () => {
  const s = (n, extra, ini, fim, its = "") => `## ${n}\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o |\n| Início | ${ini} |\n| Fim | ${fim} |\n### Itens\n${its}`;
  const t = s("1", "| Tags | auto |\n", "2026-11-02", "2027-03-31") + s("1.1", "| Dentro de | 1 |\n", "2026-11-02", "2026-12-18", "- EP-04\n- FT-050\n")
    + s("1.2", "| Dentro de | 1 |\n| Tags | cobranca |\n", "2027-01-04", "2027-03-31", "- EP-05\n") + s("2", "", "2027-04-01", "2027-05-28", "- FT-060\n");
  const r = roadmapDaEquipe(t, { itens, sprints, hoje: "2026-12-21" });
  assert.deepEqual(r.releases.map((x) => [x.release, x.subs.map((y) => y.release)]), [["1", ["1.1", "1.2"]], ["2", []]]);
  const [um, dois] = r.releases, [a, b] = um.subs;
  assert.deepEqual([a.dentro_de, b.tags, um.tags], ["1", ["cobranca"], ["auto"]]);
  // 1.1: EP-04 (1 fatia aberta, FT-060 é antecipada) + FT-050 = 2; 1.2: EP-05 pela mediana, 3; a 2: FT-060, 1 — em sequência
  assert.deepEqual([a.previsao.unidades, b.previsao.unidades, dois.previsao.unidades], [2, 3, 1]);
  assert.ok(b.previsao.data >= a.previsao.data && dois.previsao.data >= b.previsao.data);
  // a release: a soma das subs, a previsão da última, o prazo pelas datas dela e a marca da sub-release atrasada
  assert.deepEqual([um.total, um.feitos, um.previsao.data, um.previsao.unidades, um.prazo, um.sub_atrasada], [a.total + b.total, a.feitos + b.feitos, b.previsao.data, 5, null, "atrasada"]);
  assert.deepEqual([um.marca, a.marca, b.marca, dois.marca], ["em curso", "em curso", "a seguir", "a seguir"]);
  assert.equal(releaseDosItens(r, itens).get("ft-041"), "1.1");
  // concluir: a release só depois das subs
  const c = roadmapDaEquipe(t.replace("| Fim | 2027-03-31 |\n### Itens\n## 1.1", "| Fim | 2027-03-31 |\n| Concluída em | 2026-12-20 |\n### Itens\n## 1.1"), { itens, sprints, hoje: "2026-12-21" });
  assert.ok(c.avisos.includes("1 concluída com 1.1, 1.2 abertas: a release conclui depois das sub-releases"));
  const fim = (x) => x.replace(/(## 1\.\d\n[\s\S]*?\| Fim \| [\d-]+ \|\n)/g, "$1| Concluída em | 2026-12-20 |\n");
  assert.ok(roadmapDaEquipe(fim(t), { itens, sprints, hoje: "2026-12-21" }).avisos.includes("1: todas as sub-releases concluídas; quem tem produto conclui a 1 pela sa-planejamento.inicial"));
});

test("o Gantt com sub-releases: a barra de resumo, as subs recuadas logo abaixo, as tags e a marca da sub-release atrasada", () => {
  const s = (n, extra, ini, fim, its = "") => `## ${n}\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o${n} |\n| Início | ${ini} |\n| Fim | ${fim} |\n### Itens\n${its}`;
  const t = s("1", "| Tags | auto |\n", "2026-11-02", "2027-03-31") + s("1.1", "| Dentro de | 1 |\n", "2026-11-02", "2026-12-18", "- EP-04\n")
    + s("1.2", "| Dentro de | 1 |\n| Tags | cobranca |\n", "2027-01-04", "2027-03-31", "- EP-05\n");
  const r = roadmapDaEquipe(t, { itens, sprints, hoje: "2026-12-21" }), w = {};
  new Function("window", scriptDoGantt())(w);
  const h = w.sabiaGantt.html([{ releases: r.releases, sprints: r.sprints }], { hoje: r.hoje });
  assert.match(h, /class="g-gl g-rel g-resumo"[^>]*data-release="1"/);
  assert.match(h, /data-subs="0" aria-expanded="true"/);
  assert.match(h, /class="g-gl g-rel g-sub"[^>]*data-release="1\.1" data-dentro-de="1" data-sub-de="0"/);
  assert.ok(h.indexOf('data-release="1"') < h.indexOf('data-release="1.1"') && h.indexOf('data-release="1.1"') < h.indexOf('data-release="1.2"'));
  assert.match(h, /<span class="g-tag">auto<\/span>/);
  assert.match(h, /<span class="g-tag">cobranca<\/span>/);
  assert.match(h, /sub-release atrasada/);
  assert.match(h, /class="g-gl g-it g-de-sub"[^>]*data-de="1" data-sub-de="0" hidden/);
});
