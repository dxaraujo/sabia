// node --test   (nesta pasta) — o painel com várias equipes (F11), com git e servidor de verdade.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { abrirPainel } from "./painel.mjs";
import { fimDaPrevisao, remotoDe, roadmapDeTodas } from "./remoto.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-painel-")), origem = path.join(raiz, "origem.git"), p = path.join(raiz, "p"), PLAN = ".sabia/planejamento";
const agora = new Date("2026-12-10T12:00:00Z"), abertos = [], chamadas = [];
// o git de verdade; as outras ferramentas (glab) não existem no teste
const exec = (cmd, a, o = {}) => { chamadas.push(a.slice(2).join(" ")); return cmd === "git" ? spawnSync(cmd, a, { encoding: "utf8", ...o }) : { status: 1, stdout: "", stderr: "" }; };
const git = (...a) => { const r = spawnSync("git", ["-C", p, ...a], { encoding: "utf8" }); assert.equal(r.status, 0, `${a.join(" ")}: ${r.stderr}`); return r.stdout.trim(); };
const escrever = (base, arquivos) => { for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true }); fs.writeFileSync(path.join(base, f), typeof c === "string" ? c : JSON.stringify(c)); } };
const grava = (arquivos, m = "x") => { escrever(p, arquivos); git("add", "-A"); git("commit", "-qm", m); };
const abrir = async (o = {}) => { const q = await abrirPainel({ projeto: p, exec, log: () => {}, porta: 0, agora, terminal: { detectar: () => ({ disponivel: false, motivo: "nao-encontrado" }), clis: [] }, ...o }); abertos.push(q); return q; };
const pega = (q, rota, o = {}) => fetch(new URL(rota, q.url), { redirect: "manual", ...o });
const dados = async (q, rota) => (await pega(q, rota)).json();

const CAB = "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n";
const linha = (id, titulo, tipo, status, pai = "") => `| ${id} | ${titulo} | ${tipo} | ${status} | | | | ${pai} | ana | | | | 2026-12-01 | |\n`;
const sprint = (n, inicio, fim, id) => `# 2026/Sprint ${n} · ${inicio} → ${fim}\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| ${id} | desenvolvimento | ana | | ${inicio} | |\n`;
const roadmap = (...ls) => `# Roadmap\n\n| Release | Objetivo | Épicos | Previsão |\n|---|---|---|---|\n${ls.map((l) => `| ${l.join(" | ")} |\n`).join("")}`;
const equipe = (usuario) => ({ membros: [{ nome: usuario, usuario, ativo: true, produto: true, desenvolvedor: true }] });
const PERFIL = ".sabia/local/perfil.json", PERFIL_ANA = { usuario: "ana", equipes: ["cor", "pag"], ativa: "cor", autonomia: "IA supervisionada" };
const CFG = { equipes: [["cor", "Core"], ["pag", "Pagamentos"]].map(([s, nome]) => ({ sigla: s, nome, planejamento: `${PLAN}/${s}`, branch_base: `develop-${s}` })), ids_com_sigla: true };

before(() => {
  fs.mkdirSync(p);
  spawnSync("git", ["init", "-q", "--bare", "-b", "develop-cor", origem]);
  git("init", "-q", "-b", "develop-cor"); git("config", "user.email", "ana@x"); git("config", "user.name", "ana"); git("remote", "add", "origin", origem);
  grava({ ".sabia/config/agentes.json": CFG, ".gitignore": ".sabia/local/\n",
    [`${PLAN}/cor/backlog.md`]: CAB + linha("cor-ep-01", "Extrato", "épico", "fatiado") + linha("cor-ft-001", "Da COR", "fatia", "concluida", "cor-ep-01") + linha("cor-ft-002", "Outra", "fatia", "nova", "cor-ep-01"),
    [`${PLAN}/cor/equipe.json`]: equipe("ana"), [`${PLAN}/cor/roadmap.md`]: roadmap(["R1", "extrato", "cor-ep-01", "2026/Sprint 25"], ["R2", "futuro", "a moldar (sa-refinar.moldar)", ""]),
    [`${PLAN}/cor/sprints/2026/sprint-23.md`]: sprint(23, "2026-11-23", "2026-12-04", "cor-ft-001"), [`${PLAN}/cor/sprints/2026/sprint-24.md`]: sprint(24, "2026-12-07", "2026-12-18", "cor-ft-002"),
    [`${PLAN}/pag/backlog.md`]: CAB + linha("pag-ft-007", "Da PAG", "fatia", "nova"), [`${PLAN}/pag/equipe.json`]: equipe("caio") });
  git("push", "-q", "-u", "origin", "develop-cor");
  // na base da PAG, no remoto, o roadmap que esta máquina não tem na pasta
  git("switch", "-qc", "develop-pag");
  grava({ [`${PLAN}/pag/roadmap.md`]: roadmap(["P1", "pix", "pag-ep-01", "2027-03-31"]), [`${PLAN}/pag/backlog.md`]: CAB + linha("pag-ep-01", "Pix", "épico", "concluido") + linha("pag-ft-007", "Da PAG", "fatia", "nova") });
  git("push", "-q", "-u", "origin", "develop-pag"); git("switch", "-q", "develop-cor");
  escrever(p, { [PERFIL]: PERFIL_ANA });
});
after(() => { for (const q of abertos) q.fechar(); fs.rmSync(raiz, { recursive: true, force: true }); });

