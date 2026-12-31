// node --test   (nesta pasta) — a conferência do planejamento (conferencia.mjs)
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { acertarArquivos } from "../atualizacao/index.mjs";
import { acertarTamanhos } from "../atualizacao/acordos.mjs";
import { separar } from "../atualizacao/epicos.mjs";
import { acertarRelator, colunasDeId } from "../atualizacao/planejamento.mjs";
import { conferirFontes, conferirPlanejamento, fontesDaPasta, fontesDoGit, linhaDoProblema, numerarMigracao, problemasNovos } from "./conferencia.mjs";

const COLS = ["id", "título", "tipo", "status", "prioridade", "tamanho", "responsável", "pai", "release", "depende de", "relator", "ib", "tags", "motivo", "obs", "entrou_em", "concluida_em"];
const BASE = { id: "bib-ft-001", "título": "Reservar livro", tipo: "fatia", status: "nova", relator: "ana", entrou_em: "2026-10-01" };
const tab = (...ls) => `# Backlog\n\n| ${COLS.join(" | ")} |\n|${"---|".repeat(COLS.length)}\n${ls.map((l) => `| ${COLS.map((c) => ({ ...BASE, ...l })[c] ?? "").join(" | ")} |\n`).join("")}`;
const ACORDOS = { modo: "scrum", escopo: "aberto", timebox_semanas: 2, reserva_capacidade_pct: 20 };
const fontes = (ls, mais = {}) => ({ backlog: tab(...ls), equipe: JSON.stringify({ membros: [{ usuario: "ana", nome: "Ana" }, { usuario: "bia", nome: "Bia" }] }), acordos: JSON.stringify(ACORDOS),
  roadmap: "# Roadmap\n\n## R1\n\n| Campo | Valor |\n|---|---|\n| Início | 2026-10-01 |\n", fichas: ["bib-ft-001-reservar-livro.json"], registros: ["bib-at-001-extrair.json"], ...mais });
const ficha = (mais = {}) => JSON.stringify({ id: "bib-ft-001", titulo: "Reservar livro", tipo: "fatia", pedido: "x", ...mais });
const registro = (mais = {}) => JSON.stringify({ id: "bib-at-001", titulo: "Reservar livro", pedido: "x", ...mais });
const campos = (ls, mais) => conferirFontes(fontes(ls, mais)).map((p) => [p.campo, p.trava]);

test("conferência: o planejamento dentro das regras não tem nada a dizer", () => {
  assert.deepEqual(campos([{}, { id: "bib-at-001", tipo: "sustentação", status: "em-andamento", "responsável": "bia", relator: "externo: Cadastro" },
    { id: "bib-ep-01", tipo: "épico", status: "concluido", concluida_em: "2026-10-20", release: "R1" }]), []);
});

test("conferência: o backlog sem uma das colunas trava, também sem nenhum item", () => {
  assert.deepEqual(conferirFontes({ ...fontes([]), backlog: tab().replace("| tags ", "") }).map((p) => [p.campo, p.motivo, p.trava]), [["colunas", "falta a coluna tags: rode npx sabia atualizar", true]]);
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

/** O agentes.json com a equipe, que a atualização lê. */
const projeto = (raiz) => { fs.mkdirSync(path.join(raiz, ".sabia/config"), { recursive: true }); fs.writeFileSync(path.join(raiz, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "bib", nome: "Biblioteca", planejamento: ".sabia/planejamento", branch_base: "main" }] })); };

test("conferência: só o que é novo conta contra quem grava", () => {
  const velho = { relator: "" }, novo = { id: "bib-at-001", tipo: "sustentação", relator: "" };
  assert.deepEqual(problemasNovos(fontes([velho]), fontes([velho, novo])).map((p) => p.item), ["bib-at-001"]);
});

