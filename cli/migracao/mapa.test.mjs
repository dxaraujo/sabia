// node --test   (nesta pasta) — o molde, o mapa de-para, o batimento e a ida e volta com o Reversa. Os dados são inventados.
import { acertarArquivos } from "../atualizacao/index.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { epicosDoAlvo, lerAlvo, textoDoAlvo } from "./alvo.mjs";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";
import { conferirPlanejamento } from "../conferencia/conferencia.mjs";
import { atualizarDaExtracao, batimentoDoProjeto, cenariosDoBurnup, comDesvioDaVirada, semFatiaDosEpicos, conferenciaDe, lerMapa, licoesDaAnterior, mapaDaAtualizacao, mapaDoProjeto, textoDaAtualizacao, textoDasLicoes, textoDoBatimento, textoParaOReversa, situacaoDaVirada } from "./mapa.mjs";
import { migracaoDoProjeto, refazerMapa, sincroniaDoProjeto, textoDaSincronia } from "./sincronia.mjs";
import { gradeDe, lerMolde, MODOS, sugestoesDe, textoDaGrade, textoDasSugestoes } from "./molde.mjs";
import { projetoDoRascunho } from "../acoes/projeto-do-rascunho.mjs";
import { lerExtracao } from "./reversa.mjs";
import { fichaDaPasta } from "../projeto/ficha.mjs";
import { escreverFeature } from "../projeto/cenarios.mjs";
import { tabela } from "../projeto/tabela.mjs";

/** A ficha com os cenários no .feature ao lado, como o Sabiá grava. `cts`: [[numero, titulo]] */
function comCenarios(a, doc, cts) {
  const nome = `${path.basename(path.dirname(a))}.feature`, passos = [{ palavra: "Dado", texto: "x" }, { palavra: "Quando", texto: "y" }, { palavra: "Então", texto: "z" }];
  fs.writeFileSync(path.join(path.dirname(a), nome), escreverFeature({ id: doc.id, titulo: doc.titulo, cenarios: cts.map(([numero, titulo]) => ({ numero, titulo, passos })) }));
  fs.writeFileSync(a, JSON.stringify({ ...doc, cenarios: nome }));
}

const FOTO_ = "extracao.json", pastas = [], agora = new Date("2026-12-22T12:00:00Z"), ana = { usuario: "ana.souza", nome: "Ana", produto: true };
after(() => pastas.forEach((p) => fs.rmSync(p, { recursive: true, force: true })));
const regra = (id, texto, ev) => `| ${id} | ${texto} | \`${ev}\` | 🟢 |\n`, unit = (nome, linhas) => `# ${nome}\n\n## Regras de Negócio\n\n| ID | Regra | Evidência | Conf. |\n|---|---|---|---|\n${linhas}`;
const EXT = {
  "emprestimo/requirements.md": unit("Empréstimo", regra("EMP-01", "O leitor leva até três livros por vez", "emp.cob:10") + regra("EMP-02", "O prazo do empréstimo é de quatorze dias", "emp.cob:22") + regra("EMP-03", "O relatório de empréstimos sai em papel", "rel.cob:5")),
  "multa/requirements.md": unit("Multa", regra("MUL-01", "A multa é de um real por dia de atraso", "mul.cob:5") + "\n- O domingo não conta no atraso 🟢\n- O feriado também não conta no atraso 🟢\n"),
  "questions.md": "# P\n\n### Q-01 · Teto\n\n**Pergunta:** a multa tem teto?\n\n**Resposta:** <!-- -->\n",
  "migration/topology_decision.md": "# T\n\n## Mapeamento legado → novo\n\n| Módulo / pasta legada | Bounded context novo | Tipo | Observações |\n|---|---|---|---|\n| emp | Circulação | preservado | |\n| rel | (descartado) | removido | |\n",
  "migration/data_migration_plan.md": "# D\n\n## Mapeamento legado → novo\n\n| Origem | Destino | Tipo | Notas |\n|---|---|---|---|\n| LEITOR | leitor | renomeação | |\n| FICHA | — | não migra | |\n",
  "migration/migration_brief.md": "# B\n\n## Escopo declarado\n- **Incluído**: empréstimo e multa\n- **Excluído**: aquisição\n\n## Restrições\n- **Prazo**: <data>\n- **Técnicas**: o banco não muda\n",
  "migration/risk_register.md": "# R\n\n### RISK-001\n- **Descrição**: a carga atrasa\n- **Severidade combinada**: alta\n- **Owner**: <nome>\n\n### RISK-002\n- **Descrição**: outro\n- **Status**: encerrado\n\n### RISK-003\n- **Descrição**: o prazo do lote\n- **Status**: aceito\n\n### RISK-004\n- **Descrição**: a rede cai\n- **Status**: mitigando\n",
};
const MOLDE = `# Molde da migração\n\n**Agrupar por:** processo no destino\n\n## Grupos\n\n| Grupo | Depende de | Leva |\n|---|---|---|\n| Balcão | | tudo |\n| Contestação | Balcão | só o que muda |\n\n## Categorias\n\n| Categoria | Depende de | O que entra |\n|---|---|---|\n| Pedido | | quem pode |\n| Cálculo | Pedido | prazo e valor |\n\n## Onde cada parte entra\n\n| Parte da extração | Grupo | Categoria |\n|---|---|---|\n| emprestimo | Balcão | Pedido |\n| multa | Balcão | Cálculo |\n| EMP-02 | Balcão | Cálculo |\n| multa/R2 | Contestação | Cálculo |\n\n## Casas vazias\n\n| Casa vazia | Resposta |\n|---|---|\n| Contestação · Pedido | é o mesmo do Balcão |\n`;
const RASC = `# R\n\n**Extração:** legado/_reversa_sdd\n**Confronto:** .sabia/local/confronto.md\n**Quando discordam:** vale o legado, menos o prazo\n**Virada:** F3\n\n## Releases\n\n| Release | Dentro de | Objetivos |\n|---|---|---|\n| R1 | | emprestar |\n| R2 | | desligar |\n\n## Itens\n\n| Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte |\n|---|---|---|---|---|---|---|---|\n| E1 | épico | Balcão | | | R1 | | |\n| F1 | fatia | Emprestar | M | E1 | | | EMP-02 |\n| F2 | fatia | Cobrar | M | E1 | | F1 | MUL-01, multa/R1..2 |\n| E2 | épico | Virada | | | R2 | | |\n| F3 | fatia | Desligar | P | E2 | | F2 | |\n\n## Perguntas\n\n| Pergunta | Dono | Segura | Fonte |\n|---|---|---|---|\n| A multa tem teto? | bia.lima | F2 | Q-01 |\n\n## Já existe\n\n| Já existe | Onde |\n|---|---|\n| EMP-01 | \`LimiteService:18\` |\n\n## Não vai\n\n| Não vai | Motivo |\n|---|---|\n| EMP-03 | o papel acabou |\n`;
function pasta({ extra = {}, rasc = RASC, gravar = true } = {}) {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-mapa-")), g = (f, t) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), typeof t === "string" ? t : JSON.stringify(t)); };
  pastas.push(p);
  for (const [f, t] of Object.entries({ ...EXT, ...extra })) g(`legado/_reversa_sdd/${f}`, t);
  g(`${PLAN}/acordos.json`, { modo: "kanban", escopo: "fechado", meta: "trocar o sistema", vazao_inicial: 1 });
  g(".sabia/config/agentes.json", { equipes: [{ sigla: "bib", nome: "Biblioteca", branch_base: "main", planejamento: PLAN }] });
  g(".sabia/local/molde-migracao.md", MOLDE); g(".sabia/local/confronto.md", "| Regra | Estado | Onde |\n|---|---|---|\n| EMP-01 | já existe | `LimiteService:18` |\n| EMP-02 | tem parte | `PrazoService:4` |\n"); g(".sabia/local/projeto.md", rasc);
  const le = (f) => fs.readFileSync(path.join(p, PLAN, f), "utf8"), sdd = path.join(p, "legado/_reversa_sdd");
  const r = projetoDoRascunho({ projeto: p, agora, arquivo: ".sabia/local/projeto.md", inicio: "2027-01-04", usuario: ana, gravar }), id = (ref) => r.ids[ref];
  // os cenários que as provas citam
  const fatias = path.join(p, PLAN, "fatias"); if (gravar) for (const f of fs.readdirSync(fatias)) { const a = path.join(fatias, f, `${f}.json`); comCenarios(a, JSON.parse(fs.readFileSync(a, "utf8")), [[1, "o caso comum"], [2, "o limite"]]); }
  // entrega um item e grava a prova dele
  const entrega = (ref, dia, provas = "") => { g(`${PLAN}/backlog.md`, le("backlog.md").split("\n").map((l) => { if (!l.startsWith(`| ${id(ref)} |`)) return l; const c = l.split("|"); c[4] = " concluida "; c[c.length - 2] = ` ${dia} `; return c.join("|"); }).join("\n")); if (provas) prova(id(ref), provas); };
  const prova = (de, linhas) => g(`${PLAN}/provas/${de}.md`, `# Provas\n\n| Regra | Onde | Prova | Resultado | Em |\n|---|---|---|---|---|\n${linhas}`);
  return { p, g, le, sdd, r, id, entrega, prova, projeto: p, backlog: () => tabela(le("backlog.md"), "id") };
}

