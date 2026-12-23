// O caminho de um requisito, do planejamento a docs/, com um projeto inventado de biblioteca.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { COMANDOS_REQUISITOS as C, estadoEmTexto, idDoArquivo, marca, montar, partes, situacao } from "./requisitos.mjs";
import { avisosDosArquivos } from "./especificacao.mjs";

let raiz;
before(() => { raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-requisitos-")); });
after(() => fs.rmSync(raiz, { recursive: true, force: true }));

const PLAN = ".sabia/planejamento", HOJE = { hoje: "2026-12-23" };
const CORPO = "**Quando se aplica:** ao confirmar o empréstimo.\n\n| N | Condição | O que acontece |\n|---|---|---|\n| R1 | leitor inativo | recusa. MSG-2138 |\n| R2 | já tem 5 livros | recusa. MSG-2140 |\n";
const cfg = (elm) => JSON.stringify({ equipes: [{ sigla: "bib", nome: "Biblioteca", planejamento: PLAN, branch_base: "develop" }], ids_com_sigla: true, alvos: ["kiro"], ...(elm ? { elm: { pa: "bib" } } : {}) });
const backlog = (...ls) => `| id | tipo | título | status | concluida_em |\n|---|---|---|---|---|\n${ls.map(([id, st, em]) => `| ${id} | fatia | Item | ${st} | ${em ?? "—"} |`).join("\n")}\n`;
const ficha = (id, afetados) => `# ${id} · Item\n\n**Tipo:** fatia\n\n## Pedido\nx\n\n## Cenários\n**CT-01 · Oitavo livro**\nDado um leitor com 7 livros (REG-2101/R2)\nQuando pede mais um\nEntão o empréstimo é aceito\n\n## Artefatos afetados\n${afetados}\n`;
const doc = (extra = "", corpo = CORPO, titulo = "Validar empréstimo") => `---\ntype: Regra\ntitle: ${titulo}\nfuncionalidade: emprestimo\nversao: 1.0\nstatus: stable\nverified: {by: ana, at: 2026-01-02, hash: ${marca(titulo, corpo)}}\n${extra}---\n${corpo}`;
function projeto(nome, arquivos, { elm = true, papel = { especificador: true } } = {}) {
  const p = path.join(raiz, nome);
  const todos = { ".sabia/config/agentes.json": cfg(elm), [`${PLAN}/equipe.json`]: JSON.stringify({ membros: [{ usuario: "bia", nome: "Bia", ...papel }] }), ".sabia/local/perfil.json": JSON.stringify({ usuario: "bia", equipes: ["bib"], ativa: "bib", autonomia: "IA supervisionada" }), ...arquivos };
  for (const [f, t] of Object.entries(todos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); }
  return p;
}
const le = (p, f) => fs.readFileSync(path.join(p, f), "utf8"), tem = (p, f) => fs.existsSync(path.join(p, f));
const troca = (p, f, a, b) => { const t = le(p, f); assert.ok(t.includes(a), a); fs.writeFileSync(path.join(p, f), t.replace(a, b)); };

test("o id no nome do arquivo: do ELM, da funcionalidade e o do elm/ antigo", () => {
  assert.deepEqual(["REG-2101-limite-5-livros.md", "HF-conta-corrente-04-renovar-2-vezes.md", "2101-REG-limite.md", "notas.md"].map((f) => idDoArquivo(f)?.id ?? null), ["REG-2101", "HF-conta-corrente-04", "REG-2101", null]);
});

test("a marca é do conteúdo: link e espaço não mudam; o texto e o título, sim", () => {
  assert.equal(marca("T", "passo. [REG-2101 Validar](2101-REG-validar.md)  \n\n\nfim\n"), marca("T", "passo. REG-2101 Validar\n\nfim"));
  assert.notEqual(marca("T", "8 livros"), marca("T", "5 livros")); assert.notEqual(marca("A", "x"), marca("B", "x"));
});

test("o caminho inteiro: docs → cópia → edição → aprovação → docs, com a versão e o que falta subir", () => {
  const D = "docs/requisitos/emprestimo/REG-2101-validar-emprestimo.md", W = `${PLAN}/requisitos/REG-2101-validar-emprestimo.md`;
  const p = projeto("inteiro", { [D]: doc(`elm: {id: 2101, visto_em: 2026-01-01T10:00, hash: ${marca("Validar empréstimo", CORPO)}}\n`), [`${PLAN}/backlog.md`]: backlog(["bib-ft-031", "em-andamento"]), [`${PLAN}/fatias/bib-ft-031-limite.md`]: ficha("bib-ft-031", "- REG-2101 · altera · versão de referência 2026-01-01T10:00") });
  const o = { projeto: p };
  assert.deepEqual(situacao(p).linhas.map((l) => [l.estado, l.falta_subir]), [["implementado", false]]);
  assert.equal(C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" }).caminho, W);
  troca(p, W, "já tem 5 livros", "já tem 8 livros");
  const l = situacao(p, { alvo: "bib-ft-031" }).linhas[0];
  assert.deepEqual([l.estado, l.aprovado, l.acao, l.avisos], ["em-trabalho", null, "altera", ["o texto mudou depois de aprovado"]]);
  assert.equal(estadoEmTexto(l), "em trabalho na bib-ft-031, sem aprovação");
  assert.ok(le(p, D).includes("5 livros"));  // docs segue com o que o sistema faz hoje
  // sem aprovação, não sai do planejamento
  assert.match(C.mover(["bib-ft-031"], o).texto, /ficaram[\s\S]*REG-2101: mudou depois de aprovado/); assert.ok(tem(p, W));
  assert.match(C.aprovar(["REG-2101"], o, HOJE).texto, /versão 2\.0/);
  C.aprovar(["REG-2101"], o, HOJE); assert.match(le(p, W), /versao: 2\.0/);  // aprovar de novo não sobe outra vez
  assert.equal(situacao(p, { alvo: "REG-2101" }).linhas[0].versao_em_docs, "1.0");
  const m = C.mover(["bib-ft-031"], o); assert.deepEqual(m.caminhos.sort(), [W, D].sort());
  assert.ok(!tem(p, W) && le(p, D).includes("8 livros") && !/^(itens|base):/m.test(le(p, D)));
  assert.equal(situacao(p).linhas[0].falta_subir, true);
  C.publicado(["REG-2101"], { ...o, visto: "2026-12-23T09:00" }); assert.equal(situacao(p).linhas[0].falta_subir, false);
  assert.match(le(p, D), /elm: \{id: 2101, visto_em: 2026-12-23T09:00, hash: [0-9a-f]{12}\}/);
});

test("--so-texto sobe 1.0 para 1.1; só especificador ou produto aprova; arquivo sem texto não", () => {
  const p = projeto("texto", { "docs/requisitos/emprestimo/REG-2101-v.md": doc(), [`${PLAN}/backlog.md`]: backlog(["bib-ft-031", "aceita"]) }), o = { projeto: p };
  const { caminho } = C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" }); troca(p, caminho, "leitor inativo", "leitor inativo no cadastro");
  assert.match(C.aprovar(["REG-2101"], { ...o, soTexto: true }, HOJE).texto, /versão 1\.1/);
  const { id } = C.novo(["MSG", "Aviso"], { ...o, funcionalidade: "_comum" }); assert.equal(id, "MSG-comum-01");
  assert.throws(() => C.aprovar([id], o, HOJE), /ainda não tem texto/);
  const q = projeto("sem-papel", { [caminho]: doc() }, { papel: { desenvolvedor: true } });
  assert.throws(() => C.aprovar(["REG-2101"], { projeto: q }, HOJE), /especificador ou produto/);
});

test("o novo ganha um id que não muda, em sequência, e o número do ELM entra só no campo elm", () => {
  const p = projeto("novo", { "docs/requisitos/emprestimo/HF-emprestimo-03-devolver.md": doc(), [`${PLAN}/backlog.md`]: backlog(["bib-ft-040", "em-andamento"]) }), o = { projeto: p };
  const { id, caminho } = C.novo(["hf", "Renovar: pelo site"], { ...o, funcionalidade: "Empréstimo", item: "bib-ft-040" });
  assert.deepEqual([id, caminho], ["HF-emprestimo-04", `${PLAN}/requisitos/HF-emprestimo-04-renovar-pelo-site.md`]);
  assert.equal(partes(le(p, caminho)).fm.title, '"Renovar: pelo site"');
  fs.appendFileSync(path.join(p, caminho), "1. O sistema valida. REG-9/R1 e HF-emprestimo-03\n");
  C.aprovar([id], o, HOJE); C.mover(["bib-ft-040"], o); C.publicado([id], { ...o, elm: "9001" });
  assert.equal(situacao(p, { alvo: "HF-9001" }).linhas[0].id, "HF-emprestimo-04");
  assert.equal(situacao(p, { alvo: "emprestimo" }).linhas.length, 2);
});

test("dois itens no mesmo requisito: vai para docs quando o último termina", () => {
  const p = projeto("dois", { "docs/requisitos/emprestimo/REG-2101-v.md": doc(), [`${PLAN}/backlog.md`]: backlog(["bib-ft-001", "concluida"], ["bib-ft-002", "em-andamento"]) }), o = { projeto: p };
  const { caminho } = C.abrir(["REG-2101"], { ...o, item: "bib-ft-001" }); assert.match(C.abrir(["REG-2101"], { ...o, item: "bib-ft-002" }).texto, /também em bib-ft-001/);
  troca(p, caminho, "5 livros", "8 livros"); C.aprovar(["REG-2101"], o, HOJE);
  assert.match(C.mover(["bib-ft-001"], o).texto, /bib-ft-002 também muda/); assert.ok(tem(p, caminho));
  fs.writeFileSync(path.join(p, `${PLAN}/backlog.md`), backlog(["bib-ft-001", "concluida"], ["bib-ft-002", "concluida"]));
  assert.equal(C.mover(["bib-ft-002"], o).foram.length, 1); assert.ok(!tem(p, caminho));
});

test("o épico não segura o requisito, e soltar tira o item cancelado", () => {
  const p = projeto("epico", { [`${PLAN}/backlog.md`]: `${backlog(["bib-ft-001", "concluida"], ["bib-ft-002", "cancelada"])}| bib-ep-01 | épico | E | fatiado | — |\n` }), o = { projeto: p };
  const { id, caminho } = C.novo(["REG", "Multa"], { ...o, funcionalidade: "multa", item: "bib-ep-01" }); fs.appendFileSync(path.join(p, caminho), CORPO);
  C.abrir([id], { ...o, item: "bib-ft-001" }); C.abrir([id], { ...o, item: "bib-ft-002" });
  assert.match(C.soltar(["bib-ft-002"], o).texto, /continua com bib-ep-01, bib-ft-001/); C.aprovar([id], o, HOJE);
  assert.equal(C.mover(["bib-ft-001"], o).foram.length, 1);
  const x = C.novo(["REG", "Só dela"], { ...o, funcionalidade: "multa", item: "bib-ft-002" }); assert.equal(x.id, "REG-multa-02"); C.soltar(["bib-ft-002"], o); assert.ok(!tem(p, x.caminho));
});

test("docs mudou depois da cópia (outra equipe): não sobrescreve sem --mesclado", () => {
  const D = "docs/requisitos/emprestimo/REG-2101-v.md", p = projeto("corrida", { [D]: doc(), [`${PLAN}/backlog.md`]: backlog(["bib-ft-001", "concluida"]) }), o = { projeto: p };
  const { caminho } = C.abrir(["REG-2101"], { ...o, item: "bib-ft-001" }); troca(p, caminho, "5 livros", "8 livros"); C.aprovar(["REG-2101"], o, HOJE);
  troca(p, D, "leitor inativo", "leitor suspenso");
  assert.match(C.mover(["bib-ft-001"], o).texto, /mudou depois da cópia/); assert.ok(le(p, D).includes("suspenso"));
  C.mover(["bib-ft-001"], { ...o, mesclado: true }); assert.ok(le(p, D).includes("8 livros"));
});

test("o exclui tira de docs; o cancelado não segura", () => {
  const D = "docs/requisitos/emprestimo/REG-2101-v.md";
  const p = projeto("exclui", { [D]: doc(), [`${PLAN}/backlog.md`]: backlog(["bib-ft-001", "concluida"], ["bib-ft-002", "cancelada"]), [`${PLAN}/fatias/bib-ft-001-a.md`]: ficha("bib-ft-001", "- REG-2101 · exclui · versão de referência —") }), o = { projeto: p };
  C.abrir(["REG-2101"], { ...o, item: "bib-ft-001" }); C.abrir(["REG-2101"], { ...o, item: "bib-ft-002" });
  assert.match(C.mover(["bib-ft-001"], o).texto, /excluído/); assert.ok(!tem(p, D)); assert.equal(situacao(p).linhas.length, 0);
});

test("abrir pela cópia do ELM e pelo texto lido agora; sem pasta de destino, pergunta", () => {
  const p = projeto("bundle", { "docs/elm/bib/regras/2101-REG-validar.md": `---\nid: 2101\ntype: Regra de Negócio\ntitle: Validar\nlinks:\n  cita: ['2138: x']\n---\n${CORPO}` }), o = { projeto: p, item: "bib-ft-001" };
  assert.throws(() => C.abrir(["REG-2101"], o), /--funcionalidade/); assert.throws(() => C.abrir(["REG-77"], { ...o, funcionalidade: "x" }), /sa-elm\.baixar/);
  const { caminho } = C.abrir(["REG-2101"], { ...o, funcionalidade: "emprestimo" }), { fm } = partes(le(p, caminho));
  assert.deepEqual([fm.type, fm.versao, fm.itens, fm.elm.includes(marca("Validar", CORPO))], ["Regra de Negócio", "1.0", "[bib-ft-001]", true]);
  fs.writeFileSync(path.join(p, "veio.md"), "texto do ELM"); 
  assert.match(le(p, C.abrir(["REG-55"], { ...o, funcionalidade: "emprestimo", arquivo: "veio.md", titulo: "Multa", visto: "2026-12-01T08:00" }).caminho), /elm: \{id: 55, visto_em: 2026-12-01T08:00/);
});

test("o corpo que sobe: sem cabeçalho, com o link no que tem número e a condição depois dele", () => {
  const p = projeto("corpo", { "docs/requisitos/emprestimo/REG-2101-v.md": doc(), "docs/requisitos/emprestimo/HF-emprestimo-04-renovar.md": doc("", "1. Valida. REG-2101/R2\n2. Registra. REG-2101 Validar empréstimo\n3. Avisa. MSG-emprestimo-01\n", "Renovar"), "docs/requisitos/emprestimo/MSG-emprestimo-01-aviso.md": doc("", "Texto", "Aviso") });
  const r = C.corpo(["HF-emprestimo-04"], { projeto: p });
  assert.equal(r.texto, "1. Valida. [REG-2101 Validar empréstimo](2101) R2\n2. Registra. [REG-2101 Validar empréstimo](2101)\n3. Avisa. MSG-emprestimo-01"); assert.deepEqual(r.sem_numero, ["MSG-emprestimo-01"]);
});

test("provado: todas as condições citadas nos casos aceitos do CT.csv", () => {
  const p = projeto("prova", { "docs/requisitos/emprestimo/REG-2101-v.md": doc(), ".kiro/specs/bib-ft-001-a/CT.csv": "x;Conforme REG-2101/R1 (CT-01)\n" });
  assert.match(estadoEmTexto(situacao(p).linhas[0]), /falta provar \(1 de 2/);
  fs.appendFileSync(path.join(p, ".kiro/specs/bib-ft-001-a/CT.csv"), "y;REG-2101/R2 (CT-02)\n"); assert.equal(situacao(p).linhas[0].estado, "provado");
});

test("o item no formato antigo (elm/): aprova no lugar, vai a docs no fim e o migrar leva o que não começou", () => {
  const E = ".kiro/specs/bib-ft-001-a/elm/2101-REG-validar.md", antigo = `---\ntype: Regra\ntitle: Validar\nstatus: draft\n---\n${CORPO}`;
  const p = projeto("antigo", { [E]: antigo, ".kiro/specs/bib-ft-002-b/elm/2102-REG-prazo.md": antigo, [`${PLAN}/backlog.md`]: backlog(["bib-ft-001", "em-andamento"], ["bib-ft-002", "elegivel"]), [`${PLAN}/fatias/bib-ft-001-a.md`]: ficha("bib-ft-001", "- REG-2101 · altera · versão de referência 2026-01-01T10:00") }), o = { projeto: p };
  assert.equal(situacao(p, { alvo: "bib-ft-001" }).linhas[0].caminho, E);
  const seco = C.migrar([], { ...o, funcionalidade: "emprestimo" }); assert.match(seco.texto, /termina no formato antigo[\s\S]*nada gravado/); assert.deepEqual(seco.caminhos, [`${PLAN}/requisitos/REG-2102-prazo.md`]); assert.ok(!tem(p, seco.caminhos[0]));
  C.migrar([], { ...o, funcionalidade: "emprestimo", gravar: true }); assert.ok(tem(p, seco.caminhos[0]) && !tem(p, ".kiro/specs/bib-ft-002-b/elm/2102-REG-prazo.md"));
  C.aprovar(["REG-2101"], o, HOJE); assert.match(le(p, E), /verified: \{by: human:bia, at: 2026-12-23\}/);
  assert.match(C.mover(["bib-ft-001"], o).texto, /--funcionalidade/);
  C.mover(["bib-ft-001"], { ...o, funcionalidade: "emprestimo" });
  const l = situacao(p, { alvo: "REG-2101" }).linhas.find((x) => x.onde === "docs") ?? situacao(p, { alvo: "emprestimo" }).linhas[0]; assert.ok(l); assert.ok(tem(p, "docs/requisitos/emprestimo/REG-2101-validar.md"));
});

test("delta do OpenSpec: o texto completo e o cenário que cita o requisito", () => {
  const p = projeto("delta", { "docs/requisitos/emprestimo/REG-2101-v.md": doc(), "openspec/changes/bib-ft-001-a/proposal.md": "x", [`${PLAN}/fatias/bib-ft-001-a.md`]: ficha("bib-ft-001", "- REG-2101 · altera · versão de referência —\n- REG-5 · altera · versão de referência —") });
  const r = C.delta(["bib-ft-001"], { projeto: p }); assert.deepEqual([r.caminhos, r.falta], [["openspec/changes/bib-ft-001-a/specs/emprestimo/spec.md"], ["REG-5"]]);
  assert.match(le(p, r.caminhos[0]), /^## MODIFIED Requirements\n\n### Requirement: REG-2101 Validar empréstimo\n[\s\S]*#### Scenario: CT-01 Oitavo livro\n- \*\*WHEN\*\* Dado um leitor/);
});

test("o aviso do cartão lê o planejamento, com ELM e sem ele", () => {
  const f = { [`${PLAN}/requisitos/REG-2101-v.md`]: montar({ title: "Validar", status: "draft", itens: "[bib-ft-001]" }, CORPO), [`${PLAN}/fatias/bib-ft-001-a.md`]: ficha("bib-ft-001", "- REG-2101 · altera · versão de referência —") }, it = [{ id: "bib-ft-001", tipo: "fatia", status: "elegivel", trilha: null }];
  const com = projeto("aviso", f), sem = projeto("aviso-sem", f, { elm: false });
  assert.match(avisosDosArquivos(com, PLAN, it, { comElm: true }).get("bib-ft-001")[0].mensagem, /precisa dela no merge/);
  assert.equal(avisosDosArquivos(sem, PLAN, it).get("bib-ft-001")[0].mensagem, "REG-2101 sem aprovação");
  C.aprovar(["REG-2101"], { projeto: sem }, HOJE); assert.equal(avisosDosArquivos(sem, PLAN, it).size, 0);
});

const X = { hoje: "2026-12-23", exec: (c, a, o = {}) => spawnSync(c, a, { encoding: "utf8", ...o }) };
function comGit(p) {
  const g = (...a) => { const r = X.exec("git", ["-C", p, "-c", "user.name=T", "-c", "user.email=t@exemplo", "-c", "commit.gpgsign=false", ...a]); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  g("init", "-q", "-b", "develop"); g("add", "-A"); g("commit", "-qm", "base"); return g;
}

test("o código liga ao requisito: de, ligar e o vínculo quebrado", () => {
  const D = "docs/requisitos/emprestimo/REG-2101-validar-emprestimo.md";
  const p = projeto("codigo", { [D]: doc(), "src/emprestimo/Validador.java": "class V {}", "src/Outro.java": "class O {}", [`${PLAN}/backlog.md`]: backlog(["bib-ft-031", "em-andamento"]) }), o = { projeto: p };
  assert.equal(situacao(p).linhas[0].sem_codigo, true); assert.match(C.situacao([], o).texto, /sem código ligado/);
  assert.throws(() => C.ligar(["REG-2101", "src/Nada.java"], o), /não existe/); assert.throws(() => C.ligar(["REG-2101", "../fora.java"], o), /dentro do projeto/);
  C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" });
  assert.equal(C.ligar(["REG-2101", path.join(p, "src/emprestimo/Validador.java")], o).caminhos.length, 2, "na cópia e em docs");
  assert.match(le(p, D), /codigo: \[src\/emprestimo\/Validador\.java\]/); assert.ok(situacao(p).linhas[0].aprovado, "a aprovação continua");
  assert.deepEqual(C.de(["src/emprestimo"], o).linhas.map((l) => [l.id, l.itens]), [["REG-2101", ["bib-ft-031"]]]);
  assert.match(C.de(["src/Outro.java"], o).texto, /sem requisito ligado: src\/Outro\.java/);
  fs.renameSync(path.join(p, "src/emprestimo/Validador.java"), path.join(p, "src/emprestimo/Novo.java"));
  assert.match(C.situacao(["REG-2101"], o).texto, /não existe mais: src\/emprestimo\/Validador\.java/);
  C.ligar(["REG-2101", "src/emprestimo/Novo.java"], { ...o, tirar: "src/emprestimo/Validador.java" });
  assert.deepEqual(situacao(p).linhas[0].codigo, ["src/emprestimo/Novo.java"]); assert.equal(situacao(p).linhas[0].avisos.length, 0);
});

test("conferir: o requisito fora da ficha aparece antes do MR; mudança em teste e em documento não conta", () => {
  const D = "docs/requisitos/emprestimo/REG-2101-validar-emprestimo.md", H = "docs/requisitos/emprestimo/HF-emprestimo-01-emprestar.md";
  const p = projeto("conferir", { [D]: doc("codigo: [src/Validador.java]\n"), [H]: doc("codigo: [src/Tela.java]\n", "x\n", "Emprestar"), "src/Validador.java": "class V {\n  int limite = 5;\n  int prazo = 14;\n  int renovacoes = 2;\n}\n", "src/Tela.java": "class T {}\n", "src/Solto.java": "class S {}\n",
    [`${PLAN}/backlog.md`]: backlog(["bib-ft-031", "em-andamento"], ["bib-ft-032", "aceita"]), [`${PLAN}/fatias/bib-ft-031-limite.md`]: ficha("bib-ft-031", "- HF-emprestimo-01 · altera · versão de referência —") }), o = { projeto: p };
  const g = comGit(p); assert.match(C.conferir(["bib-ft-032"], o, X).texto, /não tem branch/);
  g("switch", "-qc", "feature/bib-ft-031-limite");
  g("mv", "src/Validador.java", "src/Limite.java"); fs.writeFileSync(path.join(p, "src/Limite.java"), le(p, "src/Limite.java").replace("5", "8")); g("commit", "-qam", "limite");
  fs.appendFileSync(path.join(p, "src/Solto.java"), "// x\n"); fs.mkdirSync(path.join(p, "src/test")); fs.writeFileSync(path.join(p, "src/test/LimiteTest.java"), "x"); fs.writeFileSync(path.join(p, "LEIA.md"), "x");
  const r = C.conferir(["bib-ft-031"], o, X);
  assert.deepEqual(r.ligados.map((l) => [l.id, l.na_ficha, l.arquivos]), [["REG-2101", false, ["src/Limite.java"]]]);
  assert.deepEqual([r.sem_requisito, r.na_ficha_sem_mudanca], [["src/Solto.java"], ["HF-emprestimo-01"]]);
  assert.deepEqual(r.religar, ["npx sabia requisitos ligar REG-2101 src/Limite.java --tirar src/Validador.java"]); assert.match(r.texto, /2 arquivos de código mudaram \(e 1 de teste\)/);
  // de fora da branch, vale o que ela já tem
  g("stash", "-qu"); g("switch", "-q", "develop"); assert.deepEqual(C.conferir(["bib-ft-031"], o, X).sem_requisito, []);
});

test("o código de outro repositório leva o caminho dele", () => {
  const p = projeto("repos", { "docs/requisitos/emprestimo/REG-2101-validar-emprestimo.md": doc("codigo: [repos/tela/src/Emprestimo.tsx]\n") });
  const c = JSON.parse(cfg(false)); c.repositorios = [{ nome: "api", caminho: ".", remoto: "git@exemplo:bib/api.git", principal: true }, { nome: "tela", caminho: "repos/tela", remoto: "git@exemplo:bib/tela.git" }];
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify(c));
  assert.equal(situacao(p).linhas[0].avisos.length, 0, "repositório que esta máquina não tem não é vínculo quebrado");
  fs.mkdirSync(path.join(p, "repos/tela/src"), { recursive: true }); assert.equal(situacao(p).linhas[0].avisos.length, 1);
});

test("contra o ELM: igual, mais novo aqui, mais novo lá e nos dois, pela cópia baixada", () => {
  const D = "docs/requisitos/emprestimo/REG-2101-validar-emprestimo.md", B = "docs/elm/bib/03-Regras/2101-reg-validar-emprestimo.md", V = "2026-10-12T14:03:20Z", T = "Validar empréstimo";
  // a cópia do DOORS traz o mesmo conteúdo com outra forma: o link com o número e a linha em branco a mais
  const la = (quando, corpo = CORPO) => `---\ntype: Regra\ntitle: ${T}\nsources:\n  - id: doors-next\n    last_modified: "${quando}"\nid: 2101\n---\n\n${corpo.replace("MSG-2138", "[2138 Leitor inativo](../02/2138-msg-x.md)").replace("**Quando se aplica:**", "**Quando se aplica: **")}\n`;
  const elm = `elm: {id: 2101, visto_em: 2026-10-12T14:03, hash: ${marca(T, CORPO)}}\n`;
  const p = projeto("contra", { [D]: doc(elm), [B]: la(V), "docs/elm/bib/sync.md": '---\ngenerated:\n  by: mcp-elm\n  at: "2026-12-20T10:00:00Z"\n---\n', "docs/requisitos/emprestimo/MSG-emprestimo-01-novo.md": doc("", "x\n", "Novo") }), o = { projeto: p }, g = comGit(p);
  const contra = () => situacao(p).linhas.find((l) => l.id === "REG-2101").contra_o_elm, escreve = (f, t) => fs.writeFileSync(path.join(p, f), t);
  assert.equal(contra(), "igual"); assert.match(C.situacao([], o, HOJE).texto, /cópia do ELM de 3 dias atrás[\s\S]*falta subir ao ELM[\s\S]*igual ao ELM/);
  assert.equal(situacao(p).linhas.find((l) => l.id === "MSG-emprestimo-01").contra_o_elm, "falta-subir");
  escreve(B, la("2026-11-01T09:00:00Z", CORPO.replace("5 livros", "6 livros"))); assert.equal(contra(), "elm");
  const doc2 = doc(elm, CORPO.replace("leitor inativo", "leitor suspenso")); escreve(D, doc2); assert.equal(contra(), "dois");
  const dif = C.diferenca(["REG-2101"], o, X); assert.ok(dif.com_base); assert.match(dif.texto, /mudou no projeto:[\s\S]*\+\| R1 \| leitor suspenso[\s\S]*mudou no ELM:[\s\S]*\+\| R2 \| já tem 6 livros/);
  // o juntado fica mais novo aqui; publicado, igual
  escreve("junto.md", CORPO.replace("leitor inativo", "leitor suspenso").replace("5 livros", "6 livros"));
  assert.match(C.trazer(["REG-2101"], { ...o, juntado: "junto.md" }, HOJE).texto, /falta subir/); assert.equal(contra(), "projeto");
  C.publicado(["REG-2101"], { ...o, visto: "2026-11-02T08:00:00Z" }); escreve(B, la("2026-11-02T08:00:41Z", CORPO)); assert.equal(contra(), "igual", "o minuto é o mesmo");
  // só o ELM mudou: traz, com a versão e a aprovação de quem disse sim
  escreve(B, la("2026-11-09T08:00:00Z", CORPO.replace("5 livros", "8 livros"))); assert.equal(contra(), "elm"); C.trazer(["REG-2101"], o, HOJE);
  assert.equal(contra(), "igual"); assert.match(le(p, D), /versao: 3\.0[\s\S]*by: bia[\s\S]*visto_em: 2026-11-09T08:00:00Z[\s\S]*8 livros/); assert.match(le(p, D), /2138 Leitor inativo/);
  g("status"); assert.throws(() => C.trazer(["MSG-emprestimo-01"], o, HOJE), /não está na cópia do ELM/);
});

test("trazer é de quem tem especificador ou produto, e avisa quando há cópia em trabalho", () => {
  const D = "docs/requisitos/emprestimo/REG-2101-validar-emprestimo.md", arqs = { [D]: doc("elm: {id: 2101}\n"), "elm.md": "---\ntitulo: Validar\nmodificado: 2026-11-09T08:00:00Z\n---\nnovo texto\n", [`${PLAN}/backlog.md`]: backlog(["bib-ft-031", "aceita"]) };
  assert.throws(() => C.trazer(["REG-2101"], { projeto: projeto("tr1", arqs, { papel: { desenvolvedor: true } }), arquivo: "elm.md" }, HOJE), /especificador ou produto/);
  const p = projeto("tr2", arqs), o = { projeto: p }; C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" });
  assert.match(C.trazer(["REG-2101"], { ...o, arquivo: "elm.md" }, HOJE).texto, /bib-ft-031 tem uma cópia em trabalho/); assert.match(le(p, D), /title: Validar\n[\s\S]*visto_em: 2026-11-09T08:00:00Z/);
});

test("documentar o que já existe: sem item, do rascunho aprovado direto a docs, com o código ligado", () => {
  const p = projeto("documentar", { "src/Multa.java": "class M {}" }, { elm: false }), o = { projeto: p };
  const a = C.novo(["REG", "Multa por atraso"], { ...o, funcionalidade: "multa" }), b = C.novo(["MSG", "Livro em atraso"], { ...o, funcionalidade: "multa" });
  for (const x of [a, b]) fs.appendFileSync(path.join(p, x.caminho), "| R1 | atraso | cobra |\n"); C.ligar([a.id, "src/Multa.java"], o);
  assert.throws(() => C.mover([a.id, "REG-9"], o), /REG-9 não está no planejamento/); assert.match(C.mover([a.id], o).texto, /sem aprovação/);
  C.aprovar([a.id, b.id], o, HOJE); assert.equal(C.mover([a.id, b.id], o).foram.length, 2);
  assert.match(le(p, "docs/requisitos/multa/REG-multa-01-multa-por-atraso.md"), /codigo: \[src\/Multa\.java\]/); assert.equal(situacao(p).linhas.length, 2);
  // o que está num item aberto não vai antes dele
  const c = C.novo(["REG", "Outra"], { ...o, funcionalidade: "multa", item: "bib-ft-001" }); fs.appendFileSync(path.join(p, c.caminho), "x\n"); C.aprovar([c.id], o, HOJE); assert.match(C.mover([c.id], o).texto, /bib-ft-001 também muda/);
});

test("os documentos antigos: achados pelo nome e pelo título, e trazidos com a origem", () => {
  const p = projeto("antigos", { "docs/manual/RN-007 Multa.md": "# RN-007 Multa\n\nCobra por dia.\n", "docs/manual/cadastro.md": "# Caso de uso: cadastrar leitor\n", "docs/arquitetura.md": "# Arquitetura\n\nas regras de negócio ficam no domínio\n", "docs/requisitos/solto.md": "x\n", "docs/requisitos/multa/README.md": "x\n", "docs/elm/bib/1/2101-REG-x.md": "# Regra de negócio\n", "docs/requisitos/multa/REG-7-certo.md": doc() }), o = { projeto: p };
  assert.deepEqual(C.antigos([], o).documentos, [{ caminho: "docs/manual/RN-007 Multa.md", tipo: "REG" }, { caminho: "docs/manual/cadastro.md", tipo: "UC" }, { caminho: "docs/requisitos/solto.md", tipo: null }]);
  assert.match(C.situacao([], o).texto, /fora do padrão: 3 documentos parecem requisitos, em docs\/manual, docs\/requisitos/);
  const n = C.novo(["REG", "Multa"], { ...o, funcionalidade: "multa", arquivo: "docs/manual/RN-007 Multa.md" });
  assert.match(le(p, n.caminho), /sources: \[\{id: docs\/manual\/RN-007 Multa\.md\}\]\n---\nCobra por dia\.\n$/);
});