test("atualização: quem pediu vira quem cadastrou; sem o rastro, fica para a pessoa", () => {
  const ls = [{ relator: "", obs: "origem lint · cadastro por ana em 2026-10-01" }, { id: "bib-at-001", tipo: "sustentação", relator: "" }];
  assert.deepEqual(acertarRelator(tab(...ls)).acertos, [{ id: "bib-ft-001", relator: "ana" }]);
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-conferir-")), plan = path.join(raiz, ".sabia/planejamento"), f = fontes(ls);
  try {
    for (const d of ["fatias", "sustentacao"]) fs.mkdirSync(path.join(plan, d), { recursive: true });
    for (const [n, t] of [["backlog.md", f.backlog], ["equipe.json", f.equipe], ["acordos.json", f.acordos], ["roadmap.md", f.roadmap], [`fatias/${f.fichas[0]}`, ficha()], [`sustentacao/${f.registros[0]}`, registro()]]) fs.writeFileSync(path.join(plan, n), t);
    const eq = { sigla: "bib", planejamento: ".sabia/planejamento" };
    assert.equal(conferirPlanejamento(raiz, eq).pendencias.length, 3); assert.equal(fs.readFileSync(path.join(plan, "backlog.md"), "utf8"), f.backlog);
    projeto(raiz); acertarArquivos(raiz);
    const r = conferirPlanejamento(raiz, eq);
    assert.deepEqual([r.certo, r.pendencias.map((p) => p.item)], [false, ["bib-at-001"]]);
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

const dosDocumentos = (linha, ...docs) => motivos([linha], { registros: ["bib-at-001-extrair.json"], documentos: docs.map(([tipo, arquivo, texto]) => ({ tipo, arquivo, texto })) }).map(([, c, t]) => [c, t]);
const F = "fatias/bib-ft-001-reservar-livro/bib-ft-001-reservar-livro.json";

test("conferência: a ficha em JSON segue o schema; no item encerrado, só avisa", () => {
  assert.deepEqual(dosDocumentos({}, ["ficha", F, ficha()]), []);
  assert.deepEqual(dosDocumentos({}, ["ficha", F, "{"]), [[null, true]]);
  assert.deepEqual(dosDocumentos({}, ["ficha", F, ficha({ dor: [], regras: [{ numero: 1, texto: "x" }] })]).sort(), [["dor", true], ["regras[1].fonte", true]]);
  const cancelada = { status: "cancelada", motivo: "saiu do escopo" };
  assert.deepEqual(dosDocumentos(cancelada, ["ficha", F, "{"]), [[null, false]]);
  // o que não é JSON não é lido: a ficha trava, o status só avisa
  assert.deepEqual(dosDocumentos({}, ["ficha", F.replace(".json", ".md"), "# x"], ["status", ".kiro/specs/bib-ft-001-x/status.md", "# x"]), [[null, true], [null, false]].sort((a, b) => b[1] - a[1]));
});

test("conferência: a ficha contra o backlog e a equipe; o título e o pai só avisam", () => {
  assert.deepEqual(dosDocumentos({}, ["ficha", F, ficha({ id: "bib-ft-002" })]), [["id", true]]);
  assert.deepEqual(dosDocumentos({}, ["ficha", F, ficha({ titulo: "Outro" })]), [["titulo", false]]);
  assert.deepEqual(dosDocumentos({}, ["ficha", F, ficha({ pai: "bib-ep-01" })]), [["pai", false]]);
  assert.deepEqual(dosDocumentos({}, ["ficha", F, ficha({ aprovado_por: "caio", aprovado_em: "2026-10-05" })]), [["aprovado_por", true]]);
  assert.deepEqual(dosDocumentos({}, ["ficha", F, ficha({ regras: [1, 1].map((numero) => ({ numero, texto: "x", fonte: "y" })) })]), [["regras", true]]);
});

test("atualização: a ficha em Markdown vira JSON; conferir não mexe nela", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-conferir-")), plan = path.join(raiz, ".sabia/planejamento"), f = fontes([{}]), eq = { sigla: "bib", planejamento: ".sabia/planejamento" };
  try {
    fs.mkdirSync(path.join(plan, "fatias"), { recursive: true });
    for (const [n, t] of [["backlog.md", f.backlog], ["equipe.json", f.equipe], ["acordos.json", f.acordos], ["roadmap.md", f.roadmap], ["fatias/bib-ft-001-reservar-livro.md", "# bib-ft-001 · Reservar livro\n\n## Pedido\nReservar\n"]]) fs.writeFileSync(path.join(plan, n), t);
    const antes = conferirPlanejamento(raiz, eq, { gravar: true });
    assert.deepEqual([antes.gravado, antes.certo, fs.readdirSync(path.join(plan, "fatias"))], [false, false, ["bib-ft-001-reservar-livro.md"]]);
    projeto(raiz); acertarArquivos(raiz);
    assert.deepEqual([conferirPlanejamento(raiz, eq).certo, fs.readdirSync(path.join(plan, "fatias"))], [true, ["bib-ft-001-reservar-livro"]]);
    assert.deepEqual(acertarArquivos(raiz), []);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("conferência: o .feature que a ficha cita, o cenário sem @CT-nnn, o CT repetido e a linha do CT.csv sem cenário", () => {
  const feature = (corpo) => `# language: pt\n@bib-ft-001\nFuncionalidade: Reservar livro\n\n${corpo}`, ok = "  @CT-001\n  Cenário: A\n    Dado x\n";
  const diz = (arqs) => conferirFontes({ ...fontes([{}]), documentos: [{ tipo: "ficha", arquivo: F, texto: ficha({ cenarios: "bib-ft-001-x.feature" }), irmao: (n) => arqs[n] ?? null }] }).map((p) => [p.motivo, p.trava]);
  assert.deepEqual(diz({ "bib-ft-001-x.feature": feature(ok) }), []);
  assert.deepEqual(diz({}), [["falta o bib-ft-001-x.feature na pasta da fatia", true]]);
  assert.deepEqual(diz({ "bib-ft-001-x.feature": feature(`${ok}\n  Cenário: B\n    Dado y\n\n  @CT-001\n  Cenário: C\n    Dado z\n`) }), [['bib-ft-001-x.feature: o cenário "B" está sem a tag @CT-nnn', true], ["bib-ft-001-x.feature: o CT-001 se repete", true]]);
  assert.deepEqual(diz({ "bib-ft-001-x.feature": feature("  @CT-01\n  Cenário: A\n    Dado x\n\n  @CT-002 @CT-003\n  Cenário: B\n    Dado y\n") }), [['bib-ft-001-x.feature: o cenário "A" tem @CT-01; o caso de teste tem três dígitos (@CT-001)', true], ['bib-ft-001-x.feature: o cenário "B" tem mais de uma tag de CT (@CT-002 @CT-003)', true]]);
  assert.deepEqual(diz({ "bib-ft-001-x.feature": feature(ok).replace("@bib-ft-001\n", "") }), [["bib-ft-001-x.feature: a Funcionalidade está sem a tag @bib-ft-001", false]]);
  assert.deepEqual(diz({ "bib-ft-001-x.feature": feature(ok), "CT.csv": "ct;cenario;resultado\nCT-001;A;aceito\nCT-002;B;aceito\n" }), [["CT.csv: CT-002 não tem cenário no bib-ft-001-x.feature", false]]);
});

test("conferência: a ficha do item migrado que diverge da cobertura, ou cita o que não existe, só avisa", () => {
  const migracao = { itens: [{ item: "bib-ft-001", fonte: "BIB-EMP-01..02" }], regras: new Set(["BIB-EMP-01", "BIB-EMP-02", "BIB-EMP-03"]), ids: new Set(["PER-01"]) };
  const de = (mais) => motivos([{}], { documentos: [{ tipo: "ficha", arquivo: F, texto: ficha(mais) }], migracao }).map(([, , t]) => t), diz = (mais) => conferirFontes({ ...fontes([{}]), documentos: [{ tipo: "ficha", arquivo: F, texto: ficha(mais) }], migracao }).map((p) => p.motivo);
  assert.deepEqual(diz({ pedido: "x\n\nFonte: BIB-EMP-01..02", em_aberto: [{ pergunta: "PER-01" }] }), []);
  // sem a Fonte, a ficha não diz o que leva: só a regra de outro item é divergência
  assert.deepEqual(diz({}), []);
  assert.deepEqual(diz({ regras: [{ numero: 1, texto: "x", fonte: "BIB-EMP-03, D-01" }] }), ["cita BIB-EMP-03, que a cobertura não dá a este item"]);
  assert.deepEqual(diz({ pedido: "x\n\nFonte: BIB-EMP-01", em_aberto: [{ pergunta: "PER-09" }] }), ["a cobertura dá BIB-EMP-02 a este item, e a ficha não cita", "cita o que não existe: PER-09"]);
  assert.deepEqual(de({ pedido: "x\n\nFonte: BIB-EMP-01", em_aberto: [{ pergunta: "PER-09" }] }), [false, false]);
});

test("conferência: na migração, a regra da fatia sem cenário que a cite avisa; nada na que espera a de especificação", () => {
  const feature = (tags) => `# language: pt\n@bib-ft-001\nFuncionalidade: Reservar livro\n\n  @CT-001 ${tags}\n  Cenário: A\n    Dado x\n`;
  const regras = [{ numero: 1, texto: "a", fonte: "emprestimo/requirements.md § EMP-03" }, { numero: 2, texto: "b", fonte: "emprestimo/requirements.md § EMP-04" }];
  const doc = (mais = {}) => ({ tipo: "ficha", arquivo: F, texto: ficha({ tipo_fatia: "implementação", regras, cenarios: "bib-ft-001-x.feature", ...mais }), irmao: (n) => (n === "bib-ft-001-x.feature" ? feature("@EMP-04") : null) });
  const esp = { tipo: "ficha", arquivo: "fatias/bib-ft-002-cenarios/bib-ft-002-cenarios.json", texto: JSON.stringify({ id: "bib-ft-002", titulo: "Cenários", tipo: "fatia", pedido: "x", tipo_fatia: "especificação" }) };
  const mig = { itens: [], regras: new Set(), ids: new Set(), decidida: true };
  const diz = (ls, docs, m = mig) => conferirFontes({ ...fontes(ls), documentos: docs, migracao: m }).filter((p) => p.campo === "regras" && /nenhum cenário/.test(p.motivo)).map((p) => [p.item, p.motivo, p.trava]);
  assert.deepEqual(diz([{}], [doc()]), [["bib-ft-001", "EMP-03 está na fatia e nenhum cenário do bib-ft-001-x.feature a cita (@EMP-03)", false]]);
  assert.deepEqual(diz([{}], [doc({ regras: regras.slice(1) })]), []);
  // a que espera a de especificação aberta do épico, a de fundação e fora da migration/: nada
  const ls = [{ "depende de": "bib-ft-002" }, { id: "bib-ft-002", "título": "Cenários" }];
  assert.deepEqual(diz(ls, [doc(), esp]), []);
  assert.deepEqual(diz([ls[0], { ...ls[1], status: "concluida", concluida_em: "2026-10-02" }], [doc(), esp]).length, 1);
  assert.deepEqual([diz([{}], [doc({ tipo_fatia: "fundação" })]), diz([{}], [doc()], { ...mig, decidida: false })], [[], []]);
});

test("conferência: na migração com a migration/, o título de fatia feito do prefixo das regras e o épico numerado só avisam", () => {
  const regras = new Set(["EMP-01", "EMP-02", "MUL-01"]), mig = (decidida) => ({ itens: [], regras, ids: new Set(), decidida });
  const ls = [{ id: "bib-ep-01", "título": "Empréstimo 2", tipo: "épico", status: "aberta" }, { id: "bib-ft-001", "título": "Regras EMP", pai: "bib-ep-01" }, { id: "bib-ft-002", "título": "Empréstimo bloqueado para quem tem multa em aberto", pai: "bib-ep-01" }, { id: "bib-ft-003", "título": "EMP-01..02", status: "concluida" }];
  const diz = (m) => conferirFontes(fontes(ls, { migracao: m })).filter((p) => p.campo === "título").map((p) => [p.item, p.motivo, p.trava]);
  assert.deepEqual(diz(mig(true)), [["bib-ep-01", "o título do épico tem número de sequência; diga só o contexto", false], ["bib-ft-001", "o título é o prefixo das regras; diga o comportamento", false]]);
  // sem a migration/ (a foto sem decisão) e fora da migração, nada muda
  assert.deepEqual([diz(mig(false)), diz(null)], [[], []]);
});

test("atualização: o cobertura.md ganha o lugar do id das perguntas e das descobertas, sem perder o que elas dizem", () => {
  const novo = colunasDeId("# C\n\n| Pergunta | Dono | Resposta |\n|:--|---|---|\n| B \\| C? | bia | sim |\n\n| Descoberta | Onde | Item |\n|---|---|---|\n| idoso | `e.cob:9` | pab-ft-001 |\n");
  assert.equal(novo, "# C\n\n| Pergunta | Dono | Resposta | Id |\n|:--|---|---|---|\n| B \\| C? | bia | sim |  |\n\n| Descoberta | O que diz | Onde | Item |\n|---|---|---|---|\n|  | idoso | `e.cob:9` | pab-ft-001 |\n");
  assert.equal(colunasDeId(novo), null);
});

test("migração: as perguntas e as casas do molde ganham id, que não muda quando entra outra", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-migracao-")), le = (f) => fs.readFileSync(path.join(dir, f), "utf8"), por = (f, t) => fs.writeFileSync(path.join(dir, f), t);
  try {
    por("cobertura.md", "# C\n\n## Perguntas\n\n| Pergunta | Dono | Resposta | Id |\n|---|---|---|---|\n| A? | ana |  | |\n| B \\| C? | bia | sim | |\n");
    por("molde-migracao.md", "# M\n\n| Grupo | Depende de | Leva |\n|---|---|---|\n| Empréstimo | | tudo |\n\n| Categoria | Depende de | O que entra |\n|---|---|---|\n| Pedido | | x |\n| Cálculo | | y |\n");
    assert.deepEqual(numerarMigracao(dir), ["as perguntas do cobertura.md com id", "as casas do molde com id"]);
    numerarMigracao(dir, { gravar: true });
    assert.match(le("cobertura.md"), /\| A\? \| ana \|  \| PER-01 \|\n\| B \\\| C\? \| bia \| sim \| PER-02 \|/);
    assert.match(le("molde-migracao.md"), /\| CASA-01 \| Empréstimo \| Pedido \|\n\| CASA-02 \| Empréstimo \| Cálculo \|\n$/);
    assert.deepEqual(numerarMigracao(dir, { gravar: true }), []);
    // a linha nova entra antes das outras e leva o próximo número
    por("cobertura.md", le("cobertura.md").replace("| A? |", "| Nova? | ana | | |\n| A? |")); por("molde-migracao.md", le("molde-migracao.md").replace("| Empréstimo | | tudo |", "| Acervo | | tudo |\n| Empréstimo | | tudo |"));
    numerarMigracao(dir, { gravar: true });
    assert.match(le("cobertura.md"), /\| Nova\? \| ana \|  \| PER-03 \|\n\| A\? \| ana \|  \| PER-01 \|/);
    assert.match(le("molde-migracao.md"), /\| CASA-02 \| Empréstimo \| Cálculo \|\n\| CASA-03 \| Acervo \| Pedido \|\n\| CASA-04 \| Acervo \| Cálculo \|/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

const EP = { id: "bib-ep-01", "título": "Prazos", tipo: "épico", status: "em-especificacao" }, PASTA = "epicos/bib-ep-01-prazos", PITCH = `${PASTA}/pitch.md`, PRD = `${PASTA}/prd.md`, FICHA_EP = `${PASTA}/bib-ep-01-prazos.json`;
const doEpico = (tipo, arquivo, texto, mais = {}) => conferirFontes({ ...fontes([{ ...EP, ...mais }]), documentos: [{ tipo, arquivo, texto }, ...(tipo === "epico" ? [] : [{ tipo: "epico", arquivo: FICHA_EP, texto: JSON.stringify({ id: "bib-ep-01", titulo: "Prazos", pedido: "x" }) }])] }).map((p) => [p.campo, p.trava]);

test("conferência: a ficha do épico pelo schema; o pitch e o PRD são texto livre, e só avisam o que é da ficha", () => {
  const ficha = (mais) => doEpico("epico", FICHA_EP, JSON.stringify({ id: "bib-ep-01", titulo: "Prazos", pedido: "Ampliar os prazos", ...mais }));
  assert.deepEqual(ficha({ limite_de_investimento: "3 semanas", investimento: { decisao: "investir", por: "ana", em: "2026-10-05" }, prd: { aprovado_por: "ana", aprovado_em: "2026-10-07" },
    requisitos: [{ requisito: "REG-2101", acao: "altera", o_que_muda: "x", fonte: "D-01" }], mudancas: [{ versao: 1, data: "2026-10-05", o_que_mudou: "primeira versão", origem: "pedido" }], decisoes: [{ numero: 1, decisao: "a" }] }), []);
  // mudar o pitch depois de investir tira quem aprovou, e a decisão fica
  assert.deepEqual(ficha({ investimento: { decisao: "investir" } }), []);
  for (const mal of [{ investimento: { decisao: "cancelar", por: "ana", em: "2026-10-05" } }, { investimento: { decisao: "investir", por: "ana" } }, { investimento: { decisao: "investir", motivo: "x" } }, { prd: { aprovado_por: "ana" } }, { requisitos: [{ requisito: "x", acao: "altera" }] }, { problema: "x" }]) assert.ok(ficha(mal).some(([, trava]) => trava), JSON.stringify(mal));
  assert.deepEqual(ficha({ investimento: { decisao: "investir", por: "caio", em: "2026-10-05" }, prd: { aprovado_por: "caio", aprovado_em: "2026-10-05" } }), [["investimento", true], ["prd", true]]);
  assert.deepEqual(ficha({ decisoes: [{ numero: 1, decisao: "a" }, { numero: 1, decisao: "b" }], mudancas: [{ versao: 1, o_que_mudou: "a" }, { versao: 1, o_que_mudou: "b" }] }), [["decisoes", true], ["mudancas", true]]);
  assert.deepEqual([doEpico("epico", FICHA_EP, null), doEpico("epico", FICHA_EP, null, { status: "cancelado", motivo: "saiu" })], [[[null, true]], [[null, false]]]);
  assert.deepEqual([doEpico("pitch", PITCH, "# Qualquer título\n\n## Uma seção minha\nx\n"), doEpico("prd", PRD, "# bib-ep-01 · Prazos\n\n**Aprovado:** ana · 2026-10-05\n\n## Mudanças\nx\n")], [[], [["secoes", false]]]);
});

test("conferência: o épico antigo sem pedido, com ficha ou sem ela, só avisa; o encerrado, nem isso", () => {
  const comFicha = (mais, linha) => doEpico("epico", FICHA_EP, JSON.stringify({ id: "bib-ep-01", titulo: "Prazos", ...mais }), linha), semFicha = (linha) => campos([{ id: "bib-ep-01", tipo: "épico", status: "a-moldar", ...linha }]);
  assert.deepEqual([comFicha({}), comFicha({ pedido: "x" }), comFicha({}, { status: "cancelado", motivo: "saiu" })], [[["pedido", false]], [], []]);
  assert.deepEqual([semFicha({}), semFicha({ status: "concluido", concluida_em: "2026-10-20" })], [[["pedido", false]], []]);
});

test("conferência: a pasta do épico só com requisitos é a do épico antigo; com o pitch, a ficha não pode faltar", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "epico-antigo-")), pasta = path.join(raiz, "p/epicos/bib-ep-01-prazos");
  fs.mkdirSync(path.join(pasta, "requisitos"), { recursive: true });
  assert.deepEqual(fontesDaPasta(raiz, "p").documentos, []);
  fs.writeFileSync(path.join(pasta, "pitch.md"), "# x\n");
  assert.deepEqual(fontesDaPasta(raiz, "p").documentos.map((d) => [d.tipo, d.texto]), [["pitch", "# x\n"], ["epico", null]]);
  fs.rmSync(raiz, { recursive: true, force: true });
});

test("atualização: o que é estruturado sai do pitch e do PRD e vai à ficha do épico; de novo, nada", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-epico-")), plan = path.join(raiz, ".sabia/planejamento"), f = fontes([EP]), le = (n) => fs.readFileSync(path.join(plan, n), "utf8"), poe = (n, t) => fs.writeFileSync(path.join(plan, n), t);
  try {
    fs.mkdirSync(path.join(plan, PASTA), { recursive: true });
    for (const [n, t] of [["backlog.md", f.backlog], ["equipe.json", f.equipe], ["acordos.json", f.acordos], ["roadmap.md", f.roadmap]]) poe(n, t);
    poe(PITCH, "# bib-ep-01 · Prazos\n\n**Aprovado:** ana · 2026-10-05\n\ntexto solto\n\n## Problema\nx\n```\n## Decisão\n```\n\n## Limite de investimento\n3 semanas\n\n## Decisões\n| D-nn | Decisão | Por quê | Quem | Quando | Fonte |\n|---|---|---|---|---|---|\n| D-01 | a | — | Ana | 2026-10-04 | conversa |\n\n## Em aberto\n| Pergunta | Para quem | Bloqueia |\n|---|---|---|\n| a? | ana | nada |\n\n## Decisão\nDecisão: investir\n\n## Comentários\n### 2026-10-05 10:00 · bia\noi\n");
    poe(PRD, "# PRD — bib-ep-01 Prazos\n**Aprovado:** ana · 2026-10-07 · anuência de bia\n\n## Problema\n\nx\n\n## Requisitos\n\n| Requisito | Ação | O que muda | Fonte |\n|---|---|---|---|\n| REG-2101 Validar | altera | o limite | D-01 |\n\n## Decisões\n\n| D-nn | Decisão |\n|---|---|\n| D-02 | b |\n\n## Em aberto\n\n| Pergunta | Para quem |\n|---|---|\n\n## Mudanças\n\n| Versão | Data | O que mudou | Origem |\n|---|---|---|---|\n| v1 | 2026-10-06 | primeira versão | pedido |\n");
    projeto(raiz);
    const linhas = acertarArquivos(raiz).flatMap((a) => a.linhas); assert.equal(linhas.length, 2); assert.match(linhas[0], /1 épico com ficha/); assert.match(linhas[1], /prd\.md: do Aprovado, ficou só ana em 2026-10-07: "ana · 2026-10-07 · anuência de bia"/);
    const { $schema, ...ficha } = JSON.parse(le(FICHA_EP));
    assert.deepEqual(ficha, { id: "bib-ep-01", titulo: "Prazos", limite_de_investimento: "3 semanas", investimento: { decisao: "investir", por: "ana", em: "2026-10-05" }, prd: { aprovado_por: "ana", aprovado_em: "2026-10-07" },
      requisitos: [{ requisito: "REG-2101", acao: "altera", o_que_muda: "Validar: o limite", fonte: "D-01" }], mudancas: [{ versao: 1, data: "2026-10-06", o_que_mudou: "primeira versão", origem: "pedido" }],
      decisoes: [{ numero: 1, decisao: "a", quem: "Ana", quando: "2026-10-04", fonte: "conversa" }, { numero: 2, decisao: "b" }], em_aberto: [{ pergunta: "a?", para_quem: "ana" }], comentarios: [{ autor: "bia", quando: "2026-10-05 10:00", texto: "oi" }] });
    assert.deepEqual([le(PITCH), le(PRD)], ["# bib-ep-01 · Prazos\n\ntexto solto\n\n## Problema\nx\n```\n## Decisão\n```\n", "# bib-ep-01 · Prazos\n\n## Problema\n\nx\n"]);
    assert.deepEqual([acertarArquivos(raiz), conferirPlanejamento(raiz, { sigla: "bib", planejamento: ".sabia/planejamento" }).pendencias.filter((p) => p.arquivo.includes("epicos"))], [[], []]);
    // o texto que volta ao pitch se junta à ficha; o valor que ela já tem fica, e o que não se lê continua no pitch, com aviso
    poe(PITCH, `${le(PITCH)}\n## Limite de investimento\n9 semanas\n\n## Decisões\nnenhuma por ora\n\n## Comentários\n### 2026-10-06 09:00 · ana\nok\n`);
    const de = acertarArquivos(raiz).flatMap((a) => a.linhas).join("\n"), agora = JSON.parse(le(FICHA_EP));
    assert.match(de, /a seção Decisões não está na forma que se lê/); assert.match(de, /vale o da ficha, e saiu daqui "9 semanas"/);
    assert.deepEqual([agora.limite_de_investimento, agora.decisoes.length, agora.comentarios.length, /## Decisões\nnenhuma por ora/.test(le(PITCH))], ["3 semanas", 2, 2, true]);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("atualização: a decisão que o pitch antigo não escrevia vem do status do épico; o cancelado leva o motivo", () => {
  const de = (texto, linha) => { const s = separar("pitch", texto, { linha }); return [s.ficha, s.avisos.length]; }, topo = "# bib-ep-01 · Prazos\n\n**Aprovado:** ana · 2026-10-05\n";
  assert.deepEqual(de(topo, { status: "fatiado" }), [{ investimento: { decisao: "investir", por: "ana", em: "2026-10-05" } }, 0]);
  assert.deepEqual(de(topo, { status: "a-moldar" }), [{}, 1]);
  assert.deepEqual(de(`${topo}\n## Decisão\nDecisão: cancelar · sem verba\n`, { status: "cancelado" })[0].investimento.motivo, "sem verba");
  assert.deepEqual(de(`${topo}\n## Decisão\nDecisão: cancelar\n`, { status: "cancelado", motivo: "não investir: caro · desde 2026-10-05" })[0].investimento.motivo, "caro");
  assert.deepEqual(de("# bib-ep-01 · Prazos\n\n**Aprovado:** —\n\n## Decisão\n", { status: "a-moldar" }), [{}, 0]);
});

test("conferência: um arquivo solto com o id no nome (fatias/<id>-notas.txt) não vira pasta da fatia", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-conferir-")), plan = path.join(raiz, ".sabia/planejamento"), f = fontes([{}]);
  try {
    fs.mkdirSync(path.join(plan, path.dirname(F)), { recursive: true });
    for (const [n, t] of [["backlog.md", f.backlog], ["equipe.json", f.equipe], ["acordos.json", f.acordos], ["roadmap.md", f.roadmap], [F, ficha()], ["fatias/bib-ft-001-notas.txt", "x\n"]]) fs.writeFileSync(path.join(plan, n), t);
    assert.deepEqual(fontesDaPasta(raiz, ".sabia/planejamento").documentos.map((d) => d.arquivo), [F]);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("conferência: o status na pasta da spec e a ficha sem o slug são do lugar de antes, e a conferência pede o atualizar", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-conferir-")), plan = path.join(raiz, ".sabia/planejamento"), f = fontes([{}]);
  try {
    fs.mkdirSync(path.join(plan, "fatias"), { recursive: true });
    for (const [n, t] of [["backlog.md", f.backlog], ["equipe.json", f.equipe], ["acordos.json", f.acordos], ["roadmap.md", f.roadmap], ["fatias/bib-ft-001.json", ficha()]]) fs.writeFileSync(path.join(plan, n), t);
    for (const d of [".kiro/specs/bib-ft-001-a", "openspec/changes/archive/2026-11-01-bib-ft-001-a"]) { fs.mkdirSync(path.join(raiz, d), { recursive: true }); fs.writeFileSync(path.join(raiz, d, "status.json"), "{nao json"); }
    const r = conferirPlanejamento(raiz, { sigla: "bib", planejamento: ".sabia/planejamento" });
    assert.deepEqual(r.pendencias.map(linhaDoProblema), ["backlog.md · bib-ft-001: falta a ficha em fatias/<id>-<slug>/: a fatias/bib-ft-001.json é do lugar de antes. Rode npx sabia atualizar"]);
    assert.deepEqual(r.avisos.map(linhaDoProblema), [".kiro/specs/bib-ft-001-a/status.json · bib-ft-001: fica na pasta da fatia. Rode npx sabia atualizar",
      "openspec/changes/archive/2026-11-01-bib-ft-001-a/status.json · bib-ft-001: fica na pasta da fatia. Rode npx sabia atualizar"]);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("conferência pelo git: o .feature da ficha vem do commit, e o que só está fora dele falta", () => {
  const P = ".sabia/planejamento", pasta = "fatias/bib-ft-001-x", noCommit = { [`${P}/${pasta}/bib-ft-001-x.json`]: ficha({ cenarios: "bib-ft-001-x.feature" }), [`${P}/${pasta}/bib-ft-001-x.feature`]: "# language: pt\n@bib-ft-001\nFuncionalidade: X\n\n  Cenário: A\n    Dado x\n" };
  const git = (cmd, ...a) => {
    if (cmd === "show") { const f = a[0].split(":").slice(1).join(":"); return f in noCommit ? { ok: true, texto: noCommit[f] } : { ok: false, texto: "" }; }
    if (cmd === "ls-tree") { const dir = a.at(-1); return { ok: true, texto: a.includes("-r") ? Object.keys(noCommit).filter((f) => f.startsWith(dir)).join("\n") : dir.endsWith("fatias/") ? "bib-ft-001-x" : "" }; }
    return { ok: false, texto: "" };
  };
  const doc = fontesDoGit(git, P).documentos.find((d) => d.tipo === "ficha");
  assert.equal(doc.irmao("bib-ft-001-x.feature"), noCommit[`${P}/${pasta}/bib-ft-001-x.feature`]);
  assert.equal(doc.irmao("CT.csv"), null);
  assert.deepEqual(conferirFontes({ ...fontes([{}]), documentos: [doc] }).map((p) => p.motivo), ['bib-ft-001-x.feature: o cenário "A" está sem a tag @CT-nnn']);
  delete noCommit[`${P}/${pasta}/bib-ft-001-x.feature`];
  assert.deepEqual(conferirFontes({ ...fontes([{}]), documentos: [fontesDoGit(git, P).documentos.find((d) => d.tipo === "ficha")] }).map((p) => p.motivo), ["falta o bib-ft-001-x.feature na pasta da fatia"]);
});
