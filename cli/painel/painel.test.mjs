// node --test   (nesta pasta) — o painel com várias equipes (F11), com git e servidor de verdade.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { abrirPainel } from "./painel.mjs";
import { paginaHtml } from "./quadro.mjs";
import { remotoDe, roadmapCompleto } from "../situacao/remoto.mjs";
import { abrirAcompanhamento } from "./acompanhamento.mjs";
import { paginaDoRelatorio } from "./relatorio.mjs";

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

const CAB = `# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | depende de | relator | ib | tags | motivo | obs | entrou_em | concluida_em |\n${"|---".repeat(17)}|\n`;
const linha = (id, titulo, tipo, status, pai = "", release = "") => `| ${id} | ${titulo} | ${tipo} | ${status} | | | | ${pai} | ${release} | | ana | | | | | 2026-12-01 | |\n`;
const sprint = (n, inicio, fim, id) => `# 2026/Sprint ${n} · ${inicio} → ${fim}\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| ${id} | desenvolvimento | ana | | ${inicio} | |\n`;
const release = (nome, objetivos, inicio, fim) => `## ${nome}\n\n| Campo | Valor |\n|---|---|\n| Objetivos | ${objetivos} |\n| Início | ${inicio} |\n| Fim | ${fim} |\n| Concluída em | |\n\n`;
const equipe = (usuario) => ({ membros: [{ nome: usuario, usuario, ativo: true, produto: true, desenvolvedor: true }] });
const PERFIL = ".sabia/local/perfil.json", PERFIL_ANA = { usuario: "ana", equipes: ["cor", "pag"], ativa: "cor", autonomia: "IA supervisionada" };
const CFG = { equipes: [["cor", "Core"], ["pag", "Pagamentos"]].map(([s, nome]) => ({ sigla: s, nome, planejamento: `${PLAN}/${s}`, branch_base: `develop-${s}` })) };

before(() => {
  fs.mkdirSync(p);
  spawnSync("git", ["init", "-q", "--bare", "-b", "develop-cor", origem]);
  git("init", "-q", "-b", "develop-cor"); git("config", "user.email", "ana@x"); git("config", "user.name", "ana"); git("remote", "add", "origin", origem);
  grava({ ".sabia/config/agentes.json": CFG, ".gitignore": ".sabia/local/\n",
    [`${PLAN}/cor/backlog.md`]: CAB + linha("cor-ep-01", "Extrato", "épico", "fatiado", "", "R1") + linha("cor-ft-001", "Da COR", "fatia", "concluida", "cor-ep-01") + linha("cor-ft-002", "Outra", "fatia", "nova", "cor-ep-01"),
    [`${PLAN}/cor/equipe.json`]: equipe("ana"), [`${PLAN}/cor/roadmap.md`]: "# Roadmap\n\n" + release("R1", "extrato", "2026-11-02", "2027-01-29") + release("R2", "futuro", "2027-02-01", "2027-03-26"),
    [`${PLAN}/cor/acordos.json`]: { modo: "scrum", escopo: "aberto" },
    [`${PLAN}/cor/sprints/2026/sprint-23.md`]: sprint(23, "2026-11-23", "2026-12-04", "cor-ft-001"), [`${PLAN}/cor/sprints/2026/sprint-24.md`]: sprint(24, "2026-12-07", "2026-12-18", "cor-ft-002"),
    [`${PLAN}/pag/backlog.md`]: CAB + linha("pag-ft-007", "Da PAG", "fatia", "nova"), [`${PLAN}/pag/equipe.json`]: equipe("caio"), [`${PLAN}/pag/acordos.json`]: { modo: "scrum", escopo: "aberto" } });
  git("push", "-q", "-u", "origin", "develop-cor");
  // na base da PAG, no remoto, o roadmap que esta máquina não tem na pasta
  git("switch", "-qc", "develop-pag");
  grava({ [`${PLAN}/pag/roadmap.md`]: "# Roadmap\n\n" + release("P1", "pix", "2027-01-04", "2027-03-31"), [`${PLAN}/pag/backlog.md`]: CAB + linha("pag-ep-01", "Pix", "épico", "concluido", "", "P1") + linha("pag-ft-007", "Da PAG", "fatia", "nova") });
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
  // o filtro da release, o selo no card e o Gantt da aba Roadmap vão na página
  assert.match(html, /<button type="button" class="btn" id="rel-btn" popovertarget="rel-menu"/);
  assert.match(html, /navegador\/quadro\.mjs/);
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
  // as tags: a nova parecida só com a confirmação; o quadro e o item as mostram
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
  const { podeGravar } = await import("../projeto/quem.mjs");
  assert.match(podeGravar(p, exec, { usuario: "ana" }, "pag").motivo, /na branch develop-cor; o quadro da equipe pag grava só na develop-pag/);
});

