// node --test   (nesta pasta) — um documento vira o projeto inteiro: o rascunho, os ids, o roadmap, o cronograma até o fim.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { cronogramaDoProjeto, lerCronograma } from "../calculo/cronograma.mjs";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";
import { projetoDoRascunho, textoDoProjeto } from "./projeto-do-rascunho.mjs";
import { lerRascunho } from "./projeto-do-rascunho/rascunho.mjs";
import { requisitosAfetados, requisitosDaMigracao } from "./projeto-do-rascunho/requisitos.mjs";
import { marca } from "../requisitos/requisitos.mjs";
import { statusDoProjeto } from "../situacao/status.mjs";
import { documentosDoProjeto } from "../conferencia/documentos.mjs";
import { errosDe, fichaDaPasta } from "../projeto/ficha.mjs";
import { tabela } from "../projeto/tabela.mjs";

const pastas = [], agora = new Date("2026-12-22T12:00:00Z"), ana = { usuario: "ana.souza", nome: "Ana", produto: true };
after(() => pastas.forEach((p) => fs.rmSync(p, { recursive: true, force: true })));
// o documento de exemplo, com as seções que a coluna Fonte cita
const DOCUMENTO = { "2.1": "O fornecedor se cadastra pelo CNPJ.", "2.2": "O fornecedor envia os documentos.", "2.3": "O analista aprova os documentos.", "3.1": "O fornecedor envia o XML da nota.", "3.2": "A nota acima do saldo do pedido é recusada.", "3.3": "O fornecedor acompanha o pagamento.", "4.1": "O histórico do sistema antigo vem junto.", "4.2": "O sistema antigo é desligado." };
const RASCUNHO = `# Rascunho do projeto

## Releases

| Release | Dentro de | Objetivos |
|---|---|---|
| R1 | | cadastro sem papel |
| R2 | | nota e virada |
| R2.1 | R2 | receber a nota |
| R2.2 | R2 | desligar o antigo |

## Itens

| Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte |
|---|---|---|---|---|---|---|---|
| E1 | épico | Cadastro do fornecedor | | | R1 | | 2 |
| F1 | fatia | Cadastrar a empresa pelo CNPJ | M | E1 | | | 2.1 |
| F2 | fatia | Enviar os documentos | G | E1 | | F1 | 2.2 |
| F3 | fatia | Aprovar os documentos | M | E1 | | F2 | 2.3 |
| E2 | épico | Nota fiscal | | | R2.1 | | 3 |
| F4 | fatia | Enviar o XML da nota | M | E2 | | F1 | 3.1 |
| F5 | fatia | Recusar a nota acima do saldo | P | E2 | | F4 | 3.2 |
| F6 | fatia | Acompanhar o pagamento | M | E2 | | F4 | 3.3 |
| E3 | épico | Virada | | | R2.2 | | 4 |
| F7 | fatia | Migrar o histórico | G | E3 | | F3 | 4.1 |
| F8 | fatia | Desligar o sistema antigo | P | E3 | | E2, F7 | 4.2 |
`;
function projeto({ modo = "scrum", acordos = {}, backlog = null, roadmap = null } = {}) {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-projeto-")), g = (f, t) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), typeof t === "string" ? t : JSON.stringify(t)); };
  pastas.push(p);
  g(`${PLAN}/acordos.json`, { modo, escopo: "fechado", meta: "comprar sem papel", prazo: "2027-03-31", vazao_inicial: modo === "scrum" ? 2 : 1, ...(modo === "scrum" ? { timebox_semanas: 2 } : {}), ...acordos });
  g(`${PLAN}/equipe.json`, { membros: [{ nome: "Ana", usuario: "ana.souza", produto: true, desenvolvedor: false, especificador: false, ativo: true }] });
  g(".sabia/config/agentes.json", { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }] });
  if (backlog) g(`${PLAN}/backlog.md`, backlog);
  if (roadmap) g(`${PLAN}/roadmap.md`, roadmap);
  g(".sabia/local/projeto.md", RASCUNHO);
  return { p, g, le: (f) => fs.readFileSync(path.join(p, PLAN, f), "utf8"), roda: (o = {}) => projetoDoRascunho({ projeto: p, agora, arquivo: ".sabia/local/projeto.md", inicio: "2027-01-04", usuario: ana, ...o }) };
}

