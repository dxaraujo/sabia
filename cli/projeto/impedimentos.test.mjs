// node --test   (nesta pasta) — o impedimento entre equipes (F13), com git de verdade e duas equipes.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { executar } from "../acoes/executar.mjs";
import { preparar } from "../acoes/catalogo.mjs";
import { avisosDoImpedimento, porDe } from "./impedimentos.mjs";
import { remotoDe } from "../situacao/remoto.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { itemDoProjeto } from "../painel/item/dados.mjs";
import { paginaItem } from "../painel/item/pagina.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-impedimentos-")), origem = path.join(raiz, "origem.git"), p = path.join(raiz, "p"), outra = path.join(raiz, "outra"), PLAN = ".sabia/planejamento";
const agora = new Date("2026-12-10T12:00:00Z"), ana = { usuario: "ana", produto: true };
// cada chamada dá um exec novo: o leitor do remoto é um por exec, e assim cada teste busca de novo
const novoExec = (chamadas = []) => (cmd, a, o = {}) => { chamadas.push(a.slice(2).join(" ")); return cmd === "git" ? spawnSync(cmd, a, { encoding: "utf8", ...o }) : { status: 1, stdout: "", stderr: "" }; };
const gitEm = (dir) => (...a) => { const r = spawnSync("git", ["-C", dir, ...a], { encoding: "utf8" }); assert.equal(r.status, 0, `${a.join(" ")}: ${r.stderr}`); return r.stdout.trim(); };
const git = gitEm(p), gitPag = gitEm(outra);
const escrever = (base, f, c) => { fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true }); fs.writeFileSync(path.join(base, f), typeof c === "string" ? c : JSON.stringify(c)); };

const CAB = "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n";
const linha = (id, status, motivo = "", tipo = "fatia") => `| ${id} | Título ${id} | ${tipo} | ${status} | | | | | ana | | ${motivo} | | 2026-12-01 | |\n`;
const impedida = (id, por) => linha(id, "impedida", `espera · por ${por} · desde 2026-12-09 · de aceita`);
const equipe = (usuario) => ({ membros: [{ nome: usuario, usuario, ativo: true, produto: true, desenvolvedor: true }] });
const CFG = { equipes: [["cor", "Core"], ["pag", "Pagamentos"]].map(([s, nome]) => ({ sigla: s, nome, planejamento: `${PLAN}/${s}`, branch_base: `develop-${s}` })) };
const BK = { cor: path.join(p, PLAN, "cor/backlog.md"), pag: path.join(outra, PLAN, "pag/backlog.md") };
// a COR trabalha em `p`; a PAG, noutra máquina (`outra`), e só o push dela chega ao remoto
const pagPublica = (...ls) => { fs.writeFileSync(BK.pag, CAB + ls.join("")); gitPag("commit", "-qam", "x"); gitPag("push", "-q"); };
const cor = (...ls) => fs.writeFileSync(BK.cor, CAB + ls.join(""));
const card = (id, o = {}) => statusDoProjeto({ projeto: p, exec: novoExec(), agora, equipe: "cor", ...o }).quadro.itens.find((c) => c.id === id);
const avisos = (id, o) => card(id, o).avisos.map((a) => `${a.nivel} ${a.tipo}: ${a.mensagem}`);

before(() => {
  fs.mkdirSync(p);
  spawnSync("git", ["init", "-q", "--bare", "-b", "develop-cor", origem]);
  git("init", "-q", "-b", "develop-cor"); git("config", "user.email", "ana@x"); git("config", "user.name", "ana"); git("remote", "add", "origin", origem);
  escrever(p, ".sabia/config/agentes.json", CFG);
  for (const [s, u] of [["cor", "ana"], ["pag", "caio"]]) { escrever(p, `${PLAN}/${s}/equipe.json`, equipe(u)); escrever(p, `${PLAN}/${s}/backlog.md`, CAB); }
  git("add", "-A"); git("commit", "-qm", "x"); git("push", "-q", "-u", "origin", "develop-cor"); git("push", "-q", "origin", "develop-cor:develop-pag");
  spawnSync("git", ["clone", "-q", "-b", "develop-pag", origem, outra]);
  gitPag("config", "user.email", "caio@x"); gitPag("config", "user.name", "caio");
});
after(() => fs.rmSync(raiz, { recursive: true, force: true }));

test("F13 o por em lista: itens, áreas e pessoas", () => {
  assert.deepEqual(porDe("PAG-FT-012, pag-ep-03 , externo: infra,, ana"), [{ texto: "PAG-FT-012", id: "PAG-FT-012" }, { texto: "pag-ep-03", id: "pag-ep-03" }, { texto: "externo: infra", id: null }, { texto: "ana", id: null }]);
  assert.deepEqual([porDe(null), porDe("")], [[], []]);
  assert.deepEqual(avisosDoImpedimento([], ["externo: infra"]), []);
});

