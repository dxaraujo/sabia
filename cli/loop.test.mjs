// node --test   (nesta pasta) — o loop do item (loop.mjs e os comandos sabia loop): tentativas, passo interrompido,
// retomada, o disjuntor (tentativas, horas, reprovações, paralelo), a validação contra o framework e o resumo.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { apagar, errosDoLoop, fechar, iniciar, iso, lerLoop, linhaExecucao, mostrar, paradaDoLoop, resumo, revisaoDaExecucao, revisaoDoLoop, rodandoNoAutopilot } from "./loop.mjs";
import { revisaoDosItens } from "./metricas.mjs";
import * as s from "./sabia.mjs";
import { statusDoProjeto } from "./status.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let raiz, proj, fw;

function escrever(base, arquivos) {
  for (const [f, c] of Object.entries(arquivos)) {
    fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true });
    fs.writeFileSync(path.join(base, f), typeof c === "string" ? c : JSON.stringify(c));
  }
  return base;
}
const mestre = (d) => `---\n${JSON.stringify(d)}\n---\n# ${d.fluxo}\n`;

/** Um framework mínimo: o plano, a codificação (com a tarefa no subagente e as chamadas de papel), a edição do elm/. */
function framework() {
  return escrever(path.join(raiz, "fw"), {
    "plugin.json": { name: "sabia", version: "3.0.2" },
    "fluxo/sa-plano/plano/plano.md": mestre({ fluxo: "plano", dono: "sa-desenvolvedor", passos: [{ id: "ler" }, { id: "seguir", saidas: { "plano aprovado": "→ sa-desenvolver.codificar" } }] }),
    "fluxo/sa-desenvolver/codificar/codificar.md": mestre({ fluxo: "codificar", dono: "sa-desenvolvedor", passos: [
      { id: "ler" },
      { id: "tarefa", subagente: true, saidas: { "ainda há tarefa": "tarefa", "todas as tarefas marcadas": "revisar", "precisa da pessoa": "fim" } },
      { id: "revisar", chama: "sa-revisar.revisar", saidas: { "corrige: tarefas [R<n>]": "tarefa", "AMBIENTE sem o sim de seguir": "fim" } },
      { id: "verificar", chama: "sa-verificar.verificar", saidas: { "REJEITADO: o ❌ vira tarefa": "tarefa" } },
      { id: "rito", removivel: true },
      { id: "mr", apelidos: ["as-built"], saidas: { "esperando a revisão": "fim" } }] }),
    "fluxo/sa-plano/replanejar/replanejar.md": mestre({ fluxo: "replanejar", dono: "sa-desenvolvedor", passos: [{ id: "atualizar" }, { id: "revisar", chama: "sa-revisar.revisar", saidas: { "achado corrige: ajusta de novo": "atualizar" } }] }),
    "fluxo/sa-desenvolver/iniciar/iniciar.md": mestre({ fluxo: "iniciar", dono: "sa-desenvolvedor", passos: [{ id: "atribuicao" }, { id: "pasta" }] }),
    "fluxo/sa-desenvolver/encerrar/encerrar.md": mestre({ fluxo: "encerrar", dono: "sa-desenvolvedor", passos: [{ id: "merge", saidas: { "sem o sim ao merge": "fim" } }, { id: "conferir" }, { id: "worktree" }] }),
    "fluxo/sa-revisar/revisar/revisar.md": mestre({ fluxo: "revisar", dono: "subagente", passos: [{ id: "ler" }] }),
    "fluxo/sa-verificar/verificar/verificar.md": mestre({ fluxo: "verificar", dono: "subagente", passos: [{ id: "casos" }] }),
    "fluxo/sa-especificar/elm/elm.md": mestre({ fluxo: "elm", dono: "sa-especificador", passos: [{ id: "editar", subagente: true }, { id: "aprovar", saidas: { "aprovado": "fim" } }] }),
  });
}

const BACKLOG = "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
  + "| pab-ft-031 | Um | fatia | em-andamento | | M | ana | | a | | | | | |\n| pab-ft-032 | Dois | fatia | em-andamento | | P | bia | | a | | | | | |\n| pab-ft-033 | Três | bug | em-andamento | | P | bia | | a | | | | | |\n";
const statusMd = (fase, autonomia) => `# Status\n\n| Campo | Valor |\n|---|---|\n| Fase | ${fase} |\n| Trilha | completo |\n| Autonomia | ${autonomia} |\n`;

/** O projeto com uma equipe, o backlog, os acordos e, para cada id em `wt`, a worktree com o status.md da spec. */
function projeto({ disjuntor = { tentativas: 3, horas: 4 }, wt = {} } = {}) {
  const p = escrever(path.join(raiz, "proj"), {
    ".sabia/config/agentes.json": { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], ids_com_sigla: true },
    ".sabia/planejamento/backlog.md": BACKLOG,
    ".sabia/planejamento/acordos.json": { disjuntor },
  });
  for (const [id, [fase, autonomia]] of Object.entries(wt)) escrever(p, { [`.sabia/local/wt/${id}/.kiro/specs/${id}-x/status.md`]: statusMd(fase, autonomia) });
  return p;
}