for (const modo of ["scrum", "kanban"])
  test(`${modo}: o documento de exemplo vira o projeto com todos os períodos, cada seção numa fatia, e nada se grava sem o pedido`, () => {
    const x = projeto({ modo }), ver = x.roda();
    assert.deepEqual([ver.erros, ver.gravou, fs.existsSync(path.join(x.p, PLAN, "backlog.md"))], [[], false, false]);
    // antes de gravar, o texto fala as referências do rascunho
    assert.match(textoDoProjeto(ver), /3 épicos · 8 fatias · 4 releases[^]*caminho crítico: F1 → F2 → F3 → F7 → F8[^]*prazo 31\/03\/2027: cabe[^]*nada foi gravado/);
    const r = x.roda({ gravar: true }), ls = tabela(x.le("backlog.md"), "id"), fatias = ls.filter((l) => l.tipo === "fatia"), c = lerCronograma(x.le("cronograma.md"));
    assert.ok(r.gravou);
    assert.deepEqual([ls.length, new Set(ls.map((l) => l.status)), new Set(fatias.map((l) => l.tamanho).filter(Boolean)).size], [11, new Set(["fatiado", "aceita"]), 3]);
    // todas as fatias têm período, ninguém antes de quem espera, e cada seção do documento está numa ficha
    assert.deepEqual([c.onde.size, c.base.itens, c.base.em], [8, 8, "2026-12-22"]);
    assert.equal(c.periodos[0].inicio, "2027-01-04");
    if (modo === "scrum") assert.deepEqual([c.periodos[0].nome, c.periodos[0].fim, c.periodos.length], ["2027/Sprint 01", "2027-01-17", 4]);
    // o épico nasce com a ficha, só com o pedido: ainda não tem pitch
    const epicos = fs.readdirSync(path.join(x.p, PLAN, "epicos"));
    assert.deepEqual(epicos.map((d) => [fs.readdirSync(path.join(x.p, PLAN, "epicos", d)), JSON.parse(x.le(`epicos/${d}/${d}.json`)).pedido]), epicos.map((d, k) => [[`${d}.json`], ["Cadastro do fornecedor · Fonte: 2", "Nota fiscal · Fonte: 3", "Virada · Fonte: 4"][k]]));
    const fichas = fs.readdirSync(path.join(x.p, PLAN, "fatias")).map((f) => JSON.parse(x.le(`fatias/${f}/${f}.json`)));
    for (const s of Object.keys(DOCUMENTO)) assert.ok(fichas.some((d) => (d.pedido ?? d.atual).endsWith(`Fonte: ${s}`)), `a seção ${s} ficou de fora`);
    const id = (ref) => r.ids[ref], f8 = ls.find((l) => l.id === id("F8"));
    assert.deepEqual([f8["depende de"], f8.pai, f8.release], [`${id("E2")}, ${id("F7")}`, id("E3"), ""]);
    // o que saiu é lido pelo resto do Sabiá, sem aviso
    const st = statusDoProjeto({ projeto: x.p, exec: () => ({ status: 1, stdout: "", stderr: "" }), agora }), d = documentosDoProjeto(x.p, st.quadro.itens, { agora });
    assert.deepEqual([d.precedencias.avisos, (d.roadmap.avisos ?? []).filter((a) => !/previsão sai depois/.test(a)), cronogramaDoProjeto({ projeto: x.p, agora, validar: true }).avisos], [[], [], []]);
    assert.deepEqual(d.roadmap.setas.map((s) => `${s.de}>${s.para}`).sort(), ["R1>R2.1", "R2.1>R2.2"]);
    // de novo, não: o projeto já foi planejado
    assert.throws(() => x.roda(), /já foi planejado/);
  });

