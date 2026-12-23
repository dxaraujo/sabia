// node --test   (nesta pasta) — `sabia equipes`, com git de verdade.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import * as s from "./sabia.mjs";
import { BACKLOG_VAZIO } from "./nova-equipe.mjs";
import { tabela } from "./status.mjs";

const PLAN = ".sabia/planejamento", antes = { ...s.ctx };
let raiz, p, saida, respostas, erros, erroAntes;
const real = (cmd, args, o = {}) => spawnSync(cmd, args, { encoding: "utf8", ...o });
const git = (...a) => { const r = real("git", ["-C", p, "-c", "user.email=a@x", "-c", "user.name=A", ...a]); assert.equal(r.status, 0, r.stderr); return r.stdout; };
const escrever = (arquivos) => { for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), typeof c === "string" ? c : JSON.stringify(c)); } };
const ler = (f) => fs.readFileSync(path.join(p, f), "utf8"), cfg = () => JSON.parse(ler(".sabia/config/agentes.json")), tem = (f) => fs.existsSync(path.join(p, f));
const adicionar = (...a) => s.main(["equipes", "adicionar", ...a, "--projeto", p]);
const commit = (m = "x") => { git("add", "-A"); git("commit", "-qm", m); };
/** Recusa com o motivo, sem mudar nada. */
async function recusa(motivo, ...a) {
  const estado = git("status", "--porcelain"); erros = [];
  assert.equal(await adicionar(...a), 1);
  assert.match(erros.join("\n"), motivo);
  assert.equal(git("status", "--porcelain"), estado);
}

beforeEach(() => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-equipes-")); p = path.join(raiz, "p"); fs.mkdirSync(p);
  saida = []; respostas = []; erros = []; erroAntes = console.error;
  console.error = (x) => erros.push(String(x));
  const diz = (t) => saida.push(String(t));
  Object.assign(s.ctx, { exec: real, interativo: false, log: diz, gerarAgentes: () => ({ avisos: [], tabelaTipos: [] }), perguntar: async () => respostas.shift() ?? "", confirmar: async () => true,
    tela: { abrir: diz, fechar: diz, passo: diz, aviso: diz, cancelar: diz, nota: (t) => diz(t) } });
  escrever({
    ".sabia/config/agentes.json": { alvos: ["opencode"], formato_spec: "kiro", elm: false, equipes: [{ sigla: "cor", nome: "Core", planejamento: PLAN, branch_base: "develop-cor" }], ids_com_sigla: true },
    ".sabia/sabia.md": "# P\n\n## Equipes\n\nIntro.\n\n| velha |\n\n## Projeto\n\nx\n",
    [`${PLAN}/backlog.md`]: "# Backlog\n\n| id | título |\n|---|---|\n| cor-ft-031 | Bloquear |\n",
    [`${PLAN}/fatias/cor-ft-031-bloquear.md`]: "# cor-ft-031 · Bloquear\n",
    "app.txt": "x\n",
  });
  git("init", "-q", "-b", "develop-cor"); commit("inicial");
});
afterEach(() => { console.error = erroAntes; Object.assign(s.ctx, antes); fs.rmSync(raiz, { recursive: true, force: true }); });

test("a segunda e a terceira equipe: o oficial dos requisitos continua um só, fora das pastas das equipes", async () => {
  const REQ = `${PLAN}/requisitos/acesso/REG-acesso-01-bloquear.md`;
  escrever({ [REQ]: "# REG-acesso-01\n" }); commit("requisito");
  assert.equal(await adicionar("pag", "--nome", "Pagamentos", "--base", "develop-pag", "--integracao", "develop", "-y"), 0, erros.join());
  assert.ok(tem(REQ)); assert.ok(!tem(`${PLAN}/cor/requisitos`)); assert.ok(tem(`${PLAN}/cor/backlog.md`)); commit("pag");
  assert.equal(await adicionar("fin", "--nome", "Finanças", "--base", "develop-fin", "-y"), 0, erros.join());
  assert.ok(tem(REQ));
});