/** O git de mentira: a raiz do git é a pasta pedida, e a branch é `feature/<pasta>`. */
const exec = (cmd, args) => {
  const dir = args[args.indexOf("-C") + 1];
  if (args.includes("--show-toplevel")) return { status: 0, stdout: `${dir}\n` };
  if (args.includes("--show-current")) return { status: 0, stdout: `feature/${path.basename(dir)}\n` };
  return { status: 1, stdout: "" };
};
const em = (id) => path.join(proj, ".sabia/local/wt", id);
const hora = (h, m = 0) => new Date(Date.UTC(2026, 11, 18, h, m));
/** Abre e fecha passos com o relógio dado; `o` vale para todos. */
const ini = (id, o, h) => iniciar(id, { framework: fw, projeto: em(id), ...o }, { exec, agora: h });
const fec = (id, o, h) => fechar(id, { framework: fw, projeto: em(id), ...o }, { exec, agora: h });
const ler = (id) => lerLoop(proj, id);

beforeEach(() => {
  raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-loop-"));
  fw = framework();
});
afterEach(() => fs.rmSync(raiz, { recursive: true, force: true }));

test("loop: o primeiro passo cria o arquivo na raiz do projeto (também da worktree), com o status, a Fase, a branch, a autonomia do fluxo e o disjuntor", () => {
  proj = projeto({ wt: { "pab-ft-031": ["implementando", "IA supervisionada"] } });
  const r = ini("pab-ft-031", { fluxo: "sa-desenvolver.codificar", passo: "tarefa", tarefa: "1.2", subagente: "sa-desenvolver.codificar.tarefa" }, hora(13));
  assert.equal(r.codigo, 0);
  assert.match(r.texto, /\.sabia\/local\/loop-pab-ft-031\.json: sa-desenvolver\.codificar\.tarefa aberto \(tentativa 1\)/);
  assert.ok(fs.existsSync(path.join(proj, ".sabia/local/loop-pab-ft-031.json")) && !fs.existsSync(path.join(em("pab-ft-031"), ".sabia/local/loop-pab-ft-031.json")));
  const l = JSON.parse(fs.readFileSync(path.join(proj, ".sabia/local/loop-pab-ft-031.json"), "utf8"));
  assert.equal(l.$schema, "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/loop.schema.json");
  assert.deepEqual(errosDoLoop(l), []);
  assert.deepEqual({ ...l, $schema: undefined, fluxos: undefined }, { $schema: undefined, id: "pab-ft-031", pasta: ".sabia/local/wt/pab-ft-031", branch: "feature/pab-ft-031",
    status: "em-andamento", fase: "implementando", disjuntor: { tentativas: 3, horas: 4, reprovacoes: 2, paralelo: 1 }, fluxos: undefined });
  assert.deepEqual(l.fluxos, [{ fluxo: "sa-desenvolver.codificar", autonomia: "IA supervisionada", tentativas: [{ n: 1, retomada: false, teto: null, passos: [
    { passo: "tarefa", tarefa: "1.2", fase: "implementando", subagente: "sa-desenvolver.codificar.tarefa", inicio: iso(hora(13)), fim: null, saida: null, fecho: null }] }] }]);
  assert.match(l.fluxos[0].tentativas[0].passos[0].inicio, /^2026-12-18T\d{2}:00:00[+-]\d{2}:\d{2}$/);
  // fechar grava o fim e a saída; o próximo passo segue na mesma tentativa, e a passagem a outro fluxo e a volta também
  assert.equal(fec("pab-ft-031", { saida: "todas as tarefas marcadas" }, hora(13, 40)).codigo, 0);
  ini("pab-ft-031", { fluxo: "sa-desenvolver.codificar", passo: "revisar", subagente: "sa-revisar.revisar" }, hora(14));
  assert.match(fec("pab-ft-031", { saida: "corrige: tarefas [R<n>]", fecho: "VEREDITO: REVISAR" }, hora(14, 10)).texto, /revisar fechado \(0h10\) → corrige/);
  ini("pab-ft-031", { fluxo: "sa-plano.plano", passo: "seguir" }, hora(14, 20));
  fec("pab-ft-031", { saida: "plano aprovado" }, hora(14, 30));
  ini("pab-ft-031", { fluxo: "sa-desenvolver.codificar", passo: "tarefa", tarefa: "R1" }, hora(15));
  const d = ler("pab-ft-031");
  assert.deepEqual(d.fluxos.map((f) => [f.fluxo, f.autonomia, f.tentativas.length]), [["sa-desenvolver.codificar", "IA supervisionada", 1], ["sa-plano.plano", "IA supervisionada", 1]]);
  assert.deepEqual(d.fluxos[0].tentativas[0].passos.map((p) => [p.passo, p.tarefa, p.saida]), [["tarefa", "1.2", "todas as tarefas marcadas"], ["revisar", null, "corrige: tarefas [R<n>]"], ["tarefa", "R1", null]]);
});