test("a atualização de versão: a virada vai ao mapa dos cenários, a pergunta vai à ficha sem extração, e o bug nasce com a Entrada de bug", () => {
  const texto = RASCUNHO.replace("## Releases", "**Virada:** F8\n\n## Perguntas\n\n| Pergunta | Dono | Segura | Fonte |\n|---|---|---|---|\n| A barra no fim continua? | ana.souza | F2 | decisões |\n\n## Releases").replace("| F7 | fatia | Migrar", "| F7 | bug | Migrar");
  // fora da atualização e da migração, a linha não vale, e isso é dito
  const fora = projeto({ modo: "kanban" }); fora.g(".sabia/local/projeto.md", texto);
  assert.match(fora.roda({ gravar: true }).avisos.join("\n"), /Virada:\*\* foi ignorada/);
  assert.ok(!fs.existsSync(path.join(fora.p, PLAN, "cenarios.md")));
  const x = projeto({ modo: "kanban" }); x.g(".sabia/local/projeto.md", texto); x.g(`${PLAN}/atualizacao.md`, "# Atualização de versão\n");
  const r = x.roda({ gravar: true }), ficha = (ref) => JSON.parse(x.le(fichaDaPasta(`fatias/${fs.readdirSync(path.join(x.p, PLAN, "fatias")).find((f) => f.startsWith(r.ids[ref]))}`)));
  assert.ok(!r.avisos.some((a) => /Virada/.test(a)) && r.arquivos.includes(`${PLAN}/cenarios.md`));
  assert.match(x.le("cenarios.md"), new RegExp(`\\*\\*Conta:\\*\\* cenários\n\\*\\*Virada:\\*\\* ${r.ids.F8}\n`));
  assert.match(ficha("F2").em_aberto[0].pergunta, /^A barra no fim continua\?/);
  assert.match(ficha("F7").atual, /^Migrar o histórico\n\nFonte: /);
  assert.deepEqual([ficha("F7").tipo, ficha("F7").reproduzido, errosDe("ficha", ficha("F7"))], ["bug", "detalhe insuficiente", []]);
  const y = projeto({ modo: "kanban" }); y.g(`${PLAN}/atualizacao.md`, "# A\n");
  assert.match(y.roda().avisos.join("\n"), /sem a linha \*\*Virada:\*\* \(a última conferência\)/);
});

test("a fatia nasce ligada ao requisito já escrito que a Fonte cita; o que ninguém cita é avisado", () => {
  const x = projeto({ modo: "kanban" }), req = (id) => x.g(`.sabia/planejamento/requisitos/emprestimo/${id}-x.md`, `---\ntype: Regra\ntitle: ${id}\nfuncionalidade: emprestimo\nversao: 1.0\nsituacao: em-analise\nstatus: draft\n---\n\nTexto.\n`);
  for (const id of ["REG-emprestimo-01", "REG-emprestimo-02"]) req(id);
  x.g(".sabia/local/projeto.md", RASCUNHO.replace("| F1 | 2.2 |", "| F1 | 2.2, REG-emprestimo-01 |").replace("| 2.1 |", "| 2.1, REG-emprestimo-01 |"));
  const r = x.roda({ gravar: true }), ficha = (ref) => JSON.parse(x.le(fichaDaPasta(`fatias/${fs.readdirSync(path.join(x.p, PLAN, "fatias")).find((f) => f.startsWith(r.ids[ref]))}`)));
  assert.match(r.avisos.join("\n"), /1 requisito já escrito sem item[^\n]*REG-emprestimo-02/);
  assert.deepEqual(ficha("F1").artefatos_afetados, [{ requisito: "REG-emprestimo-01", acao: "inclui" }]);
  assert.deepEqual(ficha("F2").artefatos_afetados, [{ requisito: "REG-emprestimo-01", acao: "altera" }]);
  assert.equal(ficha("F3").artefatos_afetados, undefined);
});

test("o rascunho com erro diz cada um e não grava; o ciclo e quem não tem o perfil também", () => {
  const x = projeto(), muda = (de, para) => x.g(".sabia/local/projeto.md", RASCUNHO.replace(de, para)), erros = () => x.roda({ gravar: true }).erros.join("\n");
  for (const [de, para, erro] of [["| M | E1 | | | 2.1", "| GG | E1 | | | 2.1", /F1: o tamanho é P, M ou G/], ["| F2 | fatia", "| F1 | fatia", /F1 aparece duas vezes/], ["| E1 | | F1 | 2.2", "| E9 | | F1 | 2.2", /F2: o pai E9 não existe/], ["| R2.1 | | 3 |", "| R2 | | 3 |", /E2: a R2 tem sub-releases/], ["| R2.1 | | 3 |", "| R7 | | 3 |", /a release R7 não existe/], ["| E2, F7 |", "| E2, F99 |", /F8 depende de F99, que não existe/], ["| | | 2.1 |", "| | F3 | 2.1 |", /ciclo: /], ["| F1 | fatia", "| pab-ft-900 | fatia", /pab-ft-900 não está no backlog/]]) {
    muda(de, para);
    assert.match(erros(), erro);
    assert.ok(!fs.existsSync(path.join(x.p, PLAN, "backlog.md")));
  }
  muda("", "");
  assert.throws(() => x.roda({ gravar: true, usuario: null }), /perfil de quem tem produto/);
  assert.throws(() => projeto({ acordos: { escopo: "aberto" } }).roda(), /escopo fechado/);
  assert.deepEqual(lerRascunho(RASCUNHO).itens.at(-1).depende, ["E2", "F7"]);
});