test("F10 a segunda equipe: o planejamento da primeira desce pelo git mv, a pasta da nova nasce e tudo fica no índice, sem commit", async () => {
  escrever({ [`${PLAN}/requisitos/pagamento/REG-cor-01-x.md`]: "# x\n" }); commit("requisito oficial");
  const head = git("rev-parse", "HEAD");
  assert.equal(await adicionar("PAG", "--nome", "Pagamentos", "--base", "develop-pag", "--integracao", "develop", "-y"), 0, erros.join());
  assert.deepEqual(cfg().equipes, [{ sigla: "cor", nome: "Core", planejamento: `${PLAN}/cor`, branch_base: "develop-cor" }, { sigla: "pag", nome: "Pagamentos", planejamento: `${PLAN}/pag`, branch_base: "develop-pag" }]);
  assert.equal(cfg().integracao, "develop");
  assert.deepEqual(fs.readdirSync(path.join(p, PLAN)).sort(), ["cor", "pag", "requisitos"]);
  // o requisito oficial é um só para todas: fica onde estava
  assert.ok(tem(`${PLAN}/requisitos/pagamento/REG-cor-01-x.md`) && !tem(`${PLAN}/cor/requisitos`));
  assert.match(ler(`${PLAN}/cor/backlog.md`), /cor-ft-031/);
  assert.equal(ler(`${PLAN}/pag/backlog.md`), BACKLOG_VAZIO);
  assert.deepEqual(tabela(BACKLOG_VAZIO, "id"), []);
  assert.ok(tem(`${PLAN}/pag/fatias`));
  assert.match(ler(".sabia/sabia.md"), /Intro\.\n\n\| Sigla [^]*\| `cor` \|[^]*\| `pag` \| Pagamentos \|[^\n]*\n\n## Projeto\n\nx\n$/);
  // nada foi gravado no histórico, e não sobra mudança fora do índice
  assert.equal(git("rev-parse", "HEAD"), head);
  assert.equal(git("diff", "--name-only") + git("ls-files", "--others"), "");
  assert.match(saida.at(-1), /git commit -m "equipes: pag entra; planejamento da cor em \.sabia\/planejamento\/cor"\n.*git push\n.*refs\/heads\/develop-pag/);
  // o histórico segue o arquivo movido
  git("commit", "-qm", "equipes");
  assert.match(git("log", "--follow", "--format=%s", "--", `${PLAN}/cor/fatias/cor-ft-031-bloquear.md`), /equipes\ninicial/);
  // a terceira não move ninguém
  assert.equal(await adicionar("cad", "--base", "develop-cad", "-y"), 0, erros.join());
  assert.deepEqual(cfg().equipes.map((e) => e.planejamento), [`${PLAN}/cor`, `${PLAN}/pag`, `${PLAN}/cad`]);
  assert.equal(cfg().integracao, "develop");
  saida = [];
  assert.equal(await s.main(["equipes", "--projeto", p]), 0);
  assert.match(saida[0], /^SIGLA[^]*pag +Pagamentos +\.sabia\/planejamento\/pag +develop-pag[^]*integração: develop$/);
  saida = [];
  assert.equal(await s.main(["equipes", "ls", "--json", "--projeto", p]), 0);
  assert.equal(JSON.parse(saida[0]).equipes.length, 3);
});

test("F10 a sigla com o nome de uma subpasta do planejamento também se move, e o que está vazio vai junto", async () => {
  const c = cfg(); c.equipes[0].sigla = "atas";
  escrever({ ".sabia/config/agentes.json": c, [`${PLAN}/atas/atas-ata-01-2026-12-01-x.md`]: "# ata\n" }); commit();
  fs.mkdirSync(path.join(p, PLAN, "epicos"));
  assert.equal(await adicionar("pag", "--base", "develop-pag", "-y"), 0, erros.join());
  assert.ok(tem(`${PLAN}/atas/atas/atas-ata-01-2026-12-01-x.md`) && tem(`${PLAN}/atas/epicos`) && tem(`${PLAN}/atas/backlog.md`));
});

test("F10 recusa sem mudar nada: migração pendente, sigla, base, alteração sem commit e mistura de pastas", async () => {
  await recusa(/diga a sigla/);
  await recusa(/já está no projeto/, "COR", "--base", "b", "-y");
  await recusa(/sigla 'ata' é uma série do Sabiá/, "ata", "--base", "b", "-y");
  await recusa(/falta a branch base/, "pag", "-y");
  await recusa(/não é nome de branch/, "pag", "--base", "a b", "-y");
  await recusa(/não há terminal/, "pag", "--base", "develop-pag");
  fs.appendFileSync(path.join(p, PLAN, "backlog.md"), "\n");
  await recusa(/alteração sem commit .*backlog\.md/, "pag", "--base", "b", "-y");
  git("add", "-A");
  await recusa(/mudança no índice/, "pag", "--base", "b", "-y");
  escrever({ [`${PLAN}/pag/backlog.md`]: "x" }); commit();
  await recusa(/mistura o planejamento da cor com subpastas de equipe \(pag\)/, "pag", "--base", "b", "-y");
  git("rm", "-rq", `${PLAN}/pag`); escrever({ ".sabia/config/agentes.json": { ...cfg(), ids_com_sigla: false } }); commit();
  await recusa(/conclua a \.sabia\/migracao-v3\.md/, "pag", "--base", "b", "-y");
  // com duas equipes, arquivo solto entre as pastas
  escrever({ ".sabia/config/agentes.json": { ...cfg(), ids_com_sigla: true } }); commit();
  assert.equal(await adicionar("pag", "--base", "develop-pag", "-y"), 0, erros.join());
  escrever({ [`${PLAN}/solto.md`]: "x" }); commit();
  await recusa(/não é pasta de equipe \(solto\.md\)/, "cad", "--base", "b", "-y");
});

test("F10 o gerador que recusa não deixa rastro, antes nem depois de mover", async () => {
  s.ctx.gerarAgentes = () => { throw new Error("recusado"); };
  await recusa(/recusado/, "pag", "--base", "develop-pag", "-y");
  s.ctx.gerarAgentes = ({ gravar }) => { if (gravar) throw new Error("recusado ao gravar"); return { avisos: [] }; };
  await recusa(/nada foi alterado — recusado ao gravar/, "pag", "--base", "develop-pag", "-y");
  assert.ok(tem(`${PLAN}/backlog.md`) && !tem(`${PLAN}/cor`) && !tem(`${PLAN}/pag`));
  assert.equal(cfg().equipes.length, 1);
});

test("F10 no terminal pergunta o que falta; avisa da branch errada, do caminho antigo e do link que quebra", async () => {
  escrever({ "docs/guia.md": `veja ${PLAN}/backlog.md\n`, [`${PLAN}/fatias/cor-ft-032-x.md`]: "[a](../../../app.txt) [b](../backlog.md)\n" }); commit();
  git("switch", "-qc", "outra");
  s.ctx.interativo = true; respostas = ["Pagamentos", "develop-pag", ""];
  assert.equal(await adicionar("pag"), 0, erros.join());
  assert.deepEqual([cfg().equipes[1].nome, cfg().equipes[1].branch_base, cfg().integracao], ["Pagamentos", "develop-pag", undefined]);
  const t = saida.join("\n");
  assert.match(t, /você está em outra: este commit é da branch base \(develop-cor\)/);
  assert.match(t, /citam \.sabia\/planejamento\/ e não são trocados \(revise\): docs\/guia\.md\n/);
  assert.match(t, /quebra ao descer um nível \(revise\): \.sabia\/planejamento\/cor\/fatias\/cor-ft-032-x\.md\n/);
});
