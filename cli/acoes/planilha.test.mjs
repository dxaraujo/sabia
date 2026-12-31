// node --test   (nesta pasta) — a planilha: o .xlsx que sai, a volta com as respostas, o conflito e o que não volta. Dados inventados.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";
import { gerarPlanilha, lerPlanilha, textoDaVolta } from "./planilha.mjs";
import { escreverXlsx, lerXlsx } from "./planilha/xlsx.mjs";
import { abrirZip, zipar } from "./planilha/zip.mjs";

const pastas = [], agora = new Date("2026-12-22T12:00:00Z"), exec = () => ({ status: 1, stdout: "" }), ana = { usuario: "ana.souza", nome: "Ana", produto: true };
after(() => pastas.forEach((p) => fs.rmSync(p, { recursive: true, force: true })));
const BACK = `# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | depende de | relator | ib | tags | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n| bib-ep-01 | Balcão | épico | aceita | | | | | R1 | | | | | | | 2026-12-01 | |\n| bib-ft-001 | Emprestar & devolver <já> | fatia | concluida | | M | ana.souza | bib-ep-01 | | | | | | | | 2026-12-01 | 2026-12-10 |\n| bib-ft-002 | Cobrar a multa | fatia | aceita | | M | | bib-ep-01 | | bib-ft-001 | | | | | | 2026-12-01 | |\n| bib-ft-003 | Renovar | fatia | aceita | | P | | bib-ep-01 | | | | | | | | 2026-12-01 | |\n`;
const COB = `# Cobertura do legado\n\n## Perguntas\n\n| Pergunta | Dono | Até | Segura | Fonte | Resposta |\n|---|---|---|---|---|---|\n| A multa tem teto? | bia.lima | 2027-01-10 | bib-ft-002 | Q-01 | |\n| O feriado conta? | | | bib-ft-003 | Q-02 | |\n\n## Não vai\n\n| Não vai | Motivo | Em | Aprovado por |\n|---|---|---|---|\n| BIB-EMP-03 | o papel acabou | 2026-12-01 | ana.souza |\n`;
function pasta(extra = {}) {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-plan-")), g = (f, t) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), typeof t === "string" ? t : JSON.stringify(t)); };
  pastas.push(p);
  g(".sabia/config/agentes.json", { equipes: [{ sigla: "bib", nome: "Biblioteca", branch_base: "main", planejamento: PLAN }] });
  for (const [f, t] of Object.entries({ "acordos.json": { modo: "kanban", escopo: "aberto" }, "backlog.md": BACK, "cobertura.md": COB, "kanban.md": "# Kanban\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n", "roadmap.md": "# Roadmap\n\n## R1\n\n- **Objetivos:** emprestar\n\n## R2\n\n- **Objetivos:** cobrar\n", ...extra })) if (t != null) g(`${PLAN}/${f}`, t);
  return { p, g, le: (f) => fs.readFileSync(path.join(p, PLAN, f), "utf8"), sai: () => gerarPlanilha({ projeto: p, agora, exec }).arquivo, volta: (arquivo, o = {}) => lerPlanilha({ projeto: p, arquivo, agora, exec, usuario: ana, ...o }) };
}
// a pessoa preenche: troca a célula `coluna` da linha em que a primeira coluna é `linha`
function preenche(arquivo, aba, linha, coluna, valor) {
  const X = lerXlsx(fs.readFileSync(arquivo)), l = X.get(aba).find((r) => Object.values(r)[0] === linha); l[coluna] = valor;
  fs.writeFileSync(arquivo, escreverXlsx([...X].map(([nome, ls]) => ({ nome, colunas: Object.keys(ls[0] ?? { a: 1 }).map((n) => ({ nome: n })), linhas: ls.map((r) => Object.values(r)) }))));
}