test("loop: tentativa nova depois da saída com destino fim e depois do passo que caiu; o interrompido não conta nas horas", () => {
  proj = projeto({ wt: { "pab-ft-031": ["implementando", "IA supervisionada"] } });
  const c = { fluxo: "sa-desenvolver.codificar" };
  ini("pab-ft-031", { ...c, passo: "tarefa" }, hora(10));
  fec("pab-ft-031", { saida: "precisa da pessoa" }, hora(11));  // → fim: a tentativa terminou
  ini("pab-ft-031", { ...c, passo: "tarefa" }, hora(12));        // a sessão cai neste passo
  const r = ini("pab-ft-031", { ...c, passo: "ler" }, hora(14));
  assert.match(r.texto, /tentativa 3; o passo anterior ficou interrompido/);
  fec("pab-ft-031", {}, hora(14, 30));
  const l = ler("pab-ft-031");
  assert.deepEqual(l.fluxos[0].tentativas.map((t) => [t.n, t.passos.map((p) => `${p.passo}:${p.fim ? "fechado" : "aberto"}`)]), [[1, ["tarefa:fechado"]], [2, ["tarefa:aberto"]], [3, ["ler:fechado"]]]);
  const m = mostrar("pab-ft-031", { framework: fw, projeto: proj }, { exec }).texto;
  assert.match(m, /tarefa {2}\S+ · ⚠ interrompido/);
  assert.match(m, /passo interrompido \(a sessão caiu\): sa-desenvolver\.codificar\.tarefa — não conta nas horas/);
  assert.match(m, /^sa-desenvolver\.codificar · IA supervisionada$/m);
  assert.match(m, /disjuntor \(só vale na IA autopilot do desenvolvimento\): 3\/3 tentativas em sa-desenvolver\.codificar · 1h30 de 4h · 0\/2 reprovações seguidas · paralelo 1/);
  assert.equal(resumo("pab-ft-031", { framework: fw, projeto: proj }, { exec }).texto, "| Execução | 3 tentativas · 1h30 · 0 reprovações · teto: — |");
  // fora da IA autopilot o loop registra e não para: 3 tentativas de 3, e o passo seguinte abre
  assert.equal(ini("pab-ft-031", { ...c, passo: "tarefa" }, hora(15, 10)).codigo, 0);
  const j = JSON.parse(mostrar("pab-ft-031", { framework: fw, projeto: proj, json: true }, { exec }).texto);
  assert.deepEqual([j.calculado.tentativas, j.calculado.horas, j.calculado.interrompidos, j.calculado.rodando], [3, 1.5, ["sa-desenvolver.codificar.tarefa"], true]);
  // o fechar sem passo aberto da sessão atual fecha o mais recente aberto
  fec("pab-ft-031", {}, hora(15, 40));
  assert.equal(ler("pab-ft-031").fluxos[0].tentativas[2].passos[1].fim, iso(hora(15, 40)));
  // com --fluxo, fecha o passo aberto desse fluxo, não o mais recente de outro
  ini("pab-ft-031", { ...c, passo: "ler" }, hora(16));
  ini("pab-ft-031", { fluxo: "sa-especificar.elm", passo: "editar", subagente: "sa-especificar.elm.editar", autonomia: "IA supervisionada" }, hora(16, 10));
  assert.match(fec("pab-ft-031", { fluxo: "sa-desenvolver.codificar" }, hora(16, 20)).texto, /sa-desenvolver\.codificar\.ler fechado \(0h20\)/);
  assert.match(fec("pab-ft-031", { fluxo: "sa-desenvolver.codificar" }, hora(16, 30)).texto, /codificar\.tarefa fechado/);  // o interrompido
  assert.throws(() => fec("pab-ft-031", { fluxo: "sa-desenvolver.codificar" }, hora(16, 40)), /não tem passo aberto em sa-desenvolver\.codificar/);
  assert.equal(ler("pab-ft-031").fluxos.find((f) => f.fluxo === "sa-especificar.elm").tentativas[0].passos[0].fim, null);
});

