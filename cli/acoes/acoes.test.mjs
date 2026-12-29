// Testes do lote de ações do backlog (`reordenar` e `prepararLote`), que a página da review usa no Publicar. As ações
// uma a uma do quadro Kanban são testadas no sabia.test.mjs.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { executar } from "./executar.mjs";
import { preparar, prepararLote, transicoesDe } from "./catalogo.mjs";
import { arquivosDoItem } from "./documentos.mjs";
import { completarColunas } from "../atualizacao/planejamento.mjs";
import { releasesParaColuna, tabelaParaSecoes } from "../atualizacao/roadmap.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { comentariosDe, docDe, serializar } from "../projeto/ficha.mjs";
import { tabela } from "../projeto/tabela.mjs";
import { comFimDeLinha, lerTexto } from "../projeto/texto.mjs";

/** O documento em JSON que a ação grava, sem o `$schema`. */
const doc = (m, f) => { const { $schema, ...d } = JSON.parse(m.arquivos[f]); assert.match($schema, /schemas\/\w+\.schema\.json$/); return d; };

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-acoes-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const BACKLOG = ".sabia/planejamento/backlog.md", agora = new Date("2026-11-21T12:00:00Z");
const tabelaDoBacklog = (p) => tabela(fs.readFileSync(path.join(p, ".sabia/planejamento/backlog.md"), "utf8"), "id");
const ana = { usuario: "ana", nome: "Ana", produto: true }, bia = { usuario: "bia", nome: "Bia", produto: false };
const linha = (id, tipo, status, pai = "") => `| ${id} | ${id} | ${tipo} | ${status} |  | M |  | ${pai} |  |  |  | 2026-11-09 |  |  |\n`;
function projeto(nome) {
  const p = path.join(raiz, nome);
  fs.mkdirSync(path.join(p, ".sabia/planejamento"), { recursive: true });
  fs.mkdirSync(path.join(p, ".kiro/specs/pab-ft-003-exportar"), { recursive: true });
  fs.mkdirSync(path.join(p, ".sabia/config"), { recursive: true });
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }] }));
  fs.writeFileSync(path.join(p, BACKLOG), "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em | motivo |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
    + linha("pab-ep-01", "épico", "fatiado") + linha("pab-ft-001", "fatia", "concluida", "pab-ep-01") + linha("pab-ft-002", "fatia", "elegivel") + linha("pab-ft-003", "fatia", "aceita", "pab-ep-01") + linha("pab-ft-004", "fatia", "aceita") + linha("pab-ft-005", "bug", "nova"));
  return p;
}
const ordem = (texto) => texto.split("\n").filter((l) => /^\| [\w-]+-\d+ /.test(l)).map((l) => l.split("|")[1].trim());

test("reordenar: os itens citados trocam de lugar entre as posições deles; é de quem tem produto", () => {
  const p = projeto("ordem");
  const m = preparar(p, { tipo: "reordenar", ids: ["pab-ft-005", "pab-ft-002", "pab-ft-004"] }, { usuario: ana, agora });
  assert.deepEqual(ordem(m.arquivos[BACKLOG]), ["pab-ep-01", "pab-ft-001", "pab-ft-005", "pab-ft-003", "pab-ft-002", "pab-ft-004"]);  // pab-ft-003 e os terminais ficam onde estavam
  assert.deepEqual([m.commit, m.remover, fs.readFileSync(path.join(p, BACKLOG), "utf8") === m.arquivos[BACKLOG]], ["backlog: ordem", [], false]);  // não grava
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["pab-ft-002", "pab-ft-004", "pab-ft-005"] }, { usuario: ana, agora }), /nada mudou/);
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["pab-ft-002", "pab-ft-099"] }, { usuario: ana, agora }), /pab-ft-099 não está no backlog/);
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["pab-ft-002", "pab-ft-002"] }, { usuario: ana, agora }), /repete item/);
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["pab-ft-005", "pab-ft-002"] }, { usuario: bia, agora }), /de quem tem produto/);
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["pab-ft-005", "pab-ft-002"] }, { usuario: null, agora }), /equipe\.json/);
});

test("lote: a ordem e os cancelamentos saem num backlog.md só, cada ação sobre a anterior; a recusada derruba tudo", () => {
  const p = projeto("lote"), antes = fs.readFileSync(path.join(p, BACKLOG), "utf8");
  const m = prepararLote(p, [{ tipo: "reordenar", ids: ["pab-ft-005", "pab-ft-002", "pab-ft-004"] }, { tipo: "reordenar", ids: ["pab-ft-005"] }, { tipo: "cancelar", id: "pab-ft-004", motivo: "fora do escopo" }, { tipo: "cancelar", id: "pab-ft-003", motivo: "duplicada" }], { usuario: ana, agora });
  const texto = m.arquivos[BACKLOG];
  assert.deepEqual(ordem(texto), ["pab-ep-01", "pab-ft-001", "pab-ft-005", "pab-ft-003", "pab-ft-002", "pab-ft-004"]);
  assert.match(texto, /\| pab-ft-004 \| pab-ft-004 \| fatia \| cancelada \|.*\| fora do escopo · desde 2026-11-21 \|/);
  assert.match(texto, /\| pab-ft-003 \| pab-ft-003 \| fatia \| cancelada \|/);
  // a última fatia aberta do épico cancelada fecha o épico (uma irmã foi concluída), e a pasta da spec sai
  assert.match(texto, /\| pab-ep-01 \| pab-ep-01 \| épico \| concluido \|.*\| 2026-11-21 \|/);
  assert.deepEqual([m.commits, m.remover, m.avisos], [["backlog: ordem", "pab-ft-004 cancelar", "pab-ft-003 cancelar"], [path.join(".kiro/specs", "pab-ft-003-exportar")], ["o épico pab-ep-01 ficou concluido"]]);
  assert.equal(fs.readFileSync(path.join(p, BACKLOG), "utf8"), antes);  // nada foi gravado
  assert.throws(() => prepararLote(p, [{ tipo: "reordenar", ids: ["pab-ft-005", "pab-ft-002"] }, { tipo: "cancelar", id: "pab-ft-001", motivo: "x" }], { usuario: ana, agora }), /pab-ft-001 está concluida/);
  assert.deepEqual(prepararLote(p, [], { usuario: ana, agora }).arquivos, {});
});

test("criar: o cadastro pelo quadro — o próximo id da série, a linha no fim do backlog e o corpo mínimo; quem é da equipe cria, e o commit que falha deixa a alteração e avisa", () => {
  const p = projeto("criar");
  // fatia: FT é a série da fatia e do bug; o id conta os terminais; o texto da pessoa não quebra a tabela
  const f = preparar(p, { tipo: "criar", item: "fatia", titulo: "Exportar o extrato | em CSV", pedido: "Baixar o extrato\nem CSV", quem: "externo: financeiro" }, { usuario: bia, agora });
  assert.equal(f.arquivos[BACKLOG].trimEnd().split("\n").at(-1), "| pab-ft-006 | Exportar o extrato em CSV | fatia | nova |  |  |  |  | externo: financeiro |  | cadastro por bia em 2026-11-21 | 2026-11-21 |  |  |");  // quem pediu é o relator
  assert.deepEqual(doc(f, ".sabia/planejamento/fatias/pab-ft-006-exportar-o-extrato-em-csv/pab-ft-006-exportar-o-extrato-em-csv.json"), { id: "pab-ft-006", titulo: "Exportar o extrato em CSV", tipo: "fatia", pedido: "Baixar o extrato em CSV" });
  assert.deepEqual([f.id, f.commit, f.avisos], ["pab-ft-006", "backlog: cadastro pab-ft-006", ["pab-ft-006 entra como nova: a triagem é da sa-triar"]]);
  assert.equal(fs.existsSync(path.join(p, ".sabia/planejamento/fatias")), false);  // preparar não grava
  const b = preparar(p, { tipo: "criar", item: "bug", titulo: "Erro no login", pedido: "Erro 500 com senha vazia" }, { usuario: bia, agora });
  assert.deepEqual(doc(b, ".sabia/planejamento/fatias/pab-ft-006-erro-no-login/pab-ft-006-erro-no-login.json"), { id: "pab-ft-006", titulo: "Erro no login", tipo: "bug", atual: "Erro 500 com senha vazia", reproduzido: "detalhe insuficiente" });
  // épico: a linha, a moldar, com quem pediu e a data, e a ficha só com o pedido, na mesma gravação; ainda sem pitch.
  // Sustentação: a série da categoria e o registro
  const FICHA_EP = ".sabia/planejamento/epicos/pab-ep-02-cobranca-automatica/pab-ep-02-cobranca-automatica.json";
  const e = preparar(p, { tipo: "criar", item: "épico", titulo: "Cobrança automática", pedido: "Cobrar sem\nligar", quem: "externo: financeiro" }, { usuario: bia, agora });
  assert.deepEqual([Object.keys(e.arquivos), e.arquivos[BACKLOG].trimEnd().split("\n").at(-1)], [[BACKLOG, FICHA_EP], "| pab-ep-02 | Cobrança automática | épico | a-moldar |  |  |  |  | externo: financeiro |  | cadastro por bia em 2026-11-21 | 2026-11-21 |  |  |"]);
  assert.deepEqual(doc(e, FICHA_EP), { id: "pab-ep-02", titulo: "Cobrança automática", pedido: "Cobrar sem ligar" });
  assert.equal(doc(preparar(p, { tipo: "criar", item: "épico", titulo: "Cobrança automática", pedido: "x".repeat(700) }, { usuario: bia, agora }), FICHA_EP).pedido.length, 600);
  const s = preparar(p, { tipo: "criar", item: "sustentação", categoria: "AT", titulo: "Listar boletos vencidos", pedido: "Planilha de novembro" }, { usuario: bia, agora });
  assert.deepEqual(doc(s, ".sabia/planejamento/sustentacao/pab-at-001-listar-boletos-vencidos.json"), { id: "pab-at-001", titulo: "Listar boletos vencidos", pedido_por: "bia", pedido: "Planilha de novembro" });
  assert.match(s.arquivos[BACKLOG], /\| pab-at-001 \| Listar boletos vencidos \| sustentação \| nova \|/);
  // o que a regra recusa
  const cria = (a, u = bia) => () => preparar(p, { tipo: "criar", ...a }, { usuario: u, agora });
  assert.throws(cria({ item: "fatia", titulo: "x", pedido: "y" }, null), /equipe\.json/);
  assert.throws(cria({ item: "tarefa", titulo: "x", pedido: "y" }), /escolha o tipo/);
  assert.throws(cria({ item: "fatia", titulo: " | ", pedido: "y" }), /dê um título/);
  for (const item of ["fatia", "bug", "épico"]) assert.throws(cria({ item, titulo: "x" }), /descreva o pedido/);
  assert.throws(cria({ item: "épico", titulo: " ", pedido: "y" }), /dê um título/);
  for (const prazo of ["2027-02-31", "2027-13-01", "amanhã"]) assert.throws(cria({ item: "sustentação", categoria: "AT", titulo: "x", pedido: "y", prazo }), /o prazo é uma data/);
  assert.throws(cria({ item: "sustentação", categoria: "ZZ", titulo: "x", pedido: "y" }), /a categoria da sustentação é uma de AT, IM, BD, IN, OP, EX/);
  // executar: grava a linha e cria o arquivo; se o commit falha, fica o que gravou, e o erro diz o que mudou
  const git = (falha = {}) => (cmd, args) => ({ status: 0, stdout: args.includes("rev-parse") ? "main\n" : "", stderr: "", ...(falha[args[2]] ?? {}) });
  const antes = fs.readFileSync(path.join(p, BACKLOG), "utf8"), ficha = path.join(p, ".sabia/planejamento/fatias/pab-ft-006-exportar/pab-ft-006-exportar.json");
  assert.throws(() => executar(p, { tipo: "criar", item: "fatia", titulo: "Exportar", pedido: "CSV" }, { exec: git({ commit: { status: 1, stderr: "hook recusou" } }), usuario: bia, agora }), /os arquivos foram alterados, mas deu erro na hora do commit \(git commit: hook recusou\)\. Ficaram alterados: .*backlog\.md.*pab-ft-006-exportar\.json.*faça o commit "backlog: cadastro pab-ft-006"/);
  assert.deepEqual([/pab-ft-006/.test(fs.readFileSync(path.join(p, BACKLOG), "utf8")), fs.existsSync(ficha)], [true, true]);
  fs.writeFileSync(path.join(p, BACKLOG), antes); fs.rmSync(ficha);
  assert.deepEqual(executar(p, { tipo: "criar", item: "fatia", titulo: "Exportar", pedido: "CSV" }, { exec: git(), usuario: bia, agora }), { commit: "backlog: cadastro pab-ft-006", avisos: ["pab-ft-006 entra como nova: a triagem é da sa-triar"], id: "pab-ft-006" });
  assert.equal(fs.existsSync(ficha), true);
  assert.equal(preparar(p, { tipo: "criar", item: "fatia", titulo: "Outra", pedido: "y" }, { usuario: bia, agora }).id, "pab-ft-007");  // o próximo, depois do gravado
});

