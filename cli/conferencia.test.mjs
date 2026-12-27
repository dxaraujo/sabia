// node --test   (nesta pasta) — a conferência do planejamento (conferencia.mjs)
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { acertarRelator, acertarTamanhos, conferirFontes, conferirPlanejamento, problemasNovos } from "./conferencia.mjs";

const COLS = ["id", "título", "tipo", "status", "prioridade", "tamanho", "responsável", "pai", "release", "depende de", "relator", "ib", "tags", "motivo", "obs", "entrou_em", "concluida_em"];
const BASE = { id: "bib-ft-001", "título": "Reservar livro", tipo: "fatia", status: "nova", relator: "ana", entrou_em: "2026-10-01" };
const tab = (...ls) => `# Backlog\n\n| ${COLS.join(" | ")} |\n|${"---|".repeat(COLS.length)}\n${ls.map((l) => `| ${COLS.map((c) => ({ ...BASE, ...l })[c] ?? "").join(" | ")} |\n`).join("")}`;
const ACORDOS = { modo: "scrum", escopo: "aberto", timebox_semanas: 2, reserva_capacidade_pct: 20 };
const fontes = (ls, mais = {}) => ({ backlog: tab(...ls), equipe: JSON.stringify({ membros: [{ usuario: "ana", nome: "Ana" }, { usuario: "bia", nome: "Bia" }] }), acordos: JSON.stringify(ACORDOS),
  roadmap: "# Roadmap\n\n## R1\n\n| Campo | Valor |\n|---|---|\n| Início | 2026-10-01 |\n", fichas: ["bib-ft-001-reservar-livro.md"], registros: ["bib-at-001-extrair.md"], ...mais });
const campos = (ls, mais) => conferirFontes(fontes(ls, mais)).map((p) => [p.campo, p.trava]);

test("conferência: o planejamento dentro das regras não tem nada a dizer", () => {
  assert.deepEqual(campos([{}, { id: "bib-at-001", tipo: "sustentação", status: "em-andamento", "responsável": "bia", relator: "externo: Cadastro" },
    { id: "bib-ep-01", tipo: "épico", status: "concluido", concluida_em: "2026-10-20", release: "R1" }]), []);
});

test("conferência: no item aberto o que falta trava; no encerrado é aviso", () => {
  assert.deepEqual(campos([{ relator: "" }]), [["relator", true]]);
  assert.deepEqual(campos([{ relator: "", status: "concluida", tamanho: "P", concluida_em: "2026-10-09" }]), [["responsável", false], ["relator", false]].reverse());
  assert.deepEqual(campos([{ status: "cancelada" }]), [["motivo", false]]);
});

test("conferência: quem não é da equipe, o status de outro tipo, o tamanho, o pai e a release que não existem", () => {
  assert.deepEqual(campos([{ relator: "caio" }]), [["relator", true]]);
  assert.deepEqual(campos([{ relator: "externo: " }]), [["relator", true]]);
  assert.deepEqual(campos([{ status: "fatiado" }]), [["status", true]]);
  assert.deepEqual(campos([{ status: "aceita" }]), [["tamanho", true]]);
  assert.deepEqual(campos([{ status: "em-andamento", tamanho: "P" }]), [["responsável", true]]);
  assert.deepEqual(campos([{ pai: "bib-ep-09", release: "R9" }]), [["pai", true], ["release", true]]);
  assert.deepEqual(campos([{ entrou_em: "2026-02-31" }]), [["entrou_em", true]]);
  assert.deepEqual(campos([{}, {}]), [["id", true]]);
});

test("conferência: o impedimento pede o motivo, o desde e o status anterior", () => {
  assert.deepEqual(campos([{ status: "impedida", motivo: "sem acesso · por externo: infra · desde 2026-10-05 · de nova" }]), []);
  assert.deepEqual(campos([{ status: "impedida", motivo: "sem acesso" }]), [["motivo", true], ["motivo", true]]);
});