test("o que a migração do Reversa deixou além das regras, e o agente do que falta", () => {
  const { sdd } = pasta(), a = lerAlvo(sdd), t = textoDoAlvo(a);
  assert.deepEqual([a.escopo, a.restricoes, a.modulos.map((m) => [m.de, m.para]), a.riscos.map((r) => [r.id, r.grau, r.dono])], [{ inclui: "empréstimo e multa", exclui: "aquisição" }, ["Técnicas: o banco não muda"], [["emp", "Circulação"], ["rel", "(descartado)"]], [["RISK-001", "alta", ""], ["RISK-004", "", ""]]]);
  assert.deepEqual(a.riscos.map((r) => r.status), ["", "mitigando"]);
  assert.match(t, /1 origem de dados sem par no novo: FICHA[^]*target_screens\.md: Screen Translator/);
  assert.match(textoDoAlvo(lerAlvo(path.join(sdd, "multa"))), /não rodou/);
});

test("a estratégia do migration_strategy.md: a escolhida, ou a recomendada a confirmar", () => {
  const modelo = (decisao) => `# Migration Strategy\n\n## Estratégias avaliadas\n\n### Estratégia A: Strangler Fig\n- **Descrição**: por partes\n- **Trade-offs**:\n  - Prós: risco baixo\n  - Contras: convivência longa; dois bancos\n\n### Estratégia B: Big Bang\n- **Trade-offs**:\n  - Prós: rápido\n  - Contras:\n    - uma janela só\n\n## Recomendação do Strategist\n- **Estratégia recomendada**: A\n\n## Decisão humana\n- **Estratégia escolhida**: ${decisao}\n- **Quem decidiu**: <nome>\n`;
  const ler = (decisao) => lerAlvo(pasta({ extra: { "migration/migration_strategy.md": modelo(decisao) } }).sdd);
  assert.deepEqual(ler("B").estrategia, { nome: "Big Bang", escolhida: true, contras: ["uma janela só"] });
  const a = ler("<A | B | C>");
  assert.deepEqual(a.estrategia, { nome: "Strangler Fig", escolhida: false, contras: ["convivência longa", "dois bancos"] });
  assert.match(textoDoAlvo(a), /\nEstratégia: Strangler Fig \(recomendada, a confirmar com quem tem produto\)\n {2}contra: convivência longa\n {2}contra: dois bancos\n/);
  assert.match(textoDoAlvo(ler("B")), /Estratégia: Big Bang \(escolhida\)/);
  const { sdd } = pasta(); assert.equal(lerAlvo(sdd).estrategia, null); assert.match(textoDoAlvo(lerAlvo(sdd)), /migration_strategy\.md: Strategist/);
});

test("os contextos do target_architecture.md e as units que cada um cita; sem eles, o contexto é a unit", () => {
  const arq = "# A\n\n## Componentes\n\n| Componente | Tipo |\n|---|---|\n| Multa | API |\n\n## Bounded contexts\n\n### BC-01: Circulação\n- **Responsabilidade**: o empréstimo e a multa do leitor\n\n### BC-02: Acervo\n- **Responsabilidade**: o catálogo\n\n## Notas\nmulta\n";
  const { sdd } = pasta({ extra: { "migration/target_architecture.md": arq } });
  assert.deepEqual(lerAlvo(sdd).contextos.map((c) => [c.id, c.nome, c.units, c.aPerguntar]), [["BC-01", "Circulação", ["emprestimo", "multa"], false], ["BC-02", "Acervo", [], true]]);
  assert.deepEqual(lerAlvo(pasta().sdd).contextos.map((c) => [c.id, c.nome, c.units]), [[null, "Empréstimo", ["emprestimo"]], [null, "Multa", ["multa"]]]);
});

test("os épicos pelo contexto: as units e a conta das regras, mais fundação, paridade e troca; a unit em dois contextos e o contexto sem unit são avisos", () => {
  const arq = "# A\n\n## Bounded contexts\n\n### BC-01: Circulação\n- o empréstimo e a multa\n\n### BC-02: Cobrança\n- a multa do leitor\n\n### BC-03: Acervo\n- o catálogo\n";
  const { sdd } = pasta({ extra: { "migration/target_architecture.md": arq } }), a = lerAlvo(sdd), e = epicosDoAlvo(lerExtracao(sdd), a);
  assert.deepEqual(e.epicos.map((x) => [x.contexto, x.tipo, x.units, x.regras.migram]), [["BC-01", "contexto", ["emprestimo", "multa"], 6], ["BC-02", "contexto", ["multa"], 3], ["BC-03", "contexto", [], 0], [null, "fundação", [], 0], [null, "paridade", [], 0], [null, "troca", [], 0]]);
  assert.match(e.avisos.join("\n"), /a unit multa está em BC-01 Circulação e BC-02 Cobrança[^]*o contexto BC-03 Acervo não cita unit/);
  assert.match(textoDoAlvo(a, e), /Épicos por contexto \(6\)\n {2}BC-01 · Circulação · emprestimo, multa · 6 migram[^]*fundação · Fundação\n[^]*! a unit multa/);
  // sem contextos, um épico por unit; sem a migration/, nenhum
  const u = pasta().sdd;
  assert.deepEqual(epicosDoAlvo(lerExtracao(u), lerAlvo(u)).epicos.filter((x) => x.tipo === "contexto").map((x) => [x.nome, x.units]), [["Empréstimo", ["emprestimo"]], ["Multa", ["multa"]]]);
  assert.deepEqual(epicosDoAlvo(lerExtracao(u), { tem: false }), { epicos: [], avisos: [] });
  assert.doesNotMatch(textoDoAlvo(a), /Épicos por contexto/);
});

test("as fatias da troca: as seis do plano e uma por passo do cutover_plan.md, com a Virada por último", () => {
  const cut = "# C\n\n## Pré-requisitos\n- [ ] x\n\n## Passos do cutover\n\n| # | Passo | Owner | Duração | Reversível? |\n|---|---|---|---|---|\n| 1 | Congelar as escritas no legado | ops | 1h | sim |\n| 2 | ETL final dos dados | dados | 3h | não |\n| 3 | <ex: smoke tests> | | | |\n\n## Plano de rollback\n- **Passos**: x\n\n## Critérios de go / no-go\n- **Go**:\n  - a paridade em 99%\n  - <critério 2>\n- **No-go**:\n  - divergência na multa\n  - o lote atrasado\n\n## Pós-cutover\n- [ ] Monitoramento\n";
  const { sdd } = pasta({ extra: { "migration/cutover_plan.md": cut } }), a = lerAlvo(sdd), e = epicosDoAlvo(lerExtracao(sdd), a), troca = e.epicos.find((x) => x.tipo === "troca").fatias;
  assert.deepEqual(a.cutover.map((p) => [p.n, p.passo, p.dono, p.reversivel]), [["1", "Congelar as escritas no legado", "ops", "sim"], ["2", "ETL final dos dados", "dados", "não"]]);
  assert.deepEqual(troca.map((f) => [f.titulo, f.tipo_fatia, f.virada]), [["O comparador do legado com o novo", "paridade", false], ["A decisão em paralelo", "fundação", false], ["O roteamento para o novo", "fundação", false], ["O plano de volta", "fundação", false], ["A homologação com usuários", "paridade", false],
    ["Congelar as escritas no legado", "fundação", false], ["ETL final dos dados", "fundação", false], ["A decisão de seguir ou não (a Virada)", "fundação", true]]);
  assert.equal(troca[6].fonte, "cutover_plan.md · passo 2");
  assert.deepEqual([a.prerequisitos, a.gonogo], [["x"], { go: ["a paridade em 99%"], nogo: ["divergência na multa", "o lote atrasado"] }]);
  assert.deepEqual([lerAlvo(pasta().sdd).prerequisitos, lerAlvo(pasta().sdd).gonogo], [[], { go: [], nogo: [] }]);
  assert.match(textoDoAlvo(a, e), /Fatias da troca\n {2}O comparador do legado com o novo · paridade\n[^]*ETL final dos dados · fundação · cutover_plan\.md · passo 2\n {2}A decisão de seguir ou não \(a Virada\) · fundação/);
  // sem o cutover_plan.md, só as seis
  assert.equal(epicosDoAlvo(lerExtracao(pasta().sdd), lerAlvo(pasta().sdd)).epicos.find((x) => x.tipo === "troca").fatias.length, 6);
});