test("F13 a situação de quem impede vem da base da outra equipe no remoto, e o item continua impedido", () => {
  cor(impedida("cor-ft-001", "pag-ft-012, PAG-EP-03"), impedida("cor-ft-002", "pag-ft-012, externo: infra"), impedida("cor-ft-003", "cor-ft-004"), linha("cor-ft-004", "concluida"), impedida("cor-ft-005", "externo: infra"));
  pagPublica(linha("pag-ft-012", "em-andamento"), linha("pag-ep-03", "fatiado", "", "épico"));
  assert.deepEqual(avisos("cor-ft-001"), []);  // nada mudou: nada a avisar
  pagPublica(linha("pag-ft-012", "concluida"), linha("pag-ep-03", "fatiado", "", "épico"));
  assert.deepEqual(avisos("cor-ft-001"), ["atencao impedimento-parcial: impedimento resolvido em parte: pag-ft-012 concluído; falta pag-ep-03"]);
  pagPublica(linha("pag-ft-012", "concluida"), linha("pag-ep-03", "concluido", "", "épico"));
  assert.deepEqual(avisos("cor-ft-001"), ["atencao impedimento-resolvido: impedimento resolvido: pag-ft-012, pag-ep-03 concluídos; pode liberar"]);
  // o que não é item ninguém confere: segue faltando
  assert.deepEqual(avisos("cor-ft-002"), ["atencao impedimento-parcial: impedimento resolvido em parte: pag-ft-012 concluído; falta externo: infra"]);
  // o da própria equipe, no backlog local
  assert.deepEqual(avisos("cor-ft-003"), ["atencao impedimento-resolvido: impedimento resolvido: cor-ft-004 concluído; pode liberar"]);
  assert.deepEqual(avisos("cor-ft-005"), []);
  const c = card("cor-ft-001");
  assert.deepEqual([c.status, c.impedida_por.map((r) => [r.id, r.equipe, r.status, r.situacao])], ["impedida", [["pag-ft-012", "pag", "concluida", "resolvido"], ["pag-ep-03", "pag", "concluida", "resolvido"]]]);
  // a pasta desta máquina continua com a cópia velha da PAG
  assert.ok(!fs.readFileSync(path.join(p, PLAN, "pag/backlog.md"), "utf8").includes("pag-ft-012"));
});

test("F13 cancelado, id que não existe e sigla de ninguém", () => {
  cor(impedida("cor-ft-001", "pag-ft-012"), impedida("cor-ft-002", "pag-ft-999"), impedida("cor-ft-003", "xyz-ft-001"));
  pagPublica(linha("pag-ft-012", "cancelada"));
  assert.deepEqual(avisos("cor-ft-001"), ["atencao impedimento-cancelado: pag-ft-012 foi cancelado: reveja o impedimento"]);
  assert.deepEqual(avisos("cor-ft-002"), ["atencao impedimento-nao-achado: pag-ft-999: não está no backlog da equipe pag; confira o impedimento"]);
  assert.deepEqual(avisos("cor-ft-003"), ["atencao impedimento-nao-achado: xyz-ft-001: a sigla xyz não é de uma equipe do projeto; confira o impedimento"]);
});

test("F13 sem o remoto, o painel segue e diz que não conferiu; nem a cópia concluída vale como resolvida", () => {
  cor(impedida("cor-ft-001", "pag-ft-012"), linha("cor-ft-002", "nova"));
  pagPublica(linha("pag-ft-012", "concluida"));
  git("fetch", "-q"); git("remote", "set-url", "origin", path.join(raiz, "nao-existe"));
  try {
    assert.deepEqual(avisos("cor-ft-001"), ["atencao impedimento-sem-conferir: não deu para conferir pag-ft-012: sem acesso ao remoto"]);
    // ao impedir, também não trava: grava e avisa
    const m = preparar(p, { tipo: "impedir", id: "cor-ft-002", motivo: "x", por: "pag-ft-012" }, { usuario: ana, agora, equipe: "cor", exec: novoExec() });
    assert.deepEqual(m.avisos, ["não deu para conferir pag-ft-012 (sem acesso ao remoto): confira com a equipe pag"]);
  } finally { git("remote", "set-url", "origin", origem); }
});

