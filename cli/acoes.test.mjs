// Testes do lote de ações do backlog (`reordenar` e `prepararLote`), que a página da review usa no Publicar. As ações
// uma a uma do quadro Kanban são testadas no sabia.test.mjs.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { executar, lerComentarios, preparar, prepararLote, transicoesDe, releasesParaColuna } from "./acoes.mjs";
import { comFimDeLinha, lerTexto, statusDoProjeto, tabela } from "./status.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-acoes-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const BACKLOG = ".sabia/planejamento/backlog.md", agora = new Date("2026-11-21T12:00:00Z");
const tabelaDoBacklog = (p) => tabela(fs.readFileSync(path.join(p, ".sabia/planejamento/backlog.md"), "utf8"), "id");
const ana = { usuario: "ana", nome: "Ana", produto: true }, bia = { usuario: "bia", nome: "Bia", produto: false };
const linha = (id, tipo, status, pai = "") => `| ${id} | ${id} | ${tipo} | ${status} |  | M |  | ${pai} |  |  |  | 2026-11-09 |  |  |\n`;
function projeto(nome) {
  const p = path.join(raiz, nome);
  fs.mkdirSync(path.join(p, ".sabia/planejamento"), { recursive: true });
  fs.mkdirSync(path.join(p, ".kiro/specs/ft-003-exportar"), { recursive: true });
  fs.writeFileSync(path.join(p, BACKLOG), "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em | motivo |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
    + linha("EP-01", "épico", "fatiado") + linha("FT-001", "fatia", "concluida", "EP-01") + linha("FT-002", "fatia", "elegivel") + linha("FT-003", "fatia", "aceita", "EP-01") + linha("FT-004", "fatia", "aceita") + linha("FT-005", "bug", "nova"));
  return p;
}
const ordem = (texto) => texto.split("\n").filter((l) => /^\| [A-Z]+-\d+ /.test(l)).map((l) => l.split("|")[1].trim());

test("reordenar: os itens citados trocam de lugar entre as posições deles; é de quem tem produto", () => {
  const p = projeto("ordem");
  const m = preparar(p, { tipo: "reordenar", ids: ["FT-005", "FT-002", "FT-004"] }, { usuario: ana, agora });
  assert.deepEqual(ordem(m.arquivos[BACKLOG]), ["EP-01", "FT-001", "FT-005", "FT-003", "FT-002", "FT-004"]);  // FT-003 e os terminais ficam onde estavam
  assert.deepEqual([m.commit, m.remover, fs.readFileSync(path.join(p, BACKLOG), "utf8") === m.arquivos[BACKLOG]], ["backlog: ordem", [], false]);  // não grava
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["FT-002", "FT-004", "FT-005"] }, { usuario: ana, agora }), /nada mudou/);
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["FT-002", "FT-099"] }, { usuario: ana, agora }), /FT-099 não está no backlog/);
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["FT-002", "FT-002"] }, { usuario: ana, agora }), /repete item/);
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["FT-005", "FT-002"] }, { usuario: bia, agora }), /de quem tem produto/);
  assert.throws(() => preparar(p, { tipo: "reordenar", ids: ["FT-005", "FT-002"] }, { usuario: null, agora }), /equipe\.json/);
});

test("lote: a ordem e os cancelamentos saem num backlog.md só, cada ação sobre a anterior; a recusada derruba tudo", () => {
  const p = projeto("lote"), antes = fs.readFileSync(path.join(p, BACKLOG), "utf8");
  const m = prepararLote(p, [{ tipo: "reordenar", ids: ["FT-005", "FT-002", "FT-004"] }, { tipo: "reordenar", ids: ["FT-005"] }, { tipo: "cancelar", id: "FT-004", motivo: "fora do escopo" }, { tipo: "cancelar", id: "FT-003", motivo: "duplicada" }], { usuario: ana, agora });
  const texto = m.arquivos[BACKLOG];
  assert.deepEqual(ordem(texto), ["EP-01", "FT-001", "FT-005", "FT-003", "FT-002", "FT-004"]);
  assert.match(texto, /\| FT-004 \| FT-004 \| fatia \| cancelada \|.*\| fora do escopo · desde 2026-11-21 \|/);
  assert.match(texto, /\| FT-003 \| FT-003 \| fatia \| cancelada \|/);
  // a última fatia aberta do épico cancelada fecha o épico (uma irmã foi concluída), e a pasta da spec sai
  assert.match(texto, /\| EP-01 \| EP-01 \| épico \| concluido \|.*\| 2026-11-21 \|/);
  assert.deepEqual([m.commits, m.remover, m.avisos], [["backlog: ordem", "FT-004 cancelar", "FT-003 cancelar"], [path.join(".kiro/specs", "ft-003-exportar")], ["o épico EP-01 ficou concluido"]]);
  assert.equal(fs.readFileSync(path.join(p, BACKLOG), "utf8"), antes);  // nada foi gravado
  assert.throws(() => prepararLote(p, [{ tipo: "reordenar", ids: ["FT-005", "FT-002"] }, { tipo: "cancelar", id: "FT-001", motivo: "x" }], { usuario: ana, agora }), /FT-001 está concluida/);
  assert.deepEqual(prepararLote(p, [], { usuario: ana, agora }).arquivos, {});
});