test("o zip e o xlsx: acento, símbolo, data e número voltam iguais, e dois iguais dão os mesmos bytes", () => {
  const le = abrirZip(zipar({ "a/ç.txt": "é & <b>", "v.txt": "" }));
  assert.deepEqual([le("a/ç.txt"), le("v.txt"), le("x")], ["é & <b>", "", null]);
  const abas = [{ nome: "Aba & 1", colunas: [{ nome: "T" }, { nome: "D", data: true }, { nome: "N" }], linhas: [["=1+1 \"x\" <é>", "2027-01-10", 3.5], ["", "", ""]] }], b = escreverXlsx(abas);
  assert.deepEqual([...lerXlsx(b)], [["Aba & 1", [{ T: "=1+1 \"x\" <é>", D: 46397, N: 3.5 }]]]);
  assert.ok(b.equals(escreverXlsx(abas)));
  assert.throws(() => lerXlsx(Buffer.from("nada")), /não é um \.xlsx/);
});

test("lê o que o Excel grava: texto compartilhado, formatado em pedaços e célula vazia no meio", () => {
  const z = zipar({ "xl/workbook.xml": '<workbook><sheets><sheet name="Itens" sheetId="1" r:id="rId7"/></sheets></workbook>', "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Target="/xl/worksheets/s.xml" Id="rId7"/></Relationships>',
    "xl/sharedStrings.xml": "<sst><si><t>Item</t></si><si><r><t>Re</t></r><r><t xml:space=\"preserve\">lease</t></r></si><si><t>a &amp;#10; b</t></si></sst>", "xl/worksheets/s.xml": '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2" s="1"/><c r="C2"><v>7</v></c></row></sheetData></worksheet>' });
  assert.deepEqual(lerXlsx(z).get("Itens"), [{ Item: "a &#10; b", Release: 7 }]);
});

test("a planilha sai com as abas que têm dado, e devolvida sem mexer não muda nada", () => {
  const x = pasta(), f = x.sai(), X = lerXlsx(fs.readFileSync(f));
  assert.deepEqual([...X.keys()], ["Resumo", "Itens", "Releases", "Perguntas", "Não vai", "Base"]);
  assert.deepEqual([X.get("Itens")[1].Item, X.get("Itens")[1]["Título"], X.get("Itens")[1].Release, X.get("Itens")[1]["Situação"]], ["bib-ft-001", "Emprestar & devolver <já>", "R1", "concluída"]);
  const r = x.volta(f);
  assert.deepEqual([r.mudancas, r.conflitos, r.erros], [[], [], []]);
  assert.match(textoDaVolta(r), /^nada para mudar/);
  assert.deepEqual([...lerXlsx(fs.readFileSync(pasta({ "cobertura.md": null }).sai())).keys()], ["Resumo", "Itens", "Releases", "Base"]);
});

test("a volta grava só o que é de quem decide, com as regras do quadro", () => {
  const x = pasta(), f = x.sai();
  preenche(f, "Perguntas", "A multa tem teto?", "Resposta", "sim | o valor do livro"); preenche(f, "Perguntas", "O feriado conta?", "Dono", "caio.reis"); preenche(f, "Perguntas", "O feriado conta?", "Até", "5/1/2027");
  preenche(f, "Itens", "bib-ft-002", "Release", "R2"); preenche(f, "Itens", "bib-ft-003", "Prioridade", "Critica"); preenche(f, "Itens", "bib-ft-003", "Situação", "concluída"); preenche(f, "Não vai", "BIB-EMP-03", "Aprovado por", "bia.lima");
  const antes = x.le("cobertura.md"), seco = x.volta(f);
  assert.equal(seco.mudancas.length, 6); assert.equal(x.le("cobertura.md"), antes);
  assert.match(textoDaVolta(seco), /bib-ft-002 · Release: R1 → R2[^]*leve a resposta à ficha de bib-ft-002[^]*--gravar/);
  const r = x.volta(f, { gravar: true });
  assert.deepEqual(r.arquivos.sort(), [`${PLAN}/backlog.md`, `${PLAN}/cobertura.md`]);
  assert.match(x.le("cobertura.md"), /\| A multa tem teto\? \| bia\.lima \| 2027-01-10 \| bib-ft-002 \| Q-01 \| sim \/ o valor do livro \|\n\| O feriado conta\? \| caio\.reis \| 2027-01-05 \|[^]*\| 2026-12-22 \| bia\.lima \|/);
  assert.match(x.le("backlog.md"), /\| bib-ft-002 \|.*\| bib-ep-01 \| R2 \|[^]*\| bib-ft-003 \| Renovar \| fatia \| aceita \| crítica \|/);
  assert.deepEqual(x.volta(f).mudancas, []);
});

