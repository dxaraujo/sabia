// node --test   (nesta pasta) — os quatro projetos de exemplo (modo × escopo) e, sobre eles, o JS do cliente das telas
// num DOM falso: cada aba desenha sem erro e sem `undefined` nem `NaN`; o burn-up só em kanban + fechado.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { after, before, test } from "node:test";
import { documentosDoProjeto } from "../conferencia/documentos.mjs";
import { gerarExemplos } from "../exemplos.mjs";
import { lerCronograma } from "../calculo/cronograma.mjs";
import { paginaHtml } from "../painel/quadro.mjs";
import { abrirPainel } from "../painel/painel.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { telasDe } from "../painel/navegador/abas.mjs";

const HOJE = "2026-12-21", agora = new Date(`${HOJE}T12:00:00Z`), pasta = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-exemplos-"));
const exec = (cmd, a, o = {}) => (cmd === "git" ? spawnSync(cmd, a, { encoding: "utf8", ...o }) : { status: 1, stdout: "", stderr: "" });
const TIPOS = [["scrum-aberto", "scrum", "aberto"], ["scrum-fechado", "scrum", "fechado"], ["kanban-aberto", "kanban", "aberto"], ["kanban-fechado", "kanban", "fechado"]];
const PLAN = ".sabia/planejamento", em = (nome, ...f) => path.join(pasta, nome, ...f);
before(() => { gerarExemplos(pasta, { hoje: HOJE, skills: false }); });
after(() => fs.rmSync(pasta, { recursive: true, force: true }));

/** Desenha todas as telas do projeto com o código do navegador, num DOM de mentira. Cada projeto roda no seu worker: os módulos
 *  leem os dados da página ao carregar. → { aba: html } */
function telasDesenhadas(estado) {
  const codigo = `import { workerData, parentPort } from "node:worker_threads";
    const el = (x = {}) => ({ innerHTML: "", textContent: "", hidden: false, scrollTop: 0, dataset: {}, firstChild: { textContent: "" }, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, ...x });
    const { estado, abas, modulo } = workerData, nos = { "#dados": el({ textContent: estado }), "#abas": el(), "#telas": el(), "#onde": el() }, ouvintes = {};
    Object.assign(globalThis, { location: { hash: "" }, addEventListener: (t, f) => { ouvintes[t] = f; }, document: { documentElement: el(), querySelector: (s) => nos[s] ?? null } });
    Object.defineProperty(globalThis, "localStorage", { value: { getItem: (k) => (k === "sabia-roadmap" ? "lista" : null), setItem() {} } });
    await import(modulo);
    parentPort.postMessage(Object.fromEntries(abas.map((aba) => { location.hash = "#" + aba; ouvintes.hashchange(); return [aba, nos["#telas"].innerHTML]; })));`;
  const workerData = { estado: JSON.stringify(estado), abas: telasDe(estado.documentos).map(([id]) => id), modulo: new URL("../painel/navegador/telas.mjs", import.meta.url).href };
  return new Promise((ok, falha) => new Worker(new URL(`data:text/javascript,${encodeURIComponent(codigo)}`), { workerData }).once("message", ok).once("error", falha));
}