test("criar: o cadastro pelo quadro — o próximo id da série, a linha no fim do backlog e o corpo mínimo; quem é da equipe cria, e o que falha se desfaz", () => {
  const p = projeto("criar");
  // fatia: FT é a série da fatia e do bug; o id conta os terminais; o texto da pessoa não quebra a tabela
  const f = preparar(p, { tipo: "criar", item: "fatia", titulo: "Exportar o extrato | em CSV", pedido: "Baixar o extrato\nem CSV", quem: "externo: financeiro" }, { usuario: bia, agora });
  assert.equal(f.arquivos[BACKLOG].trimEnd().split("\n").at(-1), "| ft-006 | Exportar o extrato em CSV | fatia | nova |  |  |  |  | externo: financeiro |  | cadastro por bia em 2026-11-21 | 2026-11-21 |  |  |");  // quem pediu é o relator
  assert.equal(f.arquivos[".sabia/planejamento/fatias/ft-006-exportar-o-extrato-em-csv.md"], "# ft-006 · Exportar o extrato em CSV\n\n**Tipo:** fatia\n\n## Pedido\nBaixar o extrato em CSV\n**Quem pediu:** externo: financeiro\n");
  assert.deepEqual([f.id, f.commit, f.avisos], ["ft-006", "backlog: cadastro ft-006", ["ft-006 entra como nova: a triagem é da sa-triar"]]);
  assert.equal(fs.existsSync(path.join(p, ".sabia/planejamento/fatias")), false);  // preparar não grava
  const b = preparar(p, { tipo: "criar", item: "bug", titulo: "Erro no login", pedido: "Erro 500 com senha vazia" }, { usuario: bia, agora });
  assert.match(b.arquivos[".sabia/planejamento/fatias/ft-006-erro-no-login.md"], /\*\*Tipo:\*\* bug\n\n## Pedido\n\*\*Passos:\*\* — · \*\*Atual:\*\* Erro 500 com senha vazia · \*\*Esperado:\*\* — · \*\*Reproduzido:\*\* detalhe insuficiente · \*\*Quem pediu:\*\* bia\n$/);
  // épico: só a linha, a moldar; sustentação: a série da categoria e o registro
  const e = preparar(p, { tipo: "criar", item: "épico", titulo: "Cobrança automática" }, { usuario: bia, agora });
  assert.deepEqual([Object.keys(e.arquivos), e.arquivos[BACKLOG].trimEnd().split("\n").at(-1)], [[BACKLOG], "| ep-02 | Cobrança automática | épico | a-moldar |  |  |  |  | bia |  | cadastro por bia em 2026-11-21 | 2026-11-21 |  |  |"]);
  const s = preparar(p, { tipo: "criar", item: "sustentação", categoria: "AT", titulo: "Listar boletos vencidos", pedido: "Planilha de novembro" }, { usuario: bia, agora });
  assert.match(s.arquivos[".sabia/planejamento/sustentacao/at-001-listar-boletos-vencidos.md"], /^# at-001 · Listar boletos vencidos\n\n\*\*Categoria:\*\* AT · \*\*Origem:\*\* — · \*\*Pedido por:\*\* bia · \*\*Prazo:\*\* — · \*\*Responsável:\*\* —\n\n## Pedido\nPlanilha de novembro\n/);
  assert.match(s.arquivos[BACKLOG], /\| at-001 \| Listar boletos vencidos \| sustentação \| nova \|/);
  // o que a regra recusa
  const cria = (a, u = bia) => () => preparar(p, { tipo: "criar", ...a }, { usuario: u, agora });
  assert.throws(cria({ item: "fatia", titulo: "x", pedido: "y" }, null), /equipe\.json/);
  assert.throws(cria({ item: "tarefa", titulo: "x", pedido: "y" }), /escolha o tipo/);
  assert.throws(cria({ item: "fatia", titulo: " | ", pedido: "y" }), /dê um título/);
  assert.throws(cria({ item: "fatia", titulo: "x" }), /descreva o pedido/);
  assert.throws(cria({ item: "sustentação", categoria: "ZZ", titulo: "x", pedido: "y" }), /a categoria da sustentação é uma de AT, IM, BD, IN, OP, EX/);
  // executar: grava a linha e cria o arquivo; se o commit falha, o backlog volta e o arquivo novo some
  const git = (falha = {}) => (cmd, args) => ({ status: 0, stdout: args.includes("rev-parse") ? "main\n" : "", stderr: "", ...(falha[args[2]] ?? {}) });
  const antes = fs.readFileSync(path.join(p, BACKLOG), "utf8"), ficha = path.join(p, ".sabia/planejamento/fatias/ft-006-exportar.md");
  assert.throws(() => executar(p, { tipo: "criar", item: "fatia", titulo: "Exportar", pedido: "CSV" }, { exec: git({ commit: { status: 1, stderr: "hook recusou" } }), usuario: bia, agora }), /git commit: hook recusou/);
  assert.deepEqual([fs.readFileSync(path.join(p, BACKLOG), "utf8") === antes, fs.existsSync(ficha)], [true, false]);
  assert.deepEqual(executar(p, { tipo: "criar", item: "fatia", titulo: "Exportar", pedido: "CSV" }, { exec: git(), usuario: bia, agora }), { commit: "backlog: cadastro ft-006", avisos: ["ft-006 entra como nova: a triagem é da sa-triar"], id: "ft-006" });
  assert.equal(fs.existsSync(ficha), true);
  assert.equal(preparar(p, { tipo: "criar", item: "fatia", titulo: "Outra", pedido: "y" }, { usuario: bia, agora }).id, "ft-007");  // o próximo, depois do gravado
});

test("tags: o criar e o etiquetar acrescentam a coluna ao backlog antigo; a nova parecida só com a confirmação; juntar troca em todos", () => {
  const p = projeto("tags");
  const c = preparar(p, { tipo: "criar", item: "épico", titulo: "Pix", tags: "Pagamento, Legado" }, { usuario: bia, agora });
  const ls = c.arquivos[BACKLOG].trimEnd().split("\n");
  assert.match(ls[1], /\| ib \| tags \| obs \|/);
  assert.equal(ls[2], "|" + Array(15).fill("---").join("|") + "|");
  assert.equal(tabela(c.arquivos[BACKLOG], "id").at(-1).tags, "pagamento, legado");
  assert.equal(tabela(c.arquivos[BACKLOG], "id")[0].tags, "");
  // sem tag, a tabela antiga fica como está
  assert.doesNotMatch(preparar(p, { tipo: "criar", item: "épico", titulo: "Outro" }, { usuario: bia, agora }).arquivos[BACKLOG], /\| tags \|/);
  fs.writeFileSync(path.join(p, BACKLOG), c.arquivos[BACKLOG]);
  assert.throws(() => preparar(p, { tipo: "etiquetar", id: "FT-002", tags: "pagamentos" }, { usuario: bia, agora }), /"pagamentos" parece "pagamento" \(1 item\): use a que já existe ou confirme a nova/);
  const e = preparar(p, { tipo: "etiquetar", id: "ft-002", tags: ["pagamentos", "legado"], confirmadas: ["pagamentos"] }, { usuario: bia, agora });
  assert.deepEqual([e.commit, tabela(e.arquivos[BACKLOG], "id").find((l) => l.id === "FT-002").tags], ["backlog: tags FT-002", "pagamentos, legado"]);
  assert.throws(() => preparar(p, { tipo: "etiquetar", id: "FT-001", tags: "x" }, { usuario: bia, agora }), /está concluida/);
  assert.throws(() => preparar(p, { tipo: "etiquetar", id: "FT-002", tags: "x" }, { usuario: null, agora }), /equipe\.json/);
  fs.writeFileSync(path.join(p, BACKLOG), e.arquivos[BACKLOG]);
  const j = preparar(p, { tipo: "juntar-tags", de: "pagamentos", para: "pagamento" }, { usuario: bia, agora });
  assert.deepEqual([j.commit, j.avisos], ["backlog: tags pagamentos → pagamento", ["1 item trocou pagamentos por pagamento"]]);
  assert.deepEqual(tabela(j.arquivos[BACKLOG], "id").filter((l) => l.tags).map((l) => [l.id, l.tags]), [["FT-002", "pagamento, legado"], ["ep-02", "pagamento, legado"]]);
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
  const a = cria({ urgente: true, porque: "cliente parado | desde 01/12", pai: "EP-01", ib: "600123", origem: "FT-001", quem: "bia" }, ana);
  assert.deepEqual([ult(a).prioridade, ult(a).pai, ult(a).ib, ult(a).relator, ult(a).obs], ["crítica", "EP-01", "600123", "bia", "origem FT-001 · urgente: cliente parado desde 01/12 · cadastro por ana em 2026-11-21"]);
  assert.match(a.arquivos[`${PL}/fatias/ft-006-exportar.md`], /\*\*Tipo:\*\* fatia · \*\*Pai:\*\* EP-01\n/);
  assert.deepEqual(a.avisos, ["ft-006 entra como nova: a triagem é da sa-triar", "ft-006 entra urgente (prioridade crítica): a política do acordos.json deixa puxar acima do WIP"]);
  // quem não tem produto: a prioridade fica vazia e o pedido de urgência fica marcado para a triagem
  const b = cria({ urgente: true, porque: "prazo legal" });
  assert.deepEqual([ult(b).prioridade, ult(b).relator, ult(b).obs], ["", "bia", "pedido como urgente por bia: prazo legal · cadastro por bia em 2026-11-21"]);
  assert.equal(b.avisos[1], "ft-006 entra pedido como urgente: quem tem produto confirma na triagem");
  // bug: esperado e passos na ficha; sustentação: prazo e origem do pedido no registro, com o externo de relator
  const g = cria({ item: "bug", esperado: "Cancelar só o duplicado", passos: "1. rodar 2. ver" });
  assert.match(g.arquivos[`${PL}/fatias/ft-006-exportar.md`], /\*\*Passos:\*\* 1\. rodar 2\. ver · \*\*Atual:\*\* CSV · \*\*Esperado:\*\* Cancelar só o duplicado ·/);
  const s = cria({ item: "sustentação", categoria: "OP", prazo: "2026-12-10", origem_pedido: "chamado CH-0001", quem: "externo:  Prefeitura" });
  assert.match(s.arquivos[`${PL}/sustentacao/op-001-exportar.md`], /\*\*Origem:\*\* chamado CH-0001 · \*\*Pedido por:\*\* externo: Prefeitura · \*\*Prazo:\*\* 2026-12-10 ·/);
  assert.equal(ult(s).relator, "externo: Prefeitura");
  // o que o servidor recusa, mesmo que o diálogo não deixe mandar
  const erro = (a, re, u) => assert.throws(() => cria(a, u), re);
  erro({ quem: "eva" }, /eva não é da equipe/);
  erro({ quem: "fulano" }, /fulano não é da equipe/);
  erro({ quem: "externo:" }, /externo: <área ou nome>/);
  erro({ urgente: true }, /por que é urgente/);
  erro({ item: "épico", urgente: true, porque: "x" }, /épico não é urgente/, ana);
  erro({ ib: "IB-12" }, /só o número/);
  erro({ pai: "FT-002" }, /FT-002 não é um épico/);
  erro({ pai: "EP-09" }, /EP-09 não é um épico/);
  erro({ item: "sustentação", categoria: "AT", pai: "EP-01" }, /só fatia e bug têm épico pai/);
  erro({ origem: "FT-099" }, /FT-099 não está no backlog/);
  erro({ prazo: "2026-12-10" }, /só a sustentação tem prazo/);
  erro({ item: "sustentação", categoria: "AT", prazo: "amanhã" }, /o prazo é uma data/);
  erro({ esperado: "x" }, /esperado e passos são do bug/);
  erro({ origem_pedido: "ESC1" }, /origem do pedido é da sustentação/);
  // o épico pai fechado e o IB que já está num item aberto
  fs.appendFileSync(path.join(p, BACKLOG), "| EP-02 | EP-02 | épico | concluido |  |  |  |  |  |  |  | 2026-11-09 |  |  |\n| FT-007 | FT-007 | fatia | nova |  |  |  |  |  | 4567 |  | 2026-11-09 |  |  |\n");
  erro({ pai: "EP-02" }, /o épico EP-02 está concluido/);
  erro({ ib: "4567" }, /o IB 4567 já está no FT-007/);
});

test("transições sem agente: triagem, aprovações, assumir e concluir gravam o que o fluxo dono grava; a sonda diz o que vale e por quê", () => {
  const p = path.join(raiz, "transicoes"), PL = ".sabia/planejamento", SP = `${PL}/sprints/2026/sprint-01.md`;
  const esc = (arqs) => { for (const [f, t] of Object.entries(arqs)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); } };
  const l = (id, tipo, status, mais = {}) => `| ${id} | ${id} | ${tipo} | ${status} | ${mais.prioridade ?? ""} | ${mais.tamanho ?? ""} | ${mais.resp ?? ""} | ${mais.pai ?? ""} | rui | | ${mais.motivo ?? ""} | ${mais.obs ?? ""} | 2026-11-09 | |\n`;
  const DOR = (ok) => `## DoR\n- [x] entrada mínima do tipo\n- [${ok ? "x" : " "}] cenários CT-nn com Então verificável\n- [ ] com ELM, arquivos de elm/ aprovados pelo especificador\n- [ ] ficha aprovada (bug sem artefatos afetados dispensa)\n`;
  esc({
    [BACKLOG]: "# Backlog\n\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + l("EP-01", "épico", "a-moldar") + l("EP-02", "épico", "em-especificacao") + l("EP-03", "épico", "fatiado") + l("EP-04", "épico", "a-moldar")
      + l("FT-001", "fatia", "nova", { obs: "origem chamado 9 · falta: qual tela? · para rui" }) + l("FT-002", "fatia", "aceita", { tamanho: "M" }) + l("FT-003", "bug", "aceita", { tamanho: "P" })
      + l("FT-004", "fatia", "elegivel", { tamanho: "P" }) + l("FT-005", "fatia", "em-andamento", { tamanho: "M", resp: "caio", pai: "EP-03" })
      + l("AT-001", "sustentação", "nova") + l("AT-002", "sustentação", "em-andamento", { resp: "caio", obs: "origem FT-005" }) + l("AT-003", "sustentação", "nova") + l("AT-004", "sustentação", "nova", { prioridade: "crítica" }),
    [SP]: "# 2026/Sprint 01 · 2026-11-16 → 2026-11-27\n\n**Reserva de capacidade:** 1 itens (20%)\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n"
      + "| FT-002 | especificação | bia | | 2026-11-17 | |\n| FT-005 | desenvolvimento | caio | DEV 7 | 2026-11-18 | |\n| AT-002 | atendimento | caio | | 2026-11-18 | |\n\n## Review\n",
    [`${PL}/epicos/EP-01-um/pitch.md`]: "# EP-01 · Um\n\n**Aprovado:** —\n\n## Problema\nx\n\n## Decisões\n| D-nn | Decisão |\n|---|---|\n\n## Decisão\n",
    [`${PL}/epicos/EP-02-dois/pitch.md`]: "# EP-02 · Dois\n\n**Aprovado:** ana · 2026-11-10\n\n## Decisão\nDecisão: investir\n",
    [`${PL}/epicos/EP-02-dois/prd.md`]: "# PRD — EP-02 Dois\n**Aprovado:** —\n\n## Problema\nx\n",
    [`${PL}/fatias/FT-001-um.md`]: "# FT-001 · Um\n\n**Tipo:** fatia\n\n## Entrada\n**Pedido:** x · **Quem pediu:** rui\n",
    [`${PL}/fatias/FT-002-dois.md`]: `# FT-002 · Dois\n\n**Aprovado:** —\n**Tipo:** fatia · **Pai:** —\n\n## Regras\n- R1 · x · fonte: D-01\n\n${DOR(true)}`,
    [`${PL}/fatias/FT-003-tres.md`]: `# FT-003 · Três\n\n**Aprovado:** —\n**Tipo:** bug\n\n${DOR(false)}`,
    [`${PL}/fatias/FT-004-quatro.md`]: `# FT-004 · Quatro\n\n**Aprovado:** ana · 2026-11-12\n**Tipo:** fatia\n\n${DOR(true).replace("[ ] ficha", "[x] ficha")}`,
    [`${PL}/sustentacao/AT-001-um.md`]: "# AT-001 · Um\n\n**Categoria:** AT · **Origem:** — · **Pedido por:** financeiro · **Prazo:** — · **Responsável:** —\n\n## Pedido\nx\n\n## Atividade\n\n## Resposta\n\n## Horas\n| Data | Horas |\n|---|---|\n",
    [`${PL}/sustentacao/AT-002-dois.md`]: "# AT-002 · Dois\n\n**Categoria:** AT · **Responsável:** caio\n\n## Pedido\nx\n\n## Resposta\n\n## Horas\n| Data | Horas |\n|---|---|\n",
  });
  const caio = { usuario: "caio", nome: "Caio", produto: false, desenvolvedor: true };
  const faz = (acao, usuario = ana, mais = {}) => preparar(p, acao, { usuario, agora, ...mais });
  const linha = (m, id, arq = BACKLOG) => m.arquivos[arq].split("\n").find((x) => x.startsWith(`| ${id} |`));

  // triagem: qualquer pessoa da equipe; aceitar leva tamanho, prioridade e pai, tira o `falta:` e põe o Pai na ficha
  let m = faz({ tipo: "aceitar", id: "FT-001", tamanho: "m", prioridade: "crítica", pai: "ep-03" }, bia);
  assert.equal(linha(m, "FT-001"), "| FT-001 | FT-001 | fatia | aceita | crítica | M |  | EP-03 | rui |  |  | origem chamado 9 · triagem por bia em 2026-11-21 | 2026-11-09 |  |");
  assert.match(m.arquivos[`${PL}/fatias/FT-001-um.md`], /^\*\*Tipo:\*\* fatia · \*\*Pai:\*\* EP-03$/m);
  assert.equal(m.commit, "backlog: triagem FT-001");
  assert.throws(() => faz({ tipo: "aceitar", id: "FT-001" }), /escolha o tamanho/);
  assert.throws(() => faz({ tipo: "aceitar", id: "FT-001", tamanho: "P", pai: "FT-002" }), /FT-002 não é um épico aberto/);
  assert.throws(() => faz({ tipo: "aceitar", id: "FT-002", tamanho: "P" }), /não está na triagem/);
  assert.throws(() => faz({ tipo: "aceitar", id: "AT-001", tamanho: "P" }), /não está na triagem/);
  m = faz({ tipo: "pedir-informacao", id: "FT-001", pergunta: "em que | tela?" }, bia);
  assert.match(linha(m, "FT-001"), /\| origem chamado 9 · falta: em que tela\? · para rui \|/);
  assert.throws(() => faz({ tipo: "pedir-informacao", id: "FT-001" }), /escreva a pergunta/);
  // recusar e adiar na triagem também são de qualquer um; fora dela, de produto ou do responsável, e quem impede é obrigatório
  m = faz({ tipo: "cancelar", id: "FT-001", duplicada: "ft-002" }, bia);
  assert.match(linha(m, "FT-001"), /\| cancelada \|.*\| duplicada de FT-002 · desde 2026-11-21 \| .* · triagem por bia em 2026-11-21 \|/);
  assert.equal(m.commit, "backlog: triagem FT-001");
  assert.throws(() => faz({ tipo: "cancelar", id: "FT-001", duplicada: "FT-999" }, bia), /FT-999 não serve de original/);
  m = faz({ tipo: "impedir", id: "FT-001", motivo: "agora não", ate: "2026-12-10" }, bia);
  assert.match(linha(m, "FT-001"), /\| impedida \|.*\| agora não · desde 2026-11-21 · até 2026-12-10 · de nova \| .* · triagem por bia em 2026-11-21 \|/);
  assert.throws(() => faz({ tipo: "impedir", id: "FT-001", motivo: "x" }, bia), /quem impede ou, para adiar, até quando/);
  assert.throws(() => faz({ tipo: "impedir", id: "FT-003", motivo: "x" }, bia), /de quem tem produto/);
  assert.throws(() => faz({ tipo: "impedir", id: "FT-002", motivo: "x" }), /diga quem impede/);

  // investir: de produto, com o pitch sem decisão — a Decisão e o Aprovado no pitch, o status e a tarefa de especificação
  assert.throws(() => faz({ tipo: "investir", id: "EP-01" }, bia), /de quem tem produto/);
  assert.throws(() => faz({ tipo: "investir", id: "EP-04" }), /ainda não tem pitch\.md/);
  assert.throws(() => faz({ tipo: "investir", id: "EP-02" }), /não é um épico a moldar/);
  m = faz({ tipo: "investir", id: "EP-01" });
  assert.equal(m.arquivos[`${PL}/epicos/EP-01-um/pitch.md`], "# EP-01 · Um\n\n**Aprovado:** ana · 2026-11-21\n\n## Problema\nx\n\n## Decisões\n| D-nn | Decisão |\n|---|---|\n\n## Decisão\nDecisão: investir\n");
  assert.match(linha(m, "EP-01"), /\| épico \| em-especificacao \|/);
  assert.equal(linha(m, "EP-01", SP), "| EP-01 | especificação | — |  | 2026-11-21 |  |");
  assert.equal(m.commit, "EP-01 investir");
  // não investir, e o cancelar do épico a moldar por quem tem produto: a decisão vai ao pitch e o motivo diz "não investir"
  for (const acao of [{ tipo: "nao-investir", id: "EP-01", motivo: "sem verba" }, { tipo: "cancelar", id: "EP-01", motivo: "sem verba" }]) {
    m = faz(acao);
    assert.match(m.arquivos[`${PL}/epicos/EP-01-um/pitch.md`], /\*\*Aprovado:\*\* ana · 2026-11-21\n[\s\S]*## Decisão\nDecisão: cancelar · sem verba\n$/);
    assert.match(linha(m, "EP-01"), /\| cancelado \|.*\| não investir: sem verba · desde 2026-11-21 \|/);
    assert.equal(m.commit, "EP-01 cancelar");
  }
  assert.throws(() => faz({ tipo: "nao-investir", id: "EP-01" }), /por que não investir/);
  // aprovar o PRD: só o Aprovado; o status não muda
  m = faz({ tipo: "aprovar-prd", id: "EP-02" });
  assert.deepEqual([Object.keys(m.arquivos), m.arquivos[`${PL}/epicos/EP-02-dois/prd.md`], m.commit], [[`${PL}/epicos/EP-02-dois/prd.md`], "# PRD — EP-02 Dois\n**Aprovado:** ana · 2026-11-21\n\n## Problema\nx\n", "EP-02 aprovar PRD"]);
  esc({ [`${PL}/epicos/EP-02-dois/prd.md`]: m.arquivos[`${PL}/epicos/EP-02-dois/prd.md`] });
  assert.throws(() => faz({ tipo: "aprovar-prd", id: "EP-02" }), /já está aprovado \(ana · 2026-11-21\)/);
  // aprovar a ficha → Aprovado, elegível e o fim da especificação; a DoR da ficha antiga não conta e fica como está
  assert.throws(() => faz({ tipo: "aprovar-ficha", id: "FT-004" }), /não é uma fatia ou um bug aceita/);
  // qualquer pessoa da equipe aprova a ficha: aqui, a bia, sem produto
  m = faz({ tipo: "aprovar-ficha", id: "FT-002" }, bia);
  assert.match(m.arquivos[`${PL}/fatias/FT-002-dois.md`], /\*\*Aprovado:\*\* bia · 2026-11-21\n[\s\S]*- \[ \] com ELM/);
  assert.match(linha(m, "FT-002"), /\| fatia \| elegivel \|/);
  assert.equal(linha(m, "FT-002", SP), "| FT-002 | especificação | bia |  | 2026-11-17 | 2026-11-21 |");
  assert.equal(m.commit, "backlog: refinamento FT-002");
  // tirar a aprovação: volta a aceita, com o porquê na obs
  assert.throws(() => faz({ tipo: "desaprovar-ficha", id: "FT-004", motivo: "regra mudou" }, null), /não está no equipe.json/);
  m = faz({ tipo: "desaprovar-ficha", id: "FT-004", motivo: "regra mudou" }, caio);
  assert.match(m.arquivos[`${PL}/fatias/FT-004-quatro.md`], /\*\*Aprovado:\*\* —\n/);
  assert.match(linha(m, "FT-004"), /\| aceita \|.*\| aprovação retirada em 2026-11-21: regra mudou \|/);

  // assumir o atendimento: a reserva (1 item) já foi consumida pelo AT-002 — só produto puxa assim mesmo; o urgente passa
  assert.throws(() => faz({ tipo: "assumir", id: "AT-001" }, bia), /reserva de capacidade da 2026\/Sprint 01 estourou \(1 de 1\): quem tem produto decide/);
  m = faz({ tipo: "assumir", id: "AT-001" });
  assert.match(linha(m, "AT-001"), /\| em-andamento \|  \|  \| ana \|.*reserva de capacidade estourada: puxar assim mesmo \(ana, 2026-11-21\)/);
  assert.match(m.arquivos[`${PL}/sustentacao/AT-001-um.md`], /\*\*Prazo:\*\* — · \*\*Responsável:\*\* ana\n/);
  assert.equal(linha(m, "AT-001", SP), "| AT-001 | atendimento | ana |  | 2026-11-21 |  |");
  assert.equal(m.commit, "AT-001 iniciar");
  assert.doesNotMatch(linha(faz({ tipo: "assumir", id: "AT-004" }, bia), "AT-004"), /reserva/);
  // assumir a especificação do épico: o responsável e a tarefa; a fatia não se puxa pelo quadro
  m = faz({ tipo: "assumir", id: "EP-02" }, bia);
  assert.deepEqual([linha(m, "EP-02").includes("| em-especificacao |  |  | bia |"), linha(m, "EP-02", SP), m.commit], [true, "| EP-02 | especificação | bia |  | 2026-11-21 |  |", "backlog: especificação EP-02"]);
  assert.throws(() => faz({ tipo: "assumir", id: "FT-004" }), /sa-desenvolver\.iniciar/);

  // concluir o atendimento: quem atende, com a resposta no registro
  assert.throws(() => faz({ tipo: "concluir", id: "AT-002", resposta: "x" }), /o atendimento é de caio/);
  assert.throws(() => faz({ tipo: "concluir", id: "AT-002" }, caio), /escreva a resposta/);
  m = faz({ tipo: "concluir", id: "AT-002", resposta: "Planilha enviada.\n## Horas\nSegue em anexo." }, caio);
  assert.match(m.arquivos[`${PL}/sustentacao/AT-002-dois.md`], /## Resposta\nPlanilha enviada\.\nHoras\nSegue em anexo\.\n\n## Horas\n\| Data/);
  assert.match(linha(m, "AT-002"), /\| concluida \|.*\| 2026-11-21 \|$/);
  assert.equal(linha(m, "AT-002", SP), "| AT-002 | atendimento | caio |  | 2026-11-18 | 2026-11-21 |");
  assert.deepEqual([m.commit, m.avisos[0]], ["AT-002 concluir", "a FT-005 pode seguir: quem desenvolve tira o AT-002 do Em aberto do status.md dela"]);
  // o cancelar da sustentação diz o porquê na Resposta
  assert.match(faz({ tipo: "cancelar", id: "AT-002", motivo: "pedido retirado" }, caio).arquivos[`${PL}/sustentacao/AT-002-dois.md`], /## Resposta\ncancelado: pedido retirado\n/);
  // concluir a fatia: desenvolvedor, com o MR mesclado; a data é a do merge e a última fatia fecha o épico
  assert.throws(() => faz({ tipo: "concluir", id: "FT-005" }, caio), /não deu para conferir o MR/);
  assert.throws(() => faz({ tipo: "concluir", id: "FT-005" }, caio, { mesclados: {} }), /ainda não foi mesclado/);
  m = faz({ tipo: "concluir", id: "FT-005" }, caio, { mesclados: { "FT-005": { em: "2026-11-20" } } });
  assert.match(linha(m, "FT-005"), /\| concluida \|.*\| 2026-11-20 \|$/);
  assert.match(linha(m, "EP-03"), /\| concluido \|.*\| 2026-11-20 \|$/);
  assert.equal(linha(m, "FT-005", SP), "| FT-005 | desenvolvimento | caio | DEV 7 | 2026-11-18 | 2026-11-20 |");
  assert.deepEqual([m.commit, m.avisos.length], ["FT-005 concluir", 2]);

  // a sonda: o que cada item aceita agora, com o motivo do que está desligado; nada é gravado
  const de = (id, u, mesclados = {}) => transicoesDe(p, tabelaDoBacklog(p).find((x) => x.id === id), { usuario: u, agora, mesclados }).map((t) => `${t.tipo}${t.ok ? "" : ` ✗ ${t.motivo}`}`);
  assert.deepEqual(de("FT-001", bia), ["aceitar", "pedir-informacao", "impedir", "cancelar"]);
  assert.deepEqual(de("EP-01", ana), ["investir", "nao-investir", "para-sprint", "impedir"]);
  assert.deepEqual(de("EP-04", bia), ["investir ✗ isso é de quem tem produto", "nao-investir ✗ isso é de quem tem produto"]);
  assert.deepEqual(de("FT-003", ana), ["aprovar-ficha", "para-sprint", "impedir", "cancelar"]);
  assert.deepEqual(de("FT-005", caio), ["para-backlog", "impedir", "cancelar"]);
  assert.deepEqual(de("FT-005", caio, { "FT-005": { em: null } }), ["concluir", "para-backlog", "impedir", "cancelar"]);
  assert.deepEqual(de("AT-002", caio), ["concluir", "para-backlog", "impedir", "cancelar"]);
  assert.deepEqual(de("EP-03", ana), ["impedir", "cancelar"]);  // com fatias abertas, o cancelar do épico recusa ao gravar
  assert.deepEqual(de("FT-001", null), ["aceitar ✗ o usuario do .sabia/local/perfil.json não está no equipe.json", "pedir-informacao ✗ o usuario do .sabia/local/perfil.json não está no equipe.json"]);
  assert.equal(transicoesDe(p, { id: "FT-001", tipo: "fatia", status: "cancelada" }, { usuario: ana, agora }).length, 0);
});

test("Windows: o backlog.md com CRLF (core.autocrlf) é lido como o com LF, e a gravação mantém o fim de linha do arquivo", () => {
  const p = projeto("crlf"), f = path.join(p, BACKLOG), lf = fs.readFileSync(f, "utf8");
  fs.writeFileSync(f, "\uFEFF" + lf.replace(/\n/g, "\r\n"));
  assert.equal(lerTexto(f), lf);  // sem BOM e sem \r
  const m = preparar(p, { tipo: "reordenar", ids: ["FT-005", "FT-002", "FT-004"] }, { usuario: ana, agora });
  assert.deepEqual(ordem(m.arquivos[BACKLOG]), ["EP-01", "FT-001", "FT-005", "FT-003", "FT-002", "FT-004"]);
  assert.ok(!m.arquivos[BACKLOG].includes("\r"), "a regra trabalha com LF");
  const gravado = comFimDeLinha(m.arquivos[BACKLOG], fs.readFileSync(f, "utf8"));
  assert.ok(gravado.includes("\r\n") && !/[^\r]\n/.test(gravado), "o arquivo que era CRLF segue CRLF, sem linha mista");
  assert.equal(comFimDeLinha("a\nb\n", "x\ny\n"), "a\nb\n");  // o que era LF segue LF
  assert.equal(comFimDeLinha("a\nb\n", null), "a\nb\n");  // arquivo novo: LF
});

test("comentar: o comentário é do item e vai para o fim da seção Comentários do documento dele, com data, hora e quem comentou", () => {
  const p = projeto("comentar"), FICHA = ".sabia/planejamento/fatias/FT-003-exportar.md", REG = ".sabia/planejamento/sustentacao/AT-001-extracao.md";
  fs.mkdirSync(path.join(p, ".sabia/planejamento/fatias"), { recursive: true });
  fs.mkdirSync(path.join(p, ".sabia/planejamento/sustentacao"), { recursive: true });
  fs.writeFileSync(path.join(p, FICHA), "# FT-003 · Exportar\n\n**Tipo:** fatia\n\n## Entrada\n**Pedido:** exportar\n\n## DoR\n- [ ] entrada mínima do tipo\n");
  fs.writeFileSync(path.join(p, REG), "# AT-001 · Extração\n\n## Pedido\nextrair\n");
  fs.appendFileSync(path.join(p, BACKLOG), linha("AT-001", "sustentação", "nova"));
  const quando = new Date(2026, 10, 21, 9, 5), depois = new Date(2026, 10, 21, 14, 30);
  // qualquer pessoa da equipe comenta, em qualquer status; só a ficha muda (o backlog fica como está)
  const m = preparar(p, { tipo: "comentar", id: "FT-003", texto: "  ## Falta o layout do arquivo\r\n\r\n\r\n\r\nPergunto à área. <!-- some -->  " }, { usuario: bia, agora: quando });
  assert.deepEqual([Object.keys(m.arquivos), m.commit, m.remover], [[FICHA], "FT-003 comentário", []]);
  assert.ok(m.arquivos[FICHA].endsWith("## DoR\n- [ ] entrada mínima do tipo\n\n## Comentários\n### 2026-11-21 09:05 · bia\nFalta o layout do arquivo\n\nPergunto à área.\n"));
  // o segundo entra depois do primeiro, e o que veio antes na ficha não muda
  const m2 = preparar(p, { tipo: "comentar", id: "FT-003", texto: "O layout é o do REG-2101." }, { usuario: ana, agora: depois, textos: m.arquivos });
  assert.deepEqual(lerComentarios(m2.arquivos[FICHA]), [{ data: "2026-11-21", hora: "09:05", usuario: "bia", texto: "Falta o layout do arquivo\n\nPergunto à área." }, { data: "2026-11-21", hora: "14:30", usuario: "ana", texto: "O layout é o do REG-2101." }]);
  assert.ok(m2.arquivos[FICHA].startsWith(m.arquivos[FICHA].trimEnd()));
  // o item concluído também recebe comentário; a sustentação comenta no registro
  assert.equal(preparar(p, { tipo: "comentar", id: "AT-001", texto: "ok" }, { usuario: bia, agora: quando }).arquivos[REG], "# AT-001 · Extração\n\n## Pedido\nextrair\n\n## Comentários\n### 2026-11-21 09:05 · bia\nok\n");
  assert.deepEqual(preparar(p, { tipo: "comentar", id: "FT-003", sonda: true }, { usuario: bia, agora }), { sonda: true });
  assert.throws(() => preparar(p, { tipo: "comentar", id: "FT-003", texto: " \n " }, { usuario: bia, agora }), /escreva o comentário/);
  assert.throws(() => preparar(p, { tipo: "comentar", id: "FT-003", texto: "x" }, { usuario: null, agora }), /equipe\.json/);
  assert.throws(() => preparar(p, { tipo: "comentar", id: "FT-002", texto: "x" }, { usuario: bia, agora }), /FT-002 não tem ficha/);
  assert.throws(() => preparar(p, { tipo: "comentar", id: "EP-01", texto: "x" }, { usuario: ana, agora }), /ainda não tem pitch/);
  assert.deepEqual(lerComentarios("# x\n\n## Entrada\nnada\n"), []);
});

test("criar com a sigla (F03): o id nasce <sigla>-<série>-<n>, em minúsculas; com ids_com_sigla false a numeração continua a dos ids antigos, com true conta só os da sigla", () => {
  const p = projeto("criar-sigla"), cfg = (ids) => fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], ids_com_sigla: ids }));
  fs.mkdirSync(path.join(p, ".sabia/config"), { recursive: true });
  cfg(false);
  const f = preparar(p, { tipo: "criar", item: "fatia", titulo: "Exportar o extrato", pedido: "CSV" }, { usuario: bia, agora });
  assert.deepEqual([f.id, f.commit], ["pab-ft-006", "backlog: cadastro pab-ft-006"]);  // continua FT-005
  assert.equal(f.arquivos[".sabia/planejamento/fatias/pab-ft-006-exportar-o-extrato.md"].split("\n")[0], "# pab-ft-006 · Exportar o extrato");
  assert.equal(preparar(p, { tipo: "criar", item: "épico", titulo: "Cobrança" }, { usuario: bia, agora }).id, "pab-ep-02");
  cfg(true);
  assert.equal(preparar(p, { tipo: "criar", item: "fatia", titulo: "Exportar", pedido: "CSV" }, { usuario: bia, agora }).id, "pab-ft-001");  // os antigos não contam
  assert.equal(preparar(p, { tipo: "criar", item: "sustentação", categoria: "AT", titulo: "Boletos", pedido: "x" }, { usuario: bia, agora }).id, "pab-at-001");
});