test("conferência: a ficha e o registro que faltam, e os arquivos da equipe ilegíveis", () => {
  assert.deepEqual(campos([{}], { fichas: [] }), [["ficha", true]]);
  assert.deepEqual(conferirFontes(fontes([], { equipe: "", acordos: "{" })).map((p) => p.arquivo), ["acordos.json", "equipe.json"]);
});

test("conferência: os limites dos acordos; no kanban, a sprint e a reserva não contam", () => {
  const de = (a) => campos([], { acordos: JSON.stringify({ ...ACORDOS, ...a }) }).map(([c]) => c);
  assert.deepEqual(de({ timebox_semanas: 6, reserva_capacidade_pct: 12, alertas: { mr_parado_dias: 9 } }), ["timebox_semanas", "reserva_capacidade_pct", "alertas.mr_parado_dias"]);
  assert.deepEqual(de({ modo: "kanban", timebox_semanas: 6, reserva_capacidade_pct: 0 }), []);
  assert.deepEqual(de({ modo: "outro" }), ["modo"]);
});

test("conferência: só o que é novo conta contra quem grava", () => {
  const velho = { relator: "" }, novo = { id: "bib-at-001", tipo: "sustentação", relator: "" };
  assert.deepEqual(problemasNovos(fontes([velho]), fontes([velho, novo])).map((p) => p.item), ["bib-at-001"]);
});