test("não cabe no prazo: a vazão que caberia, a data e o que sairia; com a precedência mandando, mais vazão não resolve", () => {
  const curto = projeto({ acordos: { prazo: "2027-02-14" } }), r = curto.roda(), s = r.cronograma.saidas;
  assert.equal(r.cronograma.cabe, false);
  assert.ok(s.vazao > 2 && s.itens.length > 0 && s.data === r.cronograma.plano.fim);
  // a resposta é a menor: com ela cabe, com meio item a menos não
  const fim = (v) => projeto({ acordos: { prazo: "2027-02-14", vazao_inicial: v } }).roda().cronograma.cabe;
  assert.deepEqual([fim(s.vazao), fim(s.vazao - 0.5)], [true, false]);
  assert.match(textoDoProjeto(r), /para caber no prazo, uma destas:\n   vazão de [\d,]+ por sprint \(hoje 2\)\n   prazo em [\d/]+\n   tirar do escopo o que fica depois do prazo: F\d/);
  assert.match(textoDoProjeto(projeto({ acordos: { prazo: "2027-01-08" } }).roda()), /mais vazão não resolve/);
});

test("de aberto para fechado: o item que já existe fica com o id e o que tinha; só ganha o que o rascunho diz", () => {
  const cab = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | depende de | relator | ib | tags | motivo | obs | entrou_em | concluida_em |";
  const x = projeto({ backlog: `# Backlog\n\n${cab}\n${"|---".repeat(17)}|\n| pab-ep-01 | Cadastro | épico | a-moldar | | | | | | | bia | | cad | | | 2026-10-01 | |\n| pab-ft-001 | Cadastrar | fatia | nova | | | | | | | bia | | | | nota | 2026-10-01 | |\n| pab-ft-002 | Feita | fatia | concluida | | P | | | | | bia | | | | | 2026-10-01 | 2026-11-01 |\n` });
  x.g(".sabia/local/projeto.md", "## Releases\n\n| Release | Dentro de | Objetivos |\n|---|---|---|\n| R1 | | o |\n\n## Itens\n\n| Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte |\n|---|---|---|---|---|---|---|---|\n| pab-ep-01 | | | | | R1 | | |\n| pab-ft-001 | | | M | pab-ep-01 | | | |\n| F1 | bug | Corrigir o CEP | P | pab-ep-01 | | pab-ft-001 | conversa |\n");
  const r = x.roda({ gravar: true }), ls = tabela(x.le("backlog.md"), "id"), um = (id) => ls.find((l) => l.id === id);
  assert.deepEqual([r.erros, r.ids.F1, r.resumo.revistos], [[], "pab-ft-003", 2]);
  assert.deepEqual([um("pab-ep-01").status, um("pab-ep-01").tags, um("pab-ep-01").release, um("pab-ep-01")["título"]], ["fatiado", "cad", "R1", "Cadastro"]);
  assert.deepEqual([um("pab-ft-001").status, um("pab-ft-001").tamanho, um("pab-ft-001").pai, um("pab-ft-001").obs, um("pab-ft-003")["depende de"]], ["aceita", "M", "pab-ep-01", "nota", "pab-ft-001"]);
  // a linha de base conta o que já estava feito
  assert.deepEqual([lerCronograma(x.le("cronograma.md")).base.itens, um("pab-ft-002").status], [3, "concluida"]);
});