test("modo kanban: a tarefa grava no kanban.md (que nasce se falta), sem sprint; levar para a sprint e devolver ao backlog não valem", () => {
  const p = projeto("kanban");
  fs.writeFileSync(path.join(p, ".sabia/planejamento/acordos.json"), JSON.stringify({ modo: "kanban", escopo: "aberto" }));
  fs.writeFileSync(path.join(p, ".sabia/planejamento/equipe.json"), JSON.stringify({ membros: [{ usuario: "ana", nome: "Ana", produto: true }] }));
  fs.appendFileSync(path.join(p, BACKLOG), linha("EP-02", "épico", "em-especificacao"));
  const m = preparar(p, { tipo: "assumir", id: "EP-02" }, { usuario: ana, agora });
  assert.equal(m.arquivos[".sabia/planejamento/kanban.md"], "# Kanban\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| EP-02 | especificação | ana |  | 2026-11-21 |  |\n");
  fs.writeFileSync(path.join(p, ".sabia/planejamento/kanban.md"), m.arquivos[".sabia/planejamento/kanban.md"]);
  // a segunda tarefa entra no mesmo kanban.md, depois da primeira
  fs.appendFileSync(path.join(p, BACKLOG), linha("EP-03", "épico", "em-especificacao"));
  const b = preparar(p, { tipo: "assumir", id: "EP-03" }, { usuario: ana, agora });
  assert.match(b.arquivos[".sabia/planejamento/kanban.md"], /\| EP-02 \| especificação \| ana \|  \| 2026-11-21 \|  \|\n\| EP-03 \| especificação \| ana \|/);
  assert.throws(() => preparar(p, { tipo: "para-sprint", id: "FT-002" }, { usuario: ana, agora }), /modo kanban: não há sprint/);
  assert.throws(() => preparar(p, { tipo: "para-backlog", id: "FT-002" }, { usuario: ana, agora }), /modo kanban: não há sprint/);
  assert.ok(!transicoesDe(p, { id: "FT-002", tipo: "fatia", status: "elegivel" }, { usuario: ana, agora }).some((t) => t.tipo === "para-sprint" || t.tipo === "para-backlog"));
});