test("tags: o criar e o etiquetar gravam na coluna; a nova parecida só com a confirmação; juntar troca em todos", () => {
  const p = projeto("tags"), B = path.join(p, BACKLOG);
  // sem a coluna, a gravação para: a tag não se perde calada
  assert.throws(() => preparar(p, { tipo: "criar", item: "épico", titulo: "Pix", pedido: "Pagar por Pix", tags: "Pagamento" }, { usuario: bia, agora }), /a tabela id não tem a coluna tags: rode npx sabia atualizar/);
  fs.writeFileSync(B, completarColunas(fs.readFileSync(B, "utf8")).texto);
  const c = preparar(p, { tipo: "criar", item: "épico", titulo: "Pix", pedido: "Pagar por Pix", tags: "Pagamento, Legado" }, { usuario: bia, agora });
  assert.equal(tabela(c.arquivos[BACKLOG], "id").at(-1).tags, "pagamento, legado");
  assert.equal(tabela(c.arquivos[BACKLOG], "id")[0].tags, "");
  fs.writeFileSync(path.join(p, BACKLOG), c.arquivos[BACKLOG]);
  assert.throws(() => preparar(p, { tipo: "etiquetar", id: "pab-ft-002", tags: "pagamentos" }, { usuario: bia, agora }), /"pagamentos" parece "pagamento" \(1 item\): use a que já existe ou confirme a nova/);
  const e = preparar(p, { tipo: "etiquetar", id: "pab-ft-002", tags: ["pagamentos", "legado"], confirmadas: ["pagamentos"] }, { usuario: bia, agora });
  assert.deepEqual([e.commit, tabela(e.arquivos[BACKLOG], "id").find((l) => l.id === "pab-ft-002").tags], ["backlog: tags pab-ft-002", "pagamentos, legado"]);
  assert.throws(() => preparar(p, { tipo: "etiquetar", id: "pab-ft-001", tags: "x" }, { usuario: bia, agora }), /está concluida/);
  assert.throws(() => preparar(p, { tipo: "etiquetar", id: "pab-ft-002", tags: "x" }, { usuario: null, agora }), /equipe\.json/);
  fs.writeFileSync(path.join(p, BACKLOG), e.arquivos[BACKLOG]);
  const j = preparar(p, { tipo: "juntar-tags", de: "pagamentos", para: "pagamento" }, { usuario: bia, agora });
  assert.deepEqual([j.commit, j.avisos], ["backlog: tags pagamentos → pagamento", ["1 item trocou pagamentos por pagamento"]]);
  assert.deepEqual(tabela(j.arquivos[BACKLOG], "id").filter((l) => l.tags).map((l) => [l.id, l.tags]), [["pab-ft-002", "pagamento, legado"], ["pab-ep-02", "pagamento, legado"]]);
  assert.throws(() => preparar(p, { tipo: "juntar-tags", de: "nada", para: "pagamento" }, { usuario: bia, agora }), /nenhum item usa a tag nada/);
  // o roadmap.md não tem tag: o juntar só mexe no backlog
  assert.deepEqual(Object.keys(j.arquivos), [BACKLOG]);
});

test("criar: urgente, quem pediu, IB, épico pai, origem, esperado e passos do bug, prazo e origem da sustentação — e o que o servidor recusa", () => {
  const p = projeto("criar-mais"), PL = ".sabia/planejamento";
  fs.writeFileSync(path.join(p, `${PL}/equipe.json`), JSON.stringify({ membros: [{ usuario: "ana", nome: "Ana" }, { usuario: "bia", nome: "Bia" }, { usuario: "eva", nome: "Eva", ativo: false }] }));
  const cria = (a, u = bia) => preparar(p, { tipo: "criar", item: "fatia", titulo: "Exportar", pedido: "CSV", ...a }, { usuario: u, agora });
  const ult = (m) => tabela(m.arquivos[BACKLOG], "id").at(-1);
  // quem tem produto grava a prioridade crítica, com o porquê na obs; o épico pai vai na linha e na ficha
  const a = cria({ urgente: true, porque: "cliente parado | desde 01/12", pai: "pab-ep-01", ib: "600123", origem: "pab-ft-001", quem: "bia" }, ana);
  assert.deepEqual([ult(a).prioridade, ult(a).pai, ult(a).ib, ult(a).relator, ult(a).obs], ["crítica", "pab-ep-01", "600123", "bia", "origem pab-ft-001 · urgente: cliente parado desde 01/12 · cadastro por ana em 2026-11-21"]);
  assert.equal(doc(a, `${PL}/fatias/pab-ft-006-exportar/pab-ft-006-exportar.json`).pai, "pab-ep-01");
  assert.deepEqual(a.avisos, ["pab-ft-006 entra como nova: a triagem é da sa-triar", "pab-ft-006 entra urgente (prioridade crítica): a política do acordos.json deixa puxar acima do WIP"]);
  // quem não tem produto: a prioridade fica vazia e o pedido de urgência fica marcado para a triagem
  const b = cria({ urgente: true, porque: "prazo legal" });
  assert.deepEqual([ult(b).prioridade, ult(b).relator, ult(b).obs], ["", "bia", "pedido como urgente por bia: prazo legal · cadastro por bia em 2026-11-21"]);
  assert.equal(b.avisos[1], "pab-ft-006 entra pedido como urgente: quem tem produto confirma na triagem");
  // bug: esperado e passos na ficha; sustentação: prazo e origem do pedido no registro, com o externo de relator
  const g = cria({ item: "bug", esperado: "Cancelar só o duplicado", passos: "1. rodar 2. ver" });
  const bug = doc(g, `${PL}/fatias/pab-ft-006-exportar/pab-ft-006-exportar.json`);
  assert.deepEqual([bug.passos, bug.atual, bug.esperado], [["rodar", "ver"], "CSV", "Cancelar só o duplicado"]);
  const s = cria({ item: "sustentação", categoria: "OP", prazo: "2026-12-10", origem_pedido: "chamado CH-0001", quem: "externo:  Prefeitura" });
  const reg = doc(s, `${PL}/sustentacao/pab-op-001-exportar.json`);
  assert.deepEqual([reg.origem, reg.pedido_por, reg.prazo], ["chamado CH-0001", "externo: Prefeitura", "2026-12-10"]);
  assert.equal(ult(s).relator, "externo: Prefeitura");
  // o que o servidor recusa, mesmo que o diálogo não deixe mandar
  const erro = (a, re, u) => assert.throws(() => cria(a, u), re);
  erro({ quem: "eva" }, /eva não é da equipe/);
  erro({ quem: "fulano" }, /fulano não é da equipe/);
  erro({ quem: "externo:" }, /externo: <área ou nome>/);
  erro({ urgente: true }, /por que é urgente/);
  erro({ item: "épico", urgente: true, porque: "x" }, /épico não é urgente/, ana);
  erro({ ib: "IB-12" }, /só o número/);
  erro({ pai: "pab-ft-002" }, /pab-ft-002 não é um épico/);
  erro({ pai: "pab-ep-09" }, /pab-ep-09 não é um épico/);
  erro({ item: "sustentação", categoria: "AT", pai: "pab-ep-01" }, /só fatia e bug têm épico pai/);
  erro({ origem: "pab-ft-099" }, /pab-ft-099 não está no backlog/);
  erro({ prazo: "2026-12-10" }, /só a sustentação tem prazo/);
  erro({ item: "sustentação", categoria: "AT", prazo: "amanhã" }, /o prazo é uma data/);
  erro({ esperado: "x" }, /esperado e passos são do bug/);
  erro({ origem_pedido: "ESC1" }, /origem do pedido é da sustentação/);
  // o épico pai fechado e o IB que já está num item aberto
  fs.appendFileSync(path.join(p, BACKLOG), "| pab-ep-02 | pab-ep-02 | épico | concluido |  |  |  |  |  |  |  | 2026-11-09 |  |  |\n| pab-ft-007 | pab-ft-007 | fatia | nova |  |  |  |  |  | 4567 |  | 2026-11-09 |  |  |\n");
  erro({ pai: "pab-ep-02" }, /o épico pab-ep-02 está concluido/);
  erro({ ib: "4567" }, /o IB 4567 já está no pab-ft-007/);
});