test("F11 a review e a retrospectiva são de cada equipe, com as abas dela, e a sprint passada também abre", async () => {
  const q = await abrir();
  assert.equal((await pega(q, "/cor/review?sprint=x")).headers.get("location"), "/cor/review/?sprint=x");
  const h = await (await pega(q, "/cor/retrospectiva/")).text();
  assert.match(h, /<a href="\/cor\/">Quadro<\/a>.*<a href="\/cor\/#roadmap">Roadmap<\/a>.*<a href="\/cor\/retrospectiva\/" aria-current="page">/);
  assert.doesNotMatch(h, /Roadmap das equipes/);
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

test("F11 o Acompanhamento sai da base de cada equipe no remoto, com um fetch por minuto, numa página só de leitura", async () => {
  // outro exec, sem o que os testes de antes buscaram
  chamadas.length = 0;
  const q = await abrirAcompanhamento({ projeto: p, exec: (...a) => exec(...a), log: () => {}, porta: 0, agora });
  abertos.push(q);
  const { equipes: [cor, pag], hoje } = await dados(q, "/dados.json");
  await dados(q, "/dados.json");
  assert.equal(chamadas.filter((c) => c.startsWith("fetch")).length, 1);
  assert.equal(hoje, "2026-12-10");
  const h = await (await pega(q, "/")).text();
  assert.match(h, /<title>Acompanhamento · p<\/title>/);
  assert.match(h, /data-jan="mes".*data-jan="quinzena".*data-jan="semana"/s);
  // sozinho, não há painel para onde levar: sem o seletor de equipe
  assert.doesNotMatch(h, /<select id="equipe-sel"|"href":/);
  assert.match(h, /navegador\/acompanhamento\.mjs/);
  assert.equal((await pega(q, "/", { method: "POST" })).status, 405);
  // o painel da equipe não tem mais a rota do roadmap de todas
  const pn = await abrir();
  assert.equal((await pega(pn, "/cor/roadmap.json")).status, 404);
  // no painel, é a opção "Todas as equipes" do seletor, com o link de cada uma
  const t = await (await pega(pn, "/acompanhamento/")).text();
  assert.match(t, /<option value="\/acompanhamento" selected>Todas as equipes<\/option>/);
  assert.match(t, /"href":"\/pag\/"/);
  assert.equal((await pega(pn, "/acompanhamento")).status, 302);
  assert.match(await (await pega(pn, "/cor/")).text(), /<option value="\/acompanhamento">Todas as equipes<\/option>/);
  // o tipo de cada equipe e os números do período, do que está publicado
  assert.deepEqual([cor, pag].map((e) => [e.modo, e.escopo, e.acompanhamento.feitos, e.parados]), [["scrum", "aberto", 0, { total: 0, por_outra: 0, liberados: 0 }], ["scrum", "aberto", 0, { total: 0, por_outra: 0, liberados: 0 }]]);
  // R1: as 2 fatias do épico, 1 concluída; as datas vêm do arquivo
  assert.deepEqual(cor.roadmap.releases.map((r) => [r.release, r.inicio, r.fim, `${r.epicos.map((x) => x.id)}:${r.feitos}/${r.total}`]), [["R1", "2026-11-02", "2027-01-29", "cor-ep-01:1/2"], ["R2", "2027-02-01", "2027-03-26", ":0/0"]]);
  assert.deepEqual([cor.atualizada, cor.motivo], [true, null]);
  // da PAG, o que só está no remoto: a pasta desta máquina nem tem o roadmap.md
  assert.deepEqual(pag.roadmap.releases.map((r) => [r.release, r.epicos[0].titulo, r.fim]), [["P1", "Pix", "2027-03-31"]]);
  assert.ok(!fs.existsSync(path.join(p, PLAN, "pag/roadmap.md")));
});

test("F11 sem o remoto, a equipe aparece não atualizada, com o que a máquina tem, e as outras seguem", () => {
  const ler = () => roadmapCompleto(p, remotoDe(p, exec)).equipes.map((e) => [e.sigla, e.atualizada, e.motivo, e.roadmap?.releases.length ?? null]);
  git("update-ref", "-d", "refs/remotes/origin/develop-pag"); spawnSync("git", ["-C", origem, "branch", "-m", "develop-pag", "guardada"]);
  try { assert.deepEqual(ler(), [["cor", true, null, 2], ["pag", false, "a branch develop-pag não está no remoto: mostra a pasta desta máquina", null]]); }
  finally { spawnSync("git", ["-C", origem, "branch", "-m", "guardada", "develop-pag"]); git("fetch", "-q"); }
  git("remote", "set-url", "origin", path.join(raiz, "nao-existe"));
  try { assert.deepEqual(ler(), ["cor", "pag"].map((s, k) => [s, false, "sem acesso ao remoto: mostra o que esta máquina buscou da última vez", 2 - k])); }
  finally { git("remote", "set-url", "origin", origem); }
});

test("o projeto que muda de versão com o painel aberto: nada se lê nem se grava; a base de outra equipe na versão antiga não é lida", async () => {
  const q = await abrir({ equipe: "cor" }), f = ".sabia/instalacao.json";
  escrever(p, { [f]: { versao: "3.9.1", alvos: [], skills: {}, mcp: {} } });
  try {
    for (const rota of ["/", "/cor/", "/cor/dados.json"]) { const r = await pega(q, rota); assert.equal(r.status, 409, rota); assert.match(await r.text(), /formato do Sabiá 3\.9\.1/); }
    assert.equal((await pega(q, "/acao", { method: "POST", body: "{}" })).status, 409);
    await assert.rejects(abrir(), /rode npx sabia atualizar/);
  } finally { fs.rmSync(path.join(p, f)); }
  assert.equal((await pega(q, "/cor/")).status, 200);
  git("switch", "-q", "develop-pag"); grava({ [f]: { versao: "3.9.1", alvos: [], skills: {}, mcp: {} } }); git("push", "-q"); git("switch", "-q", "develop-cor");
  const { equipes: [cor, pag] } = roadmapCompleto(p, remotoDe(p, exec), { hoje: "2026-12-10" });
  assert.deepEqual([Boolean(cor.roadmap), pag.roadmap, pag.atualizada], [true, null, false]);
  assert.match(pag.motivo, /a branch develop-pag do remoto está no formato do Sabiá 3\.9\.1/);
});

test("gravar como o comando abre o painel, sem a data: a ação vira commit e push, e a pasta fica limpa para a próxima", async () => {
  const q = await abrir({ equipe: "cor", agora: undefined });
  const acao = async (corpo) => { const r = await pega(q, "/cor/acao", { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": q.token }, body: JSON.stringify(corpo) }); return [r.status, await r.json()]; };
  for (const titulo of ["Primeiro", "Segundo"]) {
    const [codigo, r] = await acao({ tipo: "criar", item: "épico", titulo, pedido: "o que se quer" });
    assert.equal(codigo, 200, r.erro);
    assert.deepEqual([git("log", "-1", "--format=%s"), git("status", "--porcelain"), git("rev-parse", "HEAD")], [`backlog: cadastro ${r.id}`, "", git("rev-parse", "origin/develop-cor")]);
  }
});

test("o endereço que não é um endereço recebe 400, e o painel e o acompanhamento seguem de pé", async () => {
  const pede = (porta, caminho) => new Promise((ok, erro) => http.get({ host: "127.0.0.1", port: porta, path: caminho }, (r) => { r.resume(); ok(r.statusCode); }).on("error", erro));
  const quadro = await abrir({ equipe: "cor" }), todas = await abrirAcompanhamento({ projeto: p, exec: (...a) => exec(...a), log: () => {}, porta: 0, agora });
  try {
    assert.deepEqual([await pede(todas.porta, "//"), await pede(todas.porta, "/")], [400, 200]);
    assert.deepEqual([await pede(quadro.porta, "/cor//"), await pede(quadro.porta, "/cor/")], [400, 200]);
  } finally { todas.fechar(); }
});

test("pela rede só se vê: a página, os dados e a review abrem, e nada grava, mesmo com o token certo", async (t) => {
  const ip = Object.values(os.networkInterfaces()).flat().find((i) => i && i.family === "IPv4" && !i.internal)?.address;
  if (!ip) return t.skip("a máquina não tem endereço de rede");
  const q = await abrir({ rede: true }), deFora = `http://${ip}:${q.porta}`, antes = git("rev-parse", "HEAD");
  const manda = (raizDoEndereco, rota, corpo) => fetch(raizDoEndereco + rota, { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": q.token }, body: JSON.stringify(corpo) });
  const { quadro } = await (await fetch(`${deFora}/cor/dados.json`)).json();
  assert.deepEqual([quadro.gravacao.ok, quadro.gravacao.motivo], [false, "pela rede, o quadro só mostra"]);
  assert.equal((await manda(deFora, "/cor/acao", { tipo: "impedir", id: "cor-ft-002", motivo: "x" })).status, 403);
  // a review: quem abriu inicia e publica; quem veio pela rede, não
  assert.match((await (await manda(deFora, "/cor/review/iniciar", {})).json()).erro, /iniciar é de quem abriu o painel/);
  assert.equal((await manda(`http://127.0.0.1:${q.porta}`, "/cor/review/iniciar", {})).status, 200);
  assert.match((await (await manda(deFora, "/cor/review/acao", { tipo: "publicar", nome: "Bia" })).json()).erro, /publicar é de quem abriu a cerimônia/);
  assert.equal(git("rev-parse", "HEAD"), antes);
  assert.equal((await dados(q, "/cor/dados.json")).quadro.gravacao.ok, true, "na própria máquina, o mesmo painel grava");
});

test("o nome do projeto e o das equipes saem escapados na página", () => {
  const html = paginaHtml({ sabia: "0", projeto: "a<b>", quadro: { config: { arquivo: "k.json" } }, equipe: { nome: "C<i>" }, painel: { base: "/c", equipes: [{ base: "/c", sigla: "c", nome: "C<i>" }, { base: "/d", sigla: "d", nome: "D" }] } });
  assert.ok(html.includes("<title>Quadro · a&#60;b&#62;</title>")); assert.doesNotMatch(html.replace(/<script id="dados"[^]*?<\/script>/, ""), /a<b>|C<i>/);
});

test("o burn-up em cenários: o bloco diz cenários, e não itens, no Feito, no Ritmo, no prazo vencido e na marca do que entrou", async () => {
  const { Worker } = await import("node:worker_threads");
  const codigo = `import { workerData, parentPort } from "node:worker_threads";
    const el = (x = {}) => ({ innerHTML: "", textContent: "", clientWidth: 1200, dataset: {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, ...x });
    const nos = { "#dados": el({ textContent: JSON.stringify({ quadro: { itens: [], colunas: [] }, documentos: { hoje: "2026-12-21" } }) }), "#telas": el() };
    Object.assign(globalThis, { document: { documentElement: el(), querySelector: (s) => nos[s] ?? null } });
    const { projetoFechado } = await import(workerData.modulo);
    parentPort.postMessage(workerData.Bs.map((B) => projetoFechado(B)));`;
  const per = [{ inicio: "2026-11-02", fim: "2026-11-15", nome: "02/11", longo: "a" }, { inicio: "2026-11-16", fim: "2026-12-27", nome: "16/11", longo: "b" }];
  const B = { unidade: "semana", unidade_de_conta: "cenário", prazo: "2026-12-18", periodos: per, atual: 1, pontos: [{ k: 0, em: "2026-11-15", feitos: 2, escopo: 7, pct: 28.6, entraram: 0 }, { k: 1, em: "2026-12-21", feitos: 5, escopo: 8, pct: 62.5, entraram: 1 }],
    plano: null, total: 8, feitos: 5, falta: 3, base: 7, crescimento: 0, escopo: { desde: "2026-11-02", antes: 7, mudancas: [] }, media: 2, previsao: null, farol: "vermelho", precisa: null, sem_fatias: [], corte: null };
  const [com, sem] = await new Promise((ok, falha) => new Worker(new URL(`data:text/javascript,${encodeURIComponent(codigo)}`), { workerData: { Bs: [B, { ...B, unidade_de_conta: undefined }], modulo: new URL("./navegador/telas/projeto-fechado.mjs", import.meta.url).href } }).once("message", ok).once("error", falha));
  assert.match(com, /5 de 8 cenários · faltam 3/); assert.match(com, /<small>cenários por semana<\/small>/); assert.match(com, /faltam 3 cenários\./); assert.match(com, /cenários que entraram depois do início/);
  assert.doesNotMatch(com, /\bitens\b/);
  assert.match(sem, /5 de 8 itens · faltam 3/); assert.match(sem, /itens que entraram depois do início/);
});

test("a release em cenários: a coluna diz os cenários, as fatias prontas e as regras sem fatia; fora disso, os itens", async () => {
  const { Worker } = await import("node:worker_threads");
  const codigo = `import { workerData, parentPort } from "node:worker_threads";
    const el = (x = {}) => ({ innerHTML: "", textContent: "", clientWidth: 1200, dataset: {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, ...x });
    const nos = { "#dados": el({ textContent: JSON.stringify({ quadro: { itens: [], colunas: [] }, documentos: { hoje: "2026-12-21" } }) }), "#telas": el() };
    Object.assign(globalThis, { document: { documentElement: el(), querySelector: (s) => nos[s] ?? null } });
    const { quadroDasReleases } = await import(workerData.modulo);
    parentPort.postMessage(workerData.Rs.map((r) => quadroDasReleases([r], [])));`;
  const its = [{ id: "pab-ft-001", tipo: "fatia", status: "concluida" }, { id: "pab-ft-002", tipo: "fatia", status: "nova" }, { id: "pab-bg-001", tipo: "bug", status: "nova" }];
  const r = { release: "R1", objetivos: [], itens: its, epicos: [], inicio: null, fim: null, cenarios: 5, concluidos: 2, fatias: 2, prontas: 1, semFatia: ["EMP-09"] }, { cenarios, concluidos, fatias, prontas, semFatia, ...sem } = r;
  const [com, um, fora] = await new Promise((ok, falha) => new Worker(new URL(`data:text/javascript,${encodeURIComponent(codigo)}`), { workerData: { Rs: [r, { ...r, semFatia: [], prontas: 2 }, sem], modulo: new URL("./navegador/telas/roadmap-itens.mjs", import.meta.url).href } }).once("message", ok).once("error", falha));
  assert.match(com, /2 de 5 cenários · 1 de 2 fatias prontas/); assert.match(com, /1 regra sem fatia/); assert.doesNotMatch(com, /de 3 itens/);
  assert.match(um, /2 de 2 fatias prontas/); assert.doesNotMatch(um, /sem fatia/);
  assert.match(fora, /1 de 3 itens/); assert.doesNotMatch(fora, /cenário/);
});

test("as perguntas da migração: a vencida diz vencida ao lado do ponto vermelho; a aberta e a respondida, não", async () => {
  const { Worker } = await import("node:worker_threads");
  const codigo = `import { workerData, parentPort } from "node:worker_threads";
    const el = (x = {}) => ({ innerHTML: "", textContent: "", clientWidth: 1200, dataset: {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, ...x });
    const nos = { "#dados": el({ textContent: JSON.stringify({ quadro: { itens: [], colunas: [] }, documentos: { hoje: "2027-01-10", migracao: workerData.migracao } }) }), "#telas": el() };
    Object.assign(globalThis, { document: { documentElement: el(), querySelector: (s) => nos[s] ?? null } });
    const { telaMigracao } = await import(workerData.modulo);
    parentPort.postMessage(telaMigracao());`;
  const p = (pergunta, ate, situacao, resposta = null) => ({ pergunta, dono: "bia", segura: [], ate, resposta, situacao });
  const migracao = { tipo: "migração", plan: ".sabia/planejamento", contas: {}, linhas: [], pontos: [], arquivos: {}, casas: {}, fora: [], descobertas: [], excecoes: [], md: {}, extracao: {}, perguntas: [p("A", "2027-01-05", "vencida"), p("B", "2027-02-01", "aberta"), p("C", "2027-01-01", "respondida", "sim")] };
  const h = await new Promise((ok, falha) => new Worker(new URL(`data:text/javascript,${encodeURIComponent(codigo)}`), { workerData: { migracao, modulo: new URL("./navegador/telas/migracao.mjs", import.meta.url).href } }).once("message", ok).once("error", falha));
  const linhas = h.slice(h.indexOf("<th>Pergunta</th>")).split("<tr>").slice(1);
  assert.match(linhas[0], /critico[^]*05\/01\/2027 · vencida/);
  assert.doesNotMatch(linhas[1], /vencida|critico/); assert.doesNotMatch(linhas[2], /vencida|critico/);
});

test("o burn-up em cenários: a dica do ponto diz cenários no que entrou e saiu; fora disso, itens", async () => {
  const { Worker } = await import("node:worker_threads");
  const codigo = `import { workerData, parentPort } from "node:worker_threads";
    const el = (x = {}) => ({ innerHTML: "", textContent: "", clientWidth: 1200, dataset: {}, style: {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, setAttribute() {}, ...x });
    const nos = { "#dados": el({ textContent: JSON.stringify({ quadro: { itens: [], colunas: [] }, documentos: { hoje: "2026-12-21" } }) }), "#telas": el() };
    Object.assign(globalThis, { document: { documentElement: el(), querySelector: (s) => nos[s] ?? null, createElement: () => el() } });
    const { dicaDo } = await import(workerData.modulo);
    parentPort.postMessage(workerData.Bs.flatMap((B) => [1, 2].map((k) => {
      let d = null;
      const alvo = { dataset: { k: String(k) }, getAttribute: () => "10" }, mira = el(), svg = { viewBox: { baseVal: { width: 600 } }, getBoundingClientRect: () => ({ width: 600 }) };
      const gr = { contains: () => true, append: (x) => { d = x; }, querySelector: (s) => (s === ".mira" ? mira : s === "svg" ? svg : s === ".burnup-d" ? d : null) };
      dicaDo(gr, B, { target: { closest: () => alvo } });
      return d.innerHTML;
    })));`;
  const per = ["a", "b", "c"].map((longo, k) => ({ inicio: `2026-11-0${k + 1}`, fim: `2026-11-0${k + 1}`, nome: longo, longo }));
  const pontos = [{ k: 0, em: "2026-11-01", feitos: 0, escopo: 7, pct: 0, entraram: 0 }, { k: 1, em: "2026-11-02", feitos: 1, escopo: 8, pct: 12.5, entraram: 1 }, { k: 2, em: "2026-11-03", feitos: 1, escopo: 6, pct: 16.7, entraram: -2 }];
  const B = { unidade: "semana", unidade_de_conta: "cenário", periodos: per, pontos, plano: null, total: 6 };
  const [ent, sai, entI, saiI] = await new Promise((ok, falha) => new Worker(new URL(`data:text/javascript,${encodeURIComponent(codigo)}`), { workerData: { Bs: [B, { ...B, unidade_de_conta: undefined }], modulo: new URL("./navegador/telas/burnup.mjs", import.meta.url).href } }).once("message", ok).once("error", falha));
  assert.match(ent, /Entrou 1 cenário$/); assert.match(sai, /Saíram 2 cenários/);
  assert.match(entI, /Entrou 1 item$/); assert.match(saiI, /Saíram 2 itens/);
});

test("o relatório: a página tem as seções, o estilo e o burn-up em SVG, sem precisar do servidor", async () => {
  const per = [{ inicio: "2026-11-02", fim: "2026-11-15", nome: "02/11", longo: "a" }, { inicio: "2026-11-16", fim: "2026-12-27", nome: "16/11", longo: "b" }];
  const B = { unidade: "semana", prazo: "2027-01-10", periodos: per, atual: 1, pontos: [{ k: 0, em: "2026-11-15", feitos: 2, escopo: 7, pct: 28.6, entraram: 0 }, { k: 1, em: "2026-12-21", feitos: 5, escopo: 8, pct: 62.5, entraram: 1 }], plano: null, previsao: { p50: "2027-01-05", p85: "2027-01-12" } };
  const relatorio = { cabecalho: { projeto: "a<b>", data: "2026-12-21", prazo: "2027-01-10", farol: "amarelo", situacao: "em risco" }, andou: { pct: 62.5, p50: "2027-01-05", p85: "2027-01-12", unidade: "itens", concluido_em: null },
    releases: [{ nome: "R1", frase: "o balcão empresta", prazo: null, fim: "2027-01-12", previsao: { p50: "2027-01-05", p85: "2027-01-12" }, pct: 60, marca: "em curso", alerta: null, concluida_em: null }],
    desde: "2026-12-14", entregues: [], pegando: [{ texto: "1 pergunta passou do prazo sem resposta", efeito: "segura a release R1" }], proximas: [] };
  const html = await paginaDoRelatorio({ relatorio, burnup: B, escopo: "fechado" });
  for (const t of ["Quanto andou", "As releases", "Entregue desde 14/12/2026", "O que está pegando", "As próximas releases", "em risco", "fim estimado 12/01/2027", "segura a release R1"]) assert.ok(html.includes(t), t);
  assert.ok(html.includes("<title>Relatório · a&#60;b&#62; · 21/12/2026</title>"));
  // aberta do disco: o estilo (com o da impressão) e o burn-up já vêm dentro, sem nada do servidor
  assert.match(html, /@media print/); assert.match(html, /<svg viewBox="0 0 900 250"/); assert.match(html, /prazo 10\/01/); assert.doesNotMatch(html, /\/_codigo\//);
  assert.doesNotMatch(await paginaDoRelatorio({ relatorio, burnup: null, escopo: "aberto" }), /<svg viewBox/);
});

test("o relatório no painel: /<equipe>/relatorio dá a página da equipe, o desde errado é recusado e a tela Roadmap tem o botão", async () => {
  const q = await abrir({ equipe: "cor" }), r = await pega(q, "/cor/relatorio?desde=2026-11-01");
  assert.equal(r.status, 200); const html = await r.text();
  assert.match(html, /<title>Relatório · p · 10\/12\/2026<\/title>/); assert.match(html, /Entregue desde 01\/11\/2026/); assert.match(html, /<td>R1<small> · em curso<\/small><\/td><td>extrato<\/td><td>29\/01\/2027/);
  assert.doesNotMatch(html, /cor-ft-|cor-ep-/);
  assert.equal((await pega(q, "/cor/relatorio?desde=ontem")).status, 400);
  const tela = fs.readFileSync(new URL("./navegador/telas/roadmap.mjs", import.meta.url), "utf8");
  assert.match(tela, /cab\(frase\(\), \.\.\.deOndeVem\(\)\) \+ botaoDoRelatorio\(\)/); assert.match(tela, /href="\$\{BASE\}\/relatorio"/);
});