test("loop: a validação contra o framework e os overrides do projeto (fluxo, passo, saída, fecho, subagente, tarefa, autonomia)", () => {
  proj = projeto({ wt: { "pab-ft-031": ["implementando", "IA supervisionada"] } });
  escrever(proj, { ".sabia/fluxo/sa-desenvolver/codificar/codificar.md": '---\n{"remover": ["rito"], "inserir": [{"id": "metricas", "depois": "mr"}]}\n---\n',
    ".sabia/fluxo/sa-desenvolver/codificar/passos/metricas.md": "---\n{}\n---\n## Entrada\n" });
  const c = { fluxo: "sa-desenvolver.codificar" }, erro = (o, rx) => assert.throws(() => ini("pab-ft-031", { ...c, ...o }, hora(10)), rx, JSON.stringify(o));
  erro({ fluxo: "sa-desenvolver.nada", passo: "ler" }, /fluxo sa-desenvolver\.nada não existe no Sabiá instalado/);
  erro({ passo: "nada" }, /o passo nada não é de sa-desenvolver\.codificar: ler, tarefa, revisar, verificar, mr, metricas/);
  erro({ passo: "rito" }, /o passo rito não é de sa-desenvolver\.codificar neste projeto \(removido no \.sabia\/fluxo\/\)/);
  erro({ passo: "revisar", subagente: "sa-verificar.verificar" }, /--subagente "sa-verificar\.verificar": o passo sa-desenvolver\.codificar\.revisar lança só sa-revisar\.revisar/);
  erro({ passo: "ler", subagente: "sa-desenvolver.codificar.ler" }, /o passo sa-desenvolver\.codificar\.ler não lança subagente/);
  erro({ passo: "tarefa", tarefa: "T-1" }, /--tarefa "T-1": o número da tarefa \(N\.M\) ou R<n>/);
  erro({ passo: "ler", autonomia: "autopilot" }, /--autonomia "autopilot": use "IA supervisionada", "IA autopilot", "manual"/);
  erro({ passo: "ler", fluxo: undefined }, /diga o fluxo/);
  erro({ passo: undefined }, /diga o passo/);
  assert.throws(() => iniciar("nada", { framework: fw, projeto: proj, ...c, passo: "ler" }, { exec }), /diga o id do item/);
  assert.throws(() => iniciar("pab-ft-099", { framework: fw, projeto: proj, ...c, passo: "ler" }, { exec }), /pab-ft-099 não está no \.sabia\/planejamento\/backlog\.md/);
  assert.equal(ini("pab-ft-031", { ...c, passo: "metricas" }, hora(10)).codigo, 0);  // o passo inserido pelo projeto vale
  assert.throws(() => fec("pab-ft-031", { saida: "qualquer" }, hora(11)), /o passo sa-desenvolver\.codificar\.metricas não tem saídas/);
  fec("pab-ft-031", {}, hora(11));
  ini("pab-ft-031", { ...c, passo: "mr" }, hora(12));
  assert.throws(() => fec("pab-ft-031", { saida: "esperando" }, hora(13)), /use uma chave exata das saídas de sa-desenvolver\.codificar\.mr: "esperando a revisão"/);
  assert.throws(() => fec("pab-ft-031", { fecho: "VEREDITO: APROVADO" }, hora(13)), /--fecho: só no passo com o subagente sa-revisar\.revisar ou sa-verificar\.verificar \(o aberto é sa-desenvolver\.codificar\.mr, sem subagente\)/);
  fec("pab-ft-031", {}, hora(13));
  ini("pab-ft-031", { ...c, passo: "verificar", subagente: "sa-verificar.verificar" }, hora(14));
  assert.throws(() => fec("pab-ft-031", { fecho: "VEREDITO: APROVADO" }, hora(15)), /--fecho "VEREDITO: APROVADO": use a linha exata, "VERIFICACAO: ACEITO", "VERIFICACAO: REJEITADO", "VERIFICACAO: AMBIENTE"/);
  assert.equal(fec("pab-ft-031", { fecho: "VERIFICACAO: ACEITO" }, hora(15)).codigo, 0);
  assert.throws(() => fec("pab-ft-031", {}, hora(16)), /não tem passo aberto/);
  // sem status.md (trivial), a autonomia na primeira vez; depois, a do loop, que não troca
  assert.throws(() => ini("pab-ft-032", { ...c, passo: "ler", projeto: proj }, hora(10)), /sem o status\.md da spec na pasta \., diga a autonomia na primeira vez/);
  assert.equal(ini("pab-ft-032", { ...c, passo: "ler", projeto: proj, autonomia: "manual" }, hora(10)).codigo, 0);
  fec("pab-ft-032", { projeto: proj }, hora(11));
  assert.equal(ini("pab-ft-032", { fluxo: "sa-plano.plano", passo: "ler", projeto: proj }, hora(12)).codigo, 0);  // outro fluxo do desenvolvimento: a mesma
  assert.equal(ler("pab-ft-032").fluxos[1].autonomia, "manual");
  assert.throws(() => ini("pab-ft-032", { ...c, passo: "ler", projeto: proj, autonomia: "IA autopilot" }, hora(13)), /a autonomia de pab-ft-032 em sa-desenvolver\.codificar é "manual" e não troca/);
  // o arquivo editado à mão é recusado
  fs.writeFileSync(path.join(proj, ".sabia/local/loop-pab-ft-032.json"), JSON.stringify({ ...ler("pab-ft-032"), fase: "pronto" }));
  assert.throws(() => ler("pab-ft-032"), /loop-pab-ft-032\.json: fase: .* não o edite à mão/);
});

test("loop: o disjuntor de reprovações para na IA autopilot (3), só a retomada reabre, AMBIENTE não conta e APROVADO zera", () => {
  proj = projeto({ wt: { "pab-ft-031": ["revisando", "IA autopilot"] } });
  const rev = { fluxo: "sa-desenvolver.codificar", passo: "revisar", subagente: "sa-revisar.revisar" };
  const revisa = (fecho, h) => { ini("pab-ft-031", rev, hora(h)); return fec("pab-ft-031", { fecho }, hora(h, 5)); };
  assert.equal(revisa("VEREDITO: REVISAR", 8).codigo, 0);
  assert.equal(revisa("VEREDITO: AMBIENTE", 9).codigo, 0);
  assert.equal(revisa("VEREDITO: APROVADO", 10).codigo, 0);  // zera
  assert.equal(revisa("VEREDITO: REVISAR", 11).codigo, 0);
  const r = revisa("VEREDITO: REVISAR", 12);
  assert.equal(r.codigo, 3);
  assert.match(r.texto, /o disjuntor parou pab-ft-031: 2 reprovações seguidas \(limite 2\) \(teto: reprovacoes\)/);
  assert.equal(ler("pab-ft-031").fluxos[0].tentativas[0].teto, "reprovacoes");
  assert.deepEqual(paradaDoLoop(ler("pab-ft-031")), { fluxo: "sa-desenvolver.codificar", passo: "revisar", motivo: "teto de reprovações" });
  // sem --retomar, nada abre (nem em outro fluxo do desenvolvimento); com ele, a tentativa nova é retomada e as contas zeram
  const parado = ini("pab-ft-031", rev, hora(13));
  assert.equal(parado.codigo, 3);
  assert.match(parado.texto, /o disjuntor parou pab-ft-031 \(teto: reprovacoes\): só a pessoa retoma/);
  assert.equal(ini("pab-ft-031", { fluxo: "sa-plano.plano", passo: "ler" }, hora(13)).codigo, 3);
  assert.equal(ini("pab-ft-031", { ...rev, retomar: true }, hora(14)).codigo, 0);
  assert.equal(fec("pab-ft-031", { fecho: "VEREDITO: REVISAR" }, hora(14, 5)).codigo, 0);
  const t = ler("pab-ft-031").fluxos[0].tentativas;
  assert.deepEqual(t.map((x) => [x.n, x.retomada, x.teto]), [[1, false, "reprovacoes"], [2, true, null]]);
  assert.equal(resumo("pab-ft-031", { framework: fw, projeto: proj }, { exec }).texto, "| Execução | 2 tentativas · 0h30 · 4 reprovações · teto: reprovacoes |");
});

