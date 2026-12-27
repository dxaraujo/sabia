// node --test   (nesta pasta) — a conferência do planejamento (conferencia.mjs)
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { acertarRelator, conferirFontes, conferirPlanejamento, problemasNovos } from "./conferencia.mjs";

const COLS = ["id", "título", "tipo", "status", "prioridade", "tamanho", "responsável", "pai", "release", "relator", "ib", "motivo", "obs", "entrou_em", "concluida_em"];
const BASE = { id: "bib-ft-001", "título": "Reservar livro", tipo: "fatia", status: "nova", relator: "ana", entrou_em: "2026-10-01" };
const tab = (...ls) => `# Backlog\n\n| ${COLS.join(" | ")} |\n|${"---|".repeat(COLS.length)}\n${ls.map((l) => `| ${COLS.map((c) => ({ ...BASE, ...l })[c] ?? "").join(" | ")} |\n`).join("")}`;
const ACORDOS = { modo: "scrum", escopo: "aberto", timebox_semanas: 2, reserva_capacidade_pct: 20 };
const fontes = (ls, mais = {}) => ({ backlog: tab(...ls), equipe: JSON.stringify({ membros: [{ usuario: "ana" }, { usuario: "bia" }] }), acordos: JSON.stringify(ACORDOS),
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