test("conferência: com --gravar, quem pediu vira quem cadastrou; sem o rastro, fica para a pessoa", () => {
  const ls = [{ relator: "", obs: "origem lint · cadastro por ana em 2026-10-01" }, { id: "bib-at-001", tipo: "sustentação", relator: "" }];
  assert.deepEqual(acertarRelator(tab(...ls)).acertos, [{ id: "bib-ft-001", relator: "ana" }]);
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-conferir-")), plan = path.join(raiz, "p"), f = fontes(ls);
  try {
    for (const d of ["fatias", "sustentacao"]) fs.mkdirSync(path.join(plan, d), { recursive: true });
    for (const [n, t] of [["backlog.md", f.backlog], ["equipe.json", f.equipe], ["acordos.json", f.acordos], ["roadmap.md", f.roadmap], [`fatias/${f.fichas[0]}`, ""], [`sustentacao/${f.registros[0]}`, ""]]) fs.writeFileSync(path.join(plan, n), t);
    const eq = { sigla: "bib", planejamento: "p" };
    assert.equal(conferirPlanejamento(raiz, eq).pendencias.length, 2); assert.equal(fs.readFileSync(path.join(plan, "backlog.md"), "utf8"), f.backlog);
    const r = conferirPlanejamento(raiz, eq, { gravar: true });
    assert.deepEqual([r.gravado, r.certo, r.pendencias.map((p) => p.item)], [true, false, ["bib-at-001"]]);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

const motivos = (ls, mais) => conferirFontes(fontes(ls, mais)).map((p) => [p.arquivo, p.campo, p.trava]);
const acordos = (a) => motivos([], { acordos: JSON.stringify({ ...ACORDOS, ...a }) }).map(([, c]) => c);

test("conferência: os tamanhos são números em ordem; a DoD, o SLE, o WIP, os alertas, o disjuntor e a previsão", () => {
  assert.deepEqual(acordos({ tamanhos: { P: 4, M: 1, G: 3 }, dod: ["CI verde"], sle: { percentual: 85, dias: 5 }, wip: { aceita: 3 }, disjuntor: { tentativas: 3, horas: 4 }, previsao: { a_partir_de: "2026/Sprint 03" } }), []);
  for (const tamanhos of [{ P: "horas", M: "≈ 1 dia", G: "2–3 dias" }, { P: 4, M: 1 }, { P: 8, M: 1, G: 3 }, { P: 4, M: 3, G: 3 }, { P: 1.5, M: 1, G: 3 }]) assert.deepEqual(acordos({ tamanhos }), ["tamanhos"]);
  assert.deepEqual(acordos({ dod: [], sle: { percentual: 85 }, wip: { aceita: 0 }, alertas: { impedimento_dias: 0 }, disjuntor: { tentativas: 0, horas: 1.5 }, previsao: { a_partir_de: "ano passado" } }).sort(),
    ["alertas.impedimento_dias", "disjuntor.horas", "disjuntor.tentativas", "dod", "previsao.a_partir_de", "sle", "wip.aceita"]);
  assert.deepEqual(acordos({ modo: "kanban", previsao: { a_partir_de: "2026/Sprint 03" } }), ["previsao.a_partir_de"]);
});

test("conferência: os tamanhos em texto viram número quando o texto diz, sem mexer no resto do arquivo", () => {
  const de = (t) => acertarTamanhos(JSON.stringify({ tamanhos: t })).tamanhos;
  assert.deepEqual(de({ P: "horas", M: "≈ 1 dia", G: "2–3 dias" }), { P: 4, M: 1, G: 3 });
  assert.deepEqual(de({ P: "até 1 dia", M: "2–3 dias", G: "4–6 dias" }), { P: 8, M: 3, G: 6 });
  assert.deepEqual(de({ P: "até 0,5 dia", M: "8 horas", G: "3 dias" }), { P: 4, M: 1, G: 3 });
  for (const t of [{ P: "pequeno", M: "1 dia", G: "3 dias" }, { P: "4", M: "1", G: "3" }, { P: "horas", M: "1 semana", G: "2 semanas" }, { P: "horas", M: "3 dias", G: "2 dias" }, { P: 4, M: 1, G: 3 }]) assert.equal(de(t), null);
  const antes = '{\r\n  "wip": {"aceita": 3},\r\n  "tamanhos": {"P": "horas", "M": "≈ 1 dia", "G": "2–3 dias"},\r\n  "dod": ["CI verde"]\r\n}\r\n';
  assert.equal(acertarTamanhos(antes).texto, antes.replace('{"P": "horas", "M": "≈ 1 dia", "G": "2–3 dias"}', '{"P": 4, "M": 1, "G": 3}'));
});

test("conferência: a equipe sem repetir, com nome, horas inteiras e ausência que termina depois de começar", () => {
  const de = (...membros) => motivos([], { equipe: JSON.stringify({ membros: [{ usuario: "ana", nome: "Ana" }, ...membros] }) }).map(([, c]) => c);
  assert.deepEqual(de({ usuario: "bia", nome: "Bia", horas_semana: 30, ausencias: [{ inicio: "2026-10-01", fim: "2026-10-01" }] }), []);
  assert.deepEqual(de({ usuario: "ANA", nome: "Ana" }), ["usuario"]);
  assert.deepEqual(de({ usuario: "bia", horas_semana: 37.5, ausencias: [{ inicio: "2026-10-09", fim: "2026-10-01" }, { inicio: "2026-10-01" }] }), ["nome", "horas_semana", "ausencias", "ausencias"]);
});

test("conferência: as tags, a precedência e quem impede", () => {
  const fichas = ["bib-ft-001-a.md", "bib-ft-002-b.md"], dois = (a, b) => motivos([a, { id: "bib-ft-002", ...b }], { fichas }).map(([, c, t]) => [c, t]);
  assert.deepEqual(dois({ tags: "a, b, c, d, e", "depende de": "bib-ft-002" }, {}), []);
  assert.deepEqual(dois({ tags: "a, b, c, d, e, f" }, {}), [["tags", true]]);
  assert.deepEqual(dois({ "depende de": "bib-ft-009" }, {}), [["depende de", true]]);
  assert.deepEqual(dois({ "depende de": "bib-ft-002" }, { "depende de": "bib-ft-001" }), [["depende de", true]]);
  const impedida = (por) => dois({ status: "impedida", motivo: `m · por ${por} · desde 2026-10-05 · de nova` }, {});
  for (const por of ["bib-ft-002", "bia", "externo: infra", "cor-ft-009", "bib-ft-002, externo: infra"]) assert.deepEqual(impedida(por), []);
  for (const por of ["bib-ft-009", "bib-ft-001", `externo: ${"x".repeat(201)}`]) assert.deepEqual(impedida(por), [["motivo", true]]);
});

test("conferência: o roadmap, com as datas e as ligações; no escopo fechado as datas não contam", () => {
  const rel = (nome, v) => `## ${nome}\n\n| Campo | Valor |\n|---|---|\n${Object.entries(v).map(([c, x]) => `| ${c} | ${x} |\n`).join("")}\n`;
  const de = (rs, mais) => motivos([], { roadmap: `# Roadmap\n\n${rs.map(([n, v]) => rel(n, v)).join("")}`, ...mais }).map(([, c]) => c);
  const I = "2026-10-01", F = "2026-11-01";
  assert.deepEqual(de([["R1", { "Início": I, Fim: F, "Concluída em": F }], ["R2", { "Depende de": "R1", "Início": I, Fim: "" }], ["R2.1", { "Dentro de": "R2" }]]), []);
  assert.deepEqual(de([["R1", {}], ["R1", {}]]), ["release"]);
  assert.deepEqual(de([["R1", { Fim: F }]]), ["Início"]); assert.deepEqual(de([["R1", { "Início": F, Fim: I }]]), ["Fim"]);
  assert.deepEqual(de([["R1", { "Início": I, "Concluída em": F }]]), ["Fim"]); assert.deepEqual(de([["R1", { "Início": "outubro" }]]), ["Início"]);
  assert.deepEqual(de([["R1", { "Dentro de": "R9", "Depende de": "R8" }]]), ["Dentro de", "Depende de"]);
  assert.deepEqual(de([["R1", { "Início": I, Fim: F }], ["R1.1", { "Dentro de": "R1", "Início": I, Fim: "2026-12-01" }]]), ["Dentro de"]);
  assert.deepEqual(de([["R1", { "Depende de": "R2" }], ["R2", { "Depende de": "R1" }]]), ["Depende de"]);
  assert.deepEqual(de([["R1", { Fim: I, "Concluída em": F }]], { acordos: JSON.stringify({ ...ACORDOS, escopo: "fechado", meta: "x" }) }), []);
  assert.deepEqual(motivos([{ release: "R1" }], { roadmap: `${rel("R1", {})}${rel("R1.1", { "Dentro de": "R1" })}` }).map(([, c]) => c), ["release"]);
});

test("conferência: as sprints e o kanban.md; na sprint que passou, o item e a pessoa que faltam só avisam", () => {
  const sprint = (nn, linhas, cab = `# 2026/Sprint ${nn} · 2026-10-01 → 2026-10-14`) => ({ arquivo: `sprints/2026/sprint-${nn}.md`, texto: `${cab}\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n${linhas.map((l) => `| ${l.join(" | ")} |\n`).join("")}` });
  const boa = ["bib-ft-001", "desenvolvimento", "ana", "", "2026-10-02", ""], fora = ["bib-ft-009", "desenvolvimento", "caio", "", "", "2026-10-03"];
  const de = (...sprints) => motivos([{}], { sprints }).map(([, c, t]) => [c, t]);
  assert.deepEqual(de(sprint("01", [boa]), sprint("02", [boa])), []);
  assert.deepEqual(de(sprint("01", [fora]), sprint("02", [])), [["Item", false], ["Responsável", false]]);
  assert.deepEqual(de(sprint("01", []), sprint("02", [fora])), [["Item", true], ["Responsável", true]]);
  assert.deepEqual(de(sprint("01", [boa, boa, ["bib-ft-001", "moldagem", "—", "", "ontem", "2026-10-03"]])), [["Trabalho", true], ["Trabalho", true], ["iniciada_em", true]]);
  assert.deepEqual(de(sprint("01", [], "# Sprint 1")), [[null, true]]); assert.deepEqual(de(sprint("01", [], "# 2026/Sprint 01 · 2026-10-14 → 2026-10-01")), [[null, true]]);
  const kanban = sprint("01", [fora]).texto, noKanban = JSON.stringify({ modo: "kanban", escopo: "aberto" });
  assert.deepEqual(motivos([{}], { acordos: noKanban, kanban }), [["kanban.md", "Item", true], ["kanban.md", "Responsável", true]]);
});