test("mudou nos dois lados: é conflito, e só a escolha da pessoa grava", () => {
  const x = pasta(), f = x.sai();
  preenche(f, "Itens", "bib-ft-002", "Release", "R2"); preenche(f, "Perguntas", "A multa tem teto?", "Dono", "caio.reis");
  x.g(`${PLAN}/cobertura.md`, COB.replace("bia.lima", "davi.melo"));
  const r = x.volta(f, { gravar: true });
  assert.deepEqual(r.conflitos.map((c) => [c.antes, c.projeto, c.planilha]), [["bia.lima", "davi.melo", "caio.reis"]]);
  assert.match(x.le("cobertura.md"), /davi\.melo/); assert.match(textoDaVolta(r), /era bia\.lima; no projeto, davi\.melo; na planilha, caio\.reis/);
  assert.deepEqual(x.volta(f, { gravar: true, conflito: "projeto" }).mudancas, []);
  x.volta(f, { gravar: true, conflito: "planilha" }); assert.match(x.le("cobertura.md"), /caio\.reis/);
});

test("o que não vale é dito e não grava: release que não existe, item concluído, data errada, outra equipe", () => {
  const x = pasta(), f = x.sai();
  preenche(f, "Itens", "bib-ft-002", "Release", "R9"); preenche(f, "Itens", "bib-ft-001", "Prioridade", "crítica"); preenche(f, "Itens", "bib-ft-003", "Prioridade", "alta"); preenche(f, "Perguntas", "O feriado conta?", "Até", "logo"); preenche(f, "Não vai", "BIB-EMP-03", "Confirma", "não");
  const r = x.volta(f, { gravar: true });
  assert.deepEqual([r.gravou, r.mudancas], [false, []]);
  assert.match(r.erros.join("\n"), /"alta"[^]*"logo" não é uma data[^]*bib-ft-001: está concluída|R9 não existe/);
  assert.equal(r.erros.length, 4); assert.match(r.avisos.join(), /recusado: BIB-EMP-03/);
  preenche(f, "Base", "equipe", "Valor", "cor"); assert.throws(() => x.volta(f), /é da equipe cor/);
});

// a migração decidida com .feature: as fichas com os cenários (bib-ft-001 com 2, concluída; bib-ft-002 com 3) e a extração com decisão
const feature = (id, n) => `# language: pt\n@${id}\nFuncionalidade: x\n\n${Array.from({ length: n }, (_, k) => `  @CT-00${k + 1}\n  Cenário: c${k}\n    Dado x\n    Então y\n`).join("\n")}`;
const MIGRA = { "acordos.json": { modo: "kanban", escopo: "fechado", meta: "trocar", prazo: "2027-03-01" }, "extracao.json": { em: "2026-12-01", regras: { "EMP-01": { t: "x", c: "🟢", d: "migra" } } },
  "fatias/bib-ft-001-x/bib-ft-001-x.json": { id: "bib-ft-001", tipo_fatia: "implementação", verificacao: "padrão", cenarios: "bib-ft-001-x.feature" }, "fatias/bib-ft-001-x/bib-ft-001-x.feature": feature("bib-ft-001", 2),
  "fatias/bib-ft-002-x/bib-ft-002-x.json": { id: "bib-ft-002", tipo_fatia: "paridade", verificacao: "reforçada", cenarios: "bib-ft-002-x.feature" }, "fatias/bib-ft-002-x/bib-ft-002-x.feature": feature("bib-ft-002", 3) };