test("os processos do escopo incluído sem unit, contexto, tela nem .feature", () => {
  const brief = EXT["migration/migration_brief.md"].replace("empréstimo e multa", "empréstimo, multa, reserva de sala, devolução e acervo; o balcão");
  const extra = { "migration/migration_brief.md": brief, "migration/target_architecture.md": "# A\n\n## Bounded contexts\n\n### BC-01: Acervo\n- o catálogo\n", "migration/target_screens.md": "# T\n\n## Tela: Balcão\n**Origem**: `b.cob:1`\n",
    "migration/parity_tests/01.feature": "# language: pt\nFuncionalidade: Devolução do livro\n\n  Cenário: x\n    Dado y\n" };
  const a = lerAlvo(pasta({ extra }).sdd);
  assert.deepEqual(a.processosSemExtracao, ["reserva de sala"]);
  assert.match(textoDoAlvo(a), /Processos sem extração \(pergunte a quem tem produto: nova extração ou fora desta migração\?\)\n {2}reserva de sala\n/);
  assert.deepEqual(lerAlvo(pasta().sdd).processosSemExtracao, []);
});

test("a unit de cada .feature pela tabela Fluxos cobertos do parity_specs.md; sem ela, null (vale o id citado no cenário)", () => {
  const specs = "# P\n\n## Fluxos cobertos\n\n| Fluxo | Units | Arquivo |\n|---|---|---|\n| Limite | emprestimo | `parity_tests/01-limite.feature` |\n| Atraso | Empréstimo, multa | parity_tests/02-atraso.feature |\n| ~~Velho~~ | multa | parity_tests/03.feature |\n";
  assert.deepEqual(lerAlvo(pasta({ extra: { "migration/parity_specs.md": specs } }).sdd).fluxos, [{ fluxo: "Limite", arquivo: "parity_tests/01-limite.feature", units: ["emprestimo"] }, { fluxo: "Atraso", arquivo: "parity_tests/02-atraso.feature", units: ["emprestimo", "multa"] }]);
  assert.equal(lerAlvo(pasta().sdd).fluxos, null);
});

test("os Critérios de \"paridade aceita\" do parity_specs.md; o campo do modelo sem preencher fica vazio", () => {
  const specs = "# P\n\n## Critérios de \"paridade aceita\"\n- **Métrica primária**: divergência < 0,01% em 30 dias\n- **Janela de observação**: <período de avaliação>\n- **Critério de bloqueio**: divergência no cálculo da multa\n\n## Tipos de teste a aplicar\n- **Funcionais**: Cucumber\n";
  assert.deepEqual(lerAlvo(pasta({ extra: { "migration/parity_specs.md": specs } }).sdd).paridade, { metrica: "divergência < 0,01% em 30 dias", janela: "", bloqueio: "divergência no cálculo da multa" });
  assert.deepEqual(lerAlvo(pasta().sdd).paridade, { metrica: "", janela: "", bloqueio: "" });
});

test("as Transições de saída de cada tela do target_screens.md", () => {
  const telas = "# T\n\n## Tela: menu\n**Origem**: `menu.cob:1`\n**Transições de saída**: [emprestimo, sair]\n\n### Especificação\n**Transições de saída**: [x]\n\n## Tela: sair\n**Origem**: `fim.cob:2`\n**Transições de saída**: [<próxima tela ou evento>]\n";
  assert.deepEqual(lerAlvo(pasta({ extra: { "migration/target_screens.md": telas } }).sdd).telas, [{ nome: "menu", origem: "menu.cob:1", transicoes: ["emprestimo", "sair"] }, { nome: "sair", origem: "fim.cob:2", transicoes: [] }]);
  assert.match(textoDoAlvo(lerAlvo(pasta({ extra: { "migration/target_screens.md": telas } }).sdd)), /Telas com leiaute \(2\)\n {2}menu · de menu\.cob:1 → emprestimo, sair\n {2}sair · de fim\.cob:2\n/);
});

test("onde mexer: o Local no alvo do componente, senão o Mapeamento do topology_decision.md, senão a definir com aviso", () => {
  const a = lerAlvo(pasta().sdd);
  assert.deepEqual(a.onde, [{ unit: "emprestimo", onde: ["a definir"], fonte: null }, { unit: "multa", onde: ["a definir"], fonte: null }]);
  assert.match(textoDoAlvo(a), /! onde mexer a definir .*: emprestimo, multa$/);
  const arq = "# A\n\n## Componentes\n\n| Componente | Tipo | Responsabilidade | Local no alvo |\n|---|---|---|---|\n| Multas | API | a multa do atraso | `src/multa/` |\n\n## Bounded contexts\n\n### BC-01: Circulação\n- **Responsabilidade**: o empréstimo e a multa\n";
  assert.deepEqual(lerAlvo(pasta({ extra: { "migration/target_architecture.md": arq } }).sdd).onde, [{ unit: "emprestimo", onde: ["emp → Circulação"], fonte: "topology_decision.md" }, { unit: "multa", onde: ["src/multa/"], fonte: "target_architecture.md" }]);
});

test("os quatro modos de agrupar, a casa vazia que é pergunta e a regra que foge da parte dela", () => {
  const { p, sdd } = pasta(), e = lerExtracao(sdd, { confronto: path.join(p, ".sabia/local/confronto.md") }), s = sugestoesDe(e, lerAlvo(sdd));
  assert.equal(s.recomendado, "processo no destino");
  assert.deepEqual(Object.keys(MODOS).map((m) => s.modos[m].map((x) => x.nome)), [["Circulação"], ["emprestimo", "multa"], ["LimiteService", "PrazoService"], ["emp.cob", "rel.cob", "mul.cob"]]);
  assert.match(textoDasSugestoes(s, { modo: "Arquivos na origem" }), /emp\.cob \(2\)/);
  assert.throws(() => textoDasSugestoes(s, { modo: "cor" }), /não existe/);
  const g = gradeDe(e, lerMolde(MOLDE));
  assert.deepEqual([g.erros, g.linhas.map((l) => l.casas), g.vazias, g.sem.length], [[], [[2, 3], [0, 1]], [], 0]);
  assert.match(textoDaGrade(gradeDe(e, lerMolde(MOLDE.replace("é o mesmo do Balcão", "")))), /\? Contestação · Pedido: não muda nada aqui, ou ninguém olhou\?/);
  // pelos arquivos: a linha do molde é o arquivo da origem ou o do destino
  const porArquivo = gradeDe(e, lerMolde(MOLDE.replace("processo no destino", "arquivos na origem").replace("| emprestimo |", "| emp.cob |").replace("| multa |", "| mul.cob |")));
  assert.deepEqual([porArquivo.sem.map((r) => r.id), porArquivo.casas.get("Balcão · Pedido").map((r) => r.id)], [["EMP-03", "multa/R1"], ["EMP-01"]]);
  const ruim = lerMolde(MOLDE.replace("processo no destino", "nada").replace("| Balcão | |", "| Balcão | Contestação |").replace("| multa | Balcão |", "| multa | Porão |"));
  assert.match(gradeDe(e, ruim).erros.join("\n"), /Agrupar por: nada[^]*Balcão depende de si mesmo[^]*multa: o grupo Porão não existe/);
});