test("loop: o teto de horas soma só os passos fechados; o de tentativas recusa a tentativa a mais", () => {
  proj = projeto({ disjuntor: { tentativas: 2, horas: 4, reprovacoes: 3 }, wt: { "pab-ft-031": ["implementando", "IA autopilot"], "pab-ft-032": ["implementando", "IA autopilot"] } });
  const t = { fluxo: "sa-desenvolver.codificar", passo: "tarefa" };
  ini("pab-ft-031", t, hora(8));
  assert.equal(fec("pab-ft-031", { saida: "ainda há tarefa" }, hora(11)).codigo, 0);  // 3h
  ini("pab-ft-031", t, hora(20));  // a espera de 9h entre os passos não conta
  const h = fec("pab-ft-031", {}, hora(21, 30));
  assert.equal(h.codigo, 3);
  assert.match(h.texto, /o disjuntor parou pab-ft-031: 4h30 de 4h \(teto: horas\)/);
  assert.equal(ler("pab-ft-031").disjuntor.reprovacoes, 3);
  // tentativas: a terceira do fluxo passa do teto de 2
  ini("pab-ft-032", t, hora(8));
  fec("pab-ft-032", { saida: "precisa da pessoa" }, hora(8, 10));
  assert.equal(ini("pab-ft-032", t, hora(9)).codigo, 0);
  fec("pab-ft-032", { saida: "precisa da pessoa" }, hora(9, 10));
  const r = ini("pab-ft-032", t, hora(10));
  assert.equal(r.codigo, 3);
  assert.match(r.texto, /2 de 2 tentativas em sa-desenvolver\.codificar \(teto: tentativas\)/);
  assert.deepEqual(ler("pab-ft-032").fluxos[0].tentativas.map((x) => x.teto), [null, "tentativas"]);
  assert.equal(ini("pab-ft-032", { ...t, retomar: true }, hora(11)).codigo, 0);
});

test("loop: o paralelo conta os outros itens com passo aberto na IA autopilot do desenvolvimento, só quando o item começa", () => {
  proj = projeto({ wt: { "pab-ft-031": ["implementando", "IA autopilot"], "pab-ft-032": ["implementando", "IA autopilot"], "pab-ft-033": ["implementando", "IA supervisionada"] } });
  const t = { fluxo: "sa-desenvolver.codificar", passo: "tarefa" };
  assert.equal(ini("pab-ft-031", t, hora(8)).codigo, 0);
  assert.ok(rodandoNoAutopilot(ler("pab-ft-031")));
  const r = ini("pab-ft-032", t, hora(8, 5));
  assert.equal(r.codigo, 3);
  assert.match(r.texto, /o paralelo do disjuntor é 1 e já há 1 item\(ns\) da IA autopilot com passo aberto nesta máquina \(pab-ft-031\)/);
  assert.ok(!ler("pab-ft-032"));
  assert.equal(ini("pab-ft-033", t, hora(8, 5)).codigo, 0);  // a IA supervisionada não conta nem é contada
  // no meio do trabalho (entre um passo e o próximo) o item segue, mesmo com outro rodando
  fec("pab-ft-031", { saida: "ainda há tarefa" }, hora(9));
  assert.equal(ini("pab-ft-032", t, hora(9, 1)).codigo, 0);
  assert.equal(ini("pab-ft-031", t, hora(9, 2)).codigo, 0);
  // a edição do elm/ na IA autopilot da especificação não entra no paralelo
  fec("pab-ft-031", { saida: "precisa da pessoa" }, hora(10));
  fec("pab-ft-032", { saida: "precisa da pessoa" }, hora(10));
  assert.equal(iniciar("pab-ft-033", { framework: fw, projeto: proj, fluxo: "sa-especificar.elm", passo: "editar", subagente: "sa-especificar.elm.editar", autonomia: "IA autopilot" }, { exec, agora: hora(10, 1) }).codigo, 0);
  assert.equal(ini("pab-ft-031", t, hora(10, 2)).codigo, 0);
});

