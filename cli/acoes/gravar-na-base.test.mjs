// node --test   (nesta pasta) — a gravação na branch base (gravar-na-base.mjs) e a entrada comum (entrada.mjs), com git de verdade.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { entrada } from "../situacao/entrada.mjs";
import { commit, juntarAcrescimos, preparar, publicar, voltarDaBase } from "./gravar-na-base.mjs";

const FW = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const exec = (c, a, o = {}) => spawnSync(c, a, { encoding: "utf8", ...o });
const PLAN = ".sabia/planejamento", BACK = `${PLAN}/backlog.md`;
let tmp, ana, bia;
const g = (dir, ...a) => { const r = exec("git", ["-C", dir, ...a]); assert.equal(r.status, 0, `git ${a.join(" ")}: ${r.stderr}`); return r.stdout.trim(); };
const por = (dir, f, t) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), typeof t === "string" ? t : JSON.stringify(t)); };
const ler = (dir, f) => fs.readFileSync(path.join(dir, f), "utf8");
const CAB = "| id | título | tipo | status | tamanho | responsável | ib | motivo | obs | relator | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n";
const linha = (id, titulo, status = "nova", { tipo = "fatia", resp = "", ib = "", motivo = "", obs = "", relator = "ana" } = {}) => `| ${id} | ${titulo} | ${tipo} | ${status} | P | ${resp} | ${ib} | ${motivo} | ${obs} | ${relator} | 2026-03-01 | ${status === "concluida" ? "2026-03-09" : ""} |\n`;
const mais = (dir, l) => fs.appendFileSync(path.join(dir, BACK), l);
const equipe = (sigla, p, base = "develop") => ({ sigla, nome: sigla, planejamento: p, branch_base: base });

function configurar(dir) { g(dir, "config", "user.name", "Teste"); g(dir, "config", "user.email", "t@exemplo"); g(dir, "config", "commit.gpgsign", "false"); }
function perfil(dir, usuario) { por(dir, ".sabia/local/perfil.json", { usuario, equipes: ["bib"], ativa: "bib", autonomia: "manual" }); }

beforeEach(() => {
  tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sabia-gravar-")));
  const remoto = path.join(tmp, "remoto.git"); ana = path.join(tmp, "ana"); bia = path.join(tmp, "bia");
  exec("git", ["init", "-q", "--bare", "-b", "develop", remoto]); exec("git", ["init", "-q", "-b", "develop", ana]); configurar(ana);
  por(ana, ".gitignore", ".sabia/local/\n");
  por(ana, ".sabia/config/agentes.json", { equipes: [equipe("bib", PLAN)] });
  por(ana, `${PLAN}/acordos.json`, { modo: "kanban", escopo: "aberto" });
  por(ana, `${PLAN}/equipe.json`, { membros: [{ usuario: "ana", nome: "Ana", desenvolvedor: true }, { usuario: "bia", nome: "Bia", produto: true }, { usuario: "rui", nome: "Rui" }] });
  por(ana, BACK, `# Backlog\n\n${CAB}${linha("bib-ft-001", "Reservar livro", "elegivel", { ib: "4567" })}`);
  for (const n of [1, 2, 3, 4, 9]) por(ana, `${PLAN}/fatias/bib-ft-00${n}-x/bib-ft-00${n}-x.json`, { id: `bib-ft-00${n}`, titulo: "x", tipo: "fatia", pedido: "x" });
  g(ana, "add", "-A"); g(ana, "commit", "-qm", "início"); g(ana, "remote", "add", "origin", remoto); g(ana, "push", "-qu", "origin", "develop");
  exec("git", ["clone", "-q", remoto, bia]); configurar(bia); perfil(ana, "ana"); perfil(bia, "bia");
});
afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));
const o = (dir, mais = {}) => ({ projeto: dir, ...mais });
const publicaDaBia = (msg, l) => { mais(bia, l); g(bia, "commit", "-qam", msg); g(bia, "push", "-q"); };