test("--abrir traz os atrasados antes dos previstos e quem espera; --efeito diz o fim com e sem o item", () => {
  const x = projeto(); x.roda({ gravar: true });
  const abre = (inicio) => cronogramaDoProjeto({ projeto: x.p, agora, abrir: true, inicio }).abrir, um = abre("2027-01-04"), dois = abre("2027-01-18");
  assert.deepEqual([um.periodo.nome, um.atrasados, um.previstos.length], ["2027/Sprint 01", [], 2]);
  // nada foi feito na primeira: na segunda, os dois dela vêm no topo
  assert.deepEqual([dois.periodo.nome, dois.atrasados.map((i) => i.id)], ["2027/Sprint 02", um.previstos.map((i) => i.id)]);
  assert.ok(dois.previstos.every((i) => i.espera.length));
  const ef = (o) => cronogramaDoProjeto({ projeto: x.p, agora, inicio: "2027-01-04", ...o }).efeito, muitos = ef({ efeito: "G", release: "R1" });
  // oito itens a dois por sprint: o nono abre a quinta; tirar um só não fecha a quarta
  assert.deepEqual([muitos.sem, muitos.com, muitos.cabe], ["2027-02-26", "2027-03-12", true]);
  const ult = tabela(x.le("backlog.md"), "id").at(-1).id, tira = ef({ efeito: ult });
  assert.deepEqual([tira.item, tira.sem, tira.com], [ult, "2027-02-26", "2027-02-26"]);
  for (const [o, e] of [[{ efeito: "pab-ft-999" }, /tamanho do item novo/], [{ efeito: "M", release: "R2" }, /tem sub-releases/]]) assert.throws(() => ef(o), e);
});

test("sabia projeto: a linha de comando grava com o perfil de quem tem produto e sai com 1 no rascunho com erro", () => {
  const x = projeto(), roda = (...a) => { const r = spawnSync(process.execPath, [path.join(import.meta.dirname, "..", "sabia.mjs"), "projeto", ...a, "--projeto", x.p], { encoding: "utf8" }); return [r.status, r.stdout + r.stderr]; };
  x.g(".sabia/config/agentes.json", { alvos: ["opencode"], equipes: [{ sigla: "frn", nome: "Fornecedor", planejamento: PLAN, branch_base: "main" }] });
  assert.match(roda(".sabia/local/projeto.md", "--gravar")[1], /quem tem produto/);
  x.g(".sabia/local/perfil.json", { usuario: "ana.souza", equipes: ["frn"], ativa: "frn", autonomia: "manual" });
  assert.match(roda()[1], /diga o rascunho/);
  assert.match(roda(".sabia/local/projeto.md", "--inicio", "amanhã")[1], /AAAA-MM-DD/);
  const [c, t] = roda(".sabia/local/projeto.md", "--inicio", "2027-01-04", "--gravar");
  assert.equal(c, 0, t);
  assert.match(t, /frn-ft-001[^]*✓ 14 arquivos gravados, sem commit/);
  x.g(".sabia/local/projeto.md", RASCUNHO.replace("| M | E1", "| X | E1")); fs.rmSync(path.join(x.p, PLAN, "cronograma.md"));
  assert.equal(roda(".sabia/local/projeto.md")[0], 1);
});

test("o prazo no meio da semana: a entrega vai até a sexta, e a saída não culpa a precedência que caberia", () => {
  const kb = (prazo, mais = {}) => projeto({ acordos: { modo: "kanban", prazo, ...mais } }), base = kb(null).roda().cronograma, dia = (d) => new Date(`${d}T00:00:00Z`).getUTCDay(), menos = (d, n) => new Date(Date.parse(d) - n * 864e5).toISOString().slice(0, 10);
  assert.deepEqual([dia(base.plano.fim), dia(base.plano.periodos.at(-1).fim)], [5, 0]);
  assert.deepEqual([kb(base.plano.fim).roda().cronograma.cabe, kb(menos(base.plano.fim, 1)).roda().cronograma.cabe], [true, false]);
  // a sequência acaba dentro da última semana possível: com o prazo no dia em que ela acaba, falta só a semana fechar
  const r = kb(base.plano.critico.fim).roda(), s = r.cronograma.saidas;
  assert.ok(dia(base.plano.critico.fim) !== 5 && s.vazao === null && s.inteiro > base.plano.critico.fim, JSON.stringify([base.plano.critico.fim, s]));
  assert.match(textoDoProjeto(r), /mais vazão não basta: o plano conta a semana inteira, e a do prazo só termina em/);
});