test("na migração com cenários, o Resumo conta cenários", () => {
  const R = new Map(lerXlsx(fs.readFileSync(pasta(MIGRA).sai())).get("Resumo").map((l) => Object.values(l)));
  assert.equal(R.get("Cenários feitos"), "2 de 5");
  assert.equal(R.has("Itens feitos"), false);
  assert.equal(R.get("Ritmo"), "1 cenários por semana");
  const fora = new Map(lerXlsx(fs.readFileSync(pasta().sai())).get("Resumo").map((l) => Object.values(l)));
  assert.equal(fora.get("Itens feitos"), "1 de 3");
});

test("na migração com cenários, a aba Releases diz as fatias, os cenários e as regras sem fatia; fora dela, Feitos e Itens", () => {
  const rel = (x) => lerXlsx(fs.readFileSync(x.sai())).get("Releases");
  const [r1] = rel(pasta(MIGRA));
  assert.deepEqual([r1.Release, r1.Fatias, r1.Prontas, r1["Cenários"], r1["Concluídos"], r1["Regras sem fatia"], "Feitos" in r1], ["R1", 3, 1, 5, 2, 0, false]);
  const [f1] = rel(pasta());
  assert.deepEqual([f1.Feitos, f1.Itens, "Cenários" in f1], [1, 3, false]);
});

test("a aba Perguntas diz a situação de cada uma, depois do Até, e ela não volta", () => {
  const COB2 = COB.replace("| O feriado conta? | | | bib-ft-003 | Q-02 | |", "| O feriado conta? | | 2026-12-01 | bib-ft-003 | Q-02 | |\n| Tem fila? | | | bib-ft-003 | Q-03 | não |");
  const x = pasta({ "cobertura.md": COB2 }), f = x.sai(), P = lerXlsx(fs.readFileSync(f)).get("Perguntas");
  assert.deepEqual(Object.keys(P[0]).slice(3, 5), ["Até", "Situação"]);
  assert.deepEqual(P.map((p) => p["Situação"]), ["aberta", "vencida", "respondida"]);
  preenche(f, "Perguntas", "A multa tem teto?", "Situação", "respondida");
  assert.deepEqual(x.volta(f).mudancas, []);
});

test("a aba Revisão: a carga de cada período do cronograma contra a capacidade; sem revisoes_semana, não sai", () => {
  const cron = "# Cronograma\n\n| Período | Início | Fim | Itens |\n|---|---|---|---|\n| Semana 1 | 2026-12-21 | 2026-12-27 | bib-ft-002, bib-ft-003 |\n";
  const equipe = (revisoes_semana) => ({ membros: [{ nome: "Ana", usuario: "ana.souza", desenvolvedor: true, especificador: false, produto: true, horas_semana: 40, ausencias: [], ativo: true, revisoes_semana }] });
  const [s1] = lerXlsx(fs.readFileSync(pasta({ ...MIGRA, "cronograma.md": cron, "equipe.json": equipe(2) }).sai())).get("Revisão");
  assert.deepEqual(s1, { "Período": "Semana 1", Carga: 3, Capacidade: 2, Acima: "sim" });
  assert.equal(lerXlsx(fs.readFileSync(pasta({ ...MIGRA, "cronograma.md": cron, "equipe.json": equipe(undefined) }).sai())).has("Revisão"), false);
});

test("na migração, a aba Itens diz o tipo da fatia, o pronto quando e a verificação, da ficha; fora dela, não", () => {
  const I = lerXlsx(fs.readFileSync(pasta(MIGRA).sai())).get("Itens"), d = (id) => I.find((l) => l.Item === id);
  assert.deepEqual([d("bib-ft-002")["Tipo da fatia"], d("bib-ft-002")["Verificação"], d("bib-ft-001")["Pronto quando"]], ["paridade", "reforçada", "os cenários passando, a revisão aprovada e a conferência em homologação"]);
  assert.deepEqual([d("bib-ft-003")["Tipo da fatia"], d("bib-ep-01")["Verificação"]], ["", ""]);
  assert.equal("Tipo da fatia" in lerXlsx(fs.readFileSync(pasta().sai())).get("Itens")[0], false);
});