test("release: a coluna entra depois de pai, o item vai para outra release sem tocar no roadmap, e o épico leva as fatias abertas", () => {
  const p = projeto("release"), RM = path.join(p, path.dirname(BACKLOG), "roadmap.md"), sec = (n, extra = "") => `## ${n}\n\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o |\n| Início | 2026-01-05 |\n| Fim | 2026-03-27 |\n| Concluída em | |\n\n`;
  const cab = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |", linha = (id, tipo, st, pai = "") => `| ${id} | T | ${tipo} | ${st} | | | | ${pai} | a | | | | 2026-01-01 | |`;
  const grava = (t) => fs.writeFileSync(path.join(p, BACKLOG), t), manda = (x, usuario = ana) => preparar(p, { tipo: "release", ...x }, { usuario, agora });
  grava(`# Backlog\n\n${cab}\n${"|---".repeat(14)}|\n${[linha("EP-01", "épico", "fatiado"), linha("FT-001", "fatia", "concluida", "EP-01"), linha("FT-002", "fatia", "nova", "EP-01"), linha("FT-003", "bug", "nova"), linha("AT-001", "sustentação", "nova")].join("\n")}\n`);
  assert.throws(() => manda({ id: "FT-003", release: "R1" }), /o roadmap\.md não existe/);
  fs.writeFileSync(RM, "# Roadmap\n\n" + sec("R1") + sec("R2") + sec("R2.1", "| Dentro de | R2 |\n") + sec("R2.2", "| Dentro de | R2 |\n"));
  const rel = (x) => Object.fromEntries(tabela(x.arquivos[BACKLOG], "id").map((l) => [l.id, l.release]));
  const um = manda({ id: "EP-01", release: "r1" });
  assert.match(um.arquivos[BACKLOG], /\| pai \| release \| relator \|/);
  assert.deepEqual([um.commit, um.avisos, Object.keys(um.arquivos), rel(um)], ["backlog: EP-01 na release R1", ["FT-002 foi junto"], [BACKLOG], { "EP-01": "R1", "FT-001": "", "FT-002": "R1", "FT-003": "", "AT-001": "" }]);
  // trocar de novo: a concluída fica gravada na release em que saiu
  grava(um.arquivos[BACKLOG]);
  const dois = manda({ id: "EP-01", release: "R2.1" });
  assert.deepEqual(rel(dois), { "EP-01": "R2.1", "FT-001": "R1", "FT-002": "R2.1", "FT-003": "", "AT-001": "" });
  // a fatia pode ir sozinha para outra release; o item novo com pai nasce na do épico
  assert.equal(rel(manda({ id: "FT-002", release: "R2.2" }))["FT-002"], "R2.2");
  assert.equal(tabela(preparar(p, { tipo: "criar", item: "bug", titulo: "Novo", pedido: "x", pai: "EP-01" }, { usuario: bia, agora }).arquivos[BACKLOG], "id").at(-1).release, "R1");
  for (const [x, erro] of [[{ id: "FT-003", release: "R9" }, /a release R9 não existe/], [{ id: "FT-003", release: "R2" }, /a R2 tem sub-releases: escolha R2\.1 ou R2\.2/], [{ id: "EP-01", release: "R1" }, /nada mudou/], [{ id: "FT-002", release: "" }, /vem do épico EP-01/], [{ id: "FT-001", release: "R1" }, /está concluida/]]) assert.throws(() => manda(x), erro);
  assert.throws(() => manda({ id: "FT-003", release: "R1" }, bia), /quem tem produto/);
});