test("gravar: de outra branch, com a árvore limpa, troca sem perguntar, avança a base, faz o commit só do pedido, publica com o sim e volta", () => {
  g(ana, "switch", "-qc", "feature/bib-ft-001-reservar"); publicaDaBia("bia", linha("bib-ft-002", "Da Bia"));
  let r = preparar([], o(ana), { exec });
  assert.equal(r.codigo, 0, r.texto); assert.match(r.texto, /bib-ft-003/); assert.match(ler(ana, BACK), /Da Bia/);
  mais(ana, linha("bib-ft-003", "Da Ana")); por(ana, "solto.txt", "não é do fluxo");
  r = commit("backlog: cadastro bib-ft-003", [BACK], o(ana), { exec });
  assert.equal(r.codigo, 0); assert.match(r.texto, /publique, pelo sim já dado no fluxo: npx sabia gravar publicar/); assert.doesNotMatch(r.texto, /pergunte/); assert.equal(g(ana, "show", "--name-only", "--format=", "HEAD"), BACK);
  r = publicar(o(ana), { exec });
  assert.equal(r.codigo, 0, r.texto); assert.match(r.texto, /de volta à feature/); assert.equal(g(ana, "branch", "--show-current"), "feature/bib-ft-001-reservar");
  assert.equal(g(ana, "rev-parse", "develop"), g(ana, "rev-parse", "origin/develop"));
});

test("gravar: a branch já mesclada e apagada no remoto não é para onde se volta; a que nunca foi publicada é", () => {
  g(ana, "switch", "-qc", "feature/x"); g(ana, "push", "-qu", "origin", "HEAD"); g(bia, "push", "-q", "origin", "--delete", "feature/x");
  assert.equal(preparar([], o(ana, { trocar: true }), { exec }).codigo, 0); mais(ana, linha("bib-ft-002", "Nova"));
  commit("bib-ft-001 concluir", [BACK], o(ana), { exec });
  assert.match(publicar(o(ana), { exec }).texto, /publicado na develop\na sessão fica na develop: a feature\/x já saiu do remoto/); assert.equal(g(ana, "branch", "--show-current"), "develop");
  g(ana, "switch", "-qc", "feature/y"); assert.equal(preparar([], o(ana, { trocar: true }), { exec }).codigo, 0);
  assert.match(voltarDaBase(o(ana), { exec }).texto, /de volta à feature\/y/);
});

test("gravar: o arquivo que o fluxo já escreveu vai junto na troca; alteração alheia para, sem trocar", () => {
  g(ana, "switch", "-qc", "feature/x"); por(ana, `${PLAN}/atas/bib-ata-01.md`, "ata"); por(ana, "alheio.txt", "x");
  let r = preparar([`${PLAN}/atas/bib-ata-01.md`], o(ana, { trocar: true }), { exec });
  assert.equal(r.codigo, 3); assert.match(r.texto, /alheio\.txt/); assert.equal(g(ana, "branch", "--show-current"), "feature/x");
  fs.rmSync(path.join(ana, "alheio.txt"));
  r = preparar([`${PLAN}/atas/bib-ata-01.md`], o(ana, { trocar: true }), { exec });
  assert.equal(r.codigo, 0, r.texto); assert.ok(fs.existsSync(path.join(ana, PLAN, "atas/bib-ata-01.md")));
  assert.match(voltarDaBase(o(ana), { exec }).texto, /de volta à feature\/x/);
});