for (const [nome, modo, escopo] of TIPOS)
  test(`exemplo ${nome}: os arquivos do modo, o status sem furo e todas as telas desenhadas`, async () => {
    const projeto = em(nome), st = statusDoProjeto({ projeto, exec, agora }), kanban = modo === "kanban";
    st.documentos = documentosDoProjeto(projeto, st.quadro.itens, { agora });
    const d = JSON.parse(JSON.stringify(st.documentos)), a = JSON.parse(fs.readFileSync(em(nome, PLAN, "acordos.json"), "utf8"));
    assert.deepEqual([a.modo, a.escopo], [modo, escopo]);
    assert.deepEqual(["kanban.md", "sprints", "historico-de-entregas.md", "regras-aprendidas.md"].map((f) => fs.existsSync(em(nome, PLAN, f))), [kanban, !kanban, !kanban, !kanban]);
    assert.deepEqual(d.roadmap.avisos ?? [], []);
    // há histórico para prever: nenhuma release aberta com itens fica sem data
    assert.ok(d.metricas.fluxo.periodos.length >= (kanban ? 12 : 8));
    assert.ok(d.roadmap.releases.some((r) => r.previsao?.data), "sem previsão");
    if (!kanban) {
      const fechadas = fs.readdirSync(em(nome, PLAN, "sprints"), { recursive: true }).filter((f) => f.endsWith(".md")).sort().slice(0, -1);
      assert.equal(fechadas.length, 8);
      for (const f of fechadas) assert.match(fs.readFileSync(em(nome, PLAN, "sprints", f), "utf8"), /## Review\n\n- [^]*## Retro\n\n- [^]*## Métricas\n\n- Medida em/);
    }
    const telas = await telasDesenhadas(st);
    assert.deepEqual(Object.keys(telas), ["entregas", "roadmap", "equipe", "backlog", "regras", "acordos", "projeto"]);
    for (const [id, html] of Object.entries(telas)) {
      assert.ok(html.length > 500, `${id}: vazia`);
      assert.doesNotMatch(html, /undefined|NaN|\[object Object\]/, id);
    }
    // a tela Backlog abre nos itens, com as subabas nesta ordem
    assert.deepEqual([...telas.backlog.matchAll(/data-sub="(\w+)" aria-selected="(\w+)">([^ ]+) /g)].map((m) => m.slice(1).join(" ")), ["itens true Itens", "atas false Atas", "requisitos false Requisitos", "glossario false Glossário"]);
    // o burn-up do projeto, no Roadmap, só no escopo fechado
    assert.equal(/data-burnup/.test(telas.roadmap), escopo === "fechado");
    assert.ok(!/data-burnup/.test(telas.entregas));
    // as precedências e o cronograma, só no fechado: o grafo, o período de cada item e o planejado pela linha de base
    const fechado = escopo === "fechado", X = d.precedencias;
    // as setas entre as releases são as do roadmap.md, nos dois escopos
    assert.deepEqual(d.roadmap.setas.map((s) => `${s.de}>${s.para}`).sort(), ["R1>R2", "R2>R3", "R3.1>R3.2"]);
    assert.match(telas.roadmap, /data-setas=/);
    assert.deepEqual([/data-grafo/.test(telas.roadmap), /Planejado para/.test(telas.roadmap), Boolean(X), fs.existsSync(em(nome, PLAN, "cronograma.md"))], Array(4).fill(fechado));
    if (fechado) {
      assert.deepEqual([X.avisos, X.ciclo], [[], false]);
      assert.ok(X.critico.itens > 5 && X.itens.filter((i) => !i.concluida).every((i) => i.periodo && i.folga >= 0));
      assert.ok(d.burnup.plano.length > 10 && d.burnup.linha_de_base.itens === d.burnup.base && d.burnup.previsao.p85 >= X.critico.fim);
      // o que entrou depois da linha de base, com quem, e a lista do que sairia só quando a previsão passa do prazo
      assert.ok(d.burnup.crescimento > 0 && d.burnup.escopo.mudancas.length > 5 && d.burnup.escopo.mudancas.every((x) => x.quem));
      assert.match(telas.roadmap, /O que mudou no escopo desde/);
      assert.equal(/sairiam do escopo/.test(telas.roadmap), d.burnup.farol !== "verde");
      // nenhum item é planejado antes de quem ele espera
      const c = lerCronograma(fs.readFileSync(em(nome, PLAN, "cronograma.md"), "utf8")), ini = (i) => c.onde.get(i)?.inicio;
      for (const i of X.itens) for (const q of i.deps) if (ini(i.id) && ini(q)) assert.ok(ini(q) <= ini(i.id), `${i.id} antes de ${q}`);
    }
    // Entregas: o ritmo e a lista por sprint ou por semana, a barra dos requisitos só no fechado; as Métricas não são mais aba
    assert.match(telas.entregas, new RegExp(kanban ? "Semana a semana" : "Sprint a sprint"));
    assert.deepEqual([/Previsto × feito/.test(telas.entregas), /Volta da revisão/.test(telas.entregas)], [!kanban, kanban]);
    if (kanban) assert.doesNotMatch(telas.entregas.replace(/<[^>]+>/g, " "), /sprint|reservad/i);
    assert.equal(/class="requisitos-b"/.test(telas.entregas), fechado && d.requisitos.linhas.length + d.requisitos.no_elm > 0);
    assert.match(telas.roadmap, fechado ? /Vamos terminar no prazo/ : /Vamos cumprir a release/);
    // no kanban, cada linha concluída do kanban.md está numa semana só
    if (kanban) assert.equal(d.metricas.sprints.reduce((q, s) => q + s.resumo.concluidas, 0), fs.readFileSync(path.join(projeto, PLAN, "kanban.md"), "utf8").split("\n").filter((l) => /^\| [a-z]+-/.test(l) && (l.match(/\d{4}-\d\d-\d\d/g) ?? []).length === 2).length);
    // o topo diz o tipo do projeto, e a tela Projeto explica
    assert.match(paginaHtml(st), new RegExp(`class="tipo-p"[^>]*>${kanban ? "Kanban" : "Scrum"} · Escopo ${escopo}${escopo === "fechado" ? "<span>· prazo \\d\\d/\\d\\d/\\d{4}</span>" : ""}</a>`));
    assert.equal(/Meta e prazo/.test(telas.projeto), escopo === "fechado");
    assert.equal(git(projeto, "status", "--porcelain"), "");
  });
const git = (p, ...a) => exec("git", ["-C", p, ...a]).stdout.trim();

test("sabia equipe diz o modo, o escopo e o arquivo das linhas do trabalho", () => {
  const roda = (nome) => JSON.parse(spawnSync(process.execPath, [fileURLToPath(new URL("../sabia.mjs", import.meta.url)), "equipe", "--json", "--projeto", em(nome)], { encoding: "utf8" }).stdout);
  const k = roda("kanban-fechado"), c = roda("scrum-aberto");
  assert.ok(k.meta && /^\d{4}-\d\d-\d\d$/.test(k.prazo));
  assert.deepEqual([k.modo, k.escopo, k.trabalho], ["kanban", "fechado", `${PLAN}/kanban.md`]);
  assert.deepEqual([c.modo, c.escopo], ["scrum", "aberto"]);
  assert.match(c.trabalho, /\/sprints\/\d{4}\/sprint-\d\d\.md$/);
});

test("sabia cronograma: valida, recusa o que não cabe, refaz sem mexer na linha de base e só grava com --gravar", () => {
  const p = fs.mkdtempSync(path.join(pasta, "cron-")), roda = (...a) => { const r = spawnSync(process.execPath, [fileURLToPath(new URL("../sabia.mjs", import.meta.url)), "cronograma", ...a, "--projeto", p], { encoding: "utf8" }); return { ...r, tudo: r.stdout + r.stderr }; };
  fs.cpSync(em("kanban-fechado"), p, { recursive: true });
  const BL = path.join(p, PLAN, "backlog.md"), CR = path.join(p, PLAN, "cronograma.md"), antes = fs.readFileSync(CR, "utf8"), bl = fs.readFileSync(BL, "utf8"), base = (t) => t.slice(t.indexOf("## Linha de base"));
  assert.equal(roda("--validar").status, 0);
  assert.deepEqual([roda("--propor").status, /refazer/.test(roda("--propor").tudo)], [1, true]);
  // o item novo no backlog deixa o cronograma para trás; refazer o inclui, e a linha de base fica
  const nova = bl.split("\n").find((l) => l.startsWith("| fol-ft-047 ")).replace("fol-ft-047", "fol-ft-099").replace("fol-ft-046", "fol-ft-047");
  fs.writeFileSync(BL, bl.replace(/(\| fol-ft-047 [^\n]*\n)/, `$1${nova}\n`));
  assert.match(roda("--validar").tudo, /fol-ft-099/);
  assert.match(roda("--refazer").tudo, /fol-ft-099[^]*nada foi gravado/);
  assert.equal(fs.readFileSync(CR, "utf8"), antes);
  assert.equal(roda("--refazer", "--gravar").status, 0);
  const depois = fs.readFileSync(CR, "utf8");
  assert.ok(lerCronograma(depois).onde.get("fol-ft-099").inicio >= lerCronograma(depois).onde.get("fol-ft-047").inicio);
  assert.equal(base(depois), base(antes));
  // a linha de base só troca por quem tem produto
  const PF = path.join(p, ".sabia/local/perfil.json"), pf = fs.readFileSync(PF, "utf8");
  fs.writeFileSync(PF, pf.replace("sara.viana", "vitor.leal"));
  assert.match(roda("--refazer", "--nova-base", "--gravar").tudo, /só troca por quem tem produto/);
  assert.equal(fs.readFileSync(CR, "utf8"), depois);
  fs.writeFileSync(PF, pf);
  assert.equal(roda("--refazer", "--nova-base", "--gravar").status, 0);
  assert.match(fs.readFileSync(CR, "utf8"), /\*\*Linha de base:\*\* 2026-12-/);
  fs.writeFileSync(CR, depois);
  // o ciclo: sai com 1 e não grava
  fs.writeFileSync(BL, bl.replace(/(\| fol-ft-035 [^\n]*?)fol-ft-020/, "$1fol-ft-047"));
  for (const o of [["--validar"], ["--refazer", "--gravar"]]) { const r = roda(...o); assert.equal(r.status, 1, o[0]); assert.match(r.tudo, /ciclo: /); }
  assert.equal(fs.readFileSync(CR, "utf8"), depois);
  // sem o arquivo, só o --propor
  fs.writeFileSync(BL, bl); fs.rmSync(CR);
  assert.equal(roda("--refazer").status, 1);
  assert.equal(roda("--propor", "--gravar").status, 0);
  assert.ok(lerCronograma(fs.readFileSync(CR, "utf8")).base.itens > 0);
});

test("painel: no kanban a review e a retrospectiva levam ao quadro; no scrum a página delas mostra o conteúdo", async () => {
  for (const [nome, kanban] of [["kanban-aberto", true], ["scrum-aberto", false]]) {
    const logs = [], q = await abrirPainel({ projeto: em(nome), exec, agora, porta: 0, log: (x) => logs.push(String(x)), terminal: { detectar: () => ({ disponivel: false, motivo: "nao-encontrado" }), clis: [] } });
    try {
      assert.equal(/a review e a retrospectiva/.test(logs.at(-1)), !kanban);
      const primeira = fs.existsSync(em(nome, PLAN, "sprints")) ? `?sprint=${encodeURIComponent(chaves(nome)[0])}` : "";
      for (const c of ["review", "retrospectiva"]) {
        const r = await fetch(`${q.url}${c}/${primeira}`, { redirect: "manual" });
        if (kanban) { assert.deepEqual([r.status, r.headers.get("location")], [302, "/"]); continue; }
        // o CSS das telas esconde #ciclo, .barra e #lista fora do quadro: a página da cerimônia tem de se dizer quadro
        assert.match(await r.text(), /<html [^>]*data-tela="quadro"/);
      }
    } finally { q.fechar(); await q.fechou; }
  }
});
const chaves = (nome) => fs.readdirSync(em(nome, PLAN, "sprints"), { recursive: true }).filter((f) => f.endsWith(".md")).sort().map((f) => fs.readFileSync(em(nome, PLAN, "sprints", f), "utf8").match(/^# (\d{4}\/Sprint \d+)/)[1]);