const EP1 = `.sabia/planejamento/epicos/pab-ep-01-um/pab-ep-01-um.json`, EP2 = `.sabia/planejamento/epicos/pab-ep-02-dois/pab-ep-02-dois.json`;
test("transições sem agente: triagem, aprovações, assumir e concluir gravam o que o fluxo dono grava; a sonda diz o que vale e por quê", () => {
  const p = path.join(raiz, "transicoes"), PL = ".sabia/planejamento", SP = `${PL}/sprints/2026/sprint-01.md`;
  const esc = (arqs) => { for (const [f, t] of Object.entries(arqs)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); } };
  const l = (id, tipo, status, mais = {}) => `| ${id} | ${id} | ${tipo} | ${status} | ${mais.prioridade ?? ""} | ${mais.tamanho ?? ""} | ${mais.resp ?? ""} | ${mais.pai ?? ""} | rui | | ${mais.motivo ?? ""} | ${mais.obs ?? ""} | 2026-11-09 | |\n`;
  esc({
    [BACKLOG]: "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + l("pab-ep-01", "épico", "a-moldar") + l("pab-ep-02", "épico", "em-especificacao") + l("pab-ep-03", "épico", "fatiado") + l("pab-ep-04", "épico", "a-moldar")
      + l("pab-ft-001", "fatia", "nova", { obs: "origem chamado 9 · falta: qual tela? · para rui" }) + l("pab-ft-002", "fatia", "aceita", { tamanho: "M" }) + l("pab-ft-003", "bug", "aceita", { tamanho: "P" })
      + l("pab-ft-004", "fatia", "elegivel", { tamanho: "P" }) + l("pab-ft-005", "fatia", "em-andamento", { tamanho: "M", resp: "caio", pai: "pab-ep-03" })
      + l("pab-at-001", "sustentação", "nova") + l("pab-at-002", "sustentação", "em-andamento", { resp: "caio", obs: "origem pab-ft-005" }) + l("pab-at-003", "sustentação", "nova") + l("pab-at-004", "sustentação", "nova", { prioridade: "crítica" }),
    [`${PL}/acordos.json`]: JSON.stringify({ modo: "scrum", escopo: "aberto" }),
    [SP]: "# 2026/Sprint 01 · 2026-11-16 → 2026-11-27\n\n**Reserva de capacidade:** 1 itens (20%)\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n"
      + "| pab-ft-002 | especificação | bia | | 2026-11-17 | |\n| pab-ft-005 | desenvolvimento | caio | DEV 7 | 2026-11-18 | |\n| pab-at-002 | atendimento | caio | | 2026-11-18 | |\n\n## Review\n",
    [`${PL}/epicos/pab-ep-01-um/pitch.md`]: "# pab-ep-01 · Um\n\n## Problema\nx\n",
    [EP1]: serializar("epico", { id: "pab-ep-01", titulo: "Um", limite_de_investimento: "3 semanas" }),
    [`${PL}/epicos/pab-ep-02-dois/pitch.md`]: "# pab-ep-02 · Dois\n",
    [EP2]: serializar("epico", { id: "pab-ep-02", titulo: "Dois", investimento: { decisao: "investir", por: "ana", em: "2026-11-10" } }),
    [`${PL}/epicos/pab-ep-02-dois/prd.md`]: "# pab-ep-02 · Dois\n\n## Problema\nx\n",
    [`${PL}/fatias/pab-ft-001-um/pab-ft-001-um.json`]: serializar("ficha", { id: "pab-ft-001", titulo: "Um", tipo: "fatia", pedido: "x" }),
    [`${PL}/fatias/pab-ft-002-dois/pab-ft-002-dois.json`]: serializar("ficha", { id: "pab-ft-002", titulo: "Dois", tipo: "fatia", pedido: "x", regras: [{ numero: 1, texto: "x", fonte: "D-01" }] }),
    [`${PL}/fatias/pab-ft-003-tres/pab-ft-003-tres.json`]: serializar("ficha", { id: "pab-ft-003", titulo: "Três", tipo: "bug", atual: "x", reproduzido: "detalhe insuficiente" }),
    [`${PL}/fatias/pab-ft-004-quatro/pab-ft-004-quatro.json`]: serializar("ficha", { id: "pab-ft-004", titulo: "Quatro", tipo: "fatia", pedido: "x", aprovado_por: "ana", aprovado_em: "2026-11-12" }),
    [`${PL}/sustentacao/pab-at-001-um.json`]: serializar("registro", { id: "pab-at-001", titulo: "Um", pedido_por: "financeiro", pedido: "x" }),
    [`${PL}/sustentacao/pab-at-002-dois.json`]: serializar("registro", { id: "pab-at-002", titulo: "Dois", responsavel: "caio", pedido: "x" }),
  });
  const caio = { usuario: "caio", nome: "Caio", produto: false, desenvolvedor: true };
  const faz = (acao, usuario = ana, mais = {}) => preparar(p, acao, { usuario, agora, ...mais });
  const linha = (m, id, arq = BACKLOG) => m.arquivos[arq].split("\n").find((x) => x.startsWith(`| ${id} |`));

  // triagem: qualquer pessoa da equipe; aceitar leva tamanho, prioridade e pai, tira o `falta:` e põe o Pai na ficha
  let m = faz({ tipo: "aceitar", id: "pab-ft-001", tamanho: "m", prioridade: "crítica", pai: "pab-ep-03" }, bia);
  assert.equal(linha(m, "pab-ft-001"), "| pab-ft-001 | pab-ft-001 | fatia | aceita | crítica | M |  | pab-ep-03 | rui |  |  | origem chamado 9 · triagem por bia em 2026-11-21 | 2026-11-09 |  |");
  assert.deepEqual(doc(m, `${PL}/fatias/pab-ft-001-um/pab-ft-001-um.json`), { id: "pab-ft-001", titulo: "Um", tipo: "fatia", pai: "pab-ep-03", pedido: "x" });
  assert.equal(m.commit, "backlog: triagem pab-ft-001");
  assert.throws(() => faz({ tipo: "aceitar", id: "pab-ft-001" }), /escolha o tamanho/);
  assert.throws(() => faz({ tipo: "aceitar", id: "pab-ft-001", tamanho: "P", pai: "pab-ft-002" }), /pab-ft-002 não é um épico aberto/);
  assert.throws(() => faz({ tipo: "aceitar", id: "pab-ft-002", tamanho: "P" }), /não está na triagem/);
  assert.throws(() => faz({ tipo: "aceitar", id: "pab-at-001", tamanho: "P" }), /não está na triagem/);
  m = faz({ tipo: "pedir-informacao", id: "pab-ft-001", pergunta: "em que | tela?" }, bia);
  assert.match(linha(m, "pab-ft-001"), /\| origem chamado 9 · falta: em que tela\? · para rui \|/);
  assert.throws(() => faz({ tipo: "pedir-informacao", id: "pab-ft-001" }), /escreva a pergunta/);
  // recusar e adiar na triagem também são de qualquer um; fora dela, de produto ou do responsável, e quem impede é obrigatório
  m = faz({ tipo: "cancelar", id: "pab-ft-001", duplicada: "pab-ft-002" }, bia);
  assert.match(linha(m, "pab-ft-001"), /\| cancelada \|.*\| duplicada de pab-ft-002 · desde 2026-11-21 \| .* · triagem por bia em 2026-11-21 \|/);
  assert.equal(m.commit, "backlog: triagem pab-ft-001");
  assert.throws(() => faz({ tipo: "cancelar", id: "pab-ft-001", duplicada: "pab-ft-999" }, bia), /pab-ft-999 não serve de original/);
  m = faz({ tipo: "impedir", id: "pab-ft-001", motivo: "agora não", ate: "2026-12-10" }, bia);
  assert.match(linha(m, "pab-ft-001"), /\| impedida \|.*\| agora não · desde 2026-11-21 · até 2026-12-10 · de nova \| .* · triagem por bia em 2026-11-21 \|/);
  assert.throws(() => faz({ tipo: "impedir", id: "pab-ft-001", motivo: "x" }, bia), /quem impede ou, para adiar, até quando/);
  assert.throws(() => faz({ tipo: "impedir", id: "pab-ft-003", motivo: "x" }, bia), /de quem tem produto/);
  assert.throws(() => faz({ tipo: "impedir", id: "pab-ft-002", motivo: "x" }), /diga quem impede/);

  // investir: de produto, com o pitch escrito e sem decisão — a decisão na ficha, o status e a tarefa de especificação
  assert.throws(() => faz({ tipo: "investir", id: "pab-ep-01" }, bia), /de quem tem produto/);
  assert.throws(() => faz({ tipo: "investir", id: "pab-ep-04" }), /ainda não tem pitch\.md/);
  assert.throws(() => faz({ tipo: "investir", id: "pab-ep-02" }), /não é um épico a moldar/);
  m = faz({ tipo: "investir", id: "pab-ep-01" });
  assert.deepEqual(doc(m, EP1), { id: "pab-ep-01", titulo: "Um", limite_de_investimento: "3 semanas", investimento: { decisao: "investir", por: "ana", em: "2026-11-21" } });
  assert.match(linha(m, "pab-ep-01"), /\| épico \| em-especificacao \|/);
  assert.equal(linha(m, "pab-ep-01", SP), "| pab-ep-01 | especificação | — |  | 2026-11-21 |  |");
  assert.equal(m.commit, "pab-ep-01 investir");
  // não investir, e o cancelar do épico a moldar por quem tem produto: a decisão vai à ficha e o motivo diz "não investir"
  for (const acao of [{ tipo: "nao-investir", id: "pab-ep-01", motivo: "sem verba" }, { tipo: "cancelar", id: "pab-ep-01", motivo: "sem verba" }]) {
    m = faz(acao);
    assert.deepEqual(doc(m, EP1).investimento, { decisao: "cancelar", por: "ana", em: "2026-11-21", motivo: "sem verba" });
    assert.match(linha(m, "pab-ep-01"), /\| cancelado \|.*\| não investir: sem verba · desde 2026-11-21 \|/);
    assert.equal(m.commit, "pab-ep-01 cancelar");
  }
  assert.throws(() => faz({ tipo: "nao-investir", id: "pab-ep-01" }), /por que não investir/);
  // aprovar o PRD: só a aprovação, na ficha; o status não muda
  m = faz({ tipo: "aprovar-prd", id: "pab-ep-02" });
  assert.deepEqual([Object.keys(m.arquivos), doc(m, EP2).prd, m.commit], [[EP2], { aprovado_por: "ana", aprovado_em: "2026-11-21" }, "pab-ep-02 aprovar PRD"]);
  esc({ [EP2]: serializar("epico", { id: "pab-ep-02", titulo: "Dois" }) }); assert.throws(() => faz({ tipo: "aprovar-prd", id: "pab-ep-02" }), /não diz que é para investir/);
  esc({ [EP2]: m.arquivos[EP2] });
  assert.throws(() => faz({ tipo: "aprovar-prd", id: "pab-ep-02" }), /já está aprovado \(ana · 2026-11-21\)/);
  // aprovar a ficha → Aprovado, elegível e o fim da especificação; o resto da ficha não muda
  assert.throws(() => faz({ tipo: "aprovar-ficha", id: "pab-ft-004" }), /não é uma fatia ou um bug aceita/);
  // qualquer pessoa da equipe aprova a ficha: aqui, a bia, sem produto
  m = faz({ tipo: "aprovar-ficha", id: "pab-ft-002" }, bia);
  assert.deepEqual(doc(m, `${PL}/fatias/pab-ft-002-dois/pab-ft-002-dois.json`), { id: "pab-ft-002", titulo: "Dois", tipo: "fatia", aprovado_por: "bia", aprovado_em: "2026-11-21", pedido: "x", regras: [{ numero: 1, texto: "x", fonte: "D-01" }] });
  assert.match(linha(m, "pab-ft-002"), /\| fatia \| elegivel \|/);
  assert.equal(linha(m, "pab-ft-002", SP), "| pab-ft-002 | especificação | bia |  | 2026-11-17 | 2026-11-21 |");
  assert.equal(m.commit, "backlog: refinamento pab-ft-002");
  // tirar a aprovação: volta a aceita, com o porquê na obs
  assert.throws(() => faz({ tipo: "desaprovar-ficha", id: "pab-ft-004", motivo: "regra mudou" }, null), /não está no equipe.json/);
  m = faz({ tipo: "desaprovar-ficha", id: "pab-ft-004", motivo: "regra mudou" }, caio);
  assert.deepEqual(doc(m, `${PL}/fatias/pab-ft-004-quatro/pab-ft-004-quatro.json`), { id: "pab-ft-004", titulo: "Quatro", tipo: "fatia", pedido: "x" });
  assert.match(linha(m, "pab-ft-004"), /\| aceita \|.*\| aprovação retirada em 2026-11-21: regra mudou \|/);

  // assumir o atendimento: a reserva (1 item) já foi consumida pelo pab-at-002 — avisa, e puxar assim mesmo fica na obs; o urgente passa
  assert.deepEqual(preparar(p, { tipo: "assumir", id: "pab-at-001", sonda: true }, { usuario: bia, agora }).alerta, { farol: "amarelo", titulo: "Reserva de capacidade estourada", linhas: ["2026/Sprint 01: 1 de 1 no atendimento, sem contar este"], botao: "Aceito puxar assim mesmo" });
  assert.match(linha(faz({ tipo: "assumir", id: "pab-at-001" }, bia), "pab-at-001"), /estourada, 1 de 1: puxar assim mesmo \(bia, 2026-11-21\)/);
  m = faz({ tipo: "assumir", id: "pab-at-001" });
  assert.match(linha(m, "pab-at-001"), /\| em-andamento \|  \|  \| ana \|.*reserva de capacidade estourada, 1 de 1: puxar assim mesmo \(ana, 2026-11-21\)/);
  assert.equal(doc(m, `${PL}/sustentacao/pab-at-001-um.json`).responsavel, "ana");
  assert.equal(linha(m, "pab-at-001", SP), "| pab-at-001 | atendimento | ana |  | 2026-11-21 |  |");
  assert.equal(m.commit, "pab-at-001 iniciar");
  assert.doesNotMatch(linha(faz({ tipo: "assumir", id: "pab-at-004" }, bia), "pab-at-004"), /reserva/);
  // assumir a especificação do épico: o responsável e a tarefa; a fatia não se puxa pelo quadro
  m = faz({ tipo: "assumir", id: "pab-ep-02" }, bia);
  assert.deepEqual([linha(m, "pab-ep-02").includes("| em-especificacao |  |  | bia |"), linha(m, "pab-ep-02", SP), m.commit], [true, "| pab-ep-02 | especificação | bia |  | 2026-11-21 |  |", "backlog: especificação pab-ep-02"]);
  assert.throws(() => faz({ tipo: "assumir", id: "pab-ft-004" }), /sa-desenvolver\.iniciar/);

  // concluir o atendimento: quem atende, com a resposta no registro
  assert.throws(() => faz({ tipo: "concluir", id: "pab-at-002", resposta: "x" }), /o atendimento é de caio/);
  assert.throws(() => faz({ tipo: "concluir", id: "pab-at-002" }, caio), /escreva a resposta/);
  m = faz({ tipo: "concluir", id: "pab-at-002", resposta: "Planilha enviada.\n## Horas\nSegue em anexo." }, caio);
  assert.equal(doc(m, `${PL}/sustentacao/pab-at-002-dois.json`).resposta, "Planilha enviada.\nHoras\nSegue em anexo.");
  assert.match(linha(m, "pab-at-002"), /\| concluida \|.*\| 2026-11-21 \|$/);
  assert.equal(linha(m, "pab-at-002", SP), "| pab-at-002 | atendimento | caio |  | 2026-11-18 | 2026-11-21 |");
  assert.deepEqual([m.commit, m.avisos[0]], ["pab-at-002 concluir", "a pab-ft-005 pode seguir: quem desenvolve tira o pab-at-002 do Em aberto do status dela"]);
  // o cancelar da sustentação diz o porquê na Resposta
  assert.equal(doc(faz({ tipo: "cancelar", id: "pab-at-002", motivo: "pedido retirado" }, caio), `${PL}/sustentacao/pab-at-002-dois.json`).resposta, "cancelado: pedido retirado");
  // concluir a fatia: desenvolvedor, com o MR mesclado; a data é a do merge e a última fatia fecha o épico
  assert.throws(() => faz({ tipo: "concluir", id: "pab-ft-005" }, caio), /não deu para conferir o MR/);
  assert.throws(() => faz({ tipo: "concluir", id: "pab-ft-005" }, caio, { mesclados: {} }), /ainda não foi mesclado/);
  // a virada com pendência: a janela mostra o farol antes, e concluir registra o desvio em vez de recusar
  const cob = path.join(p, PL, "cobertura.md"), ctx = { usuario: caio, agora, mesclados: { "pab-ft-005": { em: "2026-11-20" } } };
  fs.writeFileSync(cob, "# Cobertura\n\n**Virada:** pab-ft-005\n");
  const al = preparar(p, { tipo: "concluir", id: "pab-ft-005", sonda: true }, ctx).alerta, vira = (mais) => preparar(p, { tipo: "concluir", id: "pab-ft-005", ...mais }, ctx);
  assert.deepEqual([al.farol, al.titulo, al.botao], ["vermelho", "Virada sem conferência", "Aceito virar sem conferência"]);
  m = vira({ visto: al.visto, motivo: "a norma vence" });
  assert.match(m.arquivos[`${PL}/cobertura.md`], /\| pab-ft-005 \| 2026-11-21 \| caio \| vermelho \| Virada sem conferência; falta o mapa-migracao\.md[^|]*\| a norma vence \|/);
  assert.match(linha(m, "pab-ft-005"), /\| concluida \|.*virada com farol vermelho, desvio aceito por caio em 2026-11-21/);
  assert.match(vira({}).arquivos[`${PL}/cobertura.md`], /a lista não foi mostrada; ao gravar: Virada sem conferência/);
  assert.equal(transicoesDe(p, { id: "pab-ft-005", tipo: "fatia", status: "em-andamento" }, ctx).find((t) => t.tipo === "concluir").alerta.visto, al.visto);
  fs.rmSync(cob);
  m = faz({ tipo: "concluir", id: "pab-ft-005" }, caio, { mesclados: { "pab-ft-005": { em: "2026-11-20" } } });
  assert.match(linha(m, "pab-ft-005"), /\| concluida \|.*\| 2026-11-20 \|$/);
  assert.match(linha(m, "pab-ep-03"), /\| concluido \|.*\| 2026-11-20 \|$/);
  assert.equal(linha(m, "pab-ft-005", SP), "| pab-ft-005 | desenvolvimento | caio | DEV 7 | 2026-11-18 | 2026-11-20 |");
  assert.deepEqual([m.commit, m.avisos.length], ["pab-ft-005 concluir", 2]);

  // a sonda: o que cada item aceita agora, com o motivo do que está desligado; nada é gravado
  const de = (id, u, mesclados = {}) => transicoesDe(p, tabelaDoBacklog(p).find((x) => x.id === id), { usuario: u, agora, mesclados }).map((t) => `${t.tipo}${t.ok ? "" : ` ✗ ${t.motivo}`}`);
  assert.deepEqual(de("pab-ft-001", bia), ["aceitar", "pedir-informacao", "impedir", "cancelar"]);
  assert.deepEqual(de("pab-ep-01", ana), ["investir", "nao-investir", "para-sprint", "impedir"]);
  assert.deepEqual(de("pab-ep-04", bia), ["investir ✗ isso é de quem tem produto", "nao-investir ✗ isso é de quem tem produto"]);
  assert.deepEqual(de("pab-ft-003", ana), ["aprovar-ficha", "para-sprint", "impedir", "cancelar"]);
  assert.deepEqual(de("pab-ft-005", caio), ["para-backlog", "impedir", "cancelar"]);
  assert.deepEqual(de("pab-ft-005", caio, { "pab-ft-005": { em: null } }), ["concluir", "para-backlog", "impedir", "cancelar"]);
  assert.deepEqual(de("pab-at-002", caio), ["concluir", "para-backlog", "impedir", "cancelar"]);
  assert.deepEqual(de("pab-ep-03", ana), ["impedir", "cancelar"]);  // com fatias abertas, o cancelar do épico recusa ao gravar
  assert.deepEqual(de("pab-ft-001", null), ["aceitar ✗ o usuario do .sabia/local/perfil.json não está no equipe.json", "pedir-informacao ✗ o usuario do .sabia/local/perfil.json não está no equipe.json"]);
  assert.equal(transicoesDe(p, { id: "pab-ft-001", tipo: "fatia", status: "cancelada" }, { usuario: ana, agora }).length, 0);
});