test("loop: o sa-desenvolver.encerrar é da pessoa — fora do paralelo e do disjuntor; as horas do iniciar e do encerrar não contam", () => {
  proj = projeto({ disjuntor: { tentativas: 1, horas: 4, reprovacoes: 1 }, wt: { "pab-ft-031": ["pr-aberto", "IA autopilot"], "pab-ft-032": ["implementando", "IA autopilot"] } });
  const cod = { fluxo: "sa-desenvolver.codificar", passo: "tarefa" }, enc = { fluxo: "sa-desenvolver.encerrar" };
  // o iniciar (5h, com a pessoa) não soma no teto de horas
  ini("pab-ft-031", { fluxo: "sa-desenvolver.iniciar", passo: "atribuicao" }, hora(1));
  assert.equal(fec("pab-ft-031", {}, hora(6)).codigo, 0);
  ini("pab-ft-031", cod, hora(6));
  assert.equal(fec("pab-ft-031", { saida: "ainda há tarefa" }, hora(9, 50)).codigo, 0);  // 3h50 na codificação
  // a ft-032 roda na IA autopilot: o paralelo (1) não barra o encerrar da ft-031
  assert.equal(ini("pab-ft-032", cod, hora(10)).codigo, 0);
  assert.equal(ini("pab-ft-031", { ...enc, passo: "merge" }, hora(10, 1)).codigo, 0);
  // com 3h50 usadas, o merge de 30 min não dá teto de horas, e o conferir abre depois
  const m = fec("pab-ft-031", {}, hora(10, 31));
  assert.equal(m.codigo, 0, m.texto);
  assert.equal(ini("pab-ft-031", { ...enc, passo: "conferir" }, hora(10, 32)).codigo, 0);
  assert.equal(fec("pab-ft-031", {}, hora(11)).codigo, 0);
  // o encerrar aberto não conta no paralelo dos outros, nem as tentativas dele no teto de tentativas (1)
  ini("pab-ft-031", { ...enc, passo: "merge" }, hora(11, 1));
  fec("pab-ft-031", { saida: "sem o sim ao merge" }, hora(11, 2));
  assert.equal(ini("pab-ft-031", { ...enc, passo: "worktree" }, hora(11, 3)).codigo, 0);
  fec("pab-ft-032", { saida: "precisa da pessoa" }, hora(11, 4));
  assert.equal(ini("pab-ft-032", { ...cod, retomar: true }, hora(11, 5)).codigo, 0);
  const l = ler("pab-ft-031");
  assert.ok(!rodandoNoAutopilot(l) && !l.fluxos.some((f) => f.tentativas.some((t) => t.teto)));
  assert.deepEqual(paradaDoLoop(l, () => "tarefa"), null);  // o "sem o sim ao merge" do encerrar não é parada da IA autopilot
  const j = JSON.parse(mostrar("pab-ft-031", { framework: fw, projeto: proj, json: true }, { exec }).texto);
  assert.deepEqual([j.calculado.fluxo, j.calculado.horas], ["sa-desenvolver.codificar", 3.83]);
});

test("loop: o teto antigo de outro fluxo não prende a retomada (o replanejar depois do --retomar no codificar)", () => {
  proj = projeto({ disjuntor: { reprovacoes: 1 }, wt: { "pab-ft-031": ["implementando", "IA autopilot"] } });
  const rep = { fluxo: "sa-plano.replanejar", passo: "revisar", subagente: "sa-revisar.revisar" };
  ini("pab-ft-031", rep, hora(8));
  assert.equal(fec("pab-ft-031", { fecho: "ANALISE: AJUSTAR" }, hora(8, 10)).codigo, 3);  // teto no replanejar
  assert.equal(ini("pab-ft-031", { fluxo: "sa-desenvolver.codificar", passo: "tarefa" }, hora(9)).codigo, 3);
  // a pessoa retoma pelo codificar; a volta ao replanejar abre, numa tentativa nova
  assert.equal(ini("pab-ft-031", { fluxo: "sa-desenvolver.codificar", passo: "tarefa", retomar: true }, hora(10)).codigo, 0);
  fec("pab-ft-031", {}, hora(10, 30));
  const r = ini("pab-ft-031", { fluxo: "sa-plano.replanejar", passo: "atualizar" }, hora(11));
  assert.equal(r.codigo, 0, r.texto);
  assert.deepEqual(ler("pab-ft-031").fluxos.find((f) => f.fluxo === "sa-plano.replanejar").tentativas.map((t) => [t.n, t.retomada, t.teto]), [[1, false, "reprovacoes"], [2, false, null]]);
  // um teto novo, depois da retomada, para de novo
  fec("pab-ft-031", {}, hora(11, 10));
  ini("pab-ft-031", rep, hora(11, 20));
  assert.equal(fec("pab-ft-031", { fecho: "ANALISE: AJUSTAR" }, hora(11, 30)).codigo, 3);
  assert.equal(ini("pab-ft-031", { fluxo: "sa-desenvolver.codificar", passo: "tarefa" }, hora(12)).codigo, 3);
});

