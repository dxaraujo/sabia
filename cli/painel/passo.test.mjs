// node --test   (nesta pasta)
// O próximo passo do item (passo.mjs): a tabela contra os fluxos do repositório e a conta de quem pode.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { AGENTES, ALTERNATIVAS, PASSOS, proximoPasso, quemPode } from "./passo.mjs";

const FLUXO = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..", "fluxo");
const definicao = (f) => { const [skill, fluxo] = f.split("."); const t = fs.readFileSync(path.join(FLUXO, skill, fluxo, `${fluxo}.md`), "utf8"); return JSON.parse(t.slice(t.indexOf("{"), t.indexOf("\n---", 4))); };
const TODOS = [...PASSOS, ...ALTERNATIVAS].filter((p) => p.fluxo);

test("passos: cada fluxo da tabela existe, e o agente é o dono do fluxo", () => {
  for (const p of TODOS) assert.equal(definicao(p.fluxo).dono, AGENTES[p.fluxo], `${p.caso}: ${p.fluxo}`);
  assert.deepEqual(Object.keys(AGENTES).sort(), [...new Set(TODOS.map((p) => p.fluxo))].sort());
});

test("passos: a frase que a página manda é uma frase do `quando` do fluxo, com o id trocado", () => {
  const molde = (x) => x.replace(/\b(?:[a-z0-9]{3,10}-)?[A-Za-z]{2,3}-\d+\b/g, "{id}").replace("<id>", "{id}");
  for (const p of TODOS) assert.ok(definicao(p.fluxo).quando.map(molde).includes(p.prompt), `${p.caso}: "${p.prompt}" não está no quando de ${p.fluxo}`);
});

test("passos: a booleana exigida não é mais frouxa que o papel da entrada do fluxo", () => {
  for (const p of TODOS) {
    const papel = definicao(p.fluxo).passos.find((x) => x.id === "entrada")?.papel ?? "nenhuma";
    if (papel !== "nenhuma") assert.equal(p.papel, papel, `${p.caso}: ${p.fluxo} exige ${papel}`);
  }
});

test("passos: todo fluxo que a sa-status.item cita está na tabela ou na lista do que fica fora, com o motivo", () => {
  const FORA = {
    "sa-refinar.ajustar": "reordenar e dividir é conversa com quem tem produto, sem estado que a página leia",
    "sa-status.situacao": "impedir, liberar e cancelar são do quadro (/acao); a página libera pelo mesmo caminho",
    "sa-verificar.revisao-humana": "o aceite humano pedido não é detectável pelos arquivos; fica fora da 2.2.0",
  };
  const citados = new Set();
  for (const f of ["terminal", "impedida", "triagem-e-refinamento", "desenvolvimento", "epico", "sustentacao"])
    for (const m of fs.readFileSync(path.join(FLUXO, "sa-status/item/passos", `${f}.md`), "utf8").matchAll(/sa-[a-z]+\.[a-z-]+[a-z]/g)) citados.add(m[0]);
  assert.ok(citados.size >= 10);
  for (const c of citados) assert.ok(c in AGENTES || c in FORA, `${c} é citado pela sa-status.item e não está na página`);
  for (const f of Object.keys(FORA)) assert.ok(citados.has(f), `${f} não é mais citado: tire da lista`);
});

const membros = [
  { usuario: "ana", nome: "Ana Souza", produto: true },
  { usuario: "bia", nome: "Bia Lima", especificador: true },
  { usuario: "caio", nome: "Caio Reis", desenvolvedor: true },
  { usuario: "joao", nome: "João Lima", desenvolvedor: true },
];
const clis = [{ id: "kiro", nome: "Kiro", binario: "kiro-cli", comando: "kiro-cli", agentes: ["sa-especificador", "sa-desenvolvedor"] }];
const ctx = (u, extra = {}) => ({ local: true, usuario: membros.find((m) => m.usuario === u) ?? null, membros, tarefas: [], terminal: { disponivel: true }, clis, gravacao: { ok: true }, ...extra });
const item = (o) => ({ id: "pab-ft-031", tipo: "fatia", status: "nova", coluna: o.status ?? "nova", avisos: [], falta: [], responsavel: null, ...o });