test("Windows: o backlog.md com CRLF (core.autocrlf) é lido como o com LF, e a gravação mantém o fim de linha do arquivo", () => {
  const p = projeto("crlf"), f = path.join(p, BACKLOG), lf = fs.readFileSync(f, "utf8");
  fs.writeFileSync(f, "\uFEFF" + lf.replace(/\n/g, "\r\n"));
  assert.equal(lerTexto(f), lf);  // sem BOM e sem \r
  const m = preparar(p, { tipo: "reordenar", ids: ["pab-ft-005", "pab-ft-002", "pab-ft-004"] }, { usuario: ana, agora });
  assert.deepEqual(ordem(m.arquivos[BACKLOG]), ["pab-ep-01", "pab-ft-001", "pab-ft-005", "pab-ft-003", "pab-ft-002", "pab-ft-004"]);
  assert.ok(!m.arquivos[BACKLOG].includes("\r"), "a regra trabalha com LF");
  const gravado = comFimDeLinha(m.arquivos[BACKLOG], fs.readFileSync(f, "utf8"));
  assert.ok(gravado.includes("\r\n") && !/[^\r]\n/.test(gravado), "o arquivo que era CRLF segue CRLF, sem linha mista");
  assert.equal(comFimDeLinha("a\nb\n", "x\ny\n"), "a\nb\n");  // o que era LF segue LF
  assert.equal(comFimDeLinha("a\nb\n", null), "a\nb\n");  // arquivo novo: LF
});