test("loop: a autonomia é de cada fluxo — a especificação passa --autonomia, que vale sobre o status.md, e fica fora do disjuntor", () => {
  proj = projeto({ disjuntor: { tentativas: 1, horas: 1 }, wt: { "pab-ft-031": ["implementando", "IA supervisionada"] } });
  const elm = { fluxo: "sa-especificar.elm", passo: "editar", subagente: "sa-especificar.elm.editar" };
  assert.throws(() => ini("pab-ft-031", elm, hora(8)), /diga a autonomia de sa-especificar\.elm na primeira vez \(a da linha Especificação da ficha\)/);
  ini("pab-ft-031", { ...elm, autonomia: "IA autopilot" }, hora(8));
  fec("pab-ft-031", {}, hora(10));  // 2h, acima do teto de 1h: a especificação não para
  ini("pab-ft-031", { fluxo: "sa-especificar.elm", passo: "aprovar" }, hora(10));
  assert.equal(fec("pab-ft-031", { saida: "aprovado" }, hora(10, 5)).codigo, 0);
  assert.equal(ini("pab-ft-031", elm, hora(11)).codigo, 0);  // 2 tentativas, teto 1: fora do disjuntor
  fec("pab-ft-031", {}, hora(11, 10));
  ini("pab-ft-031", { fluxo: "sa-desenvolver.codificar", passo: "ler" }, hora(12));
  fec("pab-ft-031", {}, hora(12, 10));
  const l = ler("pab-ft-031");
  assert.deepEqual(l.fluxos.map((f) => [f.fluxo, f.autonomia, f.tentativas.length]), [["sa-especificar.elm", "IA autopilot", 2], ["sa-desenvolver.codificar", "IA supervisionada", 1]]);
  assert.equal(paradaDoLoop(l), null);
  // a Execução é a do desenvolvimento
  assert.equal(linhaExecucao(l), "| Execução | 1 tentativa · 0h10 · 0 reprovações · teto: — |");
  assert.match(mostrar("pab-ft-031", { framework: fw, projeto: proj }, { exec }).texto, /^sa-especificar\.elm · IA autopilot$/m);
});

test("sabia loop: os comandos pela linha de comando, o código 3 do disjuntor, a ajuda, o apagar e o aviso de parada no status", async () => {
  proj = projeto({ wt: { "pab-ft-031": ["implementando", "IA autopilot"] } });
  const saida = [], antes = { log: s.ctx.log, exec: s.ctx.exec, agora: s.ctx.agora };
  let relogio = hora(8);
  Object.assign(s.ctx, { log: (x) => saida.push(x), exec, agora: () => relogio });
  const rodar = (...a) => s.main(["loop", ...a, "--framework", fw, "--projeto", em("pab-ft-031")]);
  try {
    assert.equal(await rodar("iniciar", "pab-ft-031", "--fluxo", "sa-desenvolver.codificar", "--passo", "tarefa", "--tarefa", "1.1", "--subagente", "sa-desenvolver.codificar.tarefa"), 0);
    relogio = hora(8, 45);
    assert.equal(await rodar("fechar", "pab-ft-031", "--saida", "precisa da pessoa"), 0);
    assert.equal(await rodar("fechar", "pab-ft-031"), 1);  // nada aberto
    assert.equal(await rodar("resumo", "pab-ft-031"), 0);
    assert.equal(saida.at(-1), "| Execução | 1 tentativa · 0h45 · 0 reprovações · teto: — |");
    assert.equal(await rodar("mostrar", "pab-ft-031"), 0);
    assert.match(saida.at(-1), /parado em sa-desenvolver\.codificar\.tarefa: precisa da pessoa/);
    assert.equal(await rodar("pab-ft-031"), 1);  // sem o subcomando, mostrar sem id
    saida.length = 0;
    assert.equal(await s.main(["loop", "-h"]), 0);
    for (const c of ["iniciar", "fechar", "mostrar", "resumo", "apagar"]) assert.ok(saida[0].includes(`sabia loop ${c} — `), c);
    assert.ok(saida[0].includes("--retomar") && saida[0].includes("--fecho"));
    // o painel: a IA autopilot parou no passo com destino fim (o framework do projeto não está instalado: toda saída conta)
    const st = statusDoProjeto({ projeto: proj, exec: () => ({ status: 1, stdout: "" }), agora: new Date("2026-12-18T12:00:00Z") });
    const card = st.quadro.itens.find((c) => c.id === "pab-ft-031");
    assert.ok(card.avisos.some((a) => a.tipo === "parado" && a.mensagem === "parado em sa-desenvolver.codificar.tarefa: precisa da pessoa"), JSON.stringify(card.avisos));
    assert.deepEqual(card.loop, { rodando: false, parado: true });
    // a retomada pela linha de comando; duas reprovações seguidas saem com 3
    relogio = hora(9);
    assert.equal(await rodar("iniciar", "pab-ft-031", "--fluxo", "sa-desenvolver.codificar", "--passo", "revisar", "--subagente", "sa-revisar.revisar", "--retomar"), 0);
    relogio = hora(9, 10);
    assert.equal(await rodar("fechar", "pab-ft-031", "--fecho", "VEREDITO: REVISAR", "--saida", "corrige: tarefas [R<n>]"), 0);
    relogio = hora(9, 20);
    await rodar("iniciar", "pab-ft-031", "--fluxo", "sa-desenvolver.codificar", "--passo", "revisar", "--subagente", "sa-revisar.revisar");
    relogio = hora(9, 30);
    assert.equal(await rodar("fechar", "pab-ft-031", "--fecho", "VEREDITO: REVISAR"), 3);
    assert.equal(await rodar("iniciar", "pab-ft-031", "--fluxo", "sa-desenvolver.codificar", "--passo", "revisar"), 3);
    assert.equal(await rodar("apagar", "pab-ft-031"), 0);
    assert.ok(!fs.existsSync(path.join(proj, ".sabia/local/loop-pab-ft-031.json")));
    assert.equal(await rodar("apagar", "pab-ft-031"), 0);
    assert.equal(saida.at(-1), "pab-ft-031 não tem loop: nada a apagar");
    assert.equal(await s.main(["loop", "iniciar", "pab-ft-031", "--saida"]), 1);  // opção sem valor
  } finally { Object.assign(s.ctx, antes); }
  assert.equal(apagar("pab-ft-031", { projeto: proj }).codigo, 0);
});