test("o projeto grava o molde, o confronto, a foto e o mapa, e a ficha não copia nada da migração", () => {
  const x = pasta();
  assert.deepEqual(x.r.erros, []);
  for (const f of ["molde-migracao.md", "confronto.md", "extracao.json", "mapa-migracao.md", "cobertura.md"]) assert.ok(x.r.arquivos.includes(`${PLAN}/${f}`), f);
  assert.match(x.le("cobertura.md"), new RegExp(`\\*\\*Confronto:\\*\\* ${PLAN}/confronto\\.md\\n\\*\\*Quando discordam:\\*\\* vale o legado, menos o prazo\\n\\*\\*Virada:\\*\\* ${x.id("F3")}[^]*\\| EMP-03 \\| o papel acabou \\| 2026-12-22 \\| ana\\.souza \\|`));
  const ficha = x.le(fichaDaPasta(`fatias/${fs.readdirSync(path.join(x.p, PLAN, "fatias")).find((f) => f.includes("emprestar"))}`));
  assert.doesNotMatch(ficha, /EMP-03|papel|legado|PrazoService/);
  const m = lerMapa(x.le("mapa-migracao.md")), l = (id) => m.find((r) => r.id === id);
  assert.deepEqual([l("EMP-02").legado, l("EMP-02").casa, l("EMP-02").itens, l("EMP-02").destino, l("EMP-02").estado], ["emp.cob:22", "Balcão · Cálculo", [x.id("F1")], "PrazoService:4", "planejada"]);
  assert.deepEqual([l("EMP-01").decisao, l("EMP-01").estado, l("EMP-03").estado, l("EMP-03").decisao], ["já existe", "entregue", "não vai", "não vai: o papel acabou"]);
  assert.match(x.le("mapa-migracao.md"), /## Módulos[^]*\| emp \| Circulação[^]*## Dados[^]*\| FICHA \| sem par/);
  // a casa vazia sem resposta e a regra sem casa barram
  const y = pasta({ gravar: false }); y.g(".sabia/local/molde-migracao.md", MOLDE.replace("é o mesmo do Balcão", "").replace("| emprestimo | Balcão | Pedido |\n", ""));
  assert.match(projetoDoRascunho({ projeto: y.p, agora, arquivo: ".sabia/local/projeto.md", inicio: "2027-01-04", usuario: ana }).erros.join("\n"), /2 regras sem casa[^]*casa Contestação · Pedido está vazia/);
});

test("o batimento: sem prova não é provada, a que falhou perde o estado, e a virada mostra o farol", () => {
  const x = pasta(), b = () => batimentoDoProjeto({ projeto: x.p, hoje: "2027-02-01" }), virada = () => situacaoDaVirada(x.p, PLAN, x.id("F3"), x.backlog(), "2027-02-01");
  assert.deepEqual([b().total, b().provadas, b().pronto], [5, 0, false]);
  assert.deepEqual([virada().farol, virada().botao, virada().arquivo], ["vermelho", "Aceito virar com 5 regras sem garantia", `${PLAN}/cobertura.md`]);
  assert.equal(situacaoDaVirada(x.p, PLAN, x.id("F1"), x.backlog(), "2027-02-01"), null);
  // a prova antes da entrega não vale ainda
  x.prova(x.id("F1"), "| EMP-02 | `PrazoService:9` | CT-01 | igual | 2027-01-10 |\n");
  assert.equal(b().provadas, 0);
  x.entrega("F1", "2027-01-11");
  assert.equal(b().provadas, 1);
  assert.equal(mapaDoProjeto({ projeto: x.p }).linhas.find((l) => l.id === "EMP-02").destino, "PrazoService:9");
  x.entrega("F2", "2027-01-20", "| MUL-01, multa/R1..2 | `Multa:3` | CT-01 | igual | 2027-01-20 |\n| MUL-01 | `Multa:3` | CT-02 | deu dois reais | 2027-01-25 |\n");
  x.prova("ja-existe", "| EMP-01 | `LimiteService:18` | CT-01 | diferença aceita: a mensagem mudou | 2027-01-21 |\n");
  const t = textoDoBatimento(b());
  assert.match(t, /4 de 5 regras provadas[^]*conferida e falhou \(1\): MUL-01/);
  assert.match(virada().linhas[0], /^1 regra com resultado diferente do esperado: MUL-01 \(/);
  // o gráfico: por semana, com o dia em que caiu
  const periodos = [["2027-01-04", "2027-01-10"], ["2027-01-11", "2027-01-17"], ["2027-01-18", "2027-01-24"], ["2027-01-25", "2027-01-31"]].map(([inicio, fim]) => ({ inicio, fim })), c = conferenciaDe({ raiz: x.p, plan: PLAN, backlog: x.backlog(), periodos, hoje: "2027-02-01", releaseDe: { [x.id("F1")]: "R1", [x.id("F2")]: "R1" } });
  assert.deepEqual([c.pontos.map((p) => p.provadas), c.pontos.at(-1).caiu, c.releases], [[0, 1, 5, 4], 1, [{ release: "R1", provadas: 3, total: 4 }]]);
  // a exceção só vale aceita por alguém
  x.g(`${PLAN}/cobertura.md`, `${x.le("cobertura.md")}\n## Exceções\n\n| Exceção | Motivo | Aceita por | Em |\n|---|---|---|---|\n| MUL-01 | corrige depois | ana.souza | 2027-01-30 |\n`);
  assert.deepEqual([b().pronto, b().excecoes, virada().farol, virada().linhas[0]], [true, 1, "amarelo", "1 exceção já aceita"]);
});

test("a ida: o que mudou no Reversa aponta os itens certos, a prova da regra que mudou cai, e de novo não aponta nada", () => {
  const x = pasta(), roda = (o = {}) => atualizarDaExtracao({ projeto: x.p, hoje: "2027-02-10", ...o });
  assert.equal(roda().nada, true);
  x.entrega("F1", "2027-01-11", "| EMP-02 | `P:1` | CT-01 | igual | 2027-01-11 |\n"); x.entrega("F2", "2027-01-20", "| multa/R1 | `M:1` | CT-01 | igual | 2027-01-20 |\n");
  x.g("legado/_reversa_sdd/emprestimo/requirements.md", EXT["emprestimo/requirements.md"].replace("quatorze dias", "vinte dias") + regra("EMP-04", "A renovação dobra o prazo", "ren.cob:1"));
  x.g("legado/_reversa_sdd/multa/requirements.md", EXT["multa/requirements.md"].replace("- O domingo", "- A greve não conta 🟢\n- O domingo").replace("\n- O feriado também não conta no atraso 🟢", ""));
  x.g("legado/_reversa_sdd/questions.md", EXT["questions.md"].replace("<!-- -->", "até o valor do livro"));
  const r = roda(), t = textoDaAtualizacao(r);
  assert.deepEqual([r.novas.map((n) => n.id), r.mudaram.map((m) => [m.id, m.itens.map((i) => [i.id, i.feito])]), r.retiradas.map((m) => m.id)], [["EMP-04", "multa/R3"], [["EMP-02", [[x.id("F1"), true]]]], ["multa/R2"]]);
  assert.match(t, new RegExp(`${x.id("F1")} \\(entregue: refaça a prova\\)[^]*Q-01 {2}até o valor do livro → libera ${x.id("F2")}`));
  assert.equal(fs.existsSync(path.join(x.p, PLAN, "extracao.json")) && JSON.parse(x.le("extracao.json")).regras["EMP-04"], undefined);
  const antes = x.le("cobertura.md");
  roda({ gravar: true });
  assert.equal(roda().nada, true);
  // a regra sem id mudou de lugar e continua com o número: a cobertura e a prova não mudam
  assert.equal(x.le("cobertura.md"), antes);
  assert.match(x.le(`provas/${x.id("F2")}.md`), /\| multa\/R1 \|/);
  assert.deepEqual(JSON.parse(x.le("extracao.json")).ultimos, { multa: 3 });
  const l = (id) => lerMapa(x.le("mapa-migracao.md")).find((y) => y.id === id).estado;
  assert.deepEqual([l("EMP-02"), l("multa/R1"), l("EMP-04")], ["entregue", "provada", "sem destino"]);
  x.prova(x.id("F1"), "| EMP-02 | `P:1` | CT-01 | igual | 2027-02-11 |\n");
  assert.equal(mapaDoProjeto({ projeto: x.p }).linhas.find((y) => y.id === "EMP-02").estado, "provada");
});

test("a volta: respostas, diferenças e descobertas saem num texto, sem escrever na extração", () => {
  const x = pasta(), foto = () => fs.readdirSync(x.sdd, { recursive: true }).join() + fs.statSync(path.join(x.sdd, "questions.md")).mtimeMs, antes = foto();
  assert.match(textoParaOReversa({ projeto: x.p }), /não vão para o sistema novo/);
  x.g(`${PLAN}/cobertura.md`, x.le("cobertura.md").replace("| Q-01 | |", "| Q-01 | até o valor do livro |").replace(/(\| Q-01 \|) +\|/, "$1 até o valor do livro |") + "\n## Descobertas\n\n| Descoberta | O que diz | Onde | Item |\n|---|---|---|---|\n| DES-01 | o livro raro não sai | `emp.cob:90` | bib-ft-001 |\n");
  x.prova(x.id("F2"), "| MUL-01 | `M` | CT-02 | dois reais, não um | 2027-01-25 |\n");
  assert.match(textoParaOReversa({ projeto: x.p }), /\*\*Q-01\*\* · A multa tem teto\? → até o valor do livro \(bia\.lima\)[^]*\*\*MUL-01\*\* · dois reais, não um[^]*o livro raro não sai/);
  assert.equal(foto(), antes);
});

test("a migração anterior: o que não foi vira pergunta, o que foi feito vira candidato", () => {
  const x = pasta(); x.entrega("F1", "2027-01-11", "| EMP-02 | `PrazoService:9` | CT-01 | igual | 2027-01-11 |\n"); mapaDoProjeto({ projeto: x.p, gravar: true });
  const mapa = lerMapa(x.le("mapa-migracao.md")), y = pasta({ gravar: false, rasc: RASC.replace("**Confronto:** .sabia/local/confronto.md\n", ""), extra: { "emprestimo/requirements.md": unit("Discos", regra("DIS-01", "O relatório dos empréstimos sai em papel", "d.cob:1") + regra("DIS-02", "O prazo do empréstimo é de quatorze dias corridos", "d.cob:2") + regra("DIS-03", "O disco riscado gera cobrança própria", "d.cob:3")) } });
  const l = licoesDaAnterior(lerExtracao(y.sdd), mapa);
  assert.deepEqual([l.naoForam.map((r) => [r.id, r.la]), l.feitas.filter((r) => r.id.startsWith("DIS")).map((r) => [r.id, r.onde])], [[["DIS-01", "EMP-03"]], [["DIS-02", "PrazoService:9"]]]);
  assert.match(textoDasLicoes(l, "a outra"), /\? o papel acabou: DIS-01/);
});

test("os comandos: o batimento mostra o farol e sai com 0, e gravar o mapa não faz commit", () => {
  const x = pasta(), roda = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL("../sabia.mjs", import.meta.url)), "reversa", ...a], { cwd: x.p, encoding: "utf8" });
  const b = roda("batimento"), g = roda("grade", "legado/_reversa_sdd");
  assert.deepEqual([b.status, /0 de 5 regras provadas[^]*🔴 Virada com 5 regras sem garantia/.test(b.stdout), g.status, /Balcão/.test(g.stdout)], [0, true, 0, true], b.stderr + g.stderr);
  for (const [c, re] of [[["mapa", "--gravar"], /mapa-migracao\.md gravado/], [["migracao", "legado/_reversa_sdd"], /Circulação[^]*Épicos por contexto \(5\)\n {2}unit · Empréstimo · emprestimo/], [["atualizar"], /não mudou/], [["devolver"], /descobriu/], [["anterior", `${PLAN}/mapa-migracao.md`, "legado/_reversa_sdd"], /regras parecidas/], [["grade", "legado/_reversa_sdd", "--por", "processo na origem"], /emprestimo \(3\)/], [["cobertura", "--json"], /"cobertas"/]]) { const r = roda(...c); assert.match(r.stdout, re, c.join(" ") + r.stderr); }
});