test("comentar: o comentário é do item e vai para o fim dos comentários do documento dele, com data, hora e quem comentou", () => {
  const p = projeto("comentar"), FICHA = ".sabia/planejamento/fatias/pab-ft-003-exportar/pab-ft-003-exportar.json", REG = ".sabia/planejamento/sustentacao/pab-at-001-extracao.json";
  fs.mkdirSync(path.dirname(path.join(p, FICHA)), { recursive: true });
  fs.mkdirSync(path.join(p, ".sabia/planejamento/sustentacao"), { recursive: true });
  fs.writeFileSync(path.join(p, FICHA), serializar("ficha", { id: "pab-ft-003", titulo: "Exportar", tipo: "fatia", pedido: "exportar" }));
  fs.writeFileSync(path.join(p, REG), serializar("registro", { id: "pab-at-001", titulo: "Extração", pedido: "extrair" }));
  fs.appendFileSync(path.join(p, BACKLOG), linha("pab-at-001", "sustentação", "nova"));
  const quando = new Date(2026, 10, 21, 9, 5), depois = new Date(2026, 10, 21, 14, 30);
  // qualquer pessoa da equipe comenta, em qualquer status; só a ficha muda (o backlog fica como está)
  const m = preparar(p, { tipo: "comentar", id: "pab-ft-003", texto: "  ## Falta o layout do arquivo\r\n\r\n\r\n\r\nPergunto à área. <!-- some -->  " }, { usuario: bia, agora: quando });
  assert.deepEqual([Object.keys(m.arquivos), m.commit, m.remover], [[FICHA], "pab-ft-003 comentário", []]);
  assert.deepEqual(doc(m, FICHA), { id: "pab-ft-003", titulo: "Exportar", tipo: "fatia", pedido: "exportar", comentarios: [{ autor: "bia", quando: "2026-11-21 09:05", texto: "Falta o layout do arquivo\n\nPergunto à área." }] });
  // o segundo entra depois do primeiro, e o que veio antes na ficha não muda
  const m2 = preparar(p, { tipo: "comentar", id: "pab-ft-003", texto: "O layout é o do REG-2101." }, { usuario: ana, agora: depois, textos: m.arquivos });
  assert.deepEqual(comentariosDe(docDe(FICHA, m2.arquivos[FICHA])), [{ data: "2026-11-21", hora: "09:05", usuario: "bia", texto: "Falta o layout do arquivo\n\nPergunto à área." }, { data: "2026-11-21", hora: "14:30", usuario: "ana", texto: "O layout é o do REG-2101." }]);
  assert.deepEqual({ ...doc(m2, FICHA), comentarios: doc(m2, FICHA).comentarios.slice(0, 1) }, doc(m, FICHA));
  // o item concluído também recebe comentário; a sustentação comenta no registro
  assert.deepEqual(doc(preparar(p, { tipo: "comentar", id: "pab-at-001", texto: "ok" }, { usuario: bia, agora: quando }), REG).comentarios, [{ autor: "bia", quando: "2026-11-21 09:05", texto: "ok" }]);
  assert.deepEqual(preparar(p, { tipo: "comentar", id: "pab-ft-003", sonda: true }, { usuario: bia, agora }), { sonda: true });
  assert.throws(() => preparar(p, { tipo: "comentar", id: "pab-ft-003", texto: " \n " }, { usuario: bia, agora }), /escreva o comentário/);
  assert.throws(() => preparar(p, { tipo: "comentar", id: "pab-ft-003", texto: "x" }, { usuario: null, agora }), /equipe\.json/);
  assert.throws(() => preparar(p, { tipo: "comentar", id: "pab-ft-002", texto: "x" }, { usuario: bia, agora }), /pab-ft-002 não tem ficha/);
  assert.throws(() => preparar(p, { tipo: "comentar", id: "pab-ep-01", texto: "x" }, { usuario: ana, agora }), /ainda não tem ficha/);
});

test("modo kanban: a tarefa grava no kanban.md (que nasce se falta), sem sprint; levar para a sprint e devolver ao backlog não valem", () => {
  const p = projeto("kanban");
  fs.writeFileSync(path.join(p, ".sabia/planejamento/acordos.json"), JSON.stringify({ modo: "kanban", escopo: "aberto" }));
  fs.writeFileSync(path.join(p, ".sabia/planejamento/equipe.json"), JSON.stringify({ membros: [{ usuario: "ana", nome: "Ana", produto: true }] }));
  fs.appendFileSync(path.join(p, BACKLOG), linha("pab-ep-02", "épico", "em-especificacao"));
  const m = preparar(p, { tipo: "assumir", id: "pab-ep-02" }, { usuario: ana, agora });
  assert.equal(m.arquivos[".sabia/planejamento/kanban.md"], "# Kanban\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ep-02 | especificação | ana |  | 2026-11-21 |  |\n");
  fs.writeFileSync(path.join(p, ".sabia/planejamento/kanban.md"), m.arquivos[".sabia/planejamento/kanban.md"]);
  // a segunda tarefa entra no mesmo kanban.md, depois da primeira
  fs.appendFileSync(path.join(p, BACKLOG), linha("pab-ep-03", "épico", "em-especificacao"));
  const b = preparar(p, { tipo: "assumir", id: "pab-ep-03" }, { usuario: ana, agora });
  assert.match(b.arquivos[".sabia/planejamento/kanban.md"], /\| pab-ep-02 \| especificação \| ana \|  \| 2026-11-21 \|  \|\n\| pab-ep-03 \| especificação \| ana \|/);
  assert.throws(() => preparar(p, { tipo: "para-sprint", id: "pab-ft-002" }, { usuario: ana, agora }), /modo kanban: não há sprint/);
  assert.throws(() => preparar(p, { tipo: "para-backlog", id: "pab-ft-002" }, { usuario: ana, agora }), /modo kanban: não há sprint/);
  assert.ok(!transicoesDe(p, { id: "pab-ft-002", tipo: "fatia", status: "elegivel" }, { usuario: ana, agora }).some((t) => t.tipo === "para-sprint" || t.tipo === "para-backlog"));
});

test("release: o item vai para outra release sem tocar no roadmap, e o épico leva as fatias abertas", () => {
  const p = projeto("release"), RM = path.join(p, path.dirname(BACKLOG), "roadmap.md"), sec = (n, extra = "") => `## ${n}\n\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o |\n| Início | 2026-01-05 |\n| Fim | 2026-03-27 |\n| Concluída em | |\n\n`;
  const cab = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | depende de | relator | ib | tags | motivo | obs | entrou_em | concluida_em |", linha = (id, tipo, st, pai = "") => `| ${id} | T | ${tipo} | ${st} | | | | ${pai} | | | a | | | | | 2026-01-01 | |`;
  const grava = (t) => fs.writeFileSync(path.join(p, BACKLOG), t), manda = (x, usuario = ana) => preparar(p, { tipo: "release", ...x }, { usuario, agora });
  grava(`# Backlog\n\n${cab}\n${"|---".repeat(17)}|\n${[linha("pab-ep-01", "épico", "fatiado"), linha("pab-ft-001", "fatia", "concluida", "pab-ep-01"), linha("pab-ft-002", "fatia", "nova", "pab-ep-01"), linha("pab-ft-003", "bug", "nova"), linha("pab-at-001", "sustentação", "nova")].join("\n")}\n`);
  assert.throws(() => manda({ id: "pab-ft-003", release: "R1" }), /o roadmap\.md não existe/);
  fs.writeFileSync(RM, "# Roadmap\n\n" + sec("R1") + sec("R2") + sec("R2.1", "| Dentro de | R2 |\n") + sec("R2.2", "| Dentro de | R2 |\n"));
  const rel = (x) => Object.fromEntries(tabela(x.arquivos[BACKLOG], "id").map((l) => [l.id, l.release]));
  const um = manda({ id: "pab-ep-01", release: "r1" });
  assert.deepEqual([um.commit, um.avisos, Object.keys(um.arquivos), rel(um)], ["backlog: pab-ep-01 na release R1", ["pab-ft-002 foi junto"], [BACKLOG], { "pab-ep-01": "R1", "pab-ft-001": "", "pab-ft-002": "R1", "pab-ft-003": "", "pab-at-001": "" }]);
  // trocar de novo: a concluída fica gravada na release em que saiu
  grava(um.arquivos[BACKLOG]);
  const dois = manda({ id: "pab-ep-01", release: "R2.1" });
  assert.deepEqual(rel(dois), { "pab-ep-01": "R2.1", "pab-ft-001": "R1", "pab-ft-002": "R2.1", "pab-ft-003": "", "pab-at-001": "" });
  // a fatia pode ir sozinha para outra release; o item novo com pai nasce na do épico
  assert.equal(rel(manda({ id: "pab-ft-002", release: "R2.2" }))["pab-ft-002"], "R2.2");
  assert.equal(tabela(preparar(p, { tipo: "criar", item: "bug", titulo: "Novo", pedido: "x", pai: "pab-ep-01" }, { usuario: bia, agora }).arquivos[BACKLOG], "id").at(-1).release, "R1");
  for (const [x, erro] of [[{ id: "pab-ft-003", release: "R9" }, /a release R9 não existe/], [{ id: "pab-ft-003", release: "R2" }, /a R2 tem sub-releases: escolha R2\.1 ou R2\.2/], [{ id: "pab-ep-01", release: "R1" }, /nada mudou/], [{ id: "pab-ft-002", release: "" }, /vem do épico pab-ep-01/], [{ id: "pab-ft-001", release: "R1" }, /está concluida/]]) assert.throws(() => manda(x), erro);
  assert.throws(() => manda({ id: "pab-ft-003", release: "R1" }, bia), /quem tem produto/);
});