test("sem --inicio, o plano que ainda não começou parte da data gravada; depois que começa, de hoje", () => {
  const x = projeto(); x.roda({ gravar: true });
  const ef = (o = {}) => cronogramaDoProjeto({ projeto: x.p, agora, efeito: "P", release: "R1", ...o }).efeito, refaz = () => cronogramaDoProjeto({ projeto: x.p, agora });
  assert.deepEqual(ef(), ef({ inicio: "2027-01-04" })); assert.deepEqual(refaz().mudancas, []);
  assert.ok(ef({ inicio: "2026-12-22" }).sem < ef().sem);
  x.g(`${PLAN}/backlog.md`, x.le("backlog.md").replace("| aceita |", "| em-andamento |"));
  assert.ok(refaz().plano.periodos[0].inicio <= "2026-12-22");
});

test("na migração, a montagem cria uma REG por fatia, com as regras 🟢 sem decisão aberta, e o RF das units que migram", () => {
  const regra = (id, unit, texto, extra = {}) => ({ id, unit, texto, cor: "🟢", riscada: false, decisao: null, ...extra });
  const ext = {
    regras: [regra("EMP-01", "emprestimo", "O leitor leva até 3 livros"), regra("EMP-02", "emprestimo", "O prazo é de 14 dias | 7 no lançamento"), regra("EMP-03", "emprestimo", "Quem deve multa não leva livro"),
      regra("EMP-04", "emprestimo", "O professor teria prazo dobrado", { cor: "🔴" }), regra("EMP-06", "emprestimo", "A reserva vence em 2 dias", { decisao: { aberta: true } }),
      regra("MUL-01", "multa", "A multa é de R$ 1 por dia"), regra("MUL-02", "multa", "A multa para no valor do livro", { cor: "🟡" }), regra("MUL-04", "multa", "O domingo não conta")],
    descartadas: [{ id: "MUL-03", unit: "multa" }], apelidos: new Map([["emprestimo/RF-01", ["EMP-03"]], ["multa/RF-01", ["MUL-03"]]]),
    units: [{ nome: "emprestimo", requisitos: [{ id: "emprestimo/RF-01", texto: "Recusar o empréstimo de quem deve" }, { id: "emprestimo/RF-02", texto: "O sistema deve renovar o empréstimo." }] },
      { nome: "multa", requisitos: [{ id: "multa/RF-01", texto: "Imprimir o relatório" }] }, { nome: "vazia", requisitos: [{ id: "vazia/RF-01", texto: "Nada" }] }],
  };
  const fatia = (ref, titulo) => ({ ref, tipo: "fatia", titulo });
  const c = { rascunho: { itens: [{ ref: "E1", tipo: "épico", titulo: "Circulação" }, fatia("F1", "Empréstimo dentro do limite"), fatia("F2", "Multa cobrada por dia"), fatia("F3", "Recusa de quem deve")], fora: [{ regras: "MUL-04" }], existe: [] },
    migracao: { ext, cob: { porItem: new Map([["F1", ["EMP-01", "EMP-02", "EMP-04", "EMP-06"]], ["F2", ["MUL-01", "MUL-02", "MUL-04", "EMP-03"]], ["F3", ["EMP-03"]]]) } } };
  const rs = requisitosDaMigracao(c, [{ id: "REG-emprestimo-01" }]), de = (id) => rs.find((x) => x.id === id);
  assert.deepEqual(rs.map((x) => [x.id, x.titulo, x.fatias]), [
    ["REG-emprestimo-02", "Empréstimo dentro do limite", ["F1"]], ["REG-multa-01", "Multa cobrada por dia", ["F2"]], ["REG-emprestimo-03", "Multa cobrada por dia", ["F2", "F3"]],
    ["RF-emprestimo-01", "Recusar o empréstimo de quem deve", ["F2", "F3"]], ["RF-emprestimo-02", "O sistema deve renovar o empréstimo.", []]]);
  assert.equal(de("REG-emprestimo-02").corpo, "**Validação:**\n\n| N | Condição | O que acontece |\n|---|---|---|\n| R1 | O leitor leva até 3 livros | |\n| R2 | O prazo é de 14 dias \\| 7 no lançamento | |\n");
  assert.deepEqual(de("REG-emprestimo-02").sources, ["emprestimo/requirements.md § EMP-01", "emprestimo/requirements.md § EMP-02"]);
  assert.equal(de("RF-emprestimo-01").corpo, "O sistema deve recusar o empréstimo de quem deve.\n\n- REG-emprestimo-03 Multa cobrada por dia\n");
  assert.deepEqual([de("RF-emprestimo-01").sources, de("RF-emprestimo-02").corpo], [["emprestimo/requirements.md § RF-01"], "O sistema deve renovar o empréstimo.\n"]);
  assert.ok(rs.every((x) => x.situacao === "em-analise" && x.verified === null && ["REG", "RF"].includes(x.tipo)));
  // nem a 🔴, a 🟡, a com decisão aberta, o Não vai, a descartada, nem o RF que só cita a descartada
  assert.doesNotMatch(JSON.stringify(rs), /EMP-04|EMP-06|MUL-02|MUL-03|MUL-04|Imprimir|vazia/);
  // cada fatia altera os requisitos que toca, e nenhuma os inclui (R5)
  assert.deepEqual(requisitosAfetados(c.rascunho.itens[3], { ...c, requisitos: [], criados: rs }), [{ requisito: "REG-emprestimo-03", acao: "altera" }, { requisito: "RF-emprestimo-01", acao: "altera" }]);
});

