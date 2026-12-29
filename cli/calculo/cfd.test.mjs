import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { cfdDe, contagemDe, serieDe } from "./cfd.mjs";
import { metricasDoProjeto } from "./metricas.mjs";

const PLAN = ".sabia/planejamento", TMP = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-cfd-")), exec = (c, a, o) => spawnSync(c, a, { encoding: "utf8", ...o });
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
const backlog = (...ls) => `# Backlog\n\n| id | título | tipo | status |\n|---|---|---|---|\n${ls.map(([id, tipo, st]) => `| ${id} | T | ${tipo} | ${st} |\n`).join("")}`;
// as posições: concluída, impedida, em andamento, elegível, aceita, nova
const v = (o) => ["c", "i", "a", "e", "ac", "n"].map((k) => o[k] ?? 0);
function repo(nome) {
  const raiz = path.join(TMP, nome); fs.mkdirSync(raiz);
  const git = (em, ...a) => { const r = exec("git", ["-C", raiz, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { env: { ...process.env, GIT_AUTHOR_DATE: `${em}T12:00:00Z`, GIT_COMMITTER_DATE: `${em}T12:00:00Z`, TZ: "UTC" } }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  git("2026-01-01", "init", "-q", "-b", "main");
  const gravar = (em, texto, dir = PLAN) => { fs.mkdirSync(path.join(raiz, dir), { recursive: true }); fs.writeFileSync(path.join(raiz, dir, "backlog.md"), texto); git(em, "add", "-A"); git(em, "commit", "-q", "-m", em); };
  return { raiz, git, gravar };
}

test("cfd: conta fatias e bugs por etapa; épico, sustentação e cancelada ficam fora", () => {
  const t = backlog(["pab-ft-001", "fatia", "concluida"], ["pab-ft-002", "bug", "em-andamento"], ["pab-ft-003", "fatia", "cancelada"], ["pab-ep-01", "épico", "em-andamento"], ["pab-at-001", "sustentação", "nova"], ["pab-ft-004", "fatia", "impedida"], ["pab-ft-005", "fatia", ""]);
  assert.deepEqual(contagemDe(t), v({ c: 1, a: 1, i: 1, n: 1 }));
  assert.deepEqual(contagemDe(t.replaceAll("\n", "\r\n")), contagemDe(t));
  assert.deepEqual(contagemDe(backlog()), v({}));  // a tabela vazia é zero; sem a tabela, não há o que contar
  assert.equal(contagemDe("# outra coisa\n"), null);
});

test("cfd: vale o último retrato do dia, e o dia sem commit repete o anterior", () => {
  const a = v({ n: 1 }), b = v({ n: 2 });
  assert.deepEqual(serieDe([{ em: "2026-02-27", q: a }, { em: "2026-03-02", q: b }], "2026-03-03"), { inicio: "2026-02-27", dias: [a, a, a, b, b] });
  assert.equal(serieDe([], "2026-03-03"), null);
});

test("cfd no git: dois commits no dia, dia sem commit, cancelamento, a pasta que mudou de lugar e o merge", () => {
  const { raiz, git, gravar } = repo("a"), F = (n, st) => [`pab-ft-00${n}`, "fatia", st];
  gravar("2026-03-02", backlog(F(1, "nova")), "planejamento");
  gravar("2026-03-02", backlog(F(1, "aceita"), F(2, "nova")), "planejamento");
  // a pasta muda, sem mexer no texto
  fs.mkdirSync(path.join(raiz, ".sabia"), { recursive: true }); git("2026-03-04", "mv", "planejamento", PLAN); git("2026-03-04", "commit", "-q", "-m", "move");
  // uma branch com um backlog velho, juntada depois: vale a linha principal
  git("2026-03-04", "checkout", "-q", "-b", "pab-ft-001"); fs.writeFileSync(path.join(raiz, "x.txt"), "x"); git("2026-03-05", "add", "-A"); git("2026-03-05", "commit", "-q", "-m", "código");
  git("2026-03-05", "checkout", "-q", "main");
  gravar("2026-03-05", backlog(F(1, "em-andamento"), F(2, "cancelada")));
  git("2026-03-06", "merge", "-q", "--no-ff", "-m", "merge", "pab-ft-001");
  const atual = backlog(F(1, "concluida"), F(2, "cancelada")), hoje = "2026-03-07", r = cfdDe(raiz, { plan: PLAN, base: "main", atual, hoje, exec });
  assert.equal(r.inicio, "2026-03-02");
  assert.deepEqual(r.dias, [v({ ac: 1, n: 1 }), v({ ac: 1, n: 1 }), v({ ac: 1, n: 1 }), v({ a: 1 }), v({ a: 1 }), v({ c: 1 })]);
  assert.equal(r.aviso, null);
  assert.deepEqual(r.etapas.map((e) => e.nome), ["Concluída", "Impedida", "Em andamento", "Elegível", "Aceita", "Nova"]);
  // a cópia rasa começa onde o histórico dela começa, e diz isso
  const raso = path.join(TMP, "raso"); assert.equal(exec("git", ["clone", "-q", "--depth", "1", `file://${raiz}`, raso]).status, 0);
  const s = cfdDe(raso, { plan: PLAN, base: "main", atual, hoje, exec });
  assert.equal(s.inicio, "2026-03-06");
  assert.match(s.aviso, /--unshallow/);
});

test("cfd: sem git, sem histórico e sem o backlog", () => {
  const raiz = path.join(TMP, "sem"); fs.mkdirSync(raiz);
  const op = { plan: PLAN, atual: backlog(["pab-ft-001", "fatia", "nova"]), hoje: "2026-03-07" };
  assert.match(cfdDe(raiz, { ...op, exec: () => ({ status: 128, stdout: "" }) }).aviso, /não está no git/);
  assert.equal(cfdDe(raiz, { ...op, atual: null, exec }), null);
  assert.equal(cfdDe(raiz, op), null);
  const { raiz: novo, gravar } = repo("novo"); gravar("2026-03-07", op.atual);
  const r = cfdDe(novo, { ...op, base: "main", exec });
  assert.deepEqual([r.inicio, r.dias.length], ["2026-03-07", 1]);
  assert.match(r.aviso, /a partir de amanhã/);
});

test("cfd: o commit novo aparece sem reler os antigos, e a sabia metricas traz o campo", () => {
  const { raiz, gravar } = repo("b"), F = (st) => backlog(["pab-ft-001", "fatia", st]);
  gravar("2026-03-02", F("nova"));
  let lidos = 0; const conta = (c, a, o) => { if (a.includes("cat-file")) lidos += o.input.trim().split("\n").length; return exec(c, a, o); }, ler = (hoje) => cfdDe(raiz, { plan: PLAN, base: "main", atual: fs.readFileSync(path.join(raiz, PLAN, "backlog.md"), "utf8"), hoje, exec: conta });
  ler("2026-03-03"); ler("2026-03-03"); assert.equal(lidos, 1);
  gravar("2026-03-04", F("aceita"));
  assert.deepEqual(ler("2026-03-05").dias, [v({ n: 1 }), v({ n: 1 }), v({ ac: 1 }), v({ ac: 1 })]); assert.equal(lidos, 2);
  fs.writeFileSync(path.join(raiz, PLAN, "acordos.json"), JSON.stringify({ modo: "kanban" })); fs.writeFileSync(path.join(raiz, PLAN, "kanban.md"), "# Kanban\n");
  assert.equal("cfd" in metricasDoProjeto({ projeto: raiz, agora: new Date("2026-03-05T12:00:00Z") }), false);  // só a pedido
  assert.deepEqual(metricasDoProjeto({ projeto: raiz, agora: new Date("2026-03-05T12:00:00Z"), exec }).cfd.dias.at(-1), v({ ac: 1 }));
});