test("passos: o caso de cada estado, com o fluxo, o agente e a frase", () => {
  const caso = (i, c = ctx("caio")) => { const p = proximoPasso(i, c); return [p.caso, p.fluxo, p.agente, p.prompt]; };
  assert.deepEqual(caso(item({ status: "nova" })), ["triar", "sa-triar.triar", "sa-especificador", "triar a pab-ft-031"]);
  assert.deepEqual(caso(item({ status: "aceita" })), ["refinar", "sa-refinar.detalhar", "sa-especificador", "refinar a pab-ft-031"]);
  assert.deepEqual(caso(item({ status: "elegivel" })), ["puxar", "sa-desenvolver.iniciar", "sa-desenvolvedor", "pegar a pab-ft-031"]);
  assert.deepEqual(caso(item({ status: "em-andamento", coluna: "implementando" })), ["codificar", "sa-desenvolver.codificar", "sa-desenvolvedor", "retoma a pab-ft-031"]);
  assert.deepEqual(caso(item({ status: "em-andamento", coluna: "retrabalho" })).slice(0, 2), ["codificar", "sa-desenvolver.codificar"]);
  assert.deepEqual(caso(item({ status: "em-andamento", coluna: "pr-aberto" })), ["revisar-mr", "sa-revisar.mr", "sa-desenvolvedor", "revisa o MR da pab-ft-031"]);
  assert.deepEqual(caso(item({ status: "em-andamento", coluna: "encerramento" })), ["encerrar", "sa-desenvolver.encerrar", "sa-desenvolvedor", "fecha a pab-ft-031"]);
  assert.deepEqual(caso(item({ status: "concluida", coluna: "encerramento", falta: ["arquivar a spec (sa-desenvolver.encerrar)"] })).slice(0, 2), ["encerrar", "sa-desenvolver.encerrar"]);
  assert.deepEqual(caso(item({ status: "concluida", coluna: "encerramento", falta: ["publicar no ELM (sa-elm.publicar)"] })), ["publicar", "sa-elm.publicar", "sa-especificador", "publicar a pab-ft-031"]);
  assert.deepEqual(caso(item({ status: "concluida", coluna: "concluida" })), ["terminal", null, null, null]);
  assert.deepEqual(caso(item({ status: "cancelada", coluna: "cancelada" })), ["terminal", null, null, null]);
  assert.deepEqual(caso(item({ id: "pab-ep-04", tipo: "épico", status: "a-moldar" })), ["moldar", "sa-refinar.moldar", "sa-especificador", "moldar o pab-ep-04"]);
  assert.deepEqual(caso(item({ id: "pab-ep-04", tipo: "épico", status: "em-especificacao" })), ["prd", "sa-prd.prd", "sa-especificador", "escrever o PRD do pab-ep-04"]);
  assert.deepEqual(caso(item({ id: "pab-ep-04", tipo: "épico", status: "em-especificacao" }), ctx("caio", { prd_aprovado: true })), ["fatiar", "sa-refinar.fatiar", "sa-especificador", "fatiar o pab-ep-04"]);
  assert.deepEqual(caso(item({ id: "pab-ep-04", tipo: "épico", status: "fatiado" })), ["fatiado", null, null, null]);
  assert.deepEqual(caso(item({ id: "pab-at-012", tipo: "sustentação", status: "nova" })), ["atender", "sa-atender.atender", "sa-desenvolvedor", "atender o pab-at-012"]);
  assert.deepEqual(caso(item({ id: "pab-at-012", tipo: "sustentação", status: "em-andamento", coluna: "iniciada" })).slice(0, 2), ["atender", "sa-atender.atender"]);
  assert.deepEqual(caso(item({ tipo: null, status: "sem-dados", coluna: "sem-dados" })), ["consultar", "sa-status.item", "sa-desenvolvedor", "pab-ft-031"]);
  // o impedido libera pelo quadro, sem agente; o terminal não tem botão nem alternativa
  const imp = proximoPasso(item({ status: "impedida", pode: true }), ctx("ana"));
  assert.deepEqual([imp.caso, imp.acao, imp.fluxo, imp.dispara.ok], ["impedida", "liberar", null, true]);
  assert.equal(proximoPasso(item({ status: "impedida", pode: false }), ctx("caio")).dispara.motivo, "papel");
  assert.equal(proximoPasso(item({ status: "impedida", pode: true }), ctx("ana", { gravacao: { ok: false, motivo: "o projeto está na branch pab-ft-031" } })).dispara.motivo, "gravacao");
  assert.deepEqual(proximoPasso(item({ status: "concluida", coluna: "concluida" }), ctx("caio")).alternativas, []);
});