test("na migração, cada linha do Já existe vira uma REG sem fatia: implementada por quem aprovou, ou a aprovar sem ele", () => {
  const regra = (id, texto) => ({ id, unit: "emprestimo", texto, cor: "🟢", riscada: false, decisao: null });
  const ext = { regras: [regra("EMP-01", "O leitor leva até 3 livros"), regra("EMP-02", "O prazo é de 14 dias"), regra("EMP-03", "Quem deve multa não leva livro")], descartadas: [], apelidos: new Map([["emprestimo/RF-01", ["EMP-01", "EMP-02"]]]),
    units: [{ nome: "emprestimo", requisitos: [{ id: "emprestimo/RF-01", texto: "Limitar o empréstimo" }, { id: "emprestimo/RF-02", texto: "Recusar quem deve (EMP-03)" }] }] };
  const c = (existe) => ({ hoje: "2026-12-22", rascunho: { itens: [{ ref: "F1", tipo: "fatia", titulo: "Recusa de quem deve" }], fora: [], existe }, migracao: { ext, cob: { porItem: new Map([["F1", ["EMP-03"]]]) } } });
  const rs = requisitosDaMigracao(c([{ regras: "EMP-01, EMP-02", onde: "LimiteService", em: "2026-12-01", por: "bia.lima" }])), de = (id) => rs.find((x) => x.id === id);
  assert.deepEqual(rs.map((x) => [x.id, x.titulo, x.situacao, x.fatias]), [["REG-emprestimo-01", "Recusa de quem deve", "em-analise", ["F1"]], ["REG-emprestimo-02", "O leitor leva até 3 livros", "implementado", []],
    ["RF-emprestimo-01", "Limitar o empréstimo", "implementado", []], ["RF-emprestimo-02", "Recusar quem deve (EMP-03)", "em-analise", ["F1"]]]);
  const reg = de("REG-emprestimo-02");
  assert.deepEqual([reg.status, reg.verified, reg.sources], ["stable", { by: "bia.lima", at: "2026-12-01", hash: marca(reg.titulo, reg.corpo) }, ["emprestimo/requirements.md § EMP-01", "emprestimo/requirements.md § EMP-02"]]);
  assert.match(reg.corpo, /\| R1 \| O leitor leva até 3 livros \| \|\n\| R2 \| O prazo é de 14 dias \| \|\n$/);
  assert.equal(de("RF-emprestimo-01").corpo, "O sistema deve limitar o empréstimo.\n\n- REG-emprestimo-02 O leitor leva até 3 livros\n");
  assert.deepEqual([de("RF-emprestimo-01").verified.by, de("RF-emprestimo-01").verified.at], ["bia.lima", "2026-12-01"]);
  // sem o Em, vale o dia; sem o Aprovado por, a REG e o RF nascem a aprovar
  assert.equal(requisitosDaMigracao(c([{ regras: "EMP-01..02", onde: "x", em: "", por: "ana.souza" }]))[1].verified.at, "2026-12-22");
  const sem = requisitosDaMigracao(c([{ regras: "EMP-01, EMP-02", onde: "x", em: "", por: "" }]));
  assert.deepEqual(sem.map((x) => [x.situacao, x.status, x.verified]).slice(1, 3), [["em-analise", "draft", null], ["em-analise", "draft", null]]);
});