test("a atualização de versão: o mapa à mão, com cenários, conta e dá o farol da virada sem extração nem cobertura", () => {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-versao-")), d = path.join(p, PLAN); pastas.push(p); fs.mkdirSync(path.join(d, "provas"), { recursive: true });
  const linha = (id, item) => `| ${id} | responde igual | \`antes/${id}.json\` | migra | Java 21 | ${item} | | | planejada |\n`;
  fs.writeFileSync(path.join(d, "cenarios.md"), `# Mapa da atualização\n\n**Conta:** cenários\n**Virada:** bib-ft-009\n\n| Regra | O que diz | No legado | Decisão | Grupo e categoria | Item | No sistema novo | Prova | Estado |\n|---|---|---|---|---|---|---|---|---|\n${linha("CEN-01", "bib-ft-004")}${linha("CEN-02", "bib-ft-004")}${linha("CEN-01B", "bib-ft-009")}`);
  for (const i of ["bib-ft-004", "bib-ft-009"]) { fs.mkdirSync(path.join(d, `fatias/${i}-x`), { recursive: true }); comCenarios(path.join(d, `fatias/${i}-x/${i}-x.json`), { id: i, titulo: "x", tipo: "fatia", pedido: "x" }, [[1, "igual"]]); }
  const backlog = [{ id: "bib-ft-004", tipo: "fatia", status: "concluida", concluida_em: "2026-01-10" }, { id: "bib-ft-009", tipo: "fatia", status: "em-andamento" }], virada = () => situacaoDaVirada(p, PLAN, "bib-ft-009", backlog, "2027-02-01");
  assert.deepEqual([virada().farol, virada().titulo, virada().arquivo], ["vermelho", "Virada com 3 cenários sem garantia", `${PLAN}/cenarios.md`]);
  const prova = (de, ids, resultado = "igual") => fs.writeFileSync(path.join(d, `provas/${de}.md`), `| Regra | Onde | Prova | Resultado | Em |\n|---|---|---|---|---|\n| ${ids} | \`S\` | CT-01 | ${resultado} | 2026-01-10 |\n`);
  prova("bib-ft-004", "CEN-01..02");
  const c = conferenciaDe({ raiz: p, plan: PLAN, backlog, hoje: "2027-02-01" });
  assert.deepEqual([c.conta, c.provadas, c.total, c.faltam.map((f) => f.id)], ["cenário", 2, 3, ["CEN-01B"]]);
  // o comportamento que mudou sem ninguém aceitar segura o salto
  prova("bib-ft-009", "CEN-01B", "falhou"); assert.match(virada().linhas[0], /1 cenário com resultado diferente do esperado: CEN-01B/);
  // o batimento é o mesmo comando, sem extração: por grupo, com a virada contada como feita, e o cenário sem item aparece
  const bat = () => batimentoDoProjeto({ projeto: p, hoje: "2027-02-01" }), M = path.join(d, "cenarios.md"), cheio = fs.readFileSync(M, "utf8"), cli = () => spawnSync(process.execPath, [fileURLToPath(new URL("../sabia.mjs", import.meta.url)), "reversa", "batimento"], { cwd: p, encoding: "utf8" });
  fs.mkdirSync(path.join(p, ".sabia/config"), { recursive: true });
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "bib", nome: "bib", planejamento: PLAN, branch_base: "main" }] }));
  fs.writeFileSync(path.join(d, "backlog.md"), "| id | título | tipo | status | concluida_em |\n|---|---|---|---|---|\n| bib-ft-004 | a | fatia | concluida | 2026-01-10 |\n| bib-ft-009 | b | fatia | em-andamento | |\n");
  assert.deepEqual([bat().provadas, bat().total, bat().pronto], [2, 3, false]);
  assert.match(textoDoBatimento(bat()), /Conferência com a versão anterior: 2 de 3 cenários provados\n\nJava 21 +2 de 3\n\n✗ conferida e falhou \(1\): CEN-01B[^]*🔴 Virada com 1 cenário sem garantia\n +nada impede a virada[^]*cenarios\.md/);
  prova("bib-ft-009", "CEN-01B"); assert.equal(virada().farol, "verde");
  assert.equal(bat().pronto, true);
  // com a virada por começar, os cenários dela são de item aberto, e não entrega sem prova
  const B = path.join(d, "backlog.md"), emCurso = fs.readFileSync(B, "utf8"); fs.writeFileSync(B, emCurso.replace("em-andamento", "aceita"));
  assert.deepEqual([bat().pronto, bat().faltam.map((f) => f.porque)], [false, ["item aberto"]]); fs.writeFileSync(B, emCurso);
  const r = cli(); assert.deepEqual([r.status, /todo cenário está provado/.test(r.stdout)], [0, true], r.stderr);
  fs.writeFileSync(M, cheio + linha("CEN-03", ""));
  assert.throws(() => mapaDoProjeto({ projeto: p, gravar: true }), /cenarios\.md é o da atualização de versão, escrito à mão/); assert.equal(fs.readFileSync(M, "utf8"), cheio + linha("CEN-03", ""));
  assert.match(textoDoBatimento(bat()), /sem item que o confira \(1\): CEN-03/); assert.match(virada().linhas.join("; "), /CEN-03/); assert.equal(cli().status, 0);
  // o mapa ainda vazio, como nasce no plano, também segura
  fs.writeFileSync(M, mapaDaAtualizacao("bib-ft-009"));
  assert.deepEqual([virada().farol, virada().botao], ["vermelho", "Aceito virar sem conferência"]); assert.match(textoDoBatimento(bat()), /ainda não tem cenário/); assert.equal(bat().pronto, false);
});