test("depende: os ids se conferem, e o ciclo, o id que não existe e quem não pode são recusados", () => {
  const p = projeto("depende"), cab = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | depende de | relator | ib | tags | motivo | obs | entrou_em | concluida_em |", linha = (id, tipo, st, pai = "") => `| ${id} | T | ${tipo} | ${st} | | | | ${pai} | | | a | | | | | 2026-01-01 | |`;
  const grava = (t) => fs.writeFileSync(path.join(p, BACKLOG), t), manda = (id, depende, usuario = ana) => preparar(p, { tipo: "depende", id, depende }, { usuario, agora });
  grava(`# Backlog\n\n${cab}\n${"|---".repeat(17)}|\n${[linha("pab-ep-01", "épico", "fatiado"), linha("pab-ft-001", "fatia", "concluida", "pab-ep-01"), linha("pab-ft-002", "fatia", "nova", "pab-ep-01"), linha("pab-ft-003", "bug", "nova"), linha("pab-ft-004", "fatia", "aceita"), linha("pab-at-001", "sustentação", "nova")].join("\n")}\n`);
  const um = manda("pab-ft-003", "pab-ft-002, pab-ft-001, pab-ft-002"), dep = (x) => tabela(x.arquivos[BACKLOG], "id").find((l) => l.id === "pab-ft-003")["depende de"];
  assert.deepEqual([dep(um), um.commit, um.avisos, Object.keys(um.arquivos)], ["pab-ft-002, pab-ft-001", "backlog: pab-ft-003 depende de pab-ft-002, pab-ft-001", [], [BACKLOG]]);
  grava(um.arquivos[BACKLOG]);
  assert.equal(manda("pab-ft-004", "pab-ft-003").commit, "backlog: pab-ft-004 depende de pab-ft-003");
  for (const [id, x, erro] of [["pab-ft-002", "pab-ft-003", /^Error: ciclo: /], ["pab-ft-004", "pab-ft-099", /pab-ft-099, que não está no backlog/], ["pab-ft-004", "pab-ft-004", /dele mesmo/], ["pab-ft-003", "pab-ft-002,pab-ft-001", /nada mudou/], ["pab-ft-001", "pab-ft-004", /está concluida/], ["pab-at-001", "pab-ft-004", /sustentação não tem/], ["pab-ft-004", "pab-at-001", /só fatia, bug e épico/]]) assert.throws(() => manda(id, x), erro, `${id} ← ${x}`);
  assert.throws(() => manda("pab-ft-004", "pab-ft-003", { usuario: "z", desenvolvedor: true, especificador: false, produto: false }), /quem tem produto ou especifica/);
  fs.writeFileSync(path.join(p, path.dirname(BACKLOG), "cronograma.md"), "# Cronograma\n");
  const tira = manda("pab-ft-003", "");
  assert.deepEqual([dep(tira), tira.commit, tira.avisos.length], ["", "backlog: pab-ft-003 sem precedência", 1]);
});

test("completarColunas: a que falta entra vazia no lugar dela, e o resto da linha fica como estava", () => {
  const { texto, faltavam } = completarColunas("# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | motivo | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n| pab-ep-01 | a \\| b | épico | nova |  |  |  |  | ana |  | nota |  |  |  |\n\nfim\n");
  assert.deepEqual(faltavam, ["release", "depende de", "tags"]);
  assert.match(texto, /\| pai \| release \| depende de \| relator \| ib \| tags \| obs \| motivo \|/); assert.match(texto, /\n\nfim\n$/);
  assert.deepEqual([tabela(texto, "id")[0]["título"], tabela(texto, "id")[0].relator, tabela(texto, "id")[0].obs, tabela(texto, "id")[0].release], [tabela("| id | título |\n|---|---|\n| x | a \\| b |\n", "id")[0]["título"], "ana", "nota", ""]);
  assert.deepEqual(completarColunas(texto).faltavam, []);
});