test("depende: a coluna entra depois de release, os ids se conferem, e o ciclo, o id que não existe e quem não pode são recusados", () => {
  const p = projeto("depende"), cab = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |", linha = (id, tipo, st, pai = "") => `| ${id} | T | ${tipo} | ${st} | | | | ${pai} | a | | | | 2026-01-01 | |`;
  const grava = (t) => fs.writeFileSync(path.join(p, BACKLOG), t), manda = (id, depende, usuario = ana) => preparar(p, { tipo: "depende", id, depende }, { usuario, agora });
  grava(`# Backlog\n\n${cab}\n${"|---".repeat(14)}|\n${[linha("EP-01", "épico", "fatiado"), linha("FT-001", "fatia", "concluida", "EP-01"), linha("FT-002", "fatia", "nova", "EP-01"), linha("FT-003", "bug", "nova"), linha("FT-004", "fatia", "aceita"), linha("AT-001", "sustentação", "nova")].join("\n")}\n`);
  const um = manda("FT-003", "ft-002, FT-001, ft-002"), dep = (x) => tabela(x.arquivos[BACKLOG], "id").find((l) => l.id === "FT-003")["depende de"];
  assert.match(um.arquivos[BACKLOG], /\| pai \| depende de \| relator \|/);
  assert.deepEqual([dep(um), um.commit, um.avisos, Object.keys(um.arquivos)], ["FT-002, FT-001", "backlog: FT-003 depende de FT-002, FT-001", [], [BACKLOG]]);
  grava(um.arquivos[BACKLOG]);
  assert.equal(manda("FT-004", "FT-003").commit, "backlog: FT-004 depende de FT-003");
  for (const [id, x, erro] of [["FT-002", "FT-003", /^Error: ciclo: /], ["FT-004", "FT-099", /FT-099, que não está no backlog/], ["FT-004", "FT-004", /dele mesmo/], ["FT-003", "FT-002,FT-001", /nada mudou/], ["FT-001", "FT-004", /está concluida/], ["AT-001", "FT-004", /sustentação não tem/], ["FT-004", "AT-001", /só fatia, bug e épico/]]) assert.throws(() => manda(id, x), erro, `${id} ← ${x}`);
  assert.throws(() => manda("FT-004", "FT-003", { usuario: "z", desenvolvedor: true, especificador: false, produto: false }), /quem tem produto ou especifica/);
  fs.writeFileSync(path.join(p, path.dirname(BACKLOG), "cronograma.md"), "# Cronograma\n");
  const tira = manda("FT-003", "");
  assert.deepEqual([dep(tira), tira.commit, tira.avisos.length], ["", "backlog: FT-003 sem precedência", 1]);
});