test("os exemplos do pacote são inventados: nenhum id de regra de projeto real", () => {
  // BIB e EMP são da biblioteca fictícia; BR é o formato dos ids do Curator; os outros de três partes são itens e atas
  const inventados = new Set(["BIB", "EMP", "BR"]);
  const raiz = fileURLToPath(new URL("../..", import.meta.url)), dir = (d) => fs.readdirSync(path.join(raiz, d), { recursive: true }).map((f) => path.join(d, String(f))), fora = [];
  for (const f of [...["fluxo", "template", "skills", "schemas"].flatMap(dir), ...fs.readdirSync(path.join(raiz, "cli")).map((x) => `cli/${x}`), "README.md", "CHANGELOG.md"].filter((x) => /\.(md|mjs|json)$/.test(x)))
    for (const m of fs.readFileSync(path.join(raiz, f), "utf8").matchAll(/(?<![\w-])([A-Z][A-Z\d]+)-[A-Z]{2,}-\d+\b/g)) if (!inventados.has(m[1]) && !/-(FT|EP|OP|ATA)-/.test(m[0])) fora.push(`${f}: ${m[0]}`);
  assert.deepEqual(fora, []);
});

test("a prova do mesmo dia em que a regra mudou: a que já estava lá cai, a refeita depois vale, e outra mudança não a ressuscita", () => {
  const x = pasta(), dia = "2027-02-10", velha = `| EMP-02 | \`P:1\` | CT-01 | igual | ${dia} |\n`, muda = (t) => x.g("legado/_reversa_sdd/emprestimo/requirements.md", EXT["emprestimo/requirements.md"].replace("quatorze dias", t)), grava = (hoje) => atualizarDaExtracao({ projeto: x.p, hoje, gravar: true });
  const provada = (hoje = dia) => !conferenciaDe({ raiz: x.p, plan: PLAN, backlog: x.backlog(), hoje }).faltam.some((f) => f.id === "EMP-02");
  x.entrega("F1", dia, velha); assert.equal(provada(), true);
  muda("vinte dias"); grava(dia); assert.equal(provada(), false);
  x.g("legado/_reversa_sdd/multa/requirements.md", EXT["multa/requirements.md"].replace("um real", "dois reais")); grava("2027-02-12"); assert.equal(provada("2027-02-12"), false);
  x.prova(x.id("F1"), velha + velha.replace("CT-01", "CT-02")); assert.equal(provada("2027-02-12"), true);
});

test("a regra não achada no sistema novo não ganha lugar no mapa: o texto da busca não é um lugar", () => {
  const x = pasta(); x.g(`${PLAN}/confronto.md`, "| Regra | Estado | Onde |\n|---|---|---|\n| EMP-01 | já existe | `LimiteService:18` |\n| EMP-02 | não achada | busquei prazo e renovação |\n");
  assert.equal(mapaDoProjeto({ projeto: x.p }).linhas.find((l) => l.id === "EMP-02").destino, "");
});

test("a sincronia: tudo certo não diz nada; cada desencontro entre os arquivos aparece com o que fazer", () => {
  const x = pasta(), s = () => sincroniaDoProjeto({ projeto: x.p, hoje: "2027-01-10" }), textos = () => s().pontos.map((p) => p.texto).join("\n");
  const antes = textos(); assert.doesNotMatch(antes, /mapa gravado|sem destino|Reversa mudou|sem grupo/, antes);
  x.entrega("F1", "2027-01-08"); assert.match(textos(), /1 regra de item entregue sem prova: bib-ft-001[^]*o mapa gravado ficou para trás/);
  assert.equal(refazerMapa(x.p, PLAN, { hoje: "2027-01-10" }), `${PLAN}/mapa-migracao.md`); assert.doesNotMatch(textos(), /mapa gravado/);
  assert.equal(refazerMapa(x.p, PLAN, { hoje: "2027-01-11" }), null, "só a data não refaz o mapa");
  x.prova(x.id("F1"), "| MUL-01 | `Multa:1` | CT-01 | igual | 2027-01-09 |\n| XPT-09 | | CT-02 | igual | 2027-01-09 |\n"); assert.match(textos(), /prova de regra que não é do item: bib-ft-001/);
  x.g("legado/_reversa_sdd/multa/requirements.md", EXT["multa/requirements.md"].replace("um real", "dois reais")); assert.match(textos(), /o Reversa mudou depois do plano: 1 regra mudada/);
  x.g(`${PLAN}/backlog.md`, x.le("backlog.md").replace(/(\| bib-ft-002 \|.*?\| )aceita/, "$1cancelada")); assert.match(textos(), /sem destino: MUL-01[^]*cancelado ou fora do backlog ainda cobre regra: bib-ft-002/);
  assert.match(textoDaSincronia(s()), /pontos fora de sincronia na migração/);
  fs.rmSync(path.join(x.p, "legado"), { recursive: true }); assert.match(textos(), /a extração não foi lida nesta máquina/);
  assert.equal(sincroniaDoProjeto({ projeto: fs.mkdtempSync(path.join(os.tmpdir(), "sabia-mapa-")) }), null);
});

test("a tela da migração: a situação de cada regra é a de agora, por casa do molde", () => {
  const x = pasta(); x.entrega("F1", "2027-01-08", "| EMP-02 | `PrazoService:9` | CT-01 | igual | 2027-01-08 |\n");
  const m = migracaoDoProjeto({ raiz: x.p, hoje: "2027-01-10", backlog: x.backlog() });
  assert.deepEqual([m.tipo, m.contas, m.molde.grupos, m.perguntas[0].dono, m.fora[0].regras], ["migração", { "sem prova": 1, provada: 1, "não vai": 1, planejada: 3 }, ["Balcão", "Contestação"], "bia.lima", "EMP-03"]);
  assert.deepEqual(m.casas["Balcão · Cálculo"], { total: 3, provadas: 1, fora: 0 });
  assert.equal(m.confronto.situacoes["tem parte"], 1);
  assert.equal(m.perguntas[0].situacao, "aberta");
});