test("tabelaParaSecoes: o roadmap em tabela ganha uma seção por release; o Início e o Fim ficam com a pessoa", () => {
  const { texto, avisos } = tabelaParaSecoes("# Roadmap\n\nintro\n\n| Release | Objetivo | Épicos | Previsão |\n|---|---|---|---|\n| R1 | extrato | pab-ep-01 · a moldar (sa-refinar.moldar) | 2026/Sprint 05 |\n| R2 | pix | | |\n\nfim\n");
  assert.match(texto, /^# Roadmap\n\nintro\n\n## R1\n[^]*\| Objetivos \| extrato \|\n\| Início \| \|\n\| Fim \| \|\n[^]*### Itens\n- pab-ep-01\n\n## R2\n[^]*\n\nfim\n$/);
  assert.deepEqual(avisos, ['R1: ponha o Início e o Fim (a Previsão era "2026/Sprint 05"); saiu "a moldar (sa-refinar.moldar)", que não é item', "R2: ponha o Início e o Fim"]);
  assert.equal(tabelaParaSecoes(texto), null);
});

test("releasesParaColuna: a lista do roadmap vira a coluna, sem perder item; o que o backlog não tem fica na lista", () => {
  const sec = (n, extra, its) => `## ${n}\n\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o |\n| Início | 2026-01-05 |\n| Fim | 2026-03-27 |\n\n### Itens\n${its}\n`;
  const back = "# Backlog\n\n| id | título | pai | release | tags | obs |\n|---|---|---|---|---|---|\n| pab-ep-01 | a |  |  | x |  |\n| pab-ft-001 | b | pab-ep-01 |  |  |  |\n| pab-ft-002 | c | pab-ep-01 |  |  |  |\n| pab-ft-003 | d |  |  |  |  |\n";
  const m = releasesParaColuna("# Roadmap\n\n" + sec("R1", "| Tags | pix |\n", "- pab-ep-01\n- pab-ft-099\n") + sec("R2", "", "- pab-ft-002\n"), back);
  assert.deepEqual(tabela(m.backlog, "id").map((l) => [l.id, l.release, l.tags]), [["pab-ep-01", "R1", "x"], ["pab-ft-001", "R1", ""], ["pab-ft-002", "R2", ""], ["pab-ft-003", "", ""]]);
  assert.deepEqual([m.por, m.tags, m.ficou], [[{ release: "R1", ids: ["pab-ep-01", "pab-ft-001"] }, { release: "R2", ids: ["pab-ft-002"] }], [{ release: "R1", tags: ["pix"] }], ["pab-ft-099"]]);
  assert.match(m.roadmap, /## R1[^]*### Itens\n- pab-ft-099\n\n## R2/);
  assert.doesNotMatch(m.roadmap, /Tags|pab-ft-002|pab-ep-01/);
  // a release com sub-releases que ainda tem lista: os itens dela não somem
  const s = releasesParaColuna("# Roadmap\n\n" + sec("1", "", "- pab-ft-003\n") + sec("1.1", "| Dentro de | 1 |\n", "- pab-ep-01\n"), back);
  assert.deepEqual(s.ficou, ["pab-ft-003"]);
  assert.match(s.roadmap, /### Itens\n- pab-ft-003\n/);
  // já no formato da coluna: nada a fazer
  const pronto = releasesParaColuna("# Roadmap\n\n" + sec("R1", "", "- pab-ep-01\n"), back);
  assert.equal(releasesParaColuna(pronto.roadmap, pronto.backlog), null);
});

test("prototipação: a tarefa própria no ciclo, sem mexer no status; as raias da especificação e a do épico", () => {
  const PL = ".sabia/planejamento", KB = `${PL}/kanban.md`, p = path.join(raiz, "prototipacao");
  const esc = (arqs) => { for (const [f, t] of Object.entries(arqs)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); } };
  esc({
    ".sabia/sabia.md": "# Sabiá\n\n| Item | Valor |\n|---|---|\n| Telas | `sim` — x |\n",
    [`${PL}/acordos.json`]: JSON.stringify({ modo: "kanban", wip: { aceita: 1 } }),
    [BACKLOG]: "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em | motivo |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + linha("pab-ft-001", "fatia", "aceita") + linha("pab-ft-002", "fatia", "elegivel") + linha("pab-ft-003", "fatia", "nova") + linha("pab-ft-004", "fatia", "aceita"),
    [KB]: "# Kanban\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | especificação | ana |  | 2026-11-18 |  |\n",
  });
  const faz = (acao, usuario = bia) => preparar(p, acao, { usuario, agora });
  const quadro = () => statusDoProjeto({ projeto: p, exec: () => ({ status: 1, stdout: "", stderr: "" }), agora }).quadro, raia = (id) => quadro().itens.find((c) => c.id === id).coluna;
  // a especificação em curso tem raia própria; a que espera fica em Aceita, e o WIP conta o grupo
  assert.deepEqual([raia("pab-ft-001"), raia("pab-ft-004")], ["especificando", "aceita"]);
  assert.deepEqual([quadro().wip[0].nome, quadro().wip[0].atual], ["Especificação", 2]);
  assert.deepEqual(quadro().colunas.filter((c) => c.grupo === "especificacao").map((c) => c.nome), ["Aceita", "Em especificação", "Em prototipação"]);
  // abrir o protótipo: qualquer pessoa da equipe, com o responsável escolhido
  const m = faz({ tipo: "prototipar", id: "pab-ft-001", responsavel: "bia" });
  assert.deepEqual([Object.keys(m.arquivos), m.commit], [[KB], "backlog: protótipo pab-ft-001"]);
  assert.match(m.arquivos[KB], /\| pab-ft-001 \| prototipação \| bia \|  \| 2026-11-21 \|  \|/);
  esc(m.arquivos);
  assert.equal(raia("pab-ft-001"), "em-prototipacao");
  assert.equal(quadro().itens.find((c) => c.id === "pab-ft-001").status, "aceita");
  assert.throws(() => faz({ tipo: "prototipar", id: "pab-ft-001" }), /já tem protótipo em curso/);
  assert.throws(() => faz({ tipo: "prototipar", id: "pab-ft-003" }), /não abre tarefa de protótipo/);
  assert.throws(() => faz({ tipo: "encerrar-prototipo", id: "pab-ft-004" }), /não tem protótipo em curso/);
  // só planejar não muda a raia; o elegível com protótipo em curso continua Elegível, com o aviso
  esc(faz({ tipo: "prototipar", id: "pab-ft-004", quando: "planejar" }).arquivos);
  assert.equal(raia("pab-ft-004"), "aceita");
  esc(faz({ tipo: "prototipar", id: "pab-ft-002", responsavel: "bia" }).arquivos);
  const e = quadro().itens.find((c) => c.id === "pab-ft-002");
  assert.deepEqual([e.coluna, e.avisos.some((a) => /protótipo em aberto com bia/.test(a.mensagem))], ["elegivel", true]);
  // encerrar: a data de fim, e o card volta à outra tarefa em curso
  const f = faz({ tipo: "encerrar-prototipo", id: "pab-ft-001" });
  assert.match(f.arquivos[KB], /\| pab-ft-001 \| prototipação \| bia \|  \| 2026-11-21 \| 2026-11-21 \|/);
  esc(f.arquivos);
  assert.equal(raia("pab-ft-001"), "especificando");
});

const PLANO = ".sabia/planejamento", SPRINT = `${PLANO}/sprints/2026/sprint-01.md`, caio = { usuario: "caio", nome: "Caio", produto: false, desenvolvedor: true };
const CAMPOS = ["id", "título", "tipo", "status", "prioridade", "tamanho", "responsável", "pai", "release", "depende de", "relator", "ib", "tags", "motivo", "obs", "entrou_em", "concluida_em"];
/** Um projeto scrum com os itens ditos; `tarefas` são as linhas da sprint aberta (nulo: sem sprint). */
function monta(nome, itens, { tarefas = null, arqs = {} } = {}) {
  const p = projeto(nome), tab = (cab, ls) => `| ${cab.join(" | ")} |\n${"|---".repeat(cab.length)}|\n${ls.map((l) => `| ${cab.map((c) => l[c] ?? "").join(" | ")} |\n`).join("")}`;
  const todos = { [BACKLOG]: `# Backlog\n\n${tab(CAMPOS, itens.map((x) => ({ título: x.id, tipo: "fatia", relator: "rui", ...x })))}`, [`${PLANO}/acordos.json`]: JSON.stringify({ modo: "scrum", escopo: "aberto" }),
    ...(tarefas && { [SPRINT]: `# 2026/Sprint 01 · 2026-11-16 → 2026-11-27\n\n## Itens\n\n${tab(["Item", "Trabalho", "Responsável", "Tarefas", "iniciada_em", "concluida_em"], tarefas)}` }), ...arqs };
  for (const [f, t] of Object.entries(todos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); }
  return { p, faz: (acao, usuario = ana, mais = {}) => preparar(p, acao, { usuario, agora, ...mais }) };
}
const item = (m, id) => tabela(m.arquivos[BACKLOG], "id").find((l) => l.id === id), tarefa = (m, id) => tabela(m.arquivos[SPRINT], "Item").find((l) => l.Item === id);
const doEpico = (id, arq) => `${PLANO}/epicos/${id}-x/${arq ?? `${id}-x.json`}`;

test("assumir a especificação: recusa a que já está com a pessoa, avisa da ESP e não troca o início da tarefa", () => {
  const ep = { id: "pab-ep-01", tipo: "épico", status: "em-especificacao", responsável: "bia" };
  const { faz } = monta("n-assumir", [ep], { tarefas: [{ Item: "pab-ep-01", Trabalho: "especificação", Responsável: "bia", iniciada_em: "2026-11-17" }] });
  assert.throws(() => faz({ tipo: "assumir", id: "pab-ep-01" }, bia), /já está com você/);
  const m = faz({ tipo: "assumir", id: "pab-ep-01" });
  assert.deepEqual(m.avisos, ["com ELM, a tarefa ESP é pela sa-elm.item"]);
  assert.deepEqual([tarefa(m, "pab-ep-01")["Responsável"], tarefa(m, "pab-ep-01").iniciada_em], ["ana", "2026-11-17"]);
});

test("juntar-tags: a tag não se junta com ela mesma", () => {
  const { faz } = monta("n-tags", [{ id: "pab-ft-001", status: "nova", tags: "pix" }]);
  assert.throws(() => faz({ tipo: "juntar-tags", de: "pix", para: "Pix" }), /são a mesma/);
});

test("depende: o ciclo que o épico traz para as fatias dele é recusado, mesmo sem o épico no caminho", () => {
  const { faz } = monta("n-ciclo", [{ id: "pab-ep-01", tipo: "épico", status: "fatiado" }, { id: "pab-ep-02", tipo: "épico", status: "fatiado" }, { id: "pab-ft-001", status: "aceita", pai: "pab-ep-01" }, { id: "pab-ft-002", status: "aceita", pai: "pab-ep-02", "depende de": "pab-ft-001" }]);
  assert.throws(() => faz({ tipo: "depende", id: "pab-ep-01", depende: "pab-ep-02" }), /^Error: ciclo: /);
});

test("comentar: o comentário para em 2000 caracteres", () => {
  const F = `${PLANO}/fatias/pab-ft-001-x/pab-ft-001-x.json`, { faz } = monta("n-comentar", [{ id: "pab-ft-001", status: "aceita" }], { arqs: { [F]: serializar("ficha", { id: "pab-ft-001", titulo: "X", tipo: "fatia", pedido: "x" }) } });
  assert.equal(doc(faz({ tipo: "comentar", id: "pab-ft-001", texto: "a".repeat(2500) }), F).comentarios[0].texto.length, 2000);
});

test("concluir o atendimento: sem responsável no item vale o da tarefa em curso, e o registro precisa existir", () => {
  const R = `${PLANO}/sustentacao/pab-at-001-x.json`, tarefas = ["001", "002"].map((n) => ({ Item: `pab-at-${n}`, Trabalho: "atendimento", Responsável: "caio", iniciada_em: "2026-11-18" }));
  const { faz } = monta("n-concluir", ["001", "002"].map((n) => ({ id: `pab-at-${n}`, tipo: "sustentação", status: "em-andamento" })), { tarefas, arqs: { [R]: serializar("registro", { id: "pab-at-001", titulo: "X", pedido: "x" }) } });
  assert.equal(item(faz({ tipo: "concluir", id: "pab-at-001", resposta: "feito" }, caio), "pab-at-001").status, "concluida");
  assert.throws(() => faz({ tipo: "concluir", id: "pab-at-002", sonda: true }, caio), /não tem registro em/);
});

test("criar: não escreve por cima de arquivo, o IB de item fechado pode voltar e o nome leva cinco palavras", () => {
  const { faz } = monta("n-criar", [{ id: "pab-ft-001", status: "concluida", ib: "4567" }], { arqs: { [`${PLANO}/fatias/pab-ft-002-exportar/pab-ft-002-exportar.json`]: "{}\n" } });
  assert.throws(() => faz({ tipo: "criar", item: "fatia", titulo: "Exportar", pedido: "x" }), /pab-ft-002-exportar\.json já existe/);
  const m = faz({ tipo: "criar", item: "fatia", titulo: "Um dois três quatro cinco seis", pedido: "x", ib: "4567" });
  assert.ok(m.arquivos[`${PLANO}/fatias/pab-ft-002-um-dois-tres-quatro-cinco/pab-ft-002-um-dois-tres-quatro-cinco.json`]);
});

test("documentos: só a ficha da pasta do item conta; o arquivo solto do mesmo id, não", () => {
  const { p } = monta("n-documentos", [], { arqs: { [`${PLANO}/fatias/pab-ft-001-x.md`]: "# x\n", [`${PLANO}/fatias/pab-ft-001-x.json`]: "{}\n", [`${PLANO}/fatias/pab-ft-002-y/status.json`]: "{}\n" } });
  for (const id of ["pab-ft-001", "pab-ft-002"]) assert.deepEqual(arquivosDoItem(p, { id, tipo: "fatia" }, PLANO), {});
});

test("épico: a decisão não se refaz, não investir recusa com fatia aberta, o PRD precisa existir e só produto grava a decisão", () => {
  const ep = (n, status, mais = {}) => ({ id: `pab-ep-${n}`, tipo: "épico", status, ...mais }), ficha = (id, mais = {}) => ({ [doEpico(id)]: serializar("epico", { id, titulo: "X", ...mais }), [doEpico(id, "pitch.md")]: "# x\n" });
  const investimento = { decisao: "investir", por: "ana", em: "2026-11-10" };
  const { p, faz } = monta("n-epico", [ep("01", "a-moldar"), ep("02", "a-moldar"), ep("03", "em-especificacao"), ep("04", "a-moldar", { responsável: "bia" }), ep("05", "em-especificacao"), { id: "pab-ft-001", status: "aceita", pai: "pab-ep-02" }],
    { tarefas: [], arqs: { ...ficha("pab-ep-01", { investimento }), ...ficha("pab-ep-02"), ...ficha("pab-ep-03", { investimento }), ...ficha("pab-ep-04"), ...ficha("pab-ep-05", { investimento }), [doEpico("pab-ep-05", "prd.md")]: "# x\n" } });
  assert.throws(() => faz({ tipo: "investir", id: "pab-ep-01" }), /já tem a decisão \(investir\)/);
  assert.throws(() => faz({ tipo: "nao-investir", id: "pab-ep-02", motivo: "x" }), /tem fatias abertas/);
  assert.throws(() => faz({ tipo: "aprovar-prd", id: "pab-ep-03" }), /ainda não tem prd\.md/);
  // o responsável sem produto cancela, mas não decide o investimento
  const m = faz({ tipo: "cancelar", id: "pab-ep-04", motivo: "sem verba" }, bia);
  assert.deepEqual([Object.keys(m.arquivos), item(m, "pab-ep-04").motivo], [[BACKLOG], "sem verba · desde 2026-11-21"]);
  // a ordem dos botões: aprovar o PRD vem antes de assumir
  assert.deepEqual(transicoesDe(p, ep("05", "em-especificacao"), { usuario: ana, agora }).map((t) => t.tipo).slice(0, 2), ["aprovar-prd", "assumir"]);
});

test("executar: a recusa da regra dos requisitos devolve os arquivos, e o git rm que falha diz o que ficou alterado", () => {
  const git = (falha = {}) => (cmd, args) => ({ status: 0, stdout: args.includes("rev-parse") ? "main\n" : "", stderr: "", ...(falha[args[2]] ?? {}) }), id = "pab-ep-01", F = doEpico(id);
  const a = monta("n-requisitos", [{ id, tipo: "épico", status: "em-especificacao" }], { arqs: { [F]: serializar("epico", { id, titulo: "X", investimento: { decisao: "investir", por: "ana", em: "2026-11-10" } }), [doEpico(id, "prd.md")]: "# x\n",
    [doEpico(id, "requisitos/REG-2101-validar.md")]: "---\ntitle: Validar\nfuncionalidade: emprestimo\n---\n\nO sistema valida o empréstimo.\n" } });
  const antes = fs.readFileSync(path.join(a.p, F), "utf8");
  // sem o perfil nesta máquina, a regra dos requisitos não sabe quem aprova
  assert.throws(() => executar(a.p, { tipo: "aprovar-prd", id }, { exec: git(), usuario: ana, agora }), /requisito é aprovado por/);
  assert.equal(fs.readFileSync(path.join(a.p, F), "utf8"), antes);
  const b = projeto("n-git-rm");  // a pab-ft-003 tem pasta de spec
  assert.throws(() => executar(b, { tipo: "cancelar", id: "pab-ft-003", motivo: "x" }, { exec: git({ rm: { status: 1, stderr: "sem permissão" } }), usuario: ana, agora }), /os arquivos foram alterados.*git rm .*pab-ft-003-exportar: sem permissão/);
});

test("ficha: aprovar pede a ficha e fecha a tarefa que não começou com as duas datas; desaprovar avisa da tarefa que segue na sprint", () => {
  const ficha = (id) => ({ [`${PLANO}/fatias/${id}-x/${id}-x.json`]: serializar("ficha", { id, titulo: "X", tipo: "fatia", pedido: "x" }) });
  const { faz } = monta("n-ficha", [{ id: "pab-ft-001", status: "aceita" }, { id: "pab-ft-002", status: "aceita" }, { id: "pab-ft-003", status: "elegivel" }], { tarefas: [{ Item: "pab-ft-002", Trabalho: "especificação" }, { Item: "pab-ft-003", Trabalho: "desenvolvimento" }], arqs: { ...ficha("pab-ft-002"), ...ficha("pab-ft-003") } });
  assert.throws(() => faz({ tipo: "aprovar-ficha", id: "pab-ft-001" }), /ainda não tem ficha/);
  const t = tarefa(faz({ tipo: "aprovar-ficha", id: "pab-ft-002" }), "pab-ft-002");
  assert.deepEqual([t.iniciada_em, t.concluida_em], ["2026-11-21", "2026-11-21"]);
  assert.match(faz({ tipo: "desaprovar-ficha", id: "pab-ft-003", motivo: "x" }).avisos.join(), /a tarefa de desenvolvimento segue na sprint/);
});

test("situação: só o épico fatiado fecha com a última fatia, o impedido não se impede de novo e cancelar o que estava em andamento lembra do MR", () => {
  const motivo = "espera · por infra · desde 2026-11-10 · de em-andamento";
  const { faz } = monta("n-situacao", [{ id: "pab-ep-01", tipo: "épico", status: "impedido", motivo: "espera · por infra · desde 2026-11-10 · de fatiado" }, { id: "pab-ft-001", status: "impedida", pai: "pab-ep-01", motivo }]);
  const m = faz({ tipo: "cancelar", id: "pab-ft-001", motivo: "x" });
  assert.equal(item(m, "pab-ep-01").status, "impedido");
  assert.match(m.avisos.join(), /feche o MR sem merge .*gitlab_fechar_mr\) e rode na sessão: git branch -D <branch> · git push origin --delete <branch> · npx sabia loop apagar pab-ft-001;/);
  assert.throws(() => faz({ tipo: "impedir", id: "pab-ft-001", motivo: "x", por: "infra" }), /pab-ft-001 está impedida/);
  // com o git: os comandos com a branch de verdade, e a worktree do autopilot quando existe
  const { p, faz: faz2 } = monta("n-situacao-git", [{ id: "pab-ft-001", status: "em-andamento" }]);
  fs.mkdirSync(path.join(p, ".sabia/local/wt/pab-ft-001"), { recursive: true });
  const exec = (cmd, args) => (args.includes("for-each-ref") ? { status: 0, stdout: "main\npab-ft-001-um\norigin/pab-ft-001-um\n" } : { status: 1, stdout: "" });
  assert.match(faz2({ tipo: "cancelar", id: "pab-ft-001", motivo: "x" }, ana, { exec }).avisos.join(), /rode na sessão: git worktree remove \.sabia\/local\/wt\/pab-ft-001 · git branch -D pab-ft-001-um · git push origin --delete pab-ft-001-um · npx sabia loop apagar pab-ft-001;/);
  // com o git e sem branch do item (o bug que não começou, a sustentação): nada de <branch>
  const { faz: faz3 } = monta("n-situacao-sem-branch", [{ id: "pab-ft-002", status: "em-andamento" }]);
  const semBranch = (cmd, args) => (args.includes("for-each-ref") ? { status: 0, stdout: "main\norigin/main\n" } : { status: 1, stdout: "" });
  const aviso = faz3({ tipo: "cancelar", id: "pab-ft-002", motivo: "x" }, ana, { exec: semBranch }).avisos.join();
  assert.match(aviso, /rode na sessão: npx sabia loop apagar pab-ft-002;/);
  assert.doesNotMatch(aviso, /<branch>/);
});

test("protótipo e triagem: sem sprint aberta não se abre a tarefa, e o pai aceito é um épico aberto", () => {
  const { faz } = monta("n-prototipo", [{ id: "pab-ep-01", tipo: "épico", status: "concluido" }, { id: "pab-ft-001", status: "aceita" }, { id: "pab-ft-002", status: "nova" }]);
  assert.throws(() => faz({ tipo: "prototipar", id: "pab-ft-001" }), /não há sprint aberta/);
  assert.throws(() => faz({ tipo: "aceitar", id: "pab-ft-002", tamanho: "P", pai: "pab-ep-01" }), /pab-ep-01 não é um épico aberto/);
});

test("cancelar a fatia: da pasta dela sai tudo menos a ficha; com a spec na base ou a branch já contida nela, a pessoa confirma e fica registrado", () => {
  const linha2 = (m, id) => m.arquivos[BACKLOG].split("\n").find((x) => x.startsWith(`| ${id} |`));
  const p = projeto("cancelar-merge"), F = ".sabia/planejamento/fatias/pab-ft-004-x";
  for (const f of ["pab-ft-004-x.json", "status.json", "CT.csv", "research.md", "prototipos/v1/tela.html", "requisitos/RF-01.md"]) { fs.mkdirSync(path.dirname(path.join(p, F, f)), { recursive: true }); fs.writeFileSync(path.join(p, F, f), "{}\n"); }
  const m = preparar(p, { tipo: "cancelar", id: "pab-ft-004", motivo: "fora" }, { usuario: ana, agora });
  assert.deepEqual(m.remover, ["CT.csv", "prototipos", "research.md", "status.json"].map((n) => path.join(F, n)));
  assert.doesNotMatch(linha2(m, "pab-ft-004"), /depois do merge/);
  // a spec na base (pab-ft-003) e a branch contida nela (pab-ft-004)
  const git = (cmd, args) => (args.includes("for-each-ref") ? { status: 0, stdout: "pab-ft-004-x\norigin/pab-ft-0041\n" } : args.includes("merge-base") ? { status: args.includes("pab-ft-004-x") ? 0 : 1, stdout: "" } : { status: 1, stdout: "" });
  const s3 = preparar(p, { tipo: "cancelar", id: "pab-ft-003", sonda: true }, { usuario: ana, agora, exec: git }), s4 = preparar(p, { tipo: "cancelar", id: "pab-ft-004", sonda: true }, { usuario: ana, agora, exec: git });
  assert.deepEqual([s3.alerta.titulo, s3.alerta.linhas[0], s4.alerta.linhas[0], s4.alerta.botao], ["pab-ft-003 parece já mergeado", "a pasta da spec está na base: .kiro/specs/pab-ft-003-exportar", "a branch pab-ft-004-x já está contida na base", "Cancelar assim mesmo"]);
  const c4 = preparar(p, { tipo: "cancelar", id: "pab-ft-004", motivo: "fora" }, { usuario: ana, agora, exec: git });
  assert.match(linha2(c4, "pab-ft-004"), /cancelada depois do merge \(a branch pab-ft-004-x já está contida na base\): confirmado por ana em 2026-11-21/);
  // sem os sinais, sem o aviso
  assert.equal(preparar(p, { tipo: "cancelar", id: "pab-ft-005", sonda: true }, { usuario: ana, agora, exec: git }).alerta, undefined);
});