test("loop: contra o framework do repositório, os passos com subagente e os fluxos de papel", () => {
  proj = projeto({ wt: { "pab-ft-031": ["implementando", "IA supervisionada"] } });
  const real = (o, h) => iniciar("pab-ft-031", { framework: REPO, projeto: em("pab-ft-031"), fluxo: "sa-desenvolver.codificar", ...o }, { exec, agora: h });
  assert.equal(real({ passo: "tarefa", subagente: "sa-desenvolver.codificar.tarefa", tarefa: "1.1" }, hora(8)).codigo, 0);
  fechar("pab-ft-031", { framework: REPO, projeto: proj }, { exec, agora: hora(9) });
  assert.equal(real({ passo: "revisar", subagente: "sa-revisar.revisar" }, hora(9)).codigo, 0);
  assert.equal(fechar("pab-ft-031", { framework: REPO, projeto: proj, fecho: "VEREDITO: APROVADO" }, { exec, agora: hora(9, 30) }).codigo, 0);
  assert.equal(real({ passo: "verificar", subagente: "sa-verificar.verificar" }, hora(10)).codigo, 0);
});

test("loop: o tempo em revisão e as voltas (D10) — o MR abre no primeiro mr do codificar, cada mr depois é uma volta, o merge do encerrar fecha", () => {
  const p = (fluxo, passo, ini, fim, saida = null) => ({ fluxo, passo, ini, fim, saida });
  const loop = (ps) => ({ fluxos: ["sa-desenvolver.codificar", "sa-desenvolver.encerrar"].map((fluxo) => ({ fluxo, autonomia: "IA supervisionada",
    tentativas: [{ n: 1, retomada: false, teto: null, passos: ps.filter((x) => x.fluxo === fluxo).map((x) => ({ passo: x.passo, tarefa: null, fase: "—", subagente: null, inicio: x.ini, fim: x.fim, saida: x.saida, fecho: null })) }] })) });
  const t = (d, h) => `2026-12-${d}T${String(h).padStart(2, "0")}:00:00.000Z`;
  const l = loop([p("sa-desenvolver.codificar", "mr", t(10, 9), t(10, 10), "push sem o sim"), p("sa-desenvolver.codificar", "mr", t(10, 11), t(10, 12)),
    p("sa-desenvolver.codificar", "mr", t(11, 9), t(11, 10)), p("sa-desenvolver.encerrar", "merge", t(11, 15), t(11, 16))]);
  assert.deepEqual(revisaoDoLoop(l), { aberto_em: t(10, 12), mesclado_em: t(11, 16), voltas: 1 });
  const x = linhaExecucao(l);
  assert.match(x, / · 1 volta de revisão · em revisão 28h00 \|$/);
  assert.deepEqual(revisaoDaExecucao(x), { voltas: 1, horas: 28 });
  // sem MR, a linha fica como antes; com o MR aberto e sem merge, só as voltas
  assert.equal(revisaoDaExecucao(linhaExecucao(loop([]))), null);
  assert.match(linhaExecucao(loop([p("sa-desenvolver.codificar", "mr", t(10, 9), t(10, 10))])), /teto: — · 0 voltas de revisão \|$/);
  assert.deepEqual(revisaoDosItens([{ linha: x }, { linha: "| Execução | 1 tentativa · 0h10 · 0 reprovações · teto: — · 0 voltas de revisão · em revisão 2h30 |" }, { linha: "| Execução | 1 tentativa · 0h10 · 0 reprovações · teto: — |" }]),
    { itens: 2, p50_horas: 2.5, p85_horas: 28, voltas_media: 0.5, taxa_retrabalho: 50 });
});

test("loop: o id antigo de um passo que foi juntado a outro abre o passo novo, e o registro já aberto com ele fecha", () => {
  const p = projeto(); fw = framework();
  const o = { projeto: p, framework: fw, fluxo: "sa-desenvolver.codificar" };
  iniciar("pab-ft-031", { ...o, passo: "as-built", autonomia: "manual" }, { agora: new Date("2026-03-02T10:00:00Z"), exec: () => ({ status: 1 }) });
  const f = path.join(p, ".sabia/local/loop-pab-ft-031.json"), l = JSON.parse(fs.readFileSync(f, "utf8"));
  assert.equal(l.fluxos[0].tentativas[0].passos[0].passo, "mr");
  l.fluxos[0].tentativas[0].passos[0].passo = "as-built"; fs.writeFileSync(f, JSON.stringify(l));
  assert.ok(!fechar("pab-ft-031", { ...o, saida: "esperando a revisão" }, { agora: new Date("2026-03-02T11:00:00Z"), exec: () => ({ status: 1 }) }).codigo);
});