test("a tela da atualização de versão: a prova do cenário vem do arquivo do item, e o sem item aparece", () => {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-mapa-")), g = (f, t) => { fs.mkdirSync(path.dirname(path.join(p, PLAN, f)), { recursive: true }); fs.writeFileSync(path.join(p, PLAN, f), t); }; pastas.push(p);
  const linha = (id, item) => `| ${id} | sai igual | \`provas/antes/${id}.json\` | migra | Java 21 | ${item} | | | planejada |\n`;
  g("cenarios.md", mapaDaAtualizacao("bib-ft-009") + linha("CEN-01", "bib-ft-001") + linha("CEN-02", "")); g("atualizacao.md", "# A\n\n**De:** Java 17 · **Para:** Java 21\n\n## Saltos\n\n| Salto | Termina com | Fatias |\n|---|---|---|\n| 1. Java 21 | no ar | conferir |\n");
  g("fatias/bib-ft-001-x/bib-ft-001-x.json", "{}"); comCenarios(path.join(p, PLAN, "fatias/bib-ft-001-x/bib-ft-001-x.json"), { id: "bib-ft-001", titulo: "x", tipo: "fatia", pedido: "x" }, [[1, "igual"]]);
  g("backlog.md", "| id | título | tipo | status | concluida_em |\n|---|---|---|---|---|\n| bib-ft-001 | Conferir | fatia | concluida | 2027-01-08 |\n"); g("provas/bib-ft-001.md", "| Regra | Onde | Prova | Resultado | Em |\n|---|---|---|---|---|\n| CEN-01 | Java 21 | CT-01 | igual | 2027-01-08 |\n");
  const m = migracaoDoProjeto({ raiz: p, hoje: "2027-01-10", backlog: tabela(fs.readFileSync(path.join(p, PLAN, "backlog.md"), "utf8"), "id") });
  assert.deepEqual([m.tipo, m.contas, m.linhas[0].prova, m.atualizacao.de, m.atualizacao.para, m.atualizacao.saltos.length], ["atualização", { provada: 1, "sem destino": 1 }, "CT-01", "Java 17", "Java 21", 1]);
  assert.match(m.pontos.map((x) => x.texto).join(), /cenário sem item que o confira: CEN-02/);
});

test("o número da regra sem id é fixo: a nova não toma o de outra, a retirada não devolve o dela, a reescrita continua a mesma", () => {
  const x = pasta(), f = "legado/_reversa_sdd/multa/requirements.md", poe = (...ls) => x.g(f, unit("Multa", regra("MUL-01", "A multa é de um real por dia de atraso", "mul.cob:5") + `\n${ls.map((l) => `- ${l} 🟢`).join("\n")}\n`)), grava = () => atualizarDaExtracao({ projeto: x.p, hoje: "2027-02-10", gravar: true });
  const ids = () => Object.fromEntries(mapaDoProjeto({ projeto: x.p }).linhas.filter((l) => /^multa\/R/.test(l.id)).map((l) => [l.id, l.texto]));
  poe("O feriado também não conta no atraso", "A greve não conta"); grava();
  assert.deepEqual(ids(), { "multa/R2": "O feriado também não conta no atraso", "multa/R3": "A greve não conta" });
  poe("O recesso não conta", "O feriado também não conta no atraso"); grava();
  assert.deepEqual(ids(), { "multa/R4": "O recesso não conta", "multa/R2": "O feriado também não conta no atraso" });
  poe("Nova", "O feriado municipal também não conta no atraso do leitor atrasado que esqueceu", "O recesso não conta"); assert.equal(ids()["multa/R4"], "O recesso não conta");
  // a prova nova não reaproveita o número que saiu, nem depois de regravar
  poe("O recesso não conta"); grava(); poe("O recesso não conta", "Volta a greve"); assert.ok(!("multa/R2" in ids()) && !("multa/R3" in ids()));
  const cli = spawnSync(process.execPath, [fileURLToPath(new URL("../sabia.mjs", import.meta.url)), "reversa", "inventario", "legado/_reversa_sdd", "--unit", "multa"], { cwd: x.p, encoding: "utf8" });
  assert.match(cli.stdout, /multa\/R4 +O recesso/, "o inventário mostra o mesmo número");
});

test("a prova só conta com um cenário que existe no item, e a frase solta não encobre a falha", () => {
  const x = pasta(), b = () => batimentoDoProjeto({ projeto: x.p, hoje: "2027-02-01" }), F = x.id("F2");
  x.entrega("F1", "2027-01-11", "| EMP-02 | `P:1` | CT-01 | igual | 2027-01-10 |\n"); assert.equal(b().provadas, 1);
  for (const ruim of ["olhei e parece certo", "CT-09", "CT-01, CT-09"]) { x.prova(x.id("F1"), `| EMP-02 | \`P:1\` | ${ruim} | igual | 2027-01-10 |\n`); assert.equal(b().provadas, 0, ruim); }
  assert.match(textoDoBatimento(b()), /prova que não cita um cenário do item, e não conta: bib-ft-001 \(EMP-02\)/);
  assert.ok(sincroniaDoProjeto({ projeto: x.p, hoje: "2027-02-01" }).pontos.some((p) => /não cita um cenário/.test(p.texto)));
  const falha = "| MUL-01 | `M:3` | CT-01 | deu dois reais | 2027-01-20 |\n", estado = () => mapaDoProjeto({ projeto: x.p }).linhas.find((l) => l.id === "MUL-01");
  x.entrega("F2", "2027-01-20", `${falha}| MUL-01 | \`M:3\` | corrigido | igual | 2027-01-25 |\n`); assert.deepEqual([estado().estado, estado().falhou], ["entregue", true]);
  x.prova(F, `${falha}| MUL-01 | \`M:3\` | CT-02 | igual | 2027-01-25 |\n`); assert.equal(estado().estado, "provada");
  // o arquivo de um item que não existe não prova nada; o cenário da pasta da spec vale
  x.prova(F, ""); x.prova("bib-ft-099", "| MUL-01 | `M` | CT-01 | igual | 2027-01-26 |\n"); assert.equal(estado().estado, "entregue");
  x.g(`.sabia/planejamento/fatias/${F}-multa/CT.csv`, `Resumo;Passos\n${F} CT-07;x\n`); x.prova(F, "| MUL-01 | `M` | CT-07 | igual | 2027-01-26 |\n"); assert.equal(estado().estado, "provada");
});

test("a descoberta tem id, entra no mapa e pesa no farol da virada; a pergunta aberta e a regra a confirmar deixam amarelo", () => {
  const x = pasta(), b = () => batimentoDoProjeto({ projeto: x.p, hoje: "2027-02-01" }), antes = b().total;
  x.g(`${PLAN}/cobertura.md`, `${x.le("cobertura.md")}\n## Descobertas\n\n| Descoberta | O que diz | Onde | Item |\n|---|---|---|---|\n| | o idoso tem mais prazo | \`emp.cob:99\` | ${x.id("F1")} |\n`);
  assert.equal(b().total, antes + 1); assert.ok(conferirPlanejamento(x.p, { sigla: "bib", planejamento: PLAN }, { gravar: true }).numerados.length);
  assert.match(x.le("cobertura.md"), /\| Descoberta \| O que diz \| Onde \| Item \|\n\|---\|---\|---\|---\|\n\| DES-01 \| o idoso tem mais prazo \| `emp\.cob:99` \| bib-ft-001 \|/);
  assert.equal(conferirPlanejamento(x.p, { sigla: "bib", planejamento: PLAN }).numerados.length, 0);
  x.entrega("F1", "2027-01-11", "| EMP-02 | `P:1` | CT-01 | igual | 2027-01-10 |\n"); x.entrega("F2", "2027-01-20", "| MUL-01, multa/R1..2 | `M` | CT-01 | igual | 2027-01-20 |\n"); x.prova("ja-existe", "| EMP-01 | `L` | CT-01 | igual | 2027-01-21 |\n");
  refazerMapa(x.p, PLAN, { hoje: "2027-02-01" });
  assert.deepEqual([b().pronto, b().faltam.map((f) => f.id)], [false, ["DES-01"]]); assert.match(situacaoDaVirada(x.p, PLAN, x.id("F3"), x.backlog(), "2027-02-01").linhas[0], /1 regra sem prova: DES-01/);
  x.g(`legado/_reversa_sdd/emprestimo/requirements.md`, `${EXT["emprestimo/requirements.md"]}| EMP-09 | Talvez renove | \`e:1\` | 🟡 |\n`);
  x.prova(x.id("F1"), "| EMP-02, DES-01 | `P:1` | CT-01 | igual | 2027-01-10 |\n"); refazerMapa(x.p, PLAN, { hoje: "2027-02-01" });
  const r = b(); assert.equal(r.pronto, true); assert.match(textoDoBatimento(r), /! 1 pergunta sem resposta: [^]*! 1 regra a confirmar, sem item: EMP-09[^]*🟡 Virada com dúvidas em aberto/);
  const v = situacaoDaVirada(x.p, PLAN, x.id("F3"), x.backlog(), "2027-02-01");
  assert.deepEqual([v.farol, v.linhas.length, v.botao], ["amarelo", 2, "Aceito virar com essas dúvidas"]);
});