test("gravar: commit local com o remoto à frente vai por rebase, com o sim, e fica com as duas linhas, a do remoto primeiro", () => {
  mais(ana, linha("bib-ft-009", "Local")); g(ana, "commit", "-qam", "local"); publicaDaBia("bia", linha("bib-ft-002", "Remota"));
  let r = preparar([], o(ana), { exec });
  assert.equal(r.codigo, 2); assert.match(r.texto, /rebase\)\?[\s\S]*--rebase/);
  r = preparar([], o(ana, { rebase: true }), { exec });
  assert.equal(r.codigo, 2, r.texto); assert.match(r.texto, /--publicar/);
  assert.ok(ler(ana, BACK).indexOf("Remota") < ler(ana, BACK).indexOf("Local")); assert.ok(!ler(ana, BACK).includes("<<<<"));
  r = preparar([], o(ana, { publicar: true }), { exec });
  assert.equal(r.codigo, 0, r.texto); assert.equal(g(ana, "rev-parse", "HEAD"), g(ana, "rev-parse", "origin/develop")); assert.equal(g(ana, "rev-list", "--merges", "HEAD"), "");
});

test("gravar: as duas pontas mudaram a mesma linha → para, e a base fica como estava", () => {
  const troca = (d, t) => fs.writeFileSync(path.join(d, BACK), ler(d, BACK).replace("Reservar livro", t));
  troca(ana, "Um"); g(ana, "commit", "-qam", "a"); troca(bia, "Outro"); g(bia, "commit", "-qam", "b"); g(bia, "push", "-q");
  const antes = g(ana, "rev-parse", "HEAD"), r = preparar([], o(ana, { rebase: true }), { exec });
  assert.equal(r.codigo, 3); assert.match(r.texto, /mesmo trecho/); assert.equal(g(ana, "rev-parse", "HEAD"), antes); assert.equal(g(ana, "status", "--porcelain"), "");
});

test("gravar: a base andou entre o commit e o push → põe em cima e publica, sem perguntar; id repetido volta para renumerar", () => {
  assert.equal(preparar([], o(ana), { exec }).codigo, 0);
  mais(ana, linha("bib-ft-002", "Da Ana")); assert.equal(commit("a", [BACK], o(ana), { exec }).codigo, 0);
  publicaDaBia("b", linha("bib-ft-002", "Da Bia"));
  const r = publicar(o(ana), { exec });
  assert.equal(r.codigo, 3); assert.match(r.texto, /bib-ft-002 já foi usado/); assert.match(r.texto, /bib-ft-003/);
  fs.writeFileSync(path.join(ana, BACK), ler(ana, BACK).replace("bib-ft-002 | Da Ana", "bib-ft-003 | Da Ana"));
  assert.equal(commit("renumera", [BACK], o(ana), { exec }).codigo, 0); assert.equal(publicar(o(ana), { exec }).codigo, 0);
});

test("gravar: não aceita o planejamento de outra equipe, a pasta toda nem commit de merge; a worktree do autopilot não grava", () => {
  fs.mkdirSync(path.join(ana, "t")); g(ana, "mv", PLAN, "t/bib"); fs.mkdirSync(path.join(ana, PLAN), { recursive: true }); g(ana, "mv", "t/bib", `${PLAN}/bib`);
  por(ana, ".sabia/config/agentes.json", { equipes: [equipe("bib", `${PLAN}/bib`), equipe("aco", ".sabia/planejamento/aco")], integracao: "integracao" });
  por(ana, ".sabia/planejamento/aco/backlog.md", CAB); g(ana, "add", "-A"); g(ana, "commit", "-qm", "duas"); g(ana, "push", "-q");
  por(ana, ".sabia/planejamento/aco/backlog.md", CAB + linha("aco-ft-001", "x"));
  let r = commit("x", [".sabia/planejamento/aco/backlog.md"], o(ana, { equipe: "bib" }), { exec });
  assert.equal(r.codigo, 3); assert.match(r.texto, /outra equipe/); assert.equal(g(ana, "diff", "--cached", "--name-only"), "");
  assert.throws(() => commit("x", ["."], o(ana, { equipe: "bib" }), { exec }), /cada arquivo/);
  g(ana, "checkout", "--", "."); g(ana, "switch", "-qc", "lado"); por(ana, "a.txt", "a"); g(ana, "add", "-A"); g(ana, "commit", "-qm", "lado"); g(ana, "switch", "-q", "develop"); g(ana, "merge", "-q", "--no-ff", "-m", "merge", "lado");
  r = preparar([], o(ana, { equipe: "bib" }), { exec });
  assert.equal(r.codigo, 3); assert.match(r.texto, /commit de merge/);
  g(ana, "worktree", "add", "-q", ".sabia/local/wt/bib-ft-001", "-b", "bib-ft-001");
  r = preparar([], o(path.join(ana, ".sabia/local/wt/bib-ft-001"), { equipe: "bib" }), { exec });
  assert.equal(r.codigo, 3); assert.match(r.texto, /Em aberto/);
});