test("passos: só iniciar e codificar trocam a branch da pasta; a IA autopilot espera só com passo aberto, e parada volta por \"autopilot <id>\"", () => {
  assert.deepEqual(PASSOS.filter((p) => p.troca_branch).map((p) => p.fluxo), ["sa-desenvolver.iniciar", "sa-desenvolver.codificar"]);
  const auto = item({ status: "em-andamento", coluna: "implementando", autonomia: "IA autopilot", responsavel: "caio" });
  const p = proximoPasso({ ...auto, loop: { rodando: true, parado: false } }, ctx("caio"));
  assert.deepEqual([p.caso, p.dispara.ok, p.dispara.motivo], ["autopilot", false, "autopilot"]);
  // parada (precisa da pessoa, teto) ou sem passo aberto: a pessoa retoma na IA autopilot, na worktree (a pasta não troca de branch)
  for (const i of [{ ...auto, loop: { rodando: false, parado: true }, avisos: [{ tipo: "parado" }] }, auto]) {
    const r = proximoPasso(i, ctx("caio"));
    assert.deepEqual([r.caso, r.fluxo, r.agente, r.prompt, r.dispara.ok, r.troca_branch], ["retomar-autopilot", "sa-desenvolver.codificar", "sa-desenvolvedor", "autopilot pab-ft-031", true, false]);
  }
  assert.equal(proximoPasso({ ...auto, autonomia: "IA supervisionada" }, ctx("caio")).caso, "codificar");
});