test("F13 na equipe que impede, o card e a página dizem quem citou o item, e nada é gravado nela", () => {
  cor(impedida("cor-ft-001", "PAG-ft-012, pag-ft-013"), linha("cor-ft-002", "cancelada", "não vai · por pag-ft-012"));
  git("commit", "-qam", "impedir"); git("push", "-q");
  pagPublica(linha("pag-ft-012", "em-andamento"), linha("pag-ft-013", "concluida"), linha("pag-ft-014", "nova"));
  const daPag = (id) => statusDoProjeto({ projeto: outra, exec: novoExec(), agora, equipe: "pag" }).quadro.itens.find((c) => c.id === id);
  assert.ok(daPag("pag-ft-012").avisos.some((a) => a.mensagem === "pag-ft-012 foi citado como impedimento de cor-ft-001 (Core)"));
  assert.deepEqual([daPag("pag-ft-012").impede, daPag("pag-ft-013").impede, daPag("pag-ft-014").impede], [[{ id: "cor-ft-001", equipe: "Core" }], undefined, undefined]);
  const pagina = (projeto, id) => paginaItem(itemDoProjeto({ projeto, id, exec: novoExec(), agora }));
  assert.match(pagina(outra, "pag-ft-012"), /foi citado como impedimento de cor-ft-001 \(Core\)/);
  assert.match(pagina(p, "cor-ft-001"), /aria-label="Itens que impedem"><li>pag-ft-012 · Título pag-ft-012: /);
  assert.equal(gitPag("status", "--porcelain"), "");
});

test("F13 impedir confere cada item e grava a lista com o id do backlog dele", () => {
  cor(linha("cor-ft-001", "aceita"), linha("cor-ft-002", "aceita"), linha("cor-ft-003", "concluida"));
  git("commit", "-qam", "itens"); git("push", "-q");
  pagPublica(linha("pag-ft-012", "aceita"), linha("pag-ft-013", "concluida"));
  const faz = (por) => preparar(p, { tipo: "impedir", id: "cor-ft-001", motivo: "espera", por }, { usuario: ana, agora, equipe: "cor", exec: novoExec() });
  for (const [por, erro] of [["pag-ft-999", /pag-ft-999: não está no backlog da equipe pag/], ["externo: infra, cor-ft-099", /cor-ft-099: não está no backlog/], ["xyz-ft-001", /a sigla xyz não é de uma equipe/],
    ["COR-FT-001", /não impede a si mesmo/], ["pag-ft-013", /pag-ft-013 está concluida: não impede mais/], [", ,", /diga quem impede/], [Array.from({ length: 40 }, (_, i) => `externo: a${i}`).join(","), /passa de 200/]]) assert.throws(() => faz(por), erro);
  const r = executar(p, { tipo: "impedir", id: "cor-ft-001", motivo: "espera", por: "PAG-FT-012,cor-ft-002, externo: infra, pag-ft-012" }, { exec: novoExec(), usuario: ana, agora, equipe: "cor" });
  assert.deepEqual([r.commit, r.avisos], ["cor-ft-001 impedir", []]);
  assert.match(git("show", `origin/develop-cor:${PLAN}/cor/backlog.md`), /espera · por pag-ft-012, cor-ft-002, externo: infra · desde 2026-12-10 · de aceita/);
});

test("F13 um fetch por minuto para todos; o que falhou espera cinco; com uma equipe só, nenhum", () => {
  cor(impedida("cor-ft-001", "pag-ft-012"));
  const chamadas = [], exec = novoExec(chamadas), fetches = () => chamadas.filter((c) => c.startsWith("fetch")).length;
  card("cor-ft-001", { exec }); card("cor-ft-001", { exec }); itemDoProjeto({ projeto: p, id: "cor-ft-001", exec, agora });
  assert.equal(fetches(), 1);
  let hora = 0, n = 0;
  const r = remotoDe(p, (_c, a) => { if (a.includes("fetch")) n++; return { status: 1, stdout: "" }; }, { relogio: () => hora });
  for (hora of [0, 70000, 299000]) r.da(CFG.equipes[1]);
  assert.equal(n, 1);
  hora = 300000; r.da(CFG.equipes[1]);
  assert.equal(n, 2);
  const cfg = path.join(p, ".sabia/config/agentes.json"), antes = fs.readFileSync(cfg, "utf8"), so = [];
  escrever(p, `${PLAN}/backlog.md`, CAB + impedida("cor-ft-001", "cor-ft-002") + linha("cor-ft-002", "concluida"));
  try {
    fs.writeFileSync(cfg, JSON.stringify({ ...CFG, equipes: [{ ...CFG.equipes[0], planejamento: PLAN }] }));
    assert.deepEqual(avisos("cor-ft-001", { exec: novoExec(so) }), ["atencao impedimento-resolvido: impedimento resolvido: cor-ft-002 concluído; pode liberar"]);
    assert.ok(!so.some((c) => c.startsWith("fetch")));
  } finally { fs.writeFileSync(cfg, antes); fs.rmSync(path.join(p, PLAN, "backlog.md")); }
});