test("gravar: o que foge das regras do backlog é recusado; o que já estava errado não segura o commit novo", () => {
  mais(ana, linha("bib-ft-002", "Sem quem pediu", "nova", { relator: "" })); const antes = g(ana, "rev-parse", "HEAD");
  let r = commit("backlog: cadastro bib-ft-002", [BACK], o(ana), { exec });
  assert.equal(r.codigo, 3); assert.match(r.texto, /backlog\.md · bib-ft-002: falta quem pediu/); assert.equal(g(ana, "rev-parse", "HEAD"), antes); assert.equal(g(ana, "diff", "--cached", "--name-only"), "");
  g(ana, "commit", "-qam", "à mão"); mais(ana, linha("bib-ft-003", "Certa"));
  r = commit("backlog: cadastro bib-ft-003", [BACK], o(ana), { exec });
  assert.equal(r.codigo, 0, r.texto);
});

test("gravar: --ficar não volta à branch anterior; sem mudança, nada a gravar; juntarAcrescimos recusa trecho com base", () => {
  g(ana, "switch", "-qc", "feature/x"); preparar([], o(ana, { trocar: true }), { exec }); mais(ana, linha("bib-ft-002", "x"));
  commit("x", [BACK], o(ana, { ficar: true }), { exec }); assert.equal(publicar(o(ana, { ficar: true }), { exec }).codigo, 0); assert.equal(g(ana, "branch", "--show-current"), "develop");
  const r = commit("x", [BACK], o(ana), { exec }); assert.equal(r.codigo, 0); assert.match(r.texto, /nada a gravar[\s\S]*feature\/x/);
  assert.equal(juntarAcrescimos("a\n<<<<<<< r\nb\n||||||| m\n=======\nc\n>>>>>>> l\nd"), "a\nb\nc\nd");
  assert.equal(juntarAcrescimos("<<<<<<< r\nb\n||||||| m\nx\n=======\nc\n>>>>>>> l"), null);
});

const entra = (p, fluxo, dir = ana, hoje = "2026-03-10") => entrada(p, { projeto: dir, fluxo, framework: FW }, { exec, hoje });

test("entrada: não registrado pergunta; o número do IB acha o item; terminal e papel param; o backlog é o do remoto", () => {
  assert.equal(entra("bib-ft-099", "sa-desenvolver.iniciar").codigo, 2);
  let r = entra("4567", "sa-desenvolver.iniciar"); assert.equal(r.codigo, 0, r.texto); assert.match(r.texto, /bib-ft-001 · fatia[\s\S]*branch: não existe[\s\S]*você: ana/);
  r = entra("bib-ft-001", "sa-desenvolver.iniciar", bia); assert.equal(r.codigo, 3); assert.match(r.texto, /quem tem desenvolvedor: Ana/);
  assert.equal(entra("bib-ft-001", "sa-especificar.elm", bia).codigo, 0, "produto passa onde o papel é especificador");
  publicaDaBia("b", linha("bib-ft-002", "Velha", "cancelada", { obs: "virou bib-ep-01" }));
  r = entra("BIB-FT-002", "sa-desenvolver.iniciar"); assert.equal(r.codigo, 3); assert.match(r.texto, /seguiu como bib-ep-01/);
  por(bia, "openspec/changes/archive/2026-03-09-bib-ft-004-feita/proposal.md", "x\n"); por(bia, ".sabia/planejamento/fatias/bib-ft-004-feita/status.json", JSON.stringify({ id: "bib-ft-004", titulo: "x" })); g(bia, "add", "-A"); publicaDaBia("c", linha("bib-ft-004", "Feita", "concluida")); g(ana, "pull", "-q");
  assert.match(entra("bib-ft-004", "sa-desenvolver.encerrar").texto, /spec: openspec\/changes\/archive\/\S+ \(já arquivada\) · trilha[\s\S]*está concluida/);
});