test("passos: a quem cabe — o responsável da tarefa, o papel, o autor do MR e quem tem produto", () => {
  const pode = (i, u, extra) => { const p = proximoPasso(i, ctx(u, extra)); return [p.dispara.ok, p.dispara.motivo]; };
  // triar: qualquer pessoa da equipe; fora dela, ninguém
  assert.deepEqual(pode(item({ status: "nova" }), "caio"), [true, null]);
  assert.deepEqual(pode(item({ status: "nova" }), "ninguem"), [false, "fora-da-equipe"]);
  // refinar: o responsável da especificação e quem tem produto; sem responsável, qualquer pessoa
  const esp = { tarefas: [{ trabalho: "especificação", responsavel: "bia", iniciada_em: null, concluida_em: null }] };
  assert.deepEqual(pode(item({ status: "aceita" }), "bia", esp), [true, null]);
  assert.deepEqual(pode(item({ status: "aceita" }), "ana", esp), [true, null]);
  assert.deepEqual(pode(item({ status: "aceita" }), "caio", esp), [false, "papel"]);
  assert.deepEqual(pode(item({ status: "aceita" }), "caio"), [true, null]);
  assert.match(proximoPasso(item({ status: "aceita" }), ctx("caio", esp)).dispara.texto, /Cabe a Bia Lima ou Ana Souza/);
  // puxar: o responsável da tarefa de desenvolvimento; sem ele, qualquer desenvolvedor (e só desenvolvedor)
  assert.deepEqual(pode(item({ status: "elegivel" }), "joao"), [true, null]);
  assert.deepEqual(pode(item({ status: "elegivel" }), "bia"), [false, "papel"]);
  assert.match(proximoPasso(item({ status: "elegivel" }), ctx("bia")).dispara.texto, /não é desenvolvedor/);
  const dev = { tarefas: [{ trabalho: "desenvolvimento", responsavel: "caio", iniciada_em: null, concluida_em: null }] };
  assert.deepEqual(pode(item({ status: "elegivel" }), "joao", dev), [false, "papel"]);
  assert.deepEqual(pode(item({ status: "elegivel" }), "caio", dev), [true, null]);
  // codificar: o responsável da tarefa em curso
  const curso = { tarefas: [{ trabalho: "desenvolvimento", responsavel: "caio", iniciada_em: "2026-11-24", concluida_em: null }] };
  assert.deepEqual(pode(item({ status: "em-andamento", coluna: "implementando" }), "caio", curso), [true, null]);
  assert.deepEqual(pode(item({ status: "em-andamento", coluna: "implementando" }), "joao", curso), [false, "papel"]);
  // revisar o MR: qualquer desenvolvedor; o recomendado é quem não é o autor (o do GitLab; sem ele, o responsável do item)
  const mr = item({ status: "em-andamento", coluna: "pr-aberto", responsavel: "caio" });
  assert.deepEqual(pode(mr, "joao"), [true, null]);
  assert.deepEqual(pode(mr, "caio"), [true, null]);
  assert.match(proximoPasso(mr, ctx("caio")).cabe.texto, /Você é o autor do MR: o recomendado é a revisão de outro desenvolvedor/);
  assert.deepEqual(pode(mr, "caio", { autor_mr: "joao" }), [true, null]);
  assert.deepEqual(pode(mr, "ana"), [false, "papel"]);
  // a alternativa do MR aprovado é do autor; consultar é de qualquer pessoa da equipe
  const alt = (u) => Object.fromEntries(proximoPasso(mr, ctx(u)).alternativas.map((a) => [a.caso, a.dispara.ok]));
  assert.deepEqual(alt("caio"), { "mr-aprovado": true, consultar: true });
  assert.deepEqual(alt("joao"), { "mr-aprovado": false, consultar: true });
  assert.equal(proximoPasso(mr, ctx("caio")).alternativas.find((a) => a.caso === "mr-aprovado").prompt, "o MR da pab-ft-031 foi aprovado");
  // publicar: o texto já foi aprovado — cabe ao desenvolvedor que encerra, ao especificador ou a quem tem produto (dono da especificação)
  const publicar = PASSOS.find((p) => p.caso === "publicar");
  assert.equal(quemPode(publicar, item({}), ctx("caio")).ok, true);
  assert.equal(quemPode(publicar, item({}), ctx("bia")).ok, true);
  assert.equal(quemPode(publicar, item({}), ctx("ana")).ok, true);
  assert.equal(quemPode(publicar, item({}), ctx("ninguem")).ok, false);
});

test("passos: o primeiro motivo que impede, na ordem rede, fora da equipe, papel, sem CLI, sem terminal", () => {
  const i = item({ status: "elegivel" }), m = (c) => proximoPasso(i, c).dispara.motivo;
  assert.equal(m(ctx("bia", { local: false, terminal: { disponivel: false }, clis: [] })), "rede");
  assert.equal(m(ctx("ninguem", { terminal: { disponivel: false }, clis: [] })), "fora-da-equipe");
  assert.equal(m(ctx("bia", { terminal: { disponivel: false }, clis: [] })), "papel");
  assert.equal(m(ctx("caio", { terminal: { disponivel: false }, clis: [] })), "sem-cli");
  assert.equal(m(ctx("caio", { terminal: { disponivel: false } })), "sem-terminal");
  assert.equal(m(ctx("caio")), null);
  // a CLI só conta com o comando achado e o agente do passo gerado no projeto
  const semAgente = [{ ...clis[0], agentes: ["sa-especificador"] }], semComando = [{ ...clis[0], comando: null }];
  assert.match(proximoPasso(i, ctx("caio", { clis: semAgente })).dispara.texto, /falta o agente sa-desenvolvedor/);
  assert.match(proximoPasso(i, ctx("caio", { clis: semComando })).dispara.texto, /kiro-cli não foi achado/);
  assert.deepEqual(proximoPasso(item({ status: "nova" }), ctx("caio", { clis: semAgente })).clis, ["kiro"]);
});