test("F11 cada equipe no seu endereço: abre na do --equipe, o seletor, o quadro e a base de cada uma; o item acha a equipe pela sigla", async () => {
  const q = await abrir({ equipe: "COR" });
  const r = await pega(q, "/?x=1");
  assert.deepEqual([r.status, r.headers.get("location")], [302, "/cor/?x=1"]);
  assert.equal((await pega(q, "/pag")).headers.get("location"), "/pag/");
  assert.equal((await pega(q, "/review/")).headers.get("location"), "/cor/review/");
  const [cor, pag] = [await dados(q, "/cor/dados.json"), await dados(q, "/PAG/dados.json")];
  assert.deepEqual([cor.equipe.sigla, cor.quadro.itens.map((c) => c.id), cor.painel.base], ["cor", ["cor-ep-01", "cor-ft-001", "cor-ft-002"], "/cor"]);
  assert.deepEqual([pag.equipe.sigla, pag.quadro.itens.map((c) => c.id), pag.painel.equipes.map((e) => e.base)], ["pag", ["pag-ft-007"], ["/cor", "/pag"]]);
  // grava só na base da equipe exibida, e quem está nela sai do equipe.json dela
  assert.equal(cor.quadro.gravacao.ok, true, cor.quadro.gravacao.motivo);
  assert.deepEqual([pag.quadro.gravacao.ok, pag.quadro.gravacao.usuario], [false, null]);
  const html = await (await pega(q, "/pag/")).text();
  assert.match(html, /<select id="equipe-sel"[^>]*><option value="\/cor">Core \(cor\)<\/option><option value="\/pag" selected>Pagamentos \(pag\)<\/option>/);
  // o item é um endereço só, e os links dele voltam ao quadro da equipe dele
  const item = await (await pega(q, "/item/pag-ft-007")).text();
  assert.match(item, /<a href="\/pag\/">Quadro Kanban<\/a><span>p · Pagamentos<\/span>/);
  assert.match(item, /"base":"\/pag"/);
  assert.match(item, /triar a pag-ft-007/);  // o comando copiado vai com o id completo
  const acao = (rota, corpo) => pega(q, rota, { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": q.token }, body: JSON.stringify(corpo) });
  // a gravação sem equipe no endereço é recusada; a de outra base diz por quê
  assert.equal((await acao("/acao", { tipo: "impedir", id: "cor-ft-002" })).status, 403);
  const fora = await acao("/pag/acao", { tipo: "impedir", id: "pag-ft-007", motivo: "x" });
  assert.equal(fora.status, 400);
  const feito = await (await acao("/cor/acao", { tipo: "criar", item: "fatia", titulo: "Nova", pedido: "x" })).json();
  assert.equal(feito.ok, true, feito.erro);
  assert.match(git("show", `origin/develop-cor:${PLAN}/cor/backlog.md`), /cor-ft-003/);
  // as tags: a coluna entra no backlog antigo; a nova parecida só com a confirmação; o quadro e o item as mostram
  const tag = await (await acao("/cor/acao", { tipo: "etiquetar", id: "cor-ft-002", tags: "Extrato, legado" })).json();
  assert.deepEqual([tag.ok, tag.commit], [true, "backlog: tags cor-ft-002"]);
  const parecida = await (await acao("/cor/acao", { tipo: "etiquetar", id: "cor-ft-003", tags: "extratos" })).json();
  assert.match(parecida.erro, /"extratos" parece "extrato"/);
  assert.equal((await (await acao("/cor/acao", { tipo: "etiquetar", id: "cor-ft-003", tags: "extratos", confirmadas: ["extratos"] })).json()).ok, true);
  const { quadro } = await dados(q, "/cor/dados.json");
  assert.deepEqual([quadro.itens.find((c) => c.id === "cor-ft-002").tags, quadro.tags_parecidas], [["extrato", "legado"], [{ de: "extratos", para: "extrato", motivo: "singular-plural" }]]);
  assert.match(await (await pega(q, "/item/cor-ft-002")).text(), /<a class="tag" href="\/cor\/#tag=extrato">extrato<\/a>/);
  const junta = await (await acao("/cor/acao", { tipo: "juntar-tags", de: "extratos", para: "extrato" })).json();
  assert.deepEqual([junta.ok, junta.commit], [true, "backlog: tags extratos → extrato"]);
  assert.match(git("show", `origin/develop-cor:${PLAN}/cor/backlog.md`), /\| ib \| tags \| motivo \|[\s\S]*\| cor-ft-003 \|[^\n]*\| extrato \|/);
});

test("F11 a base certa no motivo, para quem é das duas equipes", async () => {
  const { podeGravar } = await import("./acoes.mjs");
  assert.match(podeGravar(p, exec, { usuario: "ana" }, "pag").motivo, /na branch develop-cor; o quadro da equipe pag grava só na develop-pag/);
});

test("F11 a review e a retrospectiva são de cada equipe, com as abas dela, e a sprint passada também abre", async () => {
  const q = await abrir();
  assert.equal((await pega(q, "/cor/review?sprint=x")).headers.get("location"), "/cor/review/?sprint=x");
  const h = await (await pega(q, "/cor/retrospectiva/")).text();
  assert.match(h, /<a href="\/cor\/">Quadro<\/a>.*<a href="\/cor\/#roadmaps">Roadmap das equipes<\/a>.*<a href="\/cor\/retrospectiva\/" aria-current="page">/);
  assert.match(h, /<span>p · cor<\/span>/);
  // na branch de outra base: a sprint passada é da equipe do endereço, não da ativa
  git("switch", "-q", "develop-pag");
  try { assert.equal((await pega(q, `/cor/review/?sprint=${encodeURIComponent("2026/Sprint 23")}`)).status, 200); } finally { git("switch", "-q", "develop-cor"); }
  assert.match(await (await pega(q, "/pag/review/")).text(), /role="alert"/);  // a PAG não tem sprint: diz o que falta
});

test("F11 sem o --equipe, a página inicial pergunta, com a ativa do perfil marcada; a escolha leva à equipe", async () => {
  const logs = [], q = await abrir({ log: (x) => logs.push(String(x)) });
  assert.match(logs.at(-1), /^Painel do projeto p \(escolha a equipe na página\):[^\n]*\n\n {2}http:\/\/127\.0\.0\.1:\d+\/\n$/);
  const h = await (await pega(q, "/")).text();
  assert.match(h, /De qual equipe\?.*<select name="equipe" autofocus><option value="cor" selected>Core \(cor\)<\/option><option value="pag">Pagamentos \(pag\)<\/option><\/select>/s);
  assert.equal((await pega(q, "/?equipe=PAG")).headers.get("location"), "/pag/");
  assert.match(await (await pega(q, "/?equipe=xyz")).text(), /De qual equipe\?/);
  // o endereço da equipe vale direto, e a review sem equipe também pergunta
  assert.equal((await pega(q, "/pag/")).status, 200);
  assert.match(await (await pega(q, "/review/")).text(), /De qual equipe\?/);
  const logsCom = [];
  await abrir({ equipe: "pag", log: (x) => logsCom.push(String(x)) });
  assert.match(logsCom.at(-1), /^Painel do projeto p da equipe pag:[^\n]*\n\n {2}http:\/\/127\.0\.0\.1:\d+\/pag\/\n$/);
  await assert.rejects(abrir({ equipe: "xyz" }), /--equipe xyz: não é equipe do projeto/);
});

test("F11 sem perfil, a página inicial pergunta sem nada marcado; a sigla igual a uma rota ganha outro prefixo", async () => {
  git("switch", "-qc", "solta"); fs.rmSync(path.join(p, PERFIL));
  const cfg = path.join(p, ".sabia/config/agentes.json"), antes = fs.readFileSync(cfg, "utf8");
  try {
    const q = await abrir();
    const h = await (await pega(q, "/")).text();
    assert.match(h, /De qual equipe\?.*<option value="cor">Core \(cor\)<\/option><option value="pag">Pagamentos \(pag\)<\/option>/s);
    assert.equal((await pega(q, "/pag/")).status, 200);
    fs.writeFileSync(cfg, JSON.stringify({ ...CFG, equipes: [{ ...CFG.equipes[0], sigla: "item" }, CFG.equipes[1]] }));
    const i = await abrir({ equipe: "item" });
    assert.equal((await pega(i, "/")).headers.get("location"), "/equipe-item/");
    assert.equal((await pega(i, "/equipe-item/")).status, 200);
  } finally { fs.writeFileSync(cfg, antes); escrever(p, { [PERFIL]: PERFIL_ANA }); git("switch", "-q", "develop-cor"); git("branch", "-qD", "solta"); }
});

test("F11 o roadmap de todas sai da base de cada equipe no remoto, com um fetch por minuto", async () => {
  // outro exec, sem o que os testes de antes buscaram; o quadro, ao abrir, já faz o fetch que o roadmap aproveita
  chamadas.length = 0;
  const q = await abrir({ exec: (...a) => exec(...a) });
  const { equipes: [cor, pag] } = await dados(q, "/cor/roadmap.json");
  await dados(q, "/pag/roadmap.json");
  assert.equal(chamadas.filter((c) => c.startsWith("fetch")).length, 1);
  // R1: a sprint 25 ainda não existe; a conta sai da 24
  assert.deepEqual(cor.releases.map((r) => [r.release, r.fatias, r.concluidas, r.quando]), [["R1", 2, 1, { data: "2027-01-01", estimada: true }], ["R2", 0, 0, null]]);
  assert.deepEqual([cor.atualizada, cor.motivo], [true, null]);
  // da PAG, o que só está no remoto: a pasta desta máquina nem tem o roadmap.md
  assert.deepEqual(pag.releases.map((r) => [r.release, r.marca, r.epicos[0].titulo, r.quando]), [["P1", "concluída", "Pix", { data: "2027-03-31", estimada: false }]]);
  assert.ok(!fs.existsSync(path.join(p, PLAN, "pag/roadmap.md")));
});

test("F11 sem o remoto, a equipe aparece não atualizada, com o que a máquina tem, e as outras seguem", () => {
  const ler = () => roadmapDeTodas(p, remotoDe(p, exec)).equipes.map((e) => [e.sigla, e.atualizada, e.motivo, e.releases?.length ?? null]);
  git("update-ref", "-d", "refs/remotes/origin/develop-pag"); spawnSync("git", ["-C", origem, "branch", "-m", "develop-pag", "guardada"]);
  try { assert.deepEqual(ler(), [["cor", true, null, 2], ["pag", false, "a branch develop-pag não está no remoto: mostra a pasta desta máquina", null]]); }
  finally { spawnSync("git", ["-C", origem, "branch", "-m", "guardada", "develop-pag"]); git("fetch", "-q"); }
  git("remote", "set-url", "origin", path.join(raiz, "nao-existe"));
  try { assert.deepEqual(ler(), ["cor", "pag"].map((s, k) => [s, false, "sem acesso ao remoto: mostra o que esta máquina buscou da última vez", 2 - k])); }
  finally { git("remote", "set-url", "origin", origem); }
});

test("F11 o fim da previsão: a sprint que existe, a conta das seguintes com a virada do ano, a data escrita e o que não dá para saber", () => {
  const sp = [{ ano: 2026, n: 25, inicio: "2026-12-14", fim: "2026-12-25" }, { ano: 2026, n: 24, inicio: "2026-11-30", fim: "2026-12-11" }];
  const f = (x, s = sp) => { const r = fimDaPrevisao(x, s); return r && `${r.data}${r.estimada ? " ≈" : ""}`; };
  assert.deepEqual([f("2026/Sprint 24"), f("2026/Sprint 26"), f("2027/Sprint 01"), f("2027/Sprint 3"), f("até 2027-02-10")], ["2026-12-11", "2027-01-08 ≈", "2027-01-22 ≈", "2027-02-19 ≈", "2027-02-10"]);
  assert.deepEqual([f("2026/Sprint 40"), f("2025/Sprint 01"), f("no verão"), f(null), f("2026/Sprint 26", [])], [null, null, null, null, null]);
});