test("entrada: impedida pergunta e diz como liberar; com o prazo vencido, libera sem perguntar; o dono aparece", () => {
  mais(ana, linha("bib-ft-002", "Parada", "impedida", { resp: "bia", motivo: "espera a norma · por bib-ft-001 · desde 2026-03-01 · até 2026-03-20 · de aceita" }));
  g(ana, "commit", "-qam", "x");
  let r = entra("bib-ft-002", "sa-refinar.detalhar"); assert.equal(r.codigo, 2); assert.match(r.texto, /bib-ft-001 está elegivel[\s\S]*libero\?[\s\S]*status aceita/);
  r = entra("bib-ft-002", "sa-refinar.detalhar", ana, "2026-03-21"); assert.equal(r.codigo, 0); assert.match(r.texto, /venceu; não pergunte[\s\S]*responsável: bia, não você/);
});

test("entrada: no fluxo da branch, manda trocar sem perguntar, para com a árvore suja e com o item na worktree da IA autopilot", () => {
  g(ana, "branch", "feature/bib-ft-001-reservar");
  let r = entra("bib-ft-001", "sa-desenvolver.codificar"); assert.equal(r.codigo, 0); assert.doesNotMatch(r.texto, /pergunte/); assert.match(r.texto, /git switch feature\/bib-ft-001-reservar/);
  por(ana, "sujo.txt", "x"); r = entra("bib-ft-001", "sa-desenvolver.codificar"); assert.equal(r.codigo, 3); assert.match(r.texto, /sujo\.txt/); fs.rmSync(path.join(ana, "sujo.txt"));
  g(ana, "worktree", "add", "-q", ".sabia/local/wt/bib-ft-001", "feature/bib-ft-001-reservar");
  r = entra("bib-ft-001", "sa-desenvolver.codificar"); assert.equal(r.codigo, 3); assert.match(r.texto, /autopilot/);
  assert.equal(entra("bib-ft-001", "sa-desenvolver.codificar", path.join(ana, ".sabia/local/wt/bib-ft-001")).codigo, 0);
});

test("gravar: a marca do requisito que outro comando já acertou entra no commit; o texto mudado à mão, não", () => {
  const A = ".sabia/planejamento/requisitos/x/REG-x-01-a.md", B = ".sabia/planejamento/requisitos/x/REG-x-02-b.md", t = (mais, corpo) => `---\ntype: Regra\ntitle: A\n${mais}---\n${corpo}\n`;
  por(ana, A, t("", "um")); por(ana, B, t("", "dois")); g(ana, "add", "-A"); g(ana, "commit", "-qm", "req"); g(ana, "push", "-q");
  assert.equal(preparar([], o(ana), { exec }).codigo, 0);
  por(ana, A, t("em_alteracao: bib-ft-001\n", "um")); por(ana, B, t("", "mudado")); mais(ana, linha("bib-ft-002", "Da Ana"));
  assert.equal(commit("a", [BACK], o(ana), { exec }).codigo, 0);
  const sujos = g(ana, "status", "--porcelain"); assert.ok(!sujos.includes("REG-x-01"), sujos); assert.ok(sujos.includes("REG-x-02"), sujos);
});
