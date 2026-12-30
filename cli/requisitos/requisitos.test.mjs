// O caminho de um requisito: do épico ao oficial, do oficial à fatia e de volta com o MR, com um projeto inventado de biblioteca.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { COMANDOS_REQUISITOS as R, acertarMarcas, estadoEmTexto, idDoArquivo, marca, montar, partes, proximoId, requisitosDaAcao, situacao } from "./requisitos.mjs";
import { avisosDosArquivos } from "./especificacao.mjs";

let raiz;
before(() => { raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-requisitos-")); });
after(() => fs.rmSync(raiz, { recursive: true, force: true }));

const PLAN = ".sabia/planejamento", OF = `${PLAN}/requisitos`, X = { hoje: "2026-12-23", exec: (c, a, o = {}) => spawnSync(c, a, { encoding: "utf8", ...o }) };
const C = Object.fromEntries(Object.entries(R).map(([k, f]) => [k, (p, o, x = X) => f(p, o, x)]));
const CORPO = "**Quando se aplica:** ao confirmar o empréstimo.\n\nO leitor devolve o livro em 14 dias.\n\nLeitor inativo não leva livro. MSG-2138\n", MUDADO = CORPO.replace("14 dias", "21 dias");
const cfg = (elm) => JSON.stringify({ equipes: [{ sigla: "bib", nome: "Biblioteca", planejamento: PLAN, branch_base: "develop" }], alvos: ["kiro"], ...(elm ? { elm: { pa: "bib", bundle: "docs/elm/bib/", ...(typeof elm === "object" ? elm : {}) } } : {}) });
const backlog = (...ls) => `| id | tipo | título | status | responsável | concluida_em |\n|---|---|---|---|---|---|\n${ls.map(([id, st, em]) => `| ${id} | ${/-ep-/.test(id) ? "épico" : "fatia"} | Item | ${st} | bia | ${em ?? "—"} |`).join("\n")}\n`;
const ficha = (id, ...afetados) => JSON.stringify({ id, titulo: "Item", tipo: "fatia", pedido: "x", cenarios: `${id}-x.feature`,
  artefatos_afetados: afetados.map((a) => { const [requisito, acao, versao] = a.split(" "); return { requisito, acao, versao }; }) });
const FEATURE = "# language: pt\n@bib-ft-001\nFuncionalidade: Item\n\n  @CT-001 @REG-2101\n  Cenário: Oitavo livro\n    Dado um leitor com 7 livros\n    Quando pede mais um\n    Então o empréstimo é aceito\n";
const doc = (extra = "", corpo = CORPO, titulo = "Validar empréstimo") => `---\ntype: Regra\ntitle: ${titulo}\nfuncionalidade: emprestimo\nversao: 1.0\nsituacao: implementado\nstatus: stable\nverified: {by: ana, at: 2026-01-02, hash: ${marca(titulo, corpo)}}\n${extra}---\n${corpo}`;
const FICHA_EP = `${PLAN}/epicos/bib-ep-02-prazos/bib-ep-02-prazos.json`, PRD = (ok) => JSON.stringify({ id: "bib-ep-02", titulo: "Prazos", ...(ok ? { prd: { aprovado_por: "bia", aprovado_em: "2026-12-20" } } : {}) });
const D = `${OF}/emprestimo/REG-2101-validar-emprestimo.md`, naFatia = (id, f = "REG-2101-validar-emprestimo.md") => `${PLAN}/fatias/${id}-x/requisitos/${f}`, noEpico = (f) => `${PLAN}/epicos/bib-ep-02-prazos/requisitos/${f}`;
function projeto(nome, arquivos, { elm = true, papel = { especificador: true } } = {}) {
  const p = path.join(raiz, nome);
  const todos = { ".sabia/config/agentes.json": cfg(elm), [`${PLAN}/equipe.json`]: JSON.stringify({ membros: [{ usuario: "bia", nome: "Bia", ...papel }] }), ".sabia/local/perfil.json": JSON.stringify({ usuario: "bia", equipes: ["bib"], ativa: "bib", autonomia: "IA supervisionada" }), ...arquivos };
  for (const [f, t] of Object.entries(todos)) escreve(p, f, t);
  if (todos[`${PLAN}/backlog.md`]) comPastas(p);
  return p;
}
const escreve = (p, f, t) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); };
const le = (p, f) => fs.readFileSync(path.join(p, f), "utf8"), tem = (p, f) => fs.existsSync(path.join(p, f));
const troca = (p, f, a, b) => { const t = le(p, f); assert.ok(t.includes(a), a); fs.writeFileSync(path.join(p, f), t.replace(a, b)); };
/** A pasta de cada fatia do backlog, que nasce no cadastro. */
const comPastas = (p) => { for (const [, id] of le(p, `${PLAN}/backlog.md`).matchAll(/^\| (\S+-ft-\d+) \|/gm)) fs.mkdirSync(path.join(p, PLAN, "fatias", `${id}-x`), { recursive: true }); };
const status = (p, ...ls) => { escreve(p, `${PLAN}/backlog.md`, backlog(...ls)); comPastas(p); }, estados = (p) => Object.fromEntries(situacao(p).linhas.map((l) => [l.id, l.estado]));
function comGit(p) {
  const g = (...a) => { const r = X.exec("git", ["-C", p, "-c", "user.name=T", "-c", "user.email=t@exemplo", "-c", "commit.gpgsign=false", ...a]); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  g("init", "-q", "-b", "develop"); g("add", "-A"); g("commit", "-qm", "base"); return g;
}

test("o id no nome do arquivo: do ELM e da funcionalidade", () => {
  assert.deepEqual(["REG-2101-limite-5-livros.md", "HF-conta-corrente-04-renovar-2-vezes.md", "2101-REG-limite.md", "notas.md"].map((f) => idDoArquivo(f)?.id ?? null), ["REG-2101", "HF-conta-corrente-04", null, null]);
});

test("a marca é do conteúdo: link e espaço não mudam; o texto e o título, sim", () => {
  assert.equal(marca("T", "passo. [REG-2101 Validar](2101-REG-validar.md)  \n\n\nfim\n"), marca("T", "passo. REG-2101 Validar\n\nfim"));
  assert.notEqual(marca("T", "8 livros"), marca("T", "5 livros")); assert.notEqual(marca("A", "x"), marca("B", "x"));
});

test("pelo épico: em análise → PRD aprovado, no oficial → a fatia copia e reserva → MR, implementado", () => {
  const p = projeto("epico", { [FICHA_EP]: PRD(false), [`${PLAN}/fatias/bib-ft-031-x/bib-ft-031-x.json`]: ficha("bib-ft-031", "REG-emprestimo-01 inclui") }, { elm: false }), o = { projeto: p };
  status(p, ["bib-ep-02", "em-especificacao"], ["bib-ft-031", "elegivel"]);
  const { id, caminho } = C.novo(["REG", "Prazo de devolução"], { ...o, funcionalidade: "emprestimo", item: "bib-ep-02" }), nome = "REG-emprestimo-01-prazo-de-devolucao.md", O = `${OF}/emprestimo/${nome}`;
  assert.equal(caminho, noEpico(nome)); fs.appendFileSync(path.join(p, caminho), CORPO); assert.equal(estados(p)[id], "em-analise");
  assert.throws(() => C.levar(["bib-ep-02"], o), /PRD do bib-ep-02 ainda não foi aprovado/);
  escreve(p, FICHA_EP, PRD(true)); assert.match(C.levar(["bib-ep-02"], o).texto, /ficaram:[\s\S]*sem aprovação/);
  C.aprovar(["bib-ep-02"], o); const l = C.levar(["bib-ep-02"], o);
  assert.deepEqual(l.caminhos.sort(), [O, caminho].sort()); assert.ok(!tem(p, `${PLAN}/epicos/bib-ep-02-prazos/requisitos`)); assert.match(le(p, O), /situacao: aprovado\n[\s\S]*epico: bib-ep-02/); assert.equal(estadoEmTexto(situacao(p).linhas[0]), "aprovado, falta implementar");
  assert.match(C.reservar(["bib-ft-031"], o).texto, /pode começar[\s\S]*copiado do oficial/); status(p, ["bib-ep-02", "fatiado"], ["bib-ft-031", "em-andamento"]);
  assert.ok(tem(p, naFatia("bib-ft-031", nome))); assert.match(le(p, O), /em_alteracao: bib-ft-031/); assert.equal(estadoEmTexto(situacao(p).linhas[0]), "em desenvolvimento na bib-ft-031");
  assert.throws(() => C.levar(["bib-ft-031"], o), /com o MR mesclado/);
  status(p, ["bib-ep-02", "concluido"], ["bib-ft-031", "concluida", "2026-12-22"]); C.levar(["bib-ft-031"], o);
  const t = le(p, O); assert.match(t, /versao: 1\.0\nsituacao: implementado/); assert.match(t, /alterado_por: \[bib-ft-031 1\.0 2026-12-22\]/); assert.ok(!/em_alteracao|epico:|base:|desde:/.test(t)); assert.ok(!tem(p, `${PLAN}/fatias/bib-ft-031`));
  assert.deepEqual(situacao(p, { alvo: "bib-ft-031" }).linhas.map((x) => [x.id, x.estado]), [[id, "implementado"]]);
});

test("a cópia editada antes de a fatia começar: a situação avisa que falta aprovar, mesmo com o oficial aprovado", () => {
  const p = projeto("copia-antes", { [D]: doc().replace("situacao: implementado", "situacao: aprovado"), [`${PLAN}/fatias/bib-ft-031-x/bib-ft-031-x.json`]: ficha("bib-ft-031", "REG-2101 altera") }, { elm: false }), o = { projeto: p };
  status(p, ["bib-ft-031", "aceita"]); C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" }); troca(p, naFatia("bib-ft-031"), "14 dias", "21 dias");
  const l = situacao(p, { alvo: "bib-ft-031" }).linhas[0]; assert.deepEqual(l.avisos, ["o texto da bib-ft-031 mudou depois de aprovado"]);
  const t = C.situacao(["bib-ft-031"], o).texto; assert.equal(t.split(naFatia("bib-ft-031")).length, 2, "o caminho sai uma vez");
  const W = naFatia("bib-ft-031"); escreve(p, W, le(p, W).replace(/(verified: \{by: [^}]*?), hash: \w+/, "$1")); assert.doesNotMatch(le(p, W), /verified:.*hash/); assert.deepEqual(situacao(p, { alvo: "bib-ft-031" }).linhas[0].avisos, ["o texto da bib-ft-031 mudou depois de aprovado"], "sem a marca na aprovação, vale a da base");
  C.aprovar(["REG-2101"], { ...o, item: "bib-ft-031" }); assert.deepEqual(situacao(p, { alvo: "bib-ft-031" }).linhas[0].avisos, []);
});

test("a fatia muda o texto só na cópia: o oficial fica igual até o MR, e a versão sobe uma vez", () => {
  const p = projeto("fatia", { [D]: doc("alterado_por: [bib-ft-004 1.0 2026-10-02]\n"), [`${PLAN}/fatias/bib-ft-031-x/bib-ft-031-x.json`]: ficha("bib-ft-031", "REG-2101 altera") }, { elm: false }), o = { projeto: p }, W = naFatia("bib-ft-031");
  status(p, ["bib-ft-031", "em-andamento"]); assert.equal(C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" }).caminho, W);
  troca(p, W, "14 dias", "21 dias"); assert.ok(le(p, D).includes("14 dias"));
  assert.deepEqual(situacao(p).linhas[0].avisos, ["o texto da bib-ft-031 mudou depois de aprovado"]);
  C.aprovar(["REG-2101"], o); C.aprovar(["REG-2101"], o); assert.match(le(p, W), /versao: 2\.0/);
  status(p, ["bib-ft-031", "concluida", "2026-12-22"]); C.levar(["bib-ft-031"], o);
  assert.match(le(p, D), /versao: 2\.0[\s\S]*alterado_por: \[bib-ft-004 1\.0 2026-10-02, bib-ft-031 2\.0 2026-12-22\][\s\S]*21 dias/);
  assert.match(C.situacao(["REG-2101"], o).texto, /alterado por: bib-ft-004 02\/10 → bib-ft-031 22\/12/);
});

test("a trava: a segunda fatia não começa, e se solta quando a primeira termina, é cancelada ou volta ao backlog", () => {
  const f = Object.fromEntries(["031", "040"].map((n) => [`${PLAN}/fatias/bib-ft-${n}-x/bib-ft-${n}-x.json`, ficha(`bib-ft-${n}`, "REG-2101 altera")]));
  const p = projeto("trava", { [D]: doc(), ...f, [`${PLAN}/fatias/bib-ft-050-x/bib-ft-050-x.json`]: ficha("bib-ft-050") }, { elm: false }), o = { projeto: p };
  status(p, ["bib-ft-031", "elegivel"], ["bib-ft-040", "elegivel"], ["bib-ft-050", "elegivel"]); C.reservar(["bib-ft-031"], o); status(p, ["bib-ft-031", "em-andamento"], ["bib-ft-040", "elegivel"], ["bib-ft-050", "elegivel"]);
  troca(p, naFatia("bib-ft-031"), "14 dias", "21 dias");
  assert.throws(() => C.reservar(["bib-ft-040"], o), (e) => /✗ A bib-ft-040 ainda não pode começar/.test(e.message) && /está com a bib-ft-031/.test(e.message) && /bia · em andamento desde 23\/12 · muda 14 dias → 21 dias/.test(e.message) && /Libera quando o MR da bib-ft-031 for mesclado/.test(e.message));
  assert.ok(!tem(p, naFatia("bib-ft-040")), "nada foi gravado"); assert.match(C.reservar(["bib-ft-050"], o).texto, /não muda requisito/);
  const l = situacao(p).linhas[0]; assert.deepEqual([l.com, l.espera], [["bib-ft-031"], ["bib-ft-040"]]);
  assert.match(C.abrir(["REG-2101"], { ...o, item: "bib-ft-040" }).texto, /só começa depois do MR/);  // a que ainda não começou pode escrever a cópia
  // no meio do código, a que precisa de mais um também espera
  status(p, ["bib-ft-031", "em-andamento"], ["bib-ft-050", "em-andamento"]); assert.throws(() => C.abrir(["REG-2101"], { ...o, item: "bib-ft-050" }), /não pode mudar este requisito agora/);
  for (const st of ["elegivel", "cancelada"]) { status(p, ["bib-ft-031", st], ["bib-ft-040", "elegivel"]); assert.equal(acertarMarcas(p).length, st === "elegivel" ? 1 : 0); assert.ok(!/em_alteracao/.test(le(p, D))); assert.match(C.reservar(["bib-ft-040"], o).texto, /pode começar/); troca(p, D, "em_alteracao: bib-ft-040\n", st === "elegivel" ? "em_alteracao: bib-ft-031\n" : ""); if (st === "elegivel") acertarMarcas(p); }
});

test("impedida no meio continua com o requisito; impedida antes de começar, não", () => {
  const p = projeto("impedida", { [D]: doc(), [`${PLAN}/fatias/bib-ft-031-x/bib-ft-031-x.json`]: ficha("bib-ft-031", "REG-2101 altera") }, { elm: false });
  for (const [de, com] of [["em-andamento", ["bib-ft-031"]], ["elegivel", []]]) { escreve(p, `${PLAN}/backlog.md`, `| id | tipo | título | status | motivo |\n|---|---|---|---|---|\n| bib-ft-031 | fatia | I | impedida | falta acesso · de ${de} |\n`); assert.deepEqual(situacao(p).linhas[0].com, com); }
});

test("duas equipes: a pasta oficial é uma só, e a trava vê a fatia da outra", () => {
  const eq = (s) => ({ sigla: s, nome: s, planejamento: `${PLAN}/${s}`, branch_base: "develop" }), linha = (id, st) => `| id | tipo | título | status |\n|---|---|---|---|\n| ${id} | fatia | I | ${st} |\n`;
  const p = projeto("equipes", { ".sabia/config/agentes.json": JSON.stringify({ equipes: [eq("bib"), eq("cat")], alvos: ["kiro"] }), [D]: doc(), [`${PLAN}/bib/backlog.md`]: linha("bib-ft-001", "em-andamento"), [`${PLAN}/cat/backlog.md`]: linha("cat-ft-001", "elegivel"),
    [`${PLAN}/bib/fatias/bib-ft-001-x/bib-ft-001-x.json`]: ficha("bib-ft-001", "REG-2101 altera"), [`${PLAN}/cat/fatias/cat-ft-001-x/cat-ft-001-x.json`]: ficha("cat-ft-001", "REG-2101 altera") });
  assert.throws(() => C.reservar(["cat-ft-001"], { projeto: p }), /está com a bib-ft-001/);
});

test("PRD aprovado que muda um requisito reservado: os outros vão, esse espera o MR e vai junto, ou pede para juntar", () => {
  const p = projeto("espera", { [D]: doc(), [FICHA_EP]: PRD(true), [`${PLAN}/fatias/bib-ft-031-x/bib-ft-031-x.json`]: ficha("bib-ft-031", "REG-2101 altera") }, { elm: false }), o = { projeto: p };
  status(p, ["bib-ep-02", "em-especificacao"], ["bib-ft-031", "em-andamento"]); C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" });
  assert.match(C.abrir(["REG-2101"], { ...o, item: "bib-ep-02" }).texto, /vai ao oficial depois do MR/); troca(p, noEpico("REG-2101-validar-emprestimo.md"), "14 dias", "30 dias");
  const n = C.novo(["MSG", "Prazo novo"], { ...o, funcionalidade: "emprestimo", item: "bib-ep-02" }); fs.appendFileSync(path.join(p, n.caminho), "O prazo mudou.\n"); C.aprovar(["bib-ep-02"], o);
  const l = C.levar(["bib-ep-02"], o); assert.equal(l.foram.length, 1); assert.match(l.ficaram[0], /REG-2101: está com a bib-ft-031/);
  // a fatia não mudou o texto: o do épico segue sozinho
  status(p, ["bib-ep-02", "fatiado"], ["bib-ft-031", "concluida", "2026-12-22"]); assert.match(C.levar(["bib-ft-031"], o).texto, /do bib-ep-02, que esperava:/); assert.match(le(p, D), /versao: 2\.0\nsituacao: aprovado[\s\S]*bib-ft-031 1\.0[\s\S]*30 dias/);
});

test("a cópia reescrita sem a linha base: o aprovar a recoloca, e o levar não trava depois do merge", () => {
  const p = projeto("sem-base", { [D]: doc() }, { elm: false }), o = { projeto: p }, W = naFatia("bib-ft-001"); status(p, ["bib-ft-001", "aceita"]);
  C.abrir(["REG-2101"], { ...o, item: "bib-ft-001" }); troca(p, W, "14 dias", "21 dias"); escreve(p, W, le(p, W).replace(/^base:.*\n/m, ""));
  assert.match(C.aprovar(["REG-2101"], o).texto, /versão 2\.0 \(a cópia estava sem a base/); status(p, ["bib-ft-001", "concluida"]);
  assert.deepEqual(C.levar(["bib-ft-001"], o).ficaram, []); assert.match(le(p, D), /versao: 2\.0[\s\S]*21 dias/);
});

test("o oficial mudou depois da cópia: não sobrescreve; aprovar com --mesclado resolve", () => {
  const p = projeto("corrida", { [D]: doc() }, { elm: false }), o = { projeto: p }, W = naFatia("bib-ft-001"); status(p, ["bib-ft-001", "aceita"]);
  C.abrir(["REG-2101"], { ...o, item: "bib-ft-001" }); troca(p, W, "14 dias", "21 dias"); C.aprovar(["REG-2101"], { ...o, soTexto: true }); assert.match(le(p, W), /versao: 1\.1/); escreve(p, D, doc("", CORPO.replace("inativo", "suspenso")).replace("versao: 1.0", "versao: 2.0"));
  assert.match(C.reservar(["bib-ft-001"], o).texto, /o oficial mudou depois desta cópia/); status(p, ["bib-ft-001", "concluida"]);
  assert.match(C.levar(["bib-ft-001"], o).ficaram[0], /mudou depois da cópia/); assert.ok(le(p, D).includes("suspenso"));
  C.aprovar(["REG-2101"], { ...o, mesclado: true }); C.levar(["bib-ft-001"], o); assert.match(le(p, D), /versao: 3\.0[\s\S]*21 dias/);
});

test("cancelar: a cópia sai, e desfazer tira o novo e devolve o alterado ao texto que o sistema cumpre", () => {
  const p = projeto("desfazer", { [D]: doc(), [FICHA_EP]: PRD(true) }, { elm: false }), o = { projeto: p }, g = comGit(p); status(p, ["bib-ep-02", "fatiado"], ["bib-ft-031", "em-andamento"]);
  C.abrir(["REG-2101"], { ...o, item: "bib-ep-02" }); troca(p, noEpico("REG-2101-validar-emprestimo.md"), "14 dias", "21 dias");
  const n = C.novo(["REG", "Outra"], { ...o, funcionalidade: "emprestimo", item: "bib-ep-02" }); fs.appendFileSync(path.join(p, n.caminho), "x\n"); C.aprovar(["bib-ep-02"], o); C.levar(["bib-ep-02"], o); g("add", "-A"); g("commit", "-qm", "prd");
  assert.match(C.vigente(["REG-2101"], o).texto, /versão 1\.0[\s\S]*14 dias/); assert.match(C.vigente([n.id], o).texto, /ainda não foi implementado/);
  C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" }); assert.throws(() => C.desfazer(["bib-ep-02"], o), /Está em desenvolvimento/);
  const s = C.soltar(["bib-ft-031"], o); assert.ok(!tem(p, `${PLAN}/fatias/bib-ft-031`)); assert.deepEqual(s.sobra, ["REG-2101"]); assert.match(s.texto, /requisitos desfazer REG-2101/);
  assert.match(C.desfazer(["bib-ep-02"], o).texto, /REG-2101: voltou à versão 1\.0/); assert.match(le(p, D), /situacao: implementado[\s\S]*14 dias/); assert.deepEqual(Object.keys(estados(p)), ["REG-2101"]);
  assert.throws(() => C.desfazer(["REG-2101"], o), /só se desfaz o aprovado/);
});

test("prontos num documento: direto no oficial, a aprovar; documentar o sistema: --implementado", () => {
  const p = projeto("prontos", { "src/Multa.java": "class M {}", [`${PLAN}/backlog.md`]: backlog(["bib-ft-001", "aceita"], ["bib-ft-002", "elegivel"], ["bib-ft-003", "concluida"]), [`${PLAN}/fatias/bib-ft-002-x/bib-ft-002-x.json`]: JSON.stringify({ ...JSON.parse(ficha("bib-ft-002")), aprovado_por: "bia", aprovado_em: "2026-10-02" }) }, { elm: false }), o = { projeto: p, funcionalidade: "multa" };
  const a = C.novo(["REG", "Multa por atraso"], o), b = C.novo(["hf", "Pagar: no balcão"], o); assert.equal(partes(le(p, b.caminho)).fm.title, '"Pagar: no balcão"');
  assert.throws(() => C.aprovar([a.id], o), /ainda não tem texto/); for (const x of [a, b]) fs.appendFileSync(path.join(p, x.caminho), "texto\n");
  C.ligar([a.id, "src/Multa.java"], o); C.aprovar([a.id], { ...o, implementado: true }); C.aprovar([b.id], o); assert.deepEqual(estados(p), { [a.id]: "implementado", [b.id]: "aprovado" });
  assert.deepEqual(situacao(p).fatias_sem.map((f) => f.id), ["bib-ft-001"], "a aprovada sem requisito já respondeu");
  const q = projeto("sem-papel", { [a.caminho]: le(p, a.caminho).replace("status: stable", "status: draft") }, { papel: { desenvolvedor: true } }); assert.throws(() => C.aprovar([a.id], { projeto: q }), /especificador ou produto/);
});

test("exclui: sai do oficial com o MR", () => {
  const p = projeto("exclui", { [D]: doc(), [`${PLAN}/fatias/bib-ft-001-x/bib-ft-001-x.json`]: ficha("bib-ft-001", "REG-2101 exclui") }), o = { projeto: p };
  status(p, ["bib-ft-001", "elegivel"]); assert.match(C.reservar(["bib-ft-001"], o).texto, /sai do oficial com o MR/); status(p, ["bib-ft-001", "concluida"]);
  assert.match(C.levar(["bib-ft-001"], o).texto, /excluído; no ELM, a exclusão é à mão/); assert.ok(!tem(p, D)); assert.equal(situacao(p).linhas.length, 0);
});

test("com ELM: traz da pasta da PA, volta ao ELM e sai do projeto; o codigo.json guarda o código e as fatias", () => {
  const B = "copia/do/elm/regras/2101-REG-validar.md", p = projeto("elm", { [B]: `---\nid: 2101\ntype: Regra de Negócio\ntitle: Validar\n---\n${CORPO}`, "docs/elm/bib/2101-REG-velha.md": "---\ntitle: Velha\n---\nvelha\n", "src/V.java": "x" }, { elm: { bundle: "copia/do/elm/" } }), o = { projeto: p, item: "bib-ft-001" };
  status(p, ["bib-ft-001", "em-andamento"]); assert.throws(() => C.abrir(["REG-2101"], o), /--funcionalidade/); assert.throws(() => C.abrir(["REG-77"], { ...o, funcionalidade: "x" }), /sa-elm\.baixar/);
  const { caminho } = C.abrir(["REG-2101"], { ...o, funcionalidade: "emprestimo" }); assert.equal(caminho, naFatia("bib-ft-001", "REG-2101-validar.md")); assert.equal(partes(le(p, caminho)).fm.type, "Regra de Negócio");
  // a trava vale também para o que só existe no ELM
  status(p, ["bib-ft-001", "em-andamento"], ["bib-ft-002", "em-andamento"]); assert.throws(() => C.abrir(["REG-2101"], { ...o, item: "bib-ft-002", funcionalidade: "emprestimo" }), /está com a bib-ft-001/);
  troca(p, caminho, "14 dias", "21 dias"); C.aprovar(["REG-2101"], { projeto: p }); C.ligar(["REG-2101", "src/V.java"], o); status(p, ["bib-ft-001", "concluida", "2026-12-22"]); C.levar(["bib-ft-001"], { projeto: p });
  const O = `${OF}/emprestimo/REG-2101-validar.md`; assert.equal(estadoEmTexto(situacao(p).linhas[0]), "implementado, falta subir ao ELM");
  assert.match(C.publicado(["REG-2101"], { projeto: p, visto: "2026-12-23T09:00" }).texto, /saiu do projeto/); assert.ok(!tem(p, O));
  assert.deepEqual(JSON.parse(le(p, `${OF}/codigo.json`)), { "REG-2101": { elm: "2101", titulo: "Validar", funcionalidade: "emprestimo", versao: "2.0", codigo: ["src/V.java"], alterado_por: [{ item: "bib-ft-001", versao: "2.0", em: "2026-12-22" }] } });
  assert.deepEqual([situacao(p).linhas.length, situacao(p).no_elm], [0, 1]); assert.match(C.situacao(["REG-2101"], { projeto: p }).texto, /no ELM[\s\S]*alterado por: bib-ft-001 22\/12/); assert.deepEqual(C.de(["src/V.java"], { projeto: p }).linhas.map((l) => l.id), ["REG-2101"]);
  // outra fatia muda de novo: a versão, o código e o histórico vêm do codigo.json
  status(p, ["bib-ft-002", "em-andamento"]); const c2 = C.abrir(["REG-2101"], { projeto: p, item: "bib-ft-002" }).caminho; assert.match(le(p, c2), /versao: 2\.0[\s\S]*codigo: \[src\/V\.java\][\s\S]*alterado_por: \[bib-ft-001 2\.0 2026-12-22\]/);
});

test("o número do ELM entra só no campo elm, e o id daqui não muda", () => {
  const p = projeto("numero", { [`${OF}/emprestimo/HF-emprestimo-03-devolver.md`]: doc() }), o = { projeto: p }; status(p, ["bib-ft-040", "em-andamento"]);
  const { id, caminho } = C.novo(["HF", "Renovar"], { ...o, funcionalidade: "Empréstimo", item: "bib-ft-040" }); assert.equal(id, "HF-emprestimo-04"); fs.appendFileSync(path.join(p, caminho), "1. O sistema valida.\n");
  C.aprovar([id], o); status(p, ["bib-ft-040", "concluida"]); C.levar(["bib-ft-040"], o); C.publicado([id], { ...o, elm: "9001" });
  assert.equal(situacao(p, { alvo: "HF-9001" }).linhas[0].id, "HF-emprestimo-04"); assert.equal(C.novo(["HF", "Outra"], { ...o, funcionalidade: "emprestimo" }).id, "HF-emprestimo-05");
});

test("requisitos fora do ELM (só os itens de trabalho nele): nada de subir, e o implementado fica", () => {
  const p = projeto("so-itens", { [D]: doc() }, { elm: { requisitos: false } }), s = situacao(p); assert.deepEqual([s.com_elm, s.linhas[0].falta_subir, s.linhas[0].estado], [false, false, "implementado"]);
});

test("o corpo que sobe: sem cabeçalho, com o link no que tem número", () => {
  const p = projeto("corpo", { [D]: doc(), [`${OF}/emprestimo/HF-emprestimo-04-renovar.md`]: doc("", "1. Valida. REG-2101\n2. Registra. REG-2101 Validar empréstimo\n3. Avisa. MSG-emprestimo-01\n", "Renovar"), [`${OF}/emprestimo/MSG-emprestimo-01-aviso.md`]: doc("", "Texto", "Aviso") });
  const r = C.corpo(["HF-emprestimo-04"], { projeto: p });
  assert.equal(r.texto, "1. Valida. [REG-2101 Validar empréstimo](2101)\n2. Registra. [REG-2101 Validar empréstimo](2101)\n3. Avisa. MSG-emprestimo-01"); assert.deepEqual(r.sem_numero, ["MSG-emprestimo-01"]);
});

test("delta do OpenSpec: título dentro do requisito não corta o texto", () => {
  const p = projeto("delta-titulo", { [`${PLAN}/fatias/bib-ft-001-x/bib-ft-001-x.feature`]: FEATURE, [D]: doc().replace(/\n---\n/, "\n---\n# Limite de livros\n\n## Detalhe\n\n"), "openspec/changes/bib-ft-001-a/proposal.md": "x", [`${PLAN}/fatias/bib-ft-001-x/bib-ft-001-x.json`]: ficha("bib-ft-001", "REG-2101 altera") });
  C.delta(["bib-ft-001"], { projeto: p });
  const t = fs.readFileSync(path.join(p, "openspec/changes/bib-ft-001-a/specs/emprestimo/spec.md"), "utf8");
  assert.doesNotMatch(t, /^# /m); assert.match(t, /^\*\*Detalhe\*\*$/m);
  assert.deepEqual(t.match(/^#+ .*$/gm).map((l) => l.split(":")[0].replace(/ .*/, "")), ["##", "###", ...t.match(/^#### Scenario/gm).map(() => "####")]);
});

test("delta do OpenSpec: o texto completo e o cenário que cita o requisito", () => {
  const p = projeto("delta", { [`${PLAN}/fatias/bib-ft-001-x/bib-ft-001-x.feature`]: FEATURE, [D]: doc(), "openspec/changes/bib-ft-001-a/proposal.md": "x", [`${PLAN}/fatias/bib-ft-001-x/bib-ft-001-x.json`]: ficha("bib-ft-001", "REG-2101 altera", "REG-5 altera") });
  const r = C.delta(["bib-ft-001"], { projeto: p }); assert.deepEqual([r.caminhos, r.falta], [["openspec/changes/bib-ft-001-a/specs/emprestimo/spec.md"], ["REG-5"]]);
  // sem título no corpo e com o MUST: é o que o `openspec validate --strict` cobra
  assert.match(le(p, r.caminhos[0]), /### Requirement: REG-2101[^\n]*\nO sistema cumpre \(MUST\) o texto abaixo\./); assert.doesNotMatch(le(p, r.caminhos[0]), /^# /m);
  assert.match(le(p, r.caminhos[0]), /^## MODIFIED Requirements\n\n### Requirement: REG-2101 Validar empréstimo\n[\s\S]*Cenários: `\.sabia\/planejamento\/fatias\/bib-ft-001-x\/bib-ft-001-x\.feature`\n\n#### Scenario: CT-001 Oitavo livro\n- \*\*GIVEN\*\* um leitor com 7 livros\n- \*\*WHEN\*\* pede mais um\n- \*\*THEN\*\* o empréstimo é aceito$/m);
});

test("na migração, o requisito em análise no oficial, com altera na ficha: a fatia o copia ao começar, sem o abrir do refinamento", () => {
  const p = projeto("migrada-em-analise", { [`${PLAN}/fatias/bib-ft-031-x/bib-ft-031-x.json`]: ficha("bib-ft-031", "REG-emprestimo-01 altera") }, { elm: false }), o = { projeto: p };
  status(p, ["bib-ft-031", "elegivel"]);
  const { id, caminho } = C.novo(["REG", "Emprestar até o limite"], { ...o, funcionalidade: "emprestimo", fonte: "emprestimo/requirements.md § EMP-01" });
  assert.deepEqual([id, estados(p)[id], tem(p, naFatia("bib-ft-031", path.basename(caminho)))], ["REG-emprestimo-01", "em-analise", false]);
  assert.match(C.reservar(["bib-ft-031"], o).texto, /pode começar[\s\S]*copiado do oficial/);
  assert.ok(tem(p, naFatia("bib-ft-031", path.basename(caminho)))); assert.match(le(p, caminho), /em_alteracao: bib-ft-031/);
});

test("delta da fatia migrada: cada cenário vai ao requisito que tem a regra da tag dele nas fontes, e o sem regra fica com os da base", () => {
  const reg = (n, titulo, regra) => [`${OF}/emprestimo/REG-emprestimo-0${n}-x.md`, montar({ type: "Regra", title: titulo, funcionalidade: "emprestimo", versao: "1.0", situacao: "em-analise", status: "draft", sources: `[{id: emprestimo/requirements.md § ${regra}}]` }, `\n**Validação:**\n\n| N | Condição | O que acontece |\n|---|---|---|\n| R1 | ${titulo} | |\n`)];
  const cen = (ct, regra, titulo) => `  @${ct} @paridade @${regra}\n  Cenário: ${titulo}\n    Dado um leitor\n    Então ${titulo}\n`;
  const base = "# emprestimo Specification\n\n## Purpose\nx\n\n## Requirements\n\n### Requirement: REG-emprestimo-03 Avisar\nO sistema cumpre (MUST) o texto abaixo.\n\n#### Scenario: Avisar\n- **WHEN** Avisar\n- **THEN** conforme o requisito\n";
  const afetados = ["REG-emprestimo-01", "REG-emprestimo-02", "REG-emprestimo-03"].map((requisito) => ({ requisito, acao: "altera" }));
  const fatia = (tipo_fatia) => JSON.stringify({ id: "bib-ft-001", titulo: "Item", tipo: "fatia", pedido: "x", cenarios: "bib-ft-001-x.feature", artefatos_afetados: afetados, ...(tipo_fatia ? { tipo_fatia } : {}) });
  const arquivos = (tipo) => Object.fromEntries([reg(1, "Limite", "EMP-01"), reg(2, "Prazo", "EMP-02"), reg(3, "Avisar", "EMP-03"), ["openspec/specs/emprestimo/spec.md", base], ["openspec/changes/bib-ft-001-a/proposal.md", "x"],
    [`${PLAN}/fatias/bib-ft-001-x/bib-ft-001-x.feature`, `# language: pt\n@bib-ft-001\nFuncionalidade: Item\n\n${cen("CT-001", "EMP-01", "o quarto é recusado")}\n${cen("CT-002", "EMP-02", "o prazo é de 14 dias")}`],
    [`${PLAN}/fatias/bib-ft-001-x/bib-ft-001-x.json`, fatia(tipo)]]);
  const cenariosDe = (t) => t.split(/^(?=### Requirement: )/m).slice(1).map((b) => [b.match(/^### Requirement: (\S+)/)[1], b.match(/^#### Scenario: .*$/gm).map((l) => l.slice(15))]);
  const p = projeto("delta-migrada", arquivos("implementação")), r = C.delta(["bib-ft-001"], { projeto: p });
  assert.deepEqual(cenariosDe(le(p, r.caminhos[0])), [["REG-emprestimo-01", ["CT-001 o quarto é recusado"]], ["REG-emprestimo-02", ["CT-002 o prazo é de 14 dias"]], ["REG-emprestimo-03", ["Avisar"]]]);
  // fora da migração, como antes: sem citar o id, todos os cenários em cada um
  const q = projeto("delta-sem-migracao", arquivos(null)), s = C.delta(["bib-ft-001"], { projeto: q });
  assert.ok(cenariosDe(le(q, s.caminhos[0])).every(([, cs]) => cs.join() === "CT-001 o quarto é recusado,CT-002 o prazo é de 14 dias"));
});

test("o aviso do cartão: sem aprovação, com ELM e sem ele, e a espera pela outra fatia", () => {
  const f = { [naFatia("bib-ft-001", "REG-2101-v.md")]: montar({ title: "Validar", status: "draft" }, CORPO), [`${PLAN}/fatias/bib-ft-001-x/bib-ft-001-x.json`]: ficha("bib-ft-001", "REG-2101 altera") }, it = [{ id: "bib-ft-001", tipo: "fatia", status: "elegivel", trilha: null }];
  const com = projeto("aviso", f), sem = projeto("aviso-sem", { ...f, [`${PLAN}/fatias/bib-ft-002-x/bib-ft-002-x.json`]: ficha("bib-ft-002", "REG-2101 altera") }, { elm: false });
  assert.match(avisosDosArquivos(com, PLAN, it, { comElm: true }).get("bib-ft-001")[0].mensagem, /precisa dela para subir ao ELM/); assert.equal(avisosDosArquivos(sem, PLAN, it).get("bib-ft-001")[0].mensagem, "REG-2101 sem aprovação");
  C.aprovar(["bib-ft-001"], { projeto: sem }); assert.equal(avisosDosArquivos(sem, PLAN, it).size, 0);
  assert.match(avisosDosArquivos(sem, PLAN, [...it, { id: "bib-ft-002", tipo: "fatia", status: "em-andamento" }]).get("bib-ft-001")[0].mensagem, /espera a bib-ft-002, que está com a REG-2101/);
});

test("pelo painel: o que falha no meio devolve os requisitos já alterados", () => {
  const p = projeto("no-meio", { [FICHA_EP]: PRD(true) }, { elm: false, papel: { produto: true } }); status(p, ["bib-ep-02", "em-especificacao"]);
  const copias = ["A", "B"].map((t) => { const n = C.novo(["REG", t], { projeto: p, funcionalidade: "x", item: "bib-ep-02" }); fs.appendFileSync(path.join(p, n.caminho), "texto\n"); return n.caminho; });
  fs.mkdirSync(path.join(p, PLAN, "requisitos"), { recursive: true }); fs.writeFileSync(path.join(p, PLAN, "requisitos/x"), "no lugar da pasta\n");
  const antes = copias.map((c) => le(p, c));
  assert.throws(() => requisitosDaAcao(p, { tipo: "aprovar-prd", id: "bib-ep-02" }, X), /EEXIST|ENOTDIR/);
  assert.deepEqual(copias.map((c) => le(p, c)), antes);
});

test("pelo painel: aprovar o PRD aprova e leva; concluir leva; cancelar solta e avisa o que sobrou", () => {
  const p = projeto("painel", { [FICHA_EP]: PRD(true) }, { elm: false, papel: { produto: true } }), o = { projeto: p }, faz = (tipo, id) => requisitosDaAcao(p, { tipo, id }, X); status(p, ["bib-ep-02", "em-especificacao"], ["bib-ft-001", "em-andamento"], ["bib-ft-002", "em-andamento"]);
  const ids = ["A", "B"].map((t) => { const n = C.novo(["REG", t], { ...o, funcionalidade: "x", item: "bib-ep-02" }); fs.appendFileSync(path.join(p, n.caminho), "texto\n"); return n.id; });
  assert.equal(faz("aprovar-prd", "bib-ep-02").avisos.length, 0); assert.deepEqual(Object.values(estados(p)), ["aprovado", "aprovado"]); C.abrir([ids[0]], { ...o, item: "bib-ft-001" }); C.abrir([ids[1]], { ...o, item: "bib-ft-002" });
  status(p, ["bib-ep-02", "fatiado"], ["bib-ft-001", "concluida"], ["bib-ft-002", "cancelada"]); faz("concluir", "bib-ft-001"); assert.match(faz("cancelar", "bib-ft-002").avisos[0], /REG-x-02: aprovado e sem fatia/); assert.deepEqual(estados(p), { [ids[0]]: "implementado", [ids[1]]: "aprovado" });
});

test("o código liga ao requisito: de, ligar e o vínculo quebrado", () => {
  const p = projeto("codigo", { [D]: doc(), "src/emprestimo/Validador.java": "class V {}", "src/Outro.java": "class O {}" }), o = { projeto: p }; status(p, ["bib-ft-031", "em-andamento"]);
  assert.equal(situacao(p).linhas[0].sem_codigo, true); assert.match(C.situacao([], o).texto, /sem código ligado/);
  assert.throws(() => C.ligar(["REG-2101", "src/Nada.java"], o), /não existe/); assert.throws(() => C.ligar(["REG-2101", "../fora.java"], o), /dentro do projeto/);
  C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" }); assert.equal(C.ligar(["REG-2101", path.join(p, "src/emprestimo/Validador.java")], o).caminhos.length, 2, "na cópia e no oficial"); assert.ok(situacao(p).linhas[0].aprovado, "a aprovação continua");
  assert.deepEqual(C.de(["src/emprestimo"], o).linhas.map((l) => [l.id, l.itens]), [["REG-2101", ["bib-ft-031"]]]); assert.match(C.de(["src/Outro.java"], o).texto, /sem requisito ligado: src\/Outro\.java/);
  fs.renameSync(path.join(p, "src/emprestimo/Validador.java"), path.join(p, "src/emprestimo/Novo.java")); assert.match(C.situacao(["REG-2101"], o).texto, /não existe mais: src\/emprestimo\/Validador\.java/);
  C.ligar(["REG-2101", "src/emprestimo/Novo.java"], { ...o, tirar: "src/emprestimo/Validador.java" }); assert.deepEqual(situacao(p).linhas[0].codigo, ["src/emprestimo/Novo.java"]);
});

test("o que só está no ELM: ligar cria a ficha dele no codigo.json; a cópia da fatia, na especificação manual, anota a versão e fica", () => {
  const p = projeto("so-no-elm", { "src/Prazo.java": "class Prazo {}\n", [`${PLAN}/fatias/bib-ft-031-x/bib-ft-031-x.json`]: ficha("bib-ft-031", "REG-2101 altera"), [naFatia("bib-ft-031")]: doc("elm: {id: 2101, visto_em: 2026-10-12T14:03, hash: 0}\nbase: elm\n") }), o = { projeto: p };
  status(p, ["bib-ft-031", "em-andamento"]);
  assert.throws(() => C.ligar(["REG-2150", "src/Prazo.java"], o), /--titulo/);
  C.ligar(["REG-2150", "src/Prazo.java"], { ...o, titulo: "Multa por atraso", funcionalidade: "emprestimo" });
  const c = JSON.parse(le(p, `${OF}/codigo.json`)); assert.match(JSON.stringify(c), /"REG-2150":\{"elm":"2150","titulo":"Multa por atraso"/);
  assert.match(C.de(["src/Prazo.java"], o).texto, /REG-2150/);
  const r = C.publicado(["REG-2101"], { ...o, item: "bib-ft-031", visto: "2026-12-23T10:00" });
  assert.deepEqual(r.caminhos, [naFatia("bib-ft-031")]); assert.match(le(p, r.caminho), /visto_em: 2026-12-23T10:00/);
  assert.throws(() => C.publicado(["REG-2101"], { ...o, item: "bib-ft-040" }), /não está na pasta da bib-ft-040/);
});

test("conferir: o requisito fora da ficha aparece antes do MR; mudança em teste e em documento não conta", () => {
  const p = projeto("conferir", { [D]: doc("codigo: [src/Validador.java]\n"), [`${OF}/emprestimo/HF-emprestimo-01-emprestar.md`]: doc("codigo: [src/Tela.java]\n", "x\n", "Emprestar"), "src/Validador.java": "class V {\n  int limite = 5;\n  int prazo = 14;\n  int renovacoes = 2;\n}\n", "src/Tela.java": "class T {}\n", "src/Solto.java": "class S {}\n",
    [`${PLAN}/backlog.md`]: backlog(["bib-ft-031", "em-andamento"], ["bib-ft-032", "aceita"]), [`${PLAN}/fatias/bib-ft-031-x/bib-ft-031-x.json`]: ficha("bib-ft-031", "HF-emprestimo-01 altera") }), o = { projeto: p };
  const g = comGit(p); assert.match(C.conferir(["bib-ft-032"], o).texto, /não tem branch/); g("switch", "-qc", "feature/bib-ft-031-limite");
  g("mv", "src/Validador.java", "src/Limite.java"); fs.writeFileSync(path.join(p, "src/Limite.java"), le(p, "src/Limite.java").replace("5", "8")); g("commit", "-qam", "limite");
  fs.appendFileSync(path.join(p, "src/Solto.java"), "// x\n"); escreve(p, "src/test/LimiteTest.java", "x"); escreve(p, "LEIA.md", "x");
  const r = C.conferir(["bib-ft-031"], o); assert.deepEqual(r.ligados.map((l) => [l.id, l.na_ficha, l.arquivos]), [["REG-2101", false, ["src/Limite.java"]]]);
  assert.deepEqual([r.sem_requisito, r.na_ficha_sem_mudanca], [["src/Solto.java"], ["HF-emprestimo-01"]]); assert.deepEqual(r.religar, ["npx sabia requisitos ligar REG-2101 src/Limite.java --tirar src/Validador.java"]); assert.match(r.texto, /2 arquivos de código mudaram \(e 1 de teste\)/);
  g("stash", "-qu"); g("switch", "-q", "develop"); assert.deepEqual(C.conferir(["bib-ft-031"], o).sem_requisito, []);  // de fora da branch, vale o que ela já tem
});

test("o código de outro repositório leva o caminho dele", () => {
  const p = projeto("repos", { [D]: doc("codigo: [repos/tela/src/Emprestimo.tsx]\n") }), c = JSON.parse(cfg(false)); c.repositorios = [{ nome: "api", caminho: ".", remoto: "git@exemplo:bib/api.git", principal: true }, { nome: "tela", caminho: "repos/tela", remoto: "git@exemplo:bib/tela.git" }];
  escreve(p, ".sabia/config/agentes.json", JSON.stringify(c)); assert.equal(situacao(p).linhas[0].avisos.length, 0, "repositório que esta máquina não tem não é vínculo quebrado");
  fs.mkdirSync(path.join(p, "repos/tela/src"), { recursive: true }); assert.equal(situacao(p).linhas[0].avisos.length, 1);
});

test("contra o ELM: igual, mais novo aqui, mais novo lá e nos dois, pela pasta local", () => {
  const B = "docs/elm/bib/03-Regras/2101-reg-validar-emprestimo.md", T = "Validar empréstimo";
  // a cópia do DOORS traz o mesmo conteúdo com outra forma: o link com o número e a linha em branco a mais
  const la = (quando, corpo = CORPO) => `---\ntype: Regra\ntitle: ${T}\nsources:\n  - id: doors-next\n    last_modified: "${quando}"\nid: 2101\n---\n\n${corpo.replace("MSG-2138", "[2138 Leitor inativo](../02/2138-msg-x.md)").replace("**Quando se aplica:**", "**Quando se aplica: **")}\n`;
  const elm = `elm: {id: 2101, visto_em: 2026-10-12T14:03, hash: ${marca(T, CORPO)}}\n`, p = projeto("contra", { [D]: doc(elm), [B]: la("2026-10-12T14:03:20Z"), "docs/elm/bib/sync.md": '---\ngenerated:\n  by: mcp-elm\n  at: "2026-12-20T10:00:00Z"\n---\n' }), o = { projeto: p };
  comGit(p); const contra = () => situacao(p).linhas.find((l) => l.id === "REG-2101").contra_o_elm;
  assert.equal(contra(), "igual"); assert.match(C.situacao([], o).texto, /pasta local do ELM de 3 dias atrás/);
  escreve(p, B, la("2026-11-01T09:00:00Z", CORPO.replace("14 dias", "10 dias"))); assert.equal(contra(), "elm"); escreve(p, D, doc(elm, CORPO.replace("inativo", "suspenso"))); assert.equal(contra(), "dois");
  const dif = C.diferenca(["REG-2101"], o); assert.ok(dif.com_base); assert.match(dif.texto, /mudou no projeto:[\s\S]*\+Leitor suspenso[\s\S]*mudou no ELM:[\s\S]*\+O leitor devolve o livro em 10 dias/);
  escreve(p, "junto.md", CORPO.replace("inativo", "suspenso").replace("14 dias", "10 dias")); assert.match(C.trazer(["REG-2101"], { ...o, juntado: "junto.md" }).texto, /falta subir/); assert.equal(contra(), "projeto");
  // só o ELM mudou: o texto de lá vale, e o que ficou igual sai do projeto
  escreve(p, D, doc(elm)); escreve(p, B, la("2026-11-09T08:00:00Z", MUDADO)); assert.match(C.trazer(["REG-2101"], o).texto, /versão 2\.0; igual ao ELM, saiu do projeto/); assert.ok(!tem(p, D));
});

test("trazer é de quem tem especificador ou produto, e avisa quando há fatia com ele", () => {
  const arqs = { [D]: doc("elm: {id: 2101}\n"), "elm.md": "---\ntitulo: Validar\nmodificado: 2026-11-09T08:00:00Z\n---\nnovo texto\n", [`${PLAN}/backlog.md`]: backlog(["bib-ft-031", "em-andamento"]) };
  assert.throws(() => C.trazer(["REG-2101"], { projeto: projeto("tr1", arqs, { papel: { desenvolvedor: true } }), arquivo: "elm.md" }), /especificador ou produto/);
  const p = projeto("tr2", arqs), o = { projeto: p }; C.abrir(["REG-2101"], { ...o, item: "bib-ft-031" }); assert.match(C.trazer(["REG-2101"], { ...o, arquivo: "elm.md" }).texto, /a bib-ft-031 está com ele/); assert.match(le(p, D), /title: Validar\n[\s\S]*visto_em: 2026-11-09T08:00:00Z/);
});

test("os documentos antigos: achados pelo nome e pelo título, e trazidos com a origem", () => {
  const p = projeto("antigos", { "docs/manual/RN-007 Multa.md": "# RN-007 Multa\n\nCobra por dia.\n", "docs/manual/cadastro.md": "# Caso de uso: cadastrar leitor\n", "docs/arquitetura.md": "# Arquitetura\n\nas regras de negócio ficam no domínio\n", "docs/copia/1/2101-REG-x.md": "# Regra de negócio\n" }, { elm: { bundle: "docs/copia" } }), o = { projeto: p };
  assert.deepEqual(C.antigos([], o).documentos, [{ caminho: "docs/manual/RN-007 Multa.md", tipo: "REG" }, { caminho: "docs/manual/cadastro.md", tipo: "UC" }]); assert.match(C.situacao([], o).texto, /fora do padrão: 2 documentos parecem requisitos, em docs\/manual/);
  const n = C.novo(["REG", "Multa"], { ...o, funcionalidade: "multa", arquivo: "docs/manual/RN-007 Multa.md" }); assert.match(le(p, n.caminho), /sources: \[\{id: docs\/manual\/RN-007 Multa\.md\}\]\n---\nCobra por dia\.\n$/);
});

test("novo: --fonte repetível vira um sources por origem, depois do --arquivo; o próximo id é o mesmo do novo", () => {
  const p = projeto("fontes", { "docs/manual/RN-007 Multa.md": "# RN-007 Multa\n\nCobra por dia.\n" }), o = { projeto: p };
  assert.equal(proximoId(p, "REG", "multa"), "REG-multa-01");
  const n = C.novo(["REG", "Multa"], { ...o, funcionalidade: "multa", arquivo: "docs/manual/RN-007 Multa.md", fonte: "multa/requirements.md § MUL-02", fontes: ["multa/requirements.md § MUL-01", "multa/requirements.md § MUL-02"] });
  assert.match(le(p, n.caminho), /sources: \[\{id: docs\/manual\/RN-007 Multa\.md\}, \{id: multa\/requirements\.md § MUL-01\}, \{id: multa\/requirements\.md § MUL-02\}\]\n/);
  assert.deepEqual(situacao(p, { alvo: n.id }).linhas.length, 1);
  // um --fonte só, sem a lista (chamada direta): um sources
  const u = C.novo(["REG", "Juros"], { ...o, funcionalidade: "multa", fonte: "ambiguity_log.md § A-03" });
  assert.equal(u.id, "REG-multa-02"); assert.equal(proximoId(p, "REG", "multa"), "REG-multa-03"); assert.equal(proximoId(p, "RF", "_comum"), "RF-comum-01");
  assert.match(le(p, u.caminho), /sources: \[\{id: ambiguity_log\.md § A-03\}\]\n/);
});

test("com várias equipes, a marca do item de outra equipe não muda, porque o backlog dela pode estar velho nesta branch", () => {
  const eqs = JSON.stringify({ equipes: ["bib", "aco"].map((sigla) => ({ sigla, nome: sigla, planejamento: `.sabia/planejamento/${sigla}`, branch_base: `develop-${sigla}` })), alvos: ["kiro"] });
  const p = projeto("marcas-de-duas", { ".sabia/config/agentes.json": eqs, [D]: doc("em_alteracao: aco-ft-003\n"), ...Object.fromEntries(["bib", "aco"].map((e) => [`.sabia/planejamento/${e}/backlog.md`, backlog([`${e}-ft-003`, "elegivel"])])) });
  assert.deepEqual(acertarMarcas(p, "bib-ft-001"), []); assert.match(le(p, D), /em_alteracao: aco-ft-003/);
  assert.equal(acertarMarcas(p, "aco-ft-003").length, 1); assert.ok(!/em_alteracao/.test(le(p, D)));
});