test("releasesParaColuna: a lista do roadmap vira a coluna, sem perder item; o que o backlog não tem fica na lista", () => {
  const sec = (n, extra, its) => `## ${n}\n\n| Campo | Valor |\n|---|---|\n${extra}| Objetivos | o |\n| Início | 2026-01-05 |\n| Fim | 2026-03-27 |\n\n### Itens\n${its}\n`;
  const back = "# Backlog\n\n| id | título | pai | tags | obs |\n|---|---|---|---|---|\n| EP-01 | a |  | x |  |\n| FT-001 | b | EP-01 |  |  |\n| FT-002 | c | EP-01 |  |  |\n| FT-003 | d |  |  |  |\n";
  const m = releasesParaColuna("# Roadmap\n\n" + sec("R1", "| Tags | pix |\n", "- EP-01\n- FT-099\n") + sec("R2", "", "- FT-002\n"), back);
  assert.deepEqual(tabela(m.backlog, "id").map((l) => [l.id, l.release, l.tags]), [["EP-01", "R1", "x"], ["FT-001", "R1", ""], ["FT-002", "R2", ""], ["FT-003", "", ""]]);
  assert.deepEqual([m.por, m.tags, m.ficou], [[{ release: "R1", ids: ["EP-01", "FT-001"] }, { release: "R2", ids: ["FT-002"] }], [{ release: "R1", tags: ["pix"] }], ["FT-099"]]);
  assert.match(m.roadmap, /## R1[^]*### Itens\n- FT-099\n\n## R2/);
  assert.doesNotMatch(m.roadmap, /Tags|FT-002|EP-01/);
  // a release com sub-releases que ainda tem lista: os itens dela não somem
  const s = releasesParaColuna("# Roadmap\n\n" + sec("1", "", "- FT-003\n") + sec("1.1", "| Dentro de | 1 |\n", "- EP-01\n"), back);
  assert.deepEqual(s.ficou, ["FT-003"]);
  assert.match(s.roadmap, /### Itens\n- FT-003\n/);
  // já no formato da coluna: nada a fazer
  const pronto = releasesParaColuna("# Roadmap\n\n" + sec("R1", "", "- EP-01\n"), back);
  assert.equal(releasesParaColuna(pronto.roadmap, pronto.backlog), null);
});

test("prototipação: a tarefa própria no ciclo, sem mexer no status; as raias da especificação e a do épico", () => {
  const PL = ".sabia/planejamento", KB = `${PL}/kanban.md`, p = path.join(raiz, "prototipacao");
  const esc = (arqs) => { for (const [f, t] of Object.entries(arqs)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); } };
  esc({
    ".sabia/sabia.md": "# Sabiá\n\n| Item | Valor |\n|---|---|\n| Telas | `sim` — x |\n",
    [`${PL}/acordos.json`]: JSON.stringify({ modo: "kanban", wip: { aceita: 1 } }),
    [BACKLOG]: "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em | motivo |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + linha("FT-001", "fatia", "aceita") + linha("FT-002", "fatia", "elegivel") + linha("FT-003", "fatia", "nova") + linha("FT-004", "fatia", "aceita"),
    [KB]: "# Kanban\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| FT-001 | especificação | ana |  | 2026-11-18 |  |\n",
  });
  const faz = (acao, usuario = bia) => preparar(p, acao, { usuario, agora });
  const quadro = () => statusDoProjeto({ projeto: p, exec: () => ({ status: 1, stdout: "", stderr: "" }), agora }).quadro, raia = (id) => quadro().itens.find((c) => c.id === id).coluna;
  // a especificação em curso tem raia própria; a que espera fica em Aceita, e o WIP conta o grupo
  assert.deepEqual([raia("FT-001"), raia("FT-004")], ["especificando", "aceita"]);
  assert.deepEqual([quadro().wip[0].nome, quadro().wip[0].atual], ["Especificação", 2]);
  assert.deepEqual(quadro().colunas.filter((c) => c.grupo === "especificacao").map((c) => c.nome), ["Aceita", "Em especificação", "Em prototipação"]);
  // abrir o protótipo: qualquer pessoa da equipe, com o responsável escolhido
  const m = faz({ tipo: "prototipar", id: "FT-001", responsavel: "bia" });
  assert.deepEqual([Object.keys(m.arquivos), m.commit], [[KB], "backlog: protótipo FT-001"]);
  assert.match(m.arquivos[KB], /\| FT-001 \| prototipação \| bia \|  \| 2026-11-21 \|  \|/);
  esc(m.arquivos);
  assert.equal(raia("FT-001"), "em-prototipacao");
  assert.equal(quadro().itens.find((c) => c.id === "FT-001").status, "aceita");
  assert.throws(() => faz({ tipo: "prototipar", id: "FT-001" }), /já tem protótipo em curso/);
  assert.throws(() => faz({ tipo: "prototipar", id: "FT-003" }), /não abre tarefa de protótipo/);
  assert.throws(() => faz({ tipo: "encerrar-prototipo", id: "FT-004" }), /não tem protótipo em curso/);
  // só planejar não muda a raia; o elegível com protótipo em curso continua Elegível, com o aviso
  esc(faz({ tipo: "prototipar", id: "FT-004", quando: "planejar" }).arquivos);
  assert.equal(raia("FT-004"), "aceita");
  esc(faz({ tipo: "prototipar", id: "FT-002", responsavel: "bia" }).arquivos);
  const e = quadro().itens.find((c) => c.id === "FT-002");
  assert.deepEqual([e.coluna, e.avisos.some((a) => /protótipo em aberto com bia/.test(a.mensagem))], ["elegivel", true]);
  // encerrar: a data de fim, e o card volta à outra tarefa em curso
  const f = faz({ tipo: "encerrar-prototipo", id: "FT-001" });
  assert.match(f.arquivos[KB], /\| FT-001 \| prototipação \| bia \|  \| 2026-11-21 \| 2026-11-21 \|/);
  esc(f.arquivos);
  assert.equal(raia("FT-001"), "especificando");
});