test("o confronto incompleto avisa, a situação vai ao mapa e o já existe diz quem aprovou", () => {
  const x = pasta(), textos = () => sincroniaDoProjeto({ projeto: x.p, hoje: "2027-01-10" }).pontos.map((p) => p.texto).join("\n");
  assert.match(textos(), /3 regras ainda não comparadas com o sistema novo: MUL-01, multa\/R1, multa\/R2/); assert.doesNotMatch(textos(), /sem quem aprovou/);
  assert.match(x.le("cobertura.md"), /\| EMP-01 \|[^|]*\| 2026-12-22 \| ana\.souza \|/);
  const l = (id) => lerMapa(x.le("mapa-migracao.md")).find((y) => y.id === id).situacao; assert.deepEqual([l("EMP-02"), l("MUL-01")], ["tem parte", "sem confronto"]);
  x.g(`${PLAN}/cobertura.md`, x.le("cobertura.md").replace("| 2026-12-22 | ana.souza |\n\n## Não vai", "| | |\n\n## Não vai")); assert.match(textos(), /"já existe" sem quem aprovou: EMP-01/);
});

test("o mapa dos cenários de antes ainda vale, e o atualizar o renomeia para cenarios.md", () => {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-cen-")), d = path.join(p, PLAN); pastas.push(p); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, "mapa-migracao.md"), mapaDaAtualizacao("bib-ft-009")); fs.writeFileSync(path.join(d, "backlog.md"), "| id |\n|---|\n");
  assert.match(situacaoDaVirada(p, PLAN, "bib-ft-009", [], "2027-01-01").linhas[0], /cenarios\.md ainda não tem cenário/);
  acertarArquivos(p);
  assert.deepEqual(["cenarios.md", "mapa-migracao.md"].map((f) => fs.existsSync(path.join(d, f))), [true, false]);
});

test("o desvio da virada guarda quem aceitou, quando, o que sabia e o motivo, um por linha", () => {
  const d = { id: "bib-ft-009", em: "2027-02-01", por: "ana.souza", farol: "vermelho", sabia: "Virada com 1 regra sem garantia; MUL-01 | x", motivo: "" };
  const um = comDesvioDaVirada("# Cobertura\n\n## Itens\n", d), dois = comDesvioDaVirada(`${um}\n## Descobertas\n\ntexto\n`, { ...d, em: "2027-02-02", motivo: "prazo da norma" });
  assert.match(um, /## Desvios da virada\n\n\| Desvio \| Em \| Aceito por \| Farol \| O que sabia \| Motivo \|\n\|---[^\n]*\n\| bib-ft-009 \| 2027-02-01 \| ana\.souza \| vermelho \| Virada com 1 regra sem garantia; MUL-01 \\\| x \| não informado \|\n$/);
  assert.match(dois, /não informado \|\n\| bib-ft-009 \| 2027-02-02 [^\n]*prazo da norma \|\n\n## Descobertas/); assert.equal(dois.match(/## Desvios/g).length, 1);
});

test("os cenários do burn-up: o de parity_tests/ entra com a fatia, o da especificação quando ela fecha; fora da migração decidida, null", () => {
  const cen = (tags, t) => ({ numero: 1, titulo: t, tags, passos: [{ palavra: "Dado", texto: "x" }, { palavra: "Então", texto: "y" }] });
  const feature = (id, cs) => escreverFeature({ id, titulo: id, cenarios: cs.map((c, k) => ({ ...c, numero: k + 1 })) });
  const arqs = {
    [FOTO_]: JSON.stringify({ em: "2027-01-04", regras: { "EMP-01": { t: "x", c: "🟢", d: "migra" } } }),
    "fatias/bib-ft-001-especificar/bib-ft-001-especificar.json": JSON.stringify({ id: "bib-ft-001", tipo_fatia: "especificação" }),
    "fatias/bib-ft-002-emprestar/bib-ft-002-emprestar.json": JSON.stringify({ id: "bib-ft-002", tipo_fatia: "implementação", cenarios: "bib-ft-002-emprestar.feature" }),
    "fatias/bib-ft-002-emprestar/bib-ft-002-emprestar.feature": feature("bib-ft-002", [cen(["@paridade:emp.feature:o_limite"], "o limite"), cen([], "o prazo"), cen(["@meta"], "o teste falha")]),
    "fatias/bib-ft-003-multar/bib-ft-003-multar.json": JSON.stringify({ id: "bib-ft-003", tipo_fatia: "implementação" }),
  };
  const fonte = { ler: (f) => arqs[f] ?? null, listar: (d) => Object.keys(arqs).filter((f) => f.startsWith(`${d}/`)) };
  const backlog = [{ id: "bib-ft-001", tipo: "fatia", status: "concluida", entrou_em: "2027-01-04", concluida_em: "2027-01-20" },
    { id: "bib-ft-002", tipo: "fatia", status: "a-fazer", entrou_em: "2027-01-05", "depende de": "bib-ft-001" }, { id: "bib-ft-003", tipo: "fatia", status: "a-fazer", entrou_em: "2027-01-05" }, { id: "bib-bg-001", tipo: "bug", status: "a-fazer" }];
  const m = cenariosDoBurnup({ fonte, backlog });
  assert.deepEqual([...m], [["bib-ft-001", []], ["bib-ft-002", [{ em: "2027-01-05" }, { em: "2027-01-20" }]], ["bib-ft-003", []]]);
  const aberta = cenariosDoBurnup({ fonte, backlog: backlog.map((l) => (l.id === "bib-ft-001" ? { ...l, status: "em-andamento", concluida_em: "" } : l)) });
  assert.deepEqual(aberta.get("bib-ft-002"), [{ em: "2027-01-05" }, { em: null }]);
  const sem = (f, t) => cenariosDoBurnup({ fonte: { ...fonte, ler: (x) => (x === f ? t : fonte.ler(x)) }, backlog });
  assert.equal(sem(FOTO_, JSON.stringify({ regras: { "EMP-01": { t: "x", c: "🟢", d: "" } } })), null);
  assert.equal(sem("fatias/bib-ft-002-emprestar/bib-ft-002-emprestar.json", JSON.stringify({ id: "bib-ft-002" })), null);
});

test("as regras sem fatia de cada épico: as sem destino do mapa, pelo contexto citado na Fonte do épico; sem o mapa da migração, null", () => {
  const cab = "| Regra | O que diz | No legado | Decisão | Contexto | Item | Cenário | Release | Situação no confronto | No sistema novo | Prova | Estado |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n";
  const lin = (id, ctx, estado) => `| ${id} | x | | | ${ctx} | | | | | | | ${estado} |\n`;
  const arqs = { "mapa-migracao.md": `# Mapa da migração\n\n## Regras\n\n${cab}${lin("EMP-01", "BC-01 Circulação", "sem destino")}${lin("EMP-02", "BC-01 Circulação", "planejada")}${lin("ACE-01", "BC-02 Acervo", "sem destino")}${lin("ACE-02", "BC-02 Acervo", "a confirmar")}${lin("MUL-01", "BC-03 Multa", "sem destino")}`,
    "epicos/bib-ep-001-circulacao/bib-ep-001-circulacao.json": JSON.stringify({ id: "bib-ep-001", pedido: "Circulação · Fonte: BC-01 Circulação" }),
    "epicos/bib-ep-002-acervo/bib-ep-002-acervo.json": JSON.stringify({ id: "bib-ep-002", pedido: "Acervo · Fonte: BC-02 · emprestimo" }) };
  const fonte = { ler: (f) => arqs[f] ?? null, listar: (d) => Object.keys(arqs).filter((f) => f.startsWith(`${d}/`)) };
  assert.deepEqual([...semFatiaDosEpicos({ fonte })], [["bib-ep-001", ["EMP-01"]], ["bib-ep-002", ["ACE-01"]]]);
  assert.equal(semFatiaDosEpicos({ fonte: { ...fonte, ler: () => null } }), null);
});
