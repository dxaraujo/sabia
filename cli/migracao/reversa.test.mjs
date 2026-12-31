// node --test   (nesta pasta) — a extração do Reversa vira projeto sem regra 🟢 esquecida. Os dados são inventados.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { PLANEJAMENTO as PLAN } from "../projeto/equipes.mjs";
import { lerRoadmap } from "../projeto/releases.mjs";
import { errosDe, fichaDaPasta } from "../projeto/ficha.mjs";
import { featureDaFicha } from "../projeto/cenarios.mjs";
import { projetoDoRascunho, textoDoProjeto } from "../acoes/projeto-do-rascunho.mjs";
import { errosDoRascunho, lerRascunho } from "../acoes/projeto-do-rascunho/rascunho.mjs";
import { avisosDaCobertura, coberturaDe, coberturaDoProjeto, compacta, idsDoTexto, lerConfronto, lerExtracao, pastaDaExtracao, repetidas, textoDoInventario } from "./reversa.mjs";
import { documentosDe } from "../painel/item/documentos.mjs";
import { conferirPlanejamento } from "../conferencia/conferencia.mjs";
import { atualizarDaExtracao, batimentoDoProjeto, lerMapa } from "./mapa.mjs";
import { COMANDOS_REQUISITOS, estadoEmTexto, situacao } from "../requisitos/requisitos.mjs";

const pastas = [], agora = new Date("2026-12-22T12:00:00Z"), ana = { usuario: "ana.souza", nome: "Ana", produto: true };
after(() => pastas.forEach((p) => fs.rmSync(p, { recursive: true, force: true })));

// a extração completa no formato do Reversa: o catálogo da raiz (reserva), duas units com as regras de id próprio, perguntas e a
// fase de migração, cuja Origem cita o requirements.md da unit e o id da regra
const EXTRACAO = {
  "business-rules.md": `# Regras

| Sigla | Domínio |
|---|---|
| FR-01 | não é regra: a tabela não tem a coluna |

## 1 · Empréstimo

| ID | Regra | Evidência | Confiança |
|---|---|---|---|
| \`EMP-01\` | O leitor leva até 3 livros | \`emp.cob:10\` | 🟢 |
| \`EMP-02\` ⚠ | O prazo é de 14 dias \\| 7 no lançamento | \`emp.cob:22\` | 🟢 |
| \`EMP-03\` | Quem deve multa não leva livro | \`emp.cob:31\` | 🟢 |
| \`EMP-04\` | O professor teria prazo dobrado | — | 🔴 |
| ~~\`EMP-05\`~~ | ~~regra retirada~~ | — | 🟢 |

## 2 · Multa

| ID | Regra | Evidência | Confiança |
|---|---|---|---|
| \`MUL-01\` | A multa é de R$ 1 por dia | \`mul.cob:5\` | 🟢 |
| \`MUL-02\` | A multa para no valor do livro | \`mul.cob:9\` | 🟡 |
| \`MUL-03\` | O relatório da multa sai em papel | \`mul.cob:40\` | 🟢 |
`,
  "emprestimo/requirements.md": `# Empréstimo

## Regras de Negócio

| ID | Regra | Evidência | Conf. |
|---|---|---|---|
| EMP-01 | O leitor leva até 3 livros | \`emp.cob:10\` | 🟢 |
| EMP-02 | O prazo é de 14 dias | \`emp.cob:22\` | 🟢 |
| EMP-06 | A reserva vence em 2 dias | \`emp.cob:50\` | 🟢 |

### Regras negativas 🟢

| ID | O sistema **não** faz | Evidência |
|---|---|---|
| EMP-NEG-01 | não avisa o leitor do vencimento | ausência |

## Divergências e decisões de paridade

| # | Comportamento observado | Decisão |
|---|---|---|
| D-01 | a mensagem diz 10 dias e o prazo é 14 | reproduzir |
| ~~D-02~~ | retirada | — |

## Requisitos Funcionais

| ID | Requisito | Origem | Prioridade | Critério de Aceite |
|---|---|---|---|---|
| RF-01 | Recusar o empréstimo de quem deve | EMP-03 | Must | leitor com multa → recusa |

\`\`\`gherkin
| ID | Regra | Evidência |
\`\`\`
`,
  "emprestimo/questions.md": `# Perguntas

| # | Pergunta | Por que importa | Origem | Tipo |
|---|---|---|---|---|
| Q-01 | O professor tem prazo dobrado? | muda o prazo | EMP-04 | 🔴 negócio |
| Q-02 | O balcão fecha às 18h? | horário | — | 🟡 código |
| Q-03 | ~~Existe reserva?~~ | respondida | — | 🔴 código |
`,
  "questions.md": "# Perguntas\n\n### R-01 · A multa prescreve?\n\n**Pergunta:** a multa prescreve em quanto tempo?\n\n**Resposta:** <!-- preencha -->\n\n### R-02 · E o feriado?\n\n**Pergunta:** conta?\n\n**Resposta:** não conta\n",
  "multa/requirements.md": `# Multa

## Regras de Negócio

- MUL-01 · A multa é de R$ 1 por dia 🟡
- MUL-04 · O domingo não conta 🟢
`,
  "multa/tasks.md": "- [ ] T-01, limite (MUL-02)\n",
  "migration/target_business_rules.md": `# Alvo

## Regras MIGRAR

| ID alvo | Origem | Regra |
|---|---|---|
| \`BR-MIGRAR-001\` | \`_reversa_sdd/emprestimo/requirements.md\` § Regras de Negócio · \`EMP-01\` | limite |
| \`BR-MIGRAR-002\` | \`_reversa_sdd/emprestimo/requirements.md\` § Regras de Negócio · \`EMP-02\` | prazo |
| \`BR-MIGRAR-003\` | \`_reversa_sdd/emprestimo/requirements.md\` § Regras de Negócio · \`EMP-03\` | quem deve não leva |
| \`BR-MIGRAR-004\` | \`_reversa_sdd/emprestimo/requirements.md\` § Regras de Negócio · \`EMP-04\` | prazo do professor |
| \`BR-MIGRAR-005\` | \`_reversa_sdd/emprestimo/requirements.md\` § Regras de Negócio · \`EMP-06\` | reserva |
| \`BR-MIGRAR-006\` | \`_reversa_sdd/emprestimo/requirements.md\` § Regras de Negócio · \`EMP-NEG-01\` | sem aviso |
| \`BR-MIGRAR-007\` | \`_reversa_sdd/multa/requirements.md\` § Regras de Negócio · \`MUL-01\` | valor da multa |
| \`BR-MIGRAR-008\` | \`_reversa_sdd/multa/requirements.md\` § Regras de Negócio · \`MUL-02\` | teto |
| \`BR-MIGRAR-009\` | \`_reversa_sdd/multa/requirements.md\` § Regras de Negócio · \`MUL-04\` | domingo |

## Regras DESCARTAR

| ID | Origem | Motivo |
|---|---|---|
| \`BR-DESCARTAR-001\` | \`MUL-03\` | sem uso |
`,
  "migration/ambiguity_log.md": "# Dúvidas\n\n### AMB-001\n- **Descrição**: O professor tem prazo dobrado? (EMP-04)\n- **Status**: PENDENTE\n",
  "migration/parity_tests/01-limite.feature": "# language: pt\nFuncionalidade: Limite\n\n  @paridade @BR-MIGRAR-001\n  Cenário: o quarto livro é recusado\n    Dado três livros\n",
};
// sem a migration/, toda regra da extração entra, decidida ou não
const SEM_MIGRACAO = Object.fromEntries(Object.entries(EXTRACAO).filter(([f]) => f !== "migration/target_business_rules.md"));
function extracao(arquivos = EXTRACAO) {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-reversa-")), g = (f, t) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), typeof t === "string" ? t : JSON.stringify(t)); };
  pastas.push(p);
  g("legado/.reversa/state.json", { version: "1.3.2", output_folder: "_reversa_sdd" });
  for (const [f, t] of Object.entries(arquivos)) g(`legado/_reversa_sdd/${f}`, t);
  return { p, g, ler: () => lerExtracao(pastaDaExtracao(p, "legado")) };
}
const cor = (e, c) => e.regras.filter((r) => r.cor === c && !r.riscada).map((r) => r.id).sort();

test("os ids de um texto: intervalo, barra, lista, a unit na frente, e a volta à forma curta", () => {
  assert.deepEqual(idsDoTexto("`BIB-EMP-01..03`, BIB-MUL-07/09 e BIB-NEG-04"), ["BIB-EMP-01", "BIB-EMP-02", "BIB-EMP-03", "BIB-MUL-07", "BIB-MUL-09", "BIB-NEG-04"]);
  assert.deepEqual(idsDoTexto("emprestimo/Q-01..Q-03 · RN-01 a RN-02 · RN-05/BR-06"), ["emprestimo/Q-01", "emprestimo/Q-02", "emprestimo/Q-03", "RN-01", "RN-02", "RN-05", "BR-06"]);
  assert.deepEqual(idsDoTexto("seção 2.1, 14 a 17 anos"), []);
  assert.equal(compacta(["RN-01", "RN-02", "RN-03", "RN-07", "x/R1"]), "RN-01..03, RN-07, x/R1");
});

test("a extração lida: o catálogo e a unit são uma regra só, com a confiança mais baixa; a riscada e a legenda não contam", () => {
  const e = extracao().ler();
  assert.deepEqual(cor(e, "🟢"), ["EMP-01", "EMP-02", "EMP-03", "EMP-06", "EMP-NEG-01", "MUL-04"]);
  assert.deepEqual([cor(e, "🟡"), cor(e, "🔴")], [["MUL-01", "MUL-02"], ["EMP-04"]]);
  assert.match(e.divergencias.confianca.join(), /MUL-01: 🟢 em business-rules.md, 🟡 em multa/);
  assert.equal(e.regras.find((r) => r.id === "EMP-02").texto, "O prazo é de 14 dias | 7 no lançamento");
  assert.deepEqual([e.units.map((u) => u.nome), e.divergencias.units.map((d) => d.id)], [["emprestimo", "multa"], ["emprestimo/D-01"]]);
  // a descartada sai das regras e fica só em descartadas, com o texto e o motivo para o "não vai"
  assert.deepEqual([e.regras.some((r) => r.id === "MUL-03"), e.descartadas.map((d) => [d.id, d.texto, d.motivo, d.unit])], [false, [["MUL-03", "O relatório da multa sai em papel", "sem uso", null]]]);
  assert.equal(e.regras.find((r) => r.id === "MUL-02").unit, "multa");
  assert.deepEqual(e.regras.find((r) => r.id === "EMP-01").paridade, ["migration/parity_tests/01-limite.feature"]);
  const t = textoDoInventario(e);
  assert.match(t, /2 units, 9 regras, 3 lacunas[^]*descarte proposto[^]*MUL-03/);
  assert.match(textoDoInventario(e, { unit: "emprestimo" }), /emprestimo\/RF-01 \[Must\] {2}Recusar[^]*emprestimo\/D-01/);
  // com a migration/, o questions.md da unit não é lido: a pergunta vem do ambiguity_log.md; sem ela, vem
  assert.deepEqual([e.units[0].perguntas, e.perguntas.some((p) => p.id === "AMB-001"), extracao(SEM_MIGRACAO).ler().units[0].perguntas.map((p) => p.id)], [[], true, ["emprestimo/Q-01", "emprestimo/Q-02", "emprestimo/Q-03"]]);
  assert.throws(() => textoDoInventario(e, { unit: "nada" }), /não tem a unit nada: emprestimo, multa/);
});

test("com a migration/, o catálogo da raiz só completa a regra que ela cita; o id é o da unit e o BR-MIGRAR-nnn, apelido", () => {
  const e = extracao().ler(), r = (id) => e.regras.find((x) => x.id === id);
  // EMP-04 e MUL-02 estão só no catálogo e a Origem os cita: entram com o texto, a cor e a evidência dele, e a unit da Origem
  assert.deepEqual(["EMP-04", "MUL-02"].map((id) => [r(id).texto, r(id).cor, r(id).evidencia, r(id).unit]), [["O professor teria prazo dobrado", "🔴", "", "emprestimo"], ["A multa para no valor do livro", "🟡", "mul.cob:9", "multa"]]);
  assert.deepEqual([e.apelidos.get("BR-MIGRAR-003"), e.apelidos.get("BR-MIGRAR-007"), e.regras.some((x) => /^BR-/.test(x.id))], [["EMP-03"], ["MUL-01"], false]);
  // a só do catálogo que a migration/ não cita não entra, nem como sem decisão
  const x = extracao({ ...EXTRACAO, "business-rules.md": EXTRACAO["business-rules.md"].replace("| `MUL-03` |", "| `MUL-09` | A multa vale em dobro no sábado | `mul.cob:60` | 🟢 |\n| `MUL-03` |") }).ler();
  assert.deepEqual([x.regras.some((y) => y.id === "MUL-09"), x.semDecisao.includes("MUL-09"), x.avisos.join().includes("MUL-09")], [false, false, false]);
  // sem a migration/, a do catálogo entra como antes
  assert.equal(extracao(SEM_MIGRACAO).ler().regras.find((y) => y.id === "MUL-02").texto, "A multa para no valor do livro");
});

test("com a migration/, o cenário cobre a regra do título, do comentário logo acima ou da tag; a faixa do cabeçalho não prova nada", () => {
  const mais = {
    "migration/parity_tests/02-prazo.feature": "# spec-id: PT-002 · BR-MIGRAR-001..009\n# language: pt\nFuncionalidade: Prazo\n\n  # cobre EMP-03\n  Cenário: quem deve não leva\n    Dado multa\n\n  Cenário: o prazo é de 14 dias (BR-MIGRAR-002)\n    Dado hoje\n\n  @EMP-06\n  Cenário: a reserva segura\n    Dado reserva\n\n  Cenário: o domingo\n    Dado domingo\n",
  };
  const e = extracao({ ...EXTRACAO, ...mais }).ler(), c = (id) => e.regras.find((r) => r.id === id).cenarios;
  assert.deepEqual(c("EMP-01"), [{ arquivo: "migration/parity_tests/01-limite.feature", titulo: "o quarto livro é recusado", tags: ["@paridade", "@BR-MIGRAR-001"] }]);
  assert.deepEqual(["EMP-03", "EMP-02", "EMP-06"].map((id) => c(id).map((x) => x.titulo)), [["quem deve não leva"], ["o prazo é de 14 dias (BR-MIGRAR-002)"], ["a reserva segura"]]);
  // MUL-04 (BR-MIGRAR-009) só está na faixa do cabeçalho
  assert.deepEqual([c("MUL-04"), e.regras.find((r) => r.id === "MUL-04").paridade], [[], []]);
  assert.deepEqual(e.regras.find((r) => r.id === "EMP-03").paridade, ["migration/parity_tests/02-prazo.feature"]);
  // sem a migration/, o arquivo cobre todo id que cita, como antes
  const s = extracao({ ...SEM_MIGRACAO, ...mais }).ler();
  assert.deepEqual([s.regras.find((r) => r.id === "EMP-03").paridade, s.regras.find((r) => r.id === "EMP-03").cenarios], [["migration/parity_tests/02-prazo.feature"], []]);
});

test("a cobertura: a linha da unit, o requisito e o id do alvo valem pela regra do catálogo; o que ninguém cita falta", () => {
  const e = extracao().ler(), c = coberturaDe(e, { itens: [{ item: "F1", texto: "BR-MIGRAR-001, emprestimo/RF-01" }, { item: "F2", texto: "EMP-06 e REG-2101" }], fora: ["MUL-03"], perguntas: ["AMB-001"] });
  assert.deepEqual(c.lacunas.map((l) => l.id), ["R-01"]);
  assert.deepEqual([c.total, c.cobertas, c.fora, c.faltam.map((r) => r.id).sort()], [6, 3, 0, ["EMP-02", "EMP-NEG-01", "MUL-04"]]);
  // a pergunta com dono responde também pela regra 🔴 que a originou
  assert.deepEqual([c.lacunasTotal, c.desconhecidos], [3, ["REG-2101"]]);
});

test("sem catálogo, cada unit numera as suas: o mesmo id em duas units são duas regras", () => {
  const unit = (a) => `# U\n\n## Regras de Negócio\n\n| ID | Regra | Evidência | Conf. |\n|---|---|---|---|\n| RN-01 | ${a} | x | 🟢 |\n`;
  const e = extracao({ "a/requirements.md": unit("uma"), "b/requirements.md": unit("outra") }).ler();
  assert.deepEqual(cor(e, "🟢"), ["a/RN-01", "b/RN-01"]);
  assert.deepEqual(coberturaDe(e, { itens: [{ item: "F1", texto: "a/RN-01" }] }).faltam.map((r) => r.id), ["b/RN-01"]);
  // sem perguntas nas units, vale a tabela da raiz, com o id que ela tiver
  const q = extracao({ "a/requirements.md": unit("uma"), "questions.md": "| Task | Pergunta |\n|---|---|\n| T6 | qual prazo? |\n| ~~T7~~ | fechada |\n" }).ler();
  assert.deepEqual([q.perguntas.map((p) => [p.id, p.respondida]), coberturaDe(q, { perguntas: ["questions/T6"] }).lacunas], [[["questions/T6", false], ["questions/T7", true]], []]);
});

test("a pasta: a do state.json, a da linha do sabia.md, e o erro que diz quais há", () => {
  const x = extracao(), sdd = path.join(x.p, "legado/_reversa_sdd");
  assert.equal(pastaDaExtracao(path.join(x.p, "legado")), sdd);
  assert.throws(() => pastaDaExtracao(x.p), /há extração em legado: diga qual/);
  assert.throws(() => pastaDaExtracao(x.p, "."), /mais de uma extração: diga qual \(legado\)/);
  assert.throws(() => pastaDaExtracao(x.p, "nada"), /não existe/);
  x.g(".sabia/sabia.md", "| Documentação do legado | `legado/_reversa_sdd/` (Reversa) |\n");
  assert.equal(pastaDaExtracao(x.p), path.join(sdd));
  assert.throws(() => lerExtracao(x.p), /não é uma extração/);
});

const RASCUNHO = `# Rascunho do projeto

**Extração:** legado
**Quando discordam:** vale o legado
**Virada:** F4

## Releases

| Release | Dentro de | Objetivos |
|---|---|---|
| R1 | | emprestar pelo sistema novo |
| R2 | | desligar o antigo |

## Itens

| Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte | Tipo de fatia | Verificação |
|---|---|---|---|---|---|---|---|---|---|
| E1 | épico | Empréstimo | | | R1 | | emprestimo | | |
| F5 | fatia | Escrever os cenários do empréstimo | P | E1 | | | os cenários que faltam | especificação | |
| F1 | fatia | Emprestar até o limite | P | E1 | | F5 | EMP-01..03, EMP-NEG-01 | implementação | |
| F2 | fatia | Reservar o livro | P | E1 | | F1, F5 | EMP-06 | implementação | padrão |
| E2 | épico | Multa | | | R1 | | multa | | |
| F6 | fatia | Escrever os cenários da multa | P | E2 | | | os cenários que faltam | especificação | |
| F3 | fatia | Cobrar a multa | M | E2 | | F1, F6 | MUL-01..02, MUL-04 | implementação | |
| E3 | épico | Virada | | | R2 | | troca | | |
| T1 | fatia | Comparar o legado com o novo | P | E3 | | | troca | paridade | reforçada |
| T2 | fatia | Rodar os dois em paralelo | P | E3 | | | troca | fundação | reforçada |
| T3 | fatia | Rotear para o novo | P | E3 | | | troca | fundação | reforçada |
| T4 | fatia | O plano de volta | P | E3 | | | troca | fundação | reforçada |
| T5 | fatia | Homologar com os usuários | P | E3 | | | troca | paridade | reforçada |
| F4 | fatia | Desligar o sistema antigo | P | E3 | | E1, E2 | plano de virada | fundação | reforçada |

## Perguntas

| Pergunta | Dono | Segura | Fonte |
|---|---|---|---|
| O professor tem prazo dobrado? | bia.lima | F1, F2 | AMB-001 |
| A multa prescreve? | bia.lima | F3 | R-01 |

## Não vai

| Não vai | Motivo |
|---|---|
| MUL-03 | o relatório em papel acabou |
`;
function projeto(rascunho = RASCUNHO, arquivos = EXTRACAO) {
  const x = extracao(arquivos);
  x.g(`${PLAN}/acordos.json`, { modo: "kanban", escopo: "fechado", meta: "trocar o sistema da biblioteca", vazao_inicial: 1 });
  x.g(`${PLAN}/equipe.json`, { membros: [{ nome: "Ana", usuario: "ana.souza", produto: true, desenvolvedor: false, especificador: false, ativo: true }] });
  x.g(".sabia/config/agentes.json", { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }] });
  x.g(".sabia/local/projeto.md", rascunho);
  return { ...x, le: (f) => fs.readFileSync(path.join(x.p, PLAN, f), "utf8"), roda: (o = {}) => projetoDoRascunho({ projeto: x.p, agora, arquivo: ".sabia/local/projeto.md", inicio: "2027-01-04", usuario: ana, ...o }) };
}

test("a extração vira projeto: as perguntas nas fichas, a paridade e a cobertura gravada, e a extração intocada", () => {
  const x = projeto(), foto = () => fs.readdirSync(path.join(x.p, "legado"), { recursive: true }).join(), antes = foto(), r = x.roda({ gravar: true });
  assert.deepEqual([r.erros, r.gravou, r.avisos], [[], true, []]);
  assert.match(textoDoProjeto(r), /cobertura do legado: 6 de 6 regras 🟢 em itens · 3 de 3 lacunas 🔴 com dono/);
  const ficha = (s) => JSON.parse(x.le(fichaDaPasta(`fatias/${fs.readdirSync(path.join(x.p, PLAN, "fatias")).find((f) => f.includes(s))}`)));
  const { $schema, id, pai, ...emp } = ficha("emprestar");
  assert.deepEqual(emp.em_aberto, [{ pergunta: "PER-01", para_quem: "bia.lima", bloqueia: "esta fatia" }]);
  assert.deepEqual(Object.keys(emp), ["titulo", "tipo", "tipo_fatia", "verificacao", "pedido", "regras", "cenarios", "artefatos_afetados", "em_aberto"]);
  // toda fatia que toca o requisito criado na montagem o altera; nenhuma o inclui (R5); a fatia sem regra não tem requisito
  assert.deepEqual([emp.artefatos_afetados, ficha("reservar").artefatos_afetados, ficha("cobrar").artefatos_afetados, ficha("desligar").artefatos_afetados],
    [[{ requisito: "REG-emprestimo-01", acao: "altera" }, { requisito: "RF-emprestimo-01", acao: "altera" }], [{ requisito: "REG-emprestimo-02", acao: "altera" }], [{ requisito: "REG-multa-01", acao: "altera" }], undefined]);
  assert.match(emp.pedido, /\n\nFonte: EMP-01\.\.03, EMP-NEG-01$/);
  // com a migration/: o tipo e a verificação (a da conta, sem a coluna) e as regras com a fonte; MUL-03 não tem unit, não vai ao Não implementar
  assert.deepEqual([emp.tipo_fatia, emp.verificacao, emp.regras.map((x) => x.fonte)], ["implementação", "padrão", ["emprestimo/requirements.md § EMP-01", "emprestimo/requirements.md § EMP-02", "emprestimo/requirements.md § EMP-03", "emprestimo/requirements.md § EMP-NEG-01"]]);
  assert.deepEqual([emp.nao_implementar, ficha("cobrar").nao_implementar, ficha("desligar").verificacao], [undefined, undefined, "reforçada"]);
  // o cenário de parity_tests/ da EMP-01 vai inteiro ao .feature da F1, com o CT e a tag de origem; a F3, sem cenário, não tem .feature
  const pastaF1 = fs.readdirSync(path.join(x.p, PLAN, "fatias")).find((f) => f.includes("emprestar")), f1 = featureDaFicha(path.join(x.p, PLAN), `fatias/${pastaF1}/${pastaF1}.json`, emp);
  assert.deepEqual([emp.cenarios, f1.feature.cenarios.map((c) => [c.titulo, c.tags, c.passos.length])], [`${pastaF1}.feature`, [["o quarto livro é recusado", ["@CT-001", "@paridade", "@BR-MIGRAR-001", "@EMP-01", "@paridade:01-limite.feature:o_quarto_livro_é_recusado"], 1]]]);
  assert.equal(ficha("cobrar").cenarios, undefined);
  // a foto guarda os cenários de cada fatia, dos .feature gravados (a F3 não tem)
  assert.deepEqual(JSON.parse(x.le("extracao.json")).cenarios, { [id]: ["CT-001"] });
  fs.rmSync(path.join(x.p, PLAN, "extracao.json"));
  assert.equal(atualizarDaExtracao({ projeto: x.p, hoje: "2026-12-23", gravar: true }).primeira, true);
  assert.deepEqual(JSON.parse(x.le("extracao.json")).cenarios, { [id]: ["CT-001"] });
  assert.match(x.le("cobertura.md"), /\| O professor tem prazo dobrado\? \|[^\n]*\| PER-01 \|\n/);
  assert.match(documentosDe(x.p, { id, tipo: "fatia" }, PLAN)[0].em_aberto[0].pergunta, /^PER-01 · O professor tem prazo dobrado\?$/);
  assert.equal(ficha("desligar").em_aberto, undefined);
  // o épico nasce com o pitch e o PRD e aprovado pelo "ok" de quem gravou; a ficha vale no schema e a conferência não reclama
  const pastaE1 = fs.readdirSync(path.join(x.p, PLAN, "epicos")).find((f) => f.endsWith("emprestimo")), e1 = JSON.parse(x.le(fichaDaPasta(`epicos/${pastaE1}`)));
  assert.deepEqual([e1.investimento, e1.prd, errosDe("epico", e1)], [{ decisao: "investir", por: "ana.souza", em: "2026-12-22" }, { aprovado_por: "ana.souza", aprovado_em: "2026-12-22" }, []]);
  assert.match(x.le(`epicos/${pastaE1}/pitch.md`), /^# pab-ep-01 · Empréstimo\n\n## Esboço da solução\n- O leitor leva até 3 livros \(EMP-01\)\n/);
  assert.equal(x.le(`epicos/${pastaE1}/prd.md`), "# pab-ep-01 · Empréstimo\n");
  // o épico sem units (a troca) esboça pelas fatias dele
  const pastaE3 = fs.readdirSync(path.join(x.p, PLAN, "epicos")).find((f) => f.endsWith("virada"));
  assert.match(x.le(`epicos/${pastaE3}/pitch.md`), /## Esboço da solução\n- Comparar o legado com o novo\n[^]*- Desligar o sistema antigo\n$/);
  const conf = conferirPlanejamento(x.p, { sigla: "pab", planejamento: PLAN });
  assert.deepEqual([...conf.pendencias, ...conf.avisos].filter((a) => /pitch|prd|epicos\//i.test(JSON.stringify(a))), []);
  assert.equal(foto(), antes);
  // o mapa da migração: o Contexto no lugar do Grupo e categoria, o Cenário (o CT que veio de parity_tests/) e a Release do item;
  // o batimento agrupa por contexto
  assert.match(x.le("mapa-migracao.md"), /\| Regra \| O que diz \| No legado \| Decisão \| Contexto \| Item \| Cenário \| Release \| Situação no confronto \|/);
  const mapa = lerMapa(x.le("mapa-migracao.md")), linha = (id) => mapa.find((l) => l.id === id);
  assert.deepEqual([linha("EMP-01").casa, linha("EMP-01").cenarios, linha("EMP-01").release, linha("EMP-02").cenarios, linha("MUL-03").estado], ["Empréstimo", ["CT-001"], "R1", [], "não vai"]);
  assert.deepEqual(batimentoDoProjeto({ projeto: x.p, hoje: "2027-02-01" }).casas.map((c) => [c.casa, c.total]), [["Empréstimo", 5], ["Multa", 3]]);
  // depois: cancelar um item faz a regra dele voltar a faltar
  const c = coberturaDoProjeto({ projeto: x.p });
  assert.deepEqual([c.erros, c.cobertas, c.lacunas], [[], 6, []]);
  // com a migration/, a cobertura gravada não tem a tabela Itens nem o Molde: as regras das fichas dizem o que cada item cobre, e a
  // cobertura é a mesma com a tabela do projeto antigo (a Fonte do pedido de cada ficha)
  const semTabela = x.le("cobertura.md");
  assert.doesNotMatch(semTabela, /## Itens|\*\*Molde:\*\*/);
  const pastas = fs.readdirSync(path.join(x.p, PLAN, "fatias")).filter((f) => !f.includes(".")), fontes = pastas.map((f) => JSON.parse(x.le(fichaDaPasta(`fatias/${f}`)))).filter((d) => /\nFonte: /.test(d.pedido ?? ""));
  x.g(`${PLAN}/cobertura.md`, semTabela.replace("## Perguntas", `## Itens\n\n| Item | Fonte |\n|---|---|\n${fontes.map((d) => `| ${d.id} | ${/\nFonte: (.*)$/.exec(d.pedido)[1]} |\n`).join("")}\n## Perguntas`));
  const comTabela = coberturaDoProjeto({ projeto: x.p }), cheios = (m) => Object.fromEntries(Object.entries(m).filter(([, ids]) => ids.length));
  assert.deepEqual([cheios(comTabela.porItem), comTabela.erros, comTabela.avisos, comTabela.texto], [cheios(c.porItem), c.erros, c.avisos, c.texto]);
  x.g(`${PLAN}/cobertura.md`, semTabela);
  x.g(`${PLAN}/backlog.md`, x.le("backlog.md").replace(/(Reservar o livro \| fatia \|) aceita/, "$1 cancelada"));
  const d = coberturaDoProjeto({ projeto: x.p });
  assert.match(d.erros.join(), /1 regra 🟢 fora[^]*emprestimo: EMP-06/);
  assert.match(d.avisos.join(), /foi cancelado/);
});

test("na migração, os requisitos nascem no oficial a aprovar e, no OpenSpec, também na spec base, cada um com cenário", (t) => {
  const x = projeto(), eq = { sigla: "pab", nome: "PAB", planejamento: PLAN, branch_base: "main" };
  const kiro = x.roda({ gravar: true }), daRaiz = (r) => r.arquivos.filter((f) => !f.startsWith(`${PLAN}/`) || f.startsWith(`${PLAN}/requisitos/`));
  // no Kiro, só o oficial; os arquivos entram na lista do que se grava (o commit da montagem)
  assert.deepEqual(daRaiz(kiro), ["REG-emprestimo-01-emprestar-ate-o-limite", "REG-emprestimo-02-reservar-o-livro", "REG-multa-01-cobrar-a-multa", "RF-emprestimo-01-recusar-o-emprestimo-de-quem"]
    .map((n) => `${PLAN}/requisitos/${n.split("-")[1]}/${n}.md`));
  const s = situacao(x.p, { hoje: "2026-12-22" });
  assert.deepEqual([s.linhas.map((l) => [l.id, estadoEmTexto(l)]), s.fatias_sem.length], [[["REG-emprestimo-01", "falta aprovar"], ["REG-emprestimo-02", "falta aprovar"], ["RF-emprestimo-01", "falta aprovar"], ["REG-multa-01", "falta aprovar"]], 8]);
  // as fatias sem requisito são as sem regra (a de especificação, a de troca)
  assert.ok(s.fatias_sem.every((f) => !/emprestar|reservar|cobrar/i.test(f.titulo)));
  assert.match(fs.readFileSync(path.join(x.p, daRaiz(kiro)[0]), "utf8"), /^---\ntype: Regra\ntitle: Emprestar até o limite\nfuncionalidade: emprestimo\nversao: 1\.0\nsituacao: em-analise\nstatus: draft\nsources: \[\{id: emprestimo\/requirements\.md § EMP-01\}, /);
  // no OpenSpec, a spec base da funcionalidade: o cenário de parity_tests/ da regra, ou, sem nenhum, o marcador
  const o = projeto();
  o.g(".sabia/config/agentes.json", { formato_spec: "openspec", equipes: [eq] });
  const r = o.roda({ gravar: true }), base = fs.readFileSync(path.join(o.p, "openspec/specs/emprestimo/spec.md"), "utf8");
  assert.deepEqual(daRaiz(r).filter((f) => f.startsWith("openspec/")), ["openspec/specs/emprestimo/spec.md", "openspec/specs/multa/spec.md"]);
  assert.match(base, /^# emprestimo Specification\n\n## Purpose\n[^\n]+\n\n## Requirements\n\n### Requirement: REG-emprestimo-01 Emprestar até o limite\nO sistema cumpre \(MUST\)[^]*#### Scenario: CT-001 o quarto livro é recusado\n- \*\*GIVEN\*\* três livros\n\n### Requirement: REG-emprestimo-02/);
  assert.match(base, /### Requirement: RF-emprestimo-01 Recusar o empréstimo de quem deve\n[^]*#### Scenario: Recusar o empréstimo de quem deve\n- \*\*WHEN\*\* Recusar o empréstimo de quem deve\n- \*\*THEN\*\* conforme o requisito\n$/);
  const openspec = spawnSync("openspec", ["--version"], { encoding: "utf8" });
  if (openspec.status !== 0) return t.skip("sem o openspec no PATH");
  // o cenário de parity_tests/ traz só o GIVEN: um THEN, para o --strict
  const comThen = (f) => fs.writeFileSync(path.join(o.p, f), fs.readFileSync(path.join(o.p, f), "utf8").replace(/^(\s*)- \*\*GIVEN\*\* três livros$/gm, "$1- **GIVEN** três livros\n$1- **THEN** o quarto é recusado"));
  comThen("openspec/specs/emprestimo/spec.md");
  const abrir = (...a) => spawnSync("openspec", [...a, "--no-interactive"], { cwd: o.p, encoding: "utf8" });
  for (const spec of ["emprestimo", "multa"]) { const v = abrir("validate", spec, "--type", "spec", "--strict"); assert.equal(v.status, 0, v.stdout + v.stderr); }
  // a fatia do empréstimo altera a REG e o RF: cada um leva só os seus cenários, pelo id da unit na tag (E3-G): o CT da EMP-01 vai à
  // REG, que tem a EMP-01 nas fontes; o RF, sem nenhum, fica só com o marcador que está na base
  const muda = fs.readdirSync(path.join(o.p, PLAN, "fatias")).find((f) => f.includes("emprestar")), ch = `openspec/changes/${muda}`;
  o.g(`${ch}/proposal.md`, "## Why\nMigrar o empréstimo do sistema antigo.\n\n## What Changes\n- O limite de livros.\n");
  COMANDOS_REQUISITOS.delta([muda.slice(0, 10)], { projeto: o.p });
  const d = fs.readFileSync(path.join(o.p, ch, "specs/emprestimo/spec.md"), "utf8");
  const [reg, rf] = d.split(/^(?=### Requirement: RF-emprestimo-01)/m);
  assert.match(reg, /^## MODIFIED Requirements\n\n### Requirement: REG-emprestimo-01 [^]*#### Scenario: CT-001 o quarto livro é recusado\n- \*\*GIVEN\*\* três livros\n\n$/);
  assert.deepEqual(rf.match(/^#### Scenario: .*$/gm), ["#### Scenario: Recusar o empréstimo de quem deve"]);
  comThen(`${ch}/specs/emprestimo/spec.md`);
  const v = abrir("validate", muda, "--type", "change", "--strict");
  assert.equal(v.status, 0, v.stdout + v.stderr);
  const a = spawnSync("openspec", ["archive", muda, "-y"], { cwd: o.p, encoding: "utf8" });
  assert.match(a.stdout, /~ 2 modified/, a.stdout + a.stderr);
});

test("a regra 🟢 esquecida, a lacuna sem dono e a pergunta mal ligada barram o projeto", () => {
  const erros = (de, para) => { assert.ok(RASCUNHO.includes(de)); return projeto(RASCUNHO.replaceAll(de, para)).roda({ gravar: true }); };
  const a = erros("EMP-01..03", "EMP-01..02");
  assert.deepEqual([a.gravou, a.erros.length], [false, 1]);
  assert.match(textoDoProjeto(a), /1 regra 🟢 fora dos itens, do "já existe" e do "não vai":\n {4}emprestimo: EMP-03/);
  assert.match(erros("| AMB-001 |", "| |").erros.join(), /2 lacunas 🔴 sem pergunta com dono/);
  assert.match(erros("bia.lima", "").erros.join(), /falta o dono/);
  assert.match(erros("F1, F2 | AMB-001", "E1 | AMB-001").erros.join(), /segura o épico E1/);
  assert.match(erros("| o relatório em papel acabou |", "| |").erros.join(), /falta o motivo/);
  assert.match(erros("**Quando discordam:** vale o legado\n", "").erros.join(), /Quando discordam/);
  assert.match(erros("**Virada:** F4", "**Virada:** F9").erros.join(), /a virada F9 não está no rascunho/);
  assert.match(erros("**Virada:** F4\n", "").avisos.join(), /Virada/);
  // na migração, a pergunta do processo sem extração segura a release; fora dela, não
  const rel = erros("| A multa prescreve? | bia.lima | F3 | R-01 |", "| A multa prescreve? | bia.lima | F3 | R-01 |\n| A reserva de sala: nova extração ou fora? | bia.lima | R2 | reserva de sala |");
  assert.deepEqual([rel.erros, erros("| F3 | R-01 |", "| R9 | R-01 |").erros.join()], [[], 'a pergunta "A multa prescreve?": segura R9, que não está no rascunho']);
  const r = lerRascunho(RASCUNHO.replace("| F3 | R-01 |", "| R2 | R-01 |"));
  assert.deepEqual(errosDoRascunho(r, [], []), ['a pergunta "A multa prescreve?": segura R2, que não está no rascunho']);
  // o épico não cobre: quem entrega é a fatia
  assert.match(erros("| EMP-06 |", "| |").erros.join(), /EMP-06/);
  // na migração, toda fatia diz o Tipo de fatia, e a Verificação, quando diz, com os valores da ficha; fora dela, não se confere
  assert.deepEqual(lerRascunho(RASCUNHO).itens.map((i) => [i.ref, i.tipo_fatia, i.verificacao]).slice(2, 4), [["F1", "implementação", null], ["F2", "implementação", "padrão"]]);
  assert.deepEqual(erros("| EMP-06 | implementação | padrão |", "| EMP-06 | | dupla |").erros, ["F2: falta o Tipo de fatia; é fundação, especificação, implementação ou paridade", "F2: Verificação dupla; é padrão ou reforçada"]);
  assert.deepEqual(erros("| MUL-01..02, MUL-04 | implementação |", "| MUL-01..02, MUL-04 | teste |").erros, ["F3: Tipo de fatia teste; é fundação, especificação, implementação ou paridade"]);
  assert.deepEqual(errosDoRascunho(lerRascunho(RASCUNHO.replace("| EMP-06 | implementação | padrão |", "| EMP-06 | | dupla |")), [], []), []);
});

test("com a migration/, cada release é um marco: a prova pelos cenários, os pré-requisitos e o portão; a última, a troca", () => {
  const cut = "# C\n\n## Pré-requisitos\n- [ ] a paridade em 99% por 30 dias\n- [ ] <pré-requisito 2>\n\n## Critérios de go / no-go\n- **Go**:\n  - nenhuma divergência\n- **No-go**:\n  - divergência na multa\n";
  const risco = "# R\n\n### RISK-001\n- **Descrição**: a carga atrasa\n- **Severidade combinada**: alta\n- **Status**: mitigando\n\n### RISK-002\n- **Descrição**: o prazo do lote\n- **Status**: aceito\n";
  const x = projeto(RASCUNHO, { ...EXTRACAO, "migration/cutover_plan.md": cut, "migration/risk_register.md": risco }); x.roda({ gravar: true });
  const [r1, r2] = lerRoadmap(x.le("roadmap.md")).releases;
  assert.deepEqual([r1.prova, r1.prerequisitos, r1.portao], ["1 cenário de parity_tests/", null, "os cenários da R1 passando"]);
  assert.match(r1.fonte, /^Prova e Portão: parity_tests\//);
  assert.deepEqual([r2.prova, r2.prerequisitos, r2.portao], ["0 cenários de parity_tests/; a suíte inteira passando, o lote de paridade, a homologação com usuários e a troca", "a paridade em 99% por 30 dias",
    "Go: nenhuma divergência; No-go: divergência na multa; os riscos abertos e em mitigação: RISK-001 [alta] a carga atrasa (mitigando)"]);
  assert.match(r2.fonte, /cutover_plan\.md › Critérios de go \/ no-go e risk_register\.md$/);
  const est = "# S\n\n### Estratégia A: Strangler Fig\n- **Trade-offs**:\n  - Contras: convivência longa\n\n## Decisão humana\n- **Estratégia escolhida**: A\n";
  const y = projeto(RASCUNHO, { ...EXTRACAO, "migration/migration_strategy.md": est }); y.roda({ gravar: true });
  const [s1, s2] = lerRoadmap(y.le("roadmap.md")).releases;
  assert.match(s2.fonte, /risk_register\.md · Releases da troca: migration_strategy\.md › Strangler Fig$/); assert.doesNotMatch(s1.fonte, /migration_strategy/);
});

test("com a migration/, sem molde: o épico diz o contexto na Fonte, e a fatia que cita regra fica sob o épico do contexto da unit dela", () => {
  const erros = (rasc, extra = {}) => { const x = projeto(rasc); for (const [f, t] of Object.entries(extra)) x.g(`legado/_reversa_sdd/${f}`, t); return x.roda().erros; };
  // sem contextos no target_architecture.md, o contexto é a unit; o molde não é lido, nem o que está em .sabia/local/
  const x = projeto(); x.g(".sabia/local/molde-migracao.md", "# Molde\n\n## Grupos\n\n| Grupo | Depende de | Leva |\n|---|---|---|\n| Outro | | tudo |\n");
  assert.deepEqual(x.roda().erros, []);
  assert.deepEqual(erros(RASCUNHO.replace("| R1 | | emprestimo |", "| R1 | | balcão |")), ["E1: a Fonte do épico diz o contexto (emprestimo) ou fundação, paridade ou troca"]);
  assert.deepEqual(erros(RASCUNHO.replace("| E1 | | F5 | EMP-01..03, EMP-NEG-01 |", "| E2 | | F6 | EMP-01..03, EMP-NEG-01 |")), ["F1 cita EMP-01, da unit emprestimo, do emprestimo, mas está sob E2 (multa)", "F1 cita EMP-02, da unit emprestimo, do emprestimo, mas está sob E2 (multa)", "F1 cita EMP-03, da unit emprestimo, do emprestimo, mas está sob E2 (multa)", "F1 cita EMP-NEG-01, da unit emprestimo, do emprestimo, mas está sob E2 (multa)"]);
  // a fatia sem regra vai ao épico de fundação, paridade ou troca; a de especificação fica no do contexto
  const semRegra = RASCUNHO.replace("| Reservar o livro | P | E1 | | F1, F5 | EMP-06 | implementação |", "| Reservar o livro | P | E1 | | F1, F5 | a tela | implementação |").replace("| MUL-03 |", "| MUL-03, EMP-06 |");
  assert.deepEqual(erros(semRegra), ["F2 não cita regra: fica sob o épico de fundação, paridade ou troca, não sob E1 (emprestimo)"]);
  assert.deepEqual(erros(semRegra.replace("| a tela | implementação |", "| a tela | especificação |")), ["E1 tem 2 fatias de especificação (F5, F2): é uma por épico"]);
  // com os contextos, a Fonte diz o BC-nn
  const arq = { "migration/target_architecture.md": "# A\n\n## Bounded contexts\n\n### BC-01: Circulação\n- o empréstimo\n\n### BC-02: Cobrança\n- a multa\n" };
  const comBC = RASCUNHO.replace("| R1 | | emprestimo |", "| R1 | | BC-01 Circulação |").replace("| R1 | | multa |", "| R1 | | BC-02 Cobrança |");
  assert.deepEqual(erros(comBC, arq), []);
  assert.deepEqual(erros(comBC.replace("| E2 | | F1, F6 | MUL-01..02, MUL-04 |", "| E1 | | F1, F6 | MUL-01..02, MUL-04 |"), arq).slice(0, 1), ["F3 cita MUL-01, da unit multa, do BC-02 Cobrança, mas está sob E1 (BC-01 Circulação)"]);
});

test("com a migration/, o pitch do épico diz o problema pelo texto do contexto e o fora do escopo; o PRD, a paridade aceita", () => {
  const arq = { "migration/target_architecture.md": "# A\n\n## Bounded contexts\n\n### BC-01: Circulação\n- o empréstimo de livros no balcão\n\n### BC-02: Cobrança\n- a multa\n",
    "migration/migration_brief.md": "# B\n\n## Escopo declarado\n- **Incluído**: empréstimo e multa\n- **Excluído**: aquisição\n",
    "migration/parity_specs.md": "# P\n\n## Critérios de \"paridade aceita\"\n- **Métrica primária**: divergência < 0,01%\n- **Janela de observação**: 30 dias\n- **Critério de bloqueio**: <quando>\n" };
  const comBC = RASCUNHO.replace("| R1 | | emprestimo |", "| R1 | | BC-01 Circulação |").replace("| R1 | | multa |", "| R1 | | BC-02 Cobrança |");
  const x = projeto(comBC, { ...EXTRACAO, ...arq }), ver = textoDoProjeto(x.roda()), r = x.roda({ gravar: true }), pasta = (s) => `epicos/${fs.readdirSync(path.join(x.p, PLAN, "epicos")).find((f) => f.endsWith(s))}`;
  assert.deepEqual(r.erros, []);
  // antes de gravar, a lista do que o "ok" aprova
  assert.match(ver, /\n\no "ok" aprova o pitch e o PRD destes 3 épicos \(vale como investir\):\n {3}E1 Empréstimo · o empréstimo de livros no balcão\n {3}E2 Multa · a multa\n {3}E3 Virada · Comparar o legado com o novo; Rodar os dois em paralelo; [^\n]*…$/);
  assert.match(x.le(`${pasta("emprestimo")}/pitch.md`), /^# pab-ep-01 · Empréstimo\n\n## Problema\no empréstimo de livros no balcão\n\n## Esboço da solução\n[^]*\n\n## Fora do escopo\n- aquisição\n$/);
  // o campo do modelo sem preencher (o Critério de bloqueio) não vira objetivo
  assert.equal(x.le(`${pasta("multa")}/prd.md`), "# pab-ep-02 · Multa\n\n## Problema\na multa\n\n## Objetivos e métricas\n- paridade aceita · divergência < 0,01%, na janela de 30 dias\n\n## Fora do escopo\n- aquisição\n");
});

test("com a migration/, a pergunta que cita a regra de uma fatia segura essa fatia", () => {
  const erros = (rasc) => projeto(rasc).roda().erros;
  assert.deepEqual(erros(RASCUNHO.replace("| bia.lima | F3 | R-01 |", "| bia.lima | F1 | R-01, EMP-06 |")), ['a pergunta "A multa prescreve?" cita EMP-06, que está em F2: ela segura F2']);
  assert.deepEqual(erros(RASCUNHO.replace("| bia.lima | F3 | R-01 |", "| bia.lima | F3, F2 | R-01, EMP-06 |")), []);
});

test("com a migration/, o título da fatia feito do prefixo das regras e o épico numerado barram a montagem; sem ela, não", () => {
  const rasc = RASCUNHO.replace("| Emprestar até o limite |", "| Regras EMP |").replace("| Cobrar a multa |", "| MUL-01..02 |").replace("| E2 | épico | Multa |", "| E2 | épico | Empréstimo 2 |").replace("| E1 | épico | Empréstimo |", "| E1 | épico | 1. Empréstimo |");
  assert.deepEqual(projeto(rasc).roda().erros, [
    'E1: o título do épico "1. Empréstimo" tem número de sequência; diga só o contexto',
    'F1: o título "Regras EMP" é o prefixo das regras; diga o comportamento (ex.: "Empréstimo bloqueado para quem tem multa em aberto")',
    'E2: o título do épico "Empréstimo 2" tem número de sequência; diga só o contexto',
    'F3: o título "MUL-01..02" é o prefixo das regras; diga o comportamento (ex.: "Empréstimo bloqueado para quem tem multa em aberto")']);
  const x = extracao(SEM_MIGRACAO);
  x.g(`${PLAN}/acordos.json`, { modo: "kanban", escopo: "fechado", meta: "trocar", vazao_inicial: 1 });
  x.g(`${PLAN}/equipe.json`, { membros: [{ nome: "Ana", usuario: "ana.souza", produto: true, desenvolvedor: false, especificador: false, ativo: true }] });
  x.g(".sabia/config/agentes.json", { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }] });
  x.g(".sabia/local/projeto.md", rasc);
  assert.ok(!/título/.test(projetoDoRascunho({ projeto: x.p, agora, arquivo: ".sabia/local/projeto.md", inicio: "2027-01-04", usuario: ana }).erros.join()));
  // no projeto já gravado, a conferência só avisa
  const y = projeto(); y.roda({ gravar: true });
  y.g(`${PLAN}/backlog.md`, y.le("backlog.md").replace("| Emprestar até o limite |", "| Regras EMP |"));
  const c = conferirPlanejamento(y.p, { sigla: "pab", planejamento: PLAN });
  assert.deepEqual(c.avisos.filter((a) => a.campo === "título").map((a) => a.motivo), ["o título é o prefixo das regras; diga o comportamento"]);
});

test("com a migration/, o tamanho declarado diferente do dos cenários e a G ou de paridade com verificação padrão são avisos", () => {
  const avisos = (rasc) => projeto(rasc).roda().avisos;
  // F1 leva EMP-01, com o cenário do 01-limite.feature: 1 cenário é P; o declarado vale
  const r = projeto(RASCUNHO.replace("| Emprestar até o limite | P |", "| Emprestar até o limite | M |")).roda();
  assert.deepEqual([r.erros, r.avisos], [[], ["F1 tem 1 cenário: P, não M (vale o declarado)"]]);
  // a fatia sem cenário segue o declarado, sem aviso de tamanho; G com verificação padrão, sim
  assert.deepEqual(avisos(RASCUNHO.replace("| Reservar o livro | P |", "| Reservar o livro | G |")), ["F2 é G e está com verificação padrão: a reforçada pede dupla revisão e homologação"]);
  assert.deepEqual(avisos(RASCUNHO.replace("| Reservar o livro | P |", "| Reservar o livro | G |").replace("| EMP-06 | implementação | padrão |", "| EMP-06 | implementação | |")), []);
  assert.deepEqual(avisos(RASCUNHO.replace("| Cobrar a multa | M |", "| Cobrar a multa | G |").replace("| MUL-01..02, MUL-04 | implementação | |", "| MUL-01..02, MUL-04 | implementação | padrão |")), ["F3 é G e está com verificação padrão: a reforçada pede dupla revisão e homologação"]);
  assert.deepEqual(avisos(RASCUNHO.replace("| plano de virada | fundação | reforçada |", "| plano de virada | paridade | padrão |")), ["F4 é de paridade e está com verificação padrão: a reforçada pede dupla revisão e homologação"]);
});

test("com a migration/, a marca de integração externa ou sincronização com o legado pede G e a verificação reforçada", () => {
  const integra = (rasc) => rasc.replace("| Fonte | Tipo de fatia | Verificação |\n|---|---|---|---|---|---|---|---|---|---|", "| Fonte | Tipo de fatia | Verificação | Integração |\n|---|---|---|---|---|---|---|---|---|---|---|").replace("| EMP-06 | implementação | padrão |", "| EMP-06 | implementação | padrão | sim |");
  assert.deepEqual(lerRascunho(integra(RASCUNHO)).itens.filter((i) => i.integracao).map((i) => i.ref), ["F2"]);
  assert.deepEqual(projeto(integra(RASCUNHO)).roda().avisos, ["F2 é de integração externa ou sincronização com o legado: G, não P (vale o declarado)", "F2 é de integração externa ou sincronização com o legado e está com verificação padrão: a reforçada pede dupla revisão e homologação"]);
  assert.deepEqual(projeto(integra(RASCUNHO).replace("| Reservar o livro | P |", "| Reservar o livro | G |").replace("| implementação | padrão | sim |", "| implementação | reforçada | sim |")).roda().avisos, []);
});

test("com a migration/, a regra sem cenário vai à fatia de implementação, que espera a de especificação do épico, uma por épico", () => {
  const erros = (rasc) => projeto(rasc).roda().erros;
  // EMP-01 tem cenário no 01-limite.feature; EMP-02..03 e EMP-NEG-01, não: F1 tem de esperar F5
  assert.deepEqual(erros(RASCUNHO.replace("| E1 | | F5 | EMP-01..03", "| E1 | | | EMP-01..03")), ["F1 leva EMP-02..03, EMP-NEG-01, sem cenário: dependa da fatia de especificação de E1 (uma por épico), que os escreve"]);
  // a de especificação de outro épico não serve
  assert.deepEqual(erros(RASCUNHO.replace("| E2 | | F1, F6 | MUL-01..02", "| E2 | | F1, F5 | MUL-01..02")), ["F3 leva MUL-01..02, MUL-04, sem cenário: dependa da fatia de especificação de E2 (uma por épico), que os escreve"]);
  // a regra sem cenário só numa fatia de paridade
  assert.deepEqual(erros(RASCUNHO.replace("| MUL-01..02, MUL-04 | implementação |", "| MUL-01..02, MUL-04 | paridade |")), ["MUL-01 não tem cenário: vai a uma fatia de implementação da unit multa, não só a F3", "MUL-02 não tem cenário: vai a uma fatia de implementação da unit multa, não só a F3", "MUL-04 não tem cenário: vai a uma fatia de implementação da unit multa, não só a F3"]);
  // só com a regra que tem cenário, a fatia não precisa esperar
  assert.deepEqual(erros(RASCUNHO.replace("| E1 | | F5 | EMP-01..03, EMP-NEG-01 |", "| E1 | | | EMP-01 |").replace("| MUL-03 |", "| MUL-03, EMP-02..03, EMP-NEG-01 |")), []);
});

test("com a migration/, o processo do escopo sem extração pede pergunta ou Não vai, e a troca sem as seis do plano é aviso", () => {
  const roda = (rasc) => { const x = projeto(rasc); x.g("legado/_reversa_sdd/migration/migration_brief.md", "# B\n\n## Escopo declarado\n- **Incluído**: empréstimo, multa e reserva de sala\n"); return x.roda(); };
  assert.deepEqual(roda(RASCUNHO).erros, ['o processo "reserva de sala" está no escopo e não tem extração: pergunte a quem tem produto (nova extração ou fora desta migração?), com o processo na Fonte, ou ponha-o no Não vai']);
  assert.deepEqual(roda(RASCUNHO.replace("| A multa prescreve? | bia.lima | F3 | R-01 |", "| A multa prescreve? | bia.lima | F3 | R-01 |\n| Nova extração ou fora? | bia.lima | R2 | reserva de sala |")).erros, []);
  assert.deepEqual(roda(RASCUNHO.replace("| MUL-03 | o relatório em papel acabou |", "| MUL-03 | o relatório em papel acabou |\n| reserva de sala | fica no sistema da reitoria |")).erros, []);
  // gravada, a pergunta que segura a release vence na véspera da primeira fatia dela no cronograma
  const x = projeto(RASCUNHO.replace("| A multa prescreve? | bia.lima | F3 | R-01 |", "| A multa prescreve? | bia.lima | F3 | R-01 |\n| Nova extração ou fora? | bia.lima | R2 | reserva de sala |"));
  x.g("legado/_reversa_sdd/migration/migration_brief.md", "# B\n\n## Escopo declarado\n- **Incluído**: empréstimo, multa e reserva de sala\n");
  const g = x.roda({ gravar: true }), inicio = ["T1", "T2", "T3", "T4", "T5", "F4"].map((ref) => g.cronograma.plano.onde.get(g.ids[ref])?.inicio).filter(Boolean).sort()[0];
  const ate = /\| Nova extração ou fora\? \| bia\.lima \| ([^|]*) \| R2 \|/.exec(x.le("cobertura.md"))?.[1].trim();
  assert.ok(inicio && ate, x.le("cobertura.md"));
  assert.equal(new Date(`${ate}T12:00:00Z`).getTime(), new Date(`${inicio}T12:00:00Z`).getTime() - 864e5);
  // a troca: o plano pode juntar duas, então só avisa; a Virada do rascunho é a decisão de seguir
  const avisos = (rasc) => projeto(rasc).roda().avisos;
  assert.deepEqual(avisos(RASCUNHO.replace("| Rotear para o novo |", "| Ligar o novo |").replace("| Homologar com os usuários |", "| Os usuários testam |")), ["o épico de troca E3 não tem 2 fatias do plano: O roteamento para o novo; A homologação com usuários (npx sabia reversa migracao, Fatias da troca)"]);
  assert.deepEqual(avisos(RASCUNHO.replace("**Virada:** F4", "**Virada:** F1")), ["o épico de troca E3 não tem 1 fatia do plano: A decisão de seguir ou não (a Virada) (npx sabia reversa migracao, Fatias da troca)"]);
});

test("com a migration/, a descartada marcada como código morto no Não vai vai a uma fatia de paridade do épico de paridade", () => {
  const erros = (rasc) => projeto(rasc).roda().erros, morto = RASCUNHO.replace("| Não vai | Motivo |\n|---|---|\n| MUL-03 | o relatório em papel acabou |", "| Não vai | Motivo | Código morto |\n|---|---|---|\n| MUL-03 | o relatório em papel acabou | sim |");
  const paridade = "| E4 | épico | Paridade | | | R2 | | paridade | | |\n| F7 | fatia | O relatório em papel não volta | P | E4 | | | MUL-03 | paridade | reforçada |\n";
  const comParidade = (p) => morto.replace("| fundação | reforçada |\n", `| fundação | reforçada |\n${p}`);
  // sem a marca, a descartada só vai ao Não implementar
  assert.deepEqual(erros(RASCUNHO), []);
  assert.deepEqual(erros(morto), ["MUL-03 é código morto: cite-a numa fatia de paridade do épico de paridade, com o cenário negativo que falha se ela voltar"]);
  assert.deepEqual(erros(comParidade(paridade)), []);
  // gravada: a de código morto vai ao Não implementar da fatia de paridade, e não ao da implementação da unit
  const x = projeto(comParidade(paridade)), ficha = (s) => JSON.parse(x.le(fichaDaPasta(`fatias/${fs.readdirSync(path.join(x.p, PLAN, "fatias")).find((f) => f.includes(s))}`)));
  assert.equal(x.roda({ gravar: true }).gravou, true);
  assert.deepEqual([ficha("cobrar").nao_implementar, ficha("papel").nao_implementar, ficha("papel").tipo_fatia], [undefined, ["MUL-03"], "paridade"]);
  // sem a marca, a descartada da unit multa vai ao Não implementar da implementação da multa
  const daMulta = { ...EXTRACAO, "migration/target_business_rules.md": EXTRACAO["migration/target_business_rules.md"].replace("| `MUL-03` |", "| `_reversa_sdd/multa/requirements.md` § Regras de Negócio · `MUL-03` |") };
  const y = projeto(RASCUNHO, daMulta), deY = (s) => JSON.parse(y.le(fichaDaPasta(`fatias/${fs.readdirSync(path.join(y.p, PLAN, "fatias")).find((f) => f.includes(s))}`)));
  assert.equal(y.roda({ gravar: true }).gravou, true);
  assert.deepEqual([deY("cobrar").nao_implementar, deY("emprestar").nao_implementar], [["MUL-03"], undefined]);
  // a Origem no design.md da unit também dá a unit (o design.md não é lido)
  const doDesign = { ...EXTRACAO, "migration/target_business_rules.md": EXTRACAO["migration/target_business_rules.md"].replace("| `MUL-03` |", "| `_reversa_sdd/multa/design.md` § Decisões · `MUL-03` |") };
  assert.equal(extracao(doDesign).ler().descartadas.find((d) => d.id === "MUL-03").unit, "multa");
  const z = projeto(RASCUNHO, doDesign);
  assert.equal(z.roda({ gravar: true }).gravou, true);
  assert.deepEqual(JSON.parse(z.le(fichaDaPasta(`fatias/${fs.readdirSync(path.join(z.p, PLAN, "fatias")).find((f) => f.includes("cobrar"))}`))).nao_implementar, ["MUL-03"]);
  // o cobertura.md guarda a coluna Código morto, quando alguma é
  assert.match(x.le("cobertura.md"), /\| Não vai \| Motivo \| Código morto \| Em \| Aprovado por \|\n\|---\|---\|---\|---\|---\|\n\| MUL-03 \| o relatório em papel acabou \| sim \|/);
  assert.match(y.le("cobertura.md"), /\| Não vai \| Motivo \| Em \| Aprovado por \|\n/);
  // a fatia de paridade de outro épico não serve
  assert.deepEqual(erros(comParidade(paridade.split("\n")[1].replace("| E4 |", "| E3 |") + "\n")), ["MUL-03 é código morto: cite-a numa fatia de paridade do épico de paridade, com o cenário negativo que falha se ela voltar"]);
});

test("com a migration/, o contexto grande é aviso no lugar da casa do molde: divida pelas units", () => {
  const ids = Array.from({ length: 41 }, (_, k) => `ACV-${String(k + 1).padStart(2, "0")}`);
  const unit = `# Acervo\n\n## Regras de Negócio\n\n| ID | Regra | Evidência | Conf. |\n|---|---|---|---|\n${ids.map((id) => `| ${id} | regra ${id} | \`acv.cob:1\` | 🟢 |`).join("\n")}\n`;
  const alvo = EXTRACAO["migration/target_business_rules.md"].replace("\n\n## Regras DESCARTAR", `\n${ids.map((id, k) => `| \`BR-MIGRAR-${100 + k}\` | \`_reversa_sdd/acervo/requirements.md\` § Regras de Negócio · \`${id}\` | ${id} |`).join("\n")}\n\n## Regras DESCARTAR`);
  const x = extracao({ ...EXTRACAO, "acervo/requirements.md": unit, "migration/target_business_rules.md": alvo });
  x.g(`${PLAN}/acordos.json`, { modo: "kanban", escopo: "fechado", meta: "trocar o sistema da biblioteca", vazao_inicial: 1 });
  x.g(`${PLAN}/equipe.json`, { membros: [{ nome: "Ana", usuario: "ana.souza", produto: true, desenvolvedor: false, especificador: false, ativo: true }] });
  x.g(".sabia/config/agentes.json", { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }] });
  x.g(".sabia/local/projeto.md", RASCUNHO.replace("| E3 | épico |", `| E4 | épico | Acervo | | | R1 | | acervo | | |\n| F7 | fatia | Escrever os cenários do acervo | P | E4 | | | os cenários | especificação | |\n| F8 | fatia | Catalogar | G | E4 | | F7 | ACV-01..41 | implementação | |\n| E3 | épico |`));
  const r = projetoDoRascunho({ projeto: x.p, agora, arquivo: ".sabia/local/projeto.md", inicio: "2027-01-04", usuario: ana });
  assert.deepEqual(r.erros, []);
  assert.ok(r.avisos.includes("o contexto Acervo tem 41 regras: divida pelas units (acervo)"), r.avisos.join("\n"));
});

const CONFRONTO = `# Confronto

| Marca | Significado |
|---|---|
| \`OK\` | **IMPLEMENTADA** — existe e cobre a regra |
| \`MEIO\` | **PARCIALMENTE** feita |
| \`NADA\` | não localizada |
| \`FORA\` | sem correspondente |

| Regra | Alvo | No sistema novo | Diferença | Estado |
|---|---|---|---|---|
| \`EMP-01\` | -001 | \`LimiteService:10\` | era \`NADA\` | \`OK\` |
| \`EMP-02\` | | \`PrazoService\` | só 14 dias | \`MEIO\` |
| \`EMP-03\` | | — | | \`NADA\` |
| \`MUL-03\` | | — | | \`FORA\` |

| Regra | Estado |
|---|---|
| \`EMP-02\` | faz diferente |
`;

test("o confronto: a coluna Estado, a menos pronta quando há duas, e o cruzamento por seções", () => {
  const x = extracao({ ...SEM_MIGRACAO, "confronto-novo.md": CONFRONTO }), e = x.ler(), s = (id) => e.regras.find((r) => r.id === id).destino?.situacao;
  assert.deepEqual(["EMP-01", "EMP-02", "EMP-03", "MUL-03", "MUL-01"].map(s), ["existe", "diverge", "falta", "sem-par", undefined]);
  assert.match(textoDoInventario(e), /No destino \(confronto-novo\.md\): 1 sem par · 1 já existe · 1 faz diferente · 1 não achada · 3 sem confronto/);
  assert.match(textoDoInventario(extracao().ler()), /sem o confronto com o destino/);
  x.g("cruza.md", "# C\n\n## 4. O que concorda\n\n| Regra | No alvo |\n|---|---|\n| EMP-01 | Limite |\n\n## 7. O que o alvo não tem\n\n| Regra | Falta |\n|---|---|\n| EMP-02..03 | tudo |\n");
  assert.deepEqual([...lerConfronto(path.join(x.p, "cruza.md")).regras].map(([id, r]) => [id, r.situacao]), [["EMP-01", "parcial"], ["EMP-02", "falta"], ["EMP-03", "falta"]]);
  const pasta = pastaDaExtracao(x.p, "legado");
  assert.throws(() => lerExtracao(pasta, { confronto: path.join(x.p, "nada.md") }), /não existe/);
  assert.throws(() => lerExtracao(pasta, { confronto: path.join(pasta, "multa/tasks.md") }), /não tem a tabela do confronto/);
  // a que se dissolveu não é trabalho; a implementada continua sendo "já existe"
  x.g("gap.md", "| Marca | Significado |\n|---|---|\n| PRONTA | implementada |\n| NADA | não localizada |\n| CADUCA | deixou de existir por mudança de escopo |\n\n| Regra | Estado | Situação do gap |\n|---|---|---|\n| EMP-01 | PRONTA | CADUCA |\n| EMP-02 | NADA | CADUCA |\n| EMP-03 | NADA | ABERTO |\n| MUL-01 | XYZ | |\n");
  assert.deepEqual([...lerConfronto(path.join(x.p, "gap.md")).regras.values()].map((r) => r.situacao), ["existe", "sem-par", "falta"]);
  // a marca sem legenda não é adivinhada
  assert.match(lerExtracao(pasta, { confronto: path.join(x.p, "gap.md") }).avisos.join("\n"), /marcas do confronto sem legenda.*XYZ/);
  // o item que refaz o que está pronto e o "já existe" que o confronto não confirma e a regra fora do confronto só avisam
  const c = coberturaDe(e, { itens: [{ item: "F1", texto: "EMP-01" }], existe: ["EMP-02"] });
  assert.deepEqual([c.cobertas, c.existem, avisosDaCobertura(c).length], [1, 1, 4]);
});

test("a regra em lista: a confiança no fim do item de várias linhas, a acrescentada noutra seção e o catálogo fora da raiz", () => {
  const e = extracao({ ...SEM_MIGRACAO, "reserva/requirements.md": "# Reserva\n\n## Regras de Negócio\n\n- **RES-01** O livro reservado espera\n  dois dias no balcão. 🟢 código · 🟡 valor\n- **RES-02** Uma reserva por pessoa.\n\n## Complementos da revisão\n\n- **RES-03** A reserva vencida\n  passa ao próximo da fila. 🟡\n- **Q-09** Pergunta solta 🔴\n\n## Lacunas\n\n- **RES-04** Não se sabe 🔴\n", "antiga/business-rules.md": "# Regras\n\n| ID | Regra | Conf. |\n|---|---|---|\n| ANT-01 | x | 🟢 |\n" }).ler();
  assert.deepEqual(e.regras.filter((r) => r.unit === "reserva").map((r) => [r.id, r.cor]), [["RES-01", "🟢"], ["RES-02", null], ["RES-03", "🟡"]]);
  assert.match(e.regras.find((r) => r.id === "RES-01").texto, /dois dias no balcão/);
  assert.match(e.avisos.join("\n"), /RES-02/);
  assert.match(e.naoLido.join("\n"), /outro catálogo, fora da raiz, antiga\/business-rules\.md: 1 regra, 1 só nele e 13 só na extração lida/);
});

test("a regra e a decisão em título: os campos do modelo do Reversa, o motivo do descarte e a pergunta que ficou para alguém", () => {
  const e = extracao({ ...EXTRACAO, "reserva/requirements.md": "# Reserva\n\n### RES-01 · Fila\n\n- **Descrição**: a fila é por ordem de pedido\n- **Confiança**: 🟢\n- **Evidência**: `res.cob:7`\n\n### RES-02 · Comentário sobre outra 🔴\n\ntexto solto\n",
    "migration/target_business_rules.md": "# Alvo\n\n## Regras MIGRAR\n\n### BR-MIGRAR-001\n- **Origem**: `EMP-01..02`\n- **Descrição**: limite e prazo\n\n### BR-MIGRAR-002\n- **Origem**: `_reversa_sdd/reserva/requirements.md` § Fila\n- **Descrição**: a fila de espera segue a ordem do pedido\n\n## Regras DESCARTAR (resumo)\n\n| ID | Origem | Motivo curto |\n|---|---|---|\n| BR-DESCARTAR-001 | MUL-03 | sem uso |\n| ~~BR-DESCARTAR-002~~ | MUL-01 | revogado |\n\n## Regras DECISÃO HUMANA\n\n### BR-HUMANA-001\n- **Origem**: EMP-04\n- **Descrição**: o prazo do professor\n- **Recomendação do Curator**: perguntar\n- **Status**: PENDENTE\n\n### BR-HUMANA-002 ✅ RESOLVIDA\n- **Origem**: EMP-03\n- **Descrição**: multa\n- **Status**: RESOLVIDA (vale a regra, Bia, 01/12)\n",
    "migration/discard_log.md": "# Descartes\n\n### BR-DESCARTAR-001\n- **Justificativa**: ninguém lê o relatório\n- **Risco de descartar**: baixo\n",
    "migration/ambiguity_log.md": "# Dúvidas\n\n### AMB-001\n- **Descrição**: a do professor (BR-HUMANA-001)\n- **Status**: PENDENTE\n\n### AMB-002\n- **Descrição**: o feriado conta?\n- **Status**: PENDENTE\n\n### AMB-003\n- **Descrição**: outra\n- **Status**: RESOLVIDO COM DECISÃO HUMANA\n" }).ler();
  const r = (id) => e.regras.find((x) => x.id === id), d = (id) => r(id)?.decisao?.tipo;
  assert.deepEqual([r("RES-01").texto, r("RES-01").cor, r("RES-01").evidencia, r("RES-02")], ["a fila é por ordem de pedido", "🟢", "res.cob:7", undefined]);
  assert.deepEqual(["EMP-01", "EMP-02", "RES-01", "EMP-03", "EMP-04"].map(d), ["migra", "migra", "migra", "humana", "humana"]);
  // a descartada sai das regras e fica só em descartadas, com o texto e o motivo do discard_log.md
  assert.deepEqual([r("MUL-03"), e.descartadas.map((x) => [x.id, x.texto, x.motivo, x.risco, x.decisao])], [undefined, [["MUL-03", "O relatório da multa sai em papel", "ninguém lê o relatório", "baixo", "BR-DESCARTAR-001"]]]);
  // a com decisão humana pendente fica
  assert.equal(r("EMP-04").decisao.aberta, true);
  // a sem decisão sai, e o aviso diz quais são; a só do catálogo que a migration/ não cita (MUL-02) nem entra
  assert.deepEqual([r("MUL-01"), r("MUL-02"), e.semDecisao], [undefined, undefined, ["MUL-01", "EMP-06", "EMP-NEG-01", "MUL-04"]]);
  assert.match(e.avisos.join("\n"), /não decidiu 4 regras \(foram escritas depois\?\): MUL-01, EMP-06, EMP-NEG-01, MUL-04/);
  assert.match(r("EMP-03").decisao.resposta, /vale a regra, Bia/);
  assert.deepEqual(e.perguntas.filter((p) => p.migracao).map((p) => p.id), ["BR-HUMANA-001", "AMB-002"]);
  assert.match(e.avisos.join("\n"), /pelo texto.*BR-MIGRAR-002/);
  assert.match(textoDoInventario(e), /Decidido na migração do Reversa: 3 migrar · 1 descartar · 1 com decisão pendente · 1 decididas por alguém · 4 sem decisão/);
  // a pergunta sobre a regra responde pela decisão que ficou aberta
  assert.deepEqual(coberturaDe(e, { perguntas: ["EMP-04"] }).lacunas.filter((l) => l.id.startsWith("BR-")), []);
});

test("o que não foi lido é dito: a tabela de regras noutro arquivo, a unit sem regra e o id sem texto", () => {
  const e = extracao({ ...EXTRACAO, "extra.md": "# Extra\n\n| ID | Regra | Conf. |\n|---|---|---|\n| BIB-EXT-01 | y | 🟢 |\n", "vazia/requirements.md": "# Vazia\n\n## Requisitos Funcionais\n\n| ID | Requisito | Origem |\n|---|---|---|\n| RF-01 | algo | EMP-77 |\n", "comparacao-geral.md": "# C\n\n| ID | Hoje | Novo |\n|---|---|---|\n| CMP-01 | a | b |\n" }).ler(), t = e.naoLido.join("\n");
  assert.match(t, /extra\.md tem 1 regra que não está no catálogo nem numa unit: BIB-EXT-01/);
  assert.match(t, /1 unit tem requisitos e nenhuma regra lida: vazia/);
  assert.match(t, /1 id de regra citado sem o texto da regra: EMP-77/);
  assert.match(t, /comparacao-geral\.md compara 1 linha sem a coluna Estado/);
  assert.match(textoDoInventario(e), /Não lido\n\? /);
  assert.doesNotMatch(textoDoInventario(extracao().ler()), /Não lido/);
});

test("o confronto por tema vale para as regras que cita, e a foto velha devolve a regra a conferir", () => {
  const x = extracao(), git = (...a) => spawnSync("git", ["-C", path.join(x.p, "novo"), "-c", "user.name=t", "-c", "user.email=t@t", ...a], { encoding: "utf8" });
  x.g("novo/src/LimiteService.java", "a"); x.g("novo/src/PrazoService.java", "a");
  git("init", "-q"); git("add", "."); git("commit", "-qm", "um");
  const commit = git("rev-parse", "--short", "HEAD").stdout.trim();
  x.g("novo/src/PrazoService.java", "b"); git("commit", "-qam", "dois");
  x.g("temas.md", `# C\n\n**Sistema novo:** novo · commit ${commit}\n\n| Tema | Regras | Estado | Onde |\n|---|---|---|---|\n| Limite | EMP-01 e EMP-03 | já existe | \`LimiteService:10\` |\n| CMP-02 | EMP-02 | já existe | \`src/PrazoService.java:4\` |\n| CMP-03 | | não achada | |\n`);
  const e = lerExtracao(pastaDaExtracao(x.p, "legado"), { confronto: path.join(x.p, "temas.md"), raiz: x.p }), s = (id) => e.regras.find((r) => r.id === id).destino?.situacao;
  assert.deepEqual(["EMP-01", "EMP-03", "EMP-02"].map(s), ["existe", "existe", "indefinida"]);
  assert.match(e.avisos.join("\n"), /mudou depois do confronto .*EMP-02[^]*por tema sem as regras de cada um: CMP-03/);
});

test("o id curto vale pela regra, e a da unit que repete outra é apontada", () => {
  const e = extracao({ ...SEM_MIGRACAO, "multa/requirements.md": "# Multa\n\n## Regras de Negócio\n\n| Regra | Evidência |\n|---|---|\n| MUL-01 | x |\n| o relatório da multa sai impresso em papel | y |\n" }).ler();
  assert.deepEqual(e.regras.filter((r) => r.id.startsWith("multa/")).map((r) => r.id), ["multa/R2"]);
  assert.deepEqual(repetidas(e.regras), [{ id: "multa/R2", de: "MUL-03" }]);
  assert.match(textoDoInventario(e), /1 regra sem id parece repetir outra .*multa\/R2 = MUL-03/);
  assert.deepEqual(coberturaDe(e, { itens: [{ item: "F1", texto: "EMP-01, MUL-03" }] }).porItem.get("F1"), ["EMP-01", "MUL-03"]);
});

test("o que já existe: não vira item, e a situação de cada regra fica só no confronto", () => {
  const rasc = RASCUNHO.replace("**Extração:** legado", "**Extração:** legado\n**Confronto:** confronto.md").replace("EMP-01..03, EMP-NEG-01", "EMP-02..03, EMP-NEG-01").replace("## Não vai", "## Já existe\n\n| Já existe | Onde |\n|---|---|\n| EMP-01 | `LimiteService` |\n\n## Não vai");
  const x = projeto(rasc); x.g("confronto.md", CONFRONTO);
  const r = x.roda({ gravar: true });
  assert.deepEqual(r.erros, []);
  assert.match(textoDoProjeto(r), /5 de 6 regras 🟢 em itens · 1 já existe no destino · 3 de 3/);
  const ficha = (s) => JSON.parse(x.le(fichaDaPasta(`fatias/${fs.readdirSync(path.join(x.p, PLAN, "fatias")).find((f) => f.includes(s))}`)));
  assert.doesNotMatch(JSON.stringify(ficha("emprestar")), /faz diferente|não achada|sem confronto|LimiteService/);
  for (const f of ["backlog.md", "roadmap.md", "cronograma.md"]) assert.doesNotMatch(x.le(f), /faz diferente|não achada|sistema novo já|já existe/);
  assert.deepEqual(coberturaDoProjeto({ projeto: x.p }).erros, []);
  // com a migration/, quem grava não vira o aprovador do "já existe": a linha fica sem ele e sem o dia, e o projeto e a conferência avisam
  assert.match(r.avisos.join("\n"), /"já existe" sem quem aprovou: EMP-01 \(o requisito nasce a aprovar/);
  assert.match(x.le("cobertura.md"), /\| EMP-01 \| LimiteService \| {2}\| {2}\|\n/);
  assert.match(coberturaDoProjeto({ projeto: x.p }).avisos.join("\n"), /"já existe" sem quem aprovou: EMP-01/);
  const z = projeto(rasc.replace("| Já existe | Onde |\n|---|---|\n| EMP-01 | `LimiteService` |", "| Já existe | Onde | Em | Aprovado por |\n|---|---|---|---|\n| EMP-01 | `LimiteService` | 2026-12-01 | bia.lima |")); z.g("confronto.md", CONFRONTO);
  const rz = z.roda({ gravar: true });
  assert.doesNotMatch(rz.avisos.join("\n"), /sem quem aprovou/);
  assert.match(z.le("cobertura.md"), /\| EMP-01 \| LimiteService \| 2026-12-01 \| bia\.lima \|\n/);
  const y = projeto(rasc.replace("| `LimiteService` |", "| |")); y.g("confronto.md", CONFRONTO);
  assert.match(y.roda().erros.join(), /já existe EMP-01: falta onde/);
});

test("com a migration/, o que só está nos Riscos e Lacunas da unit vira pergunta; o que o risk_register.md ou o ambiguity_log.md têm, não", () => {
  const riscos = "\n## Riscos e Lacunas\n\n- 🔴 O professor tem prazo dobrado? (EMP-04)\n- 🟡 o horário do balcão fecha às 18h\n- 🔴 O sábado conta no prazo?\n- ~~🔴 retirada~~\n- 🟡 RISK-007 · a base de leitores pode ter CPF repetido\n- 🔴 LAC-09 · quem paga a multa do livro perdido?\n";
  const mais = { "emprestimo/requirements.md": EXTRACAO["emprestimo/requirements.md"] + riscos,
    "migration/risk_register.md": "# Risk Register\n\n## Riscos\n\n### RISK-007\n- **Descrição**: CPF repetido\n\n### RISK-008\n- **Descrição**: O horário do balcão fecha às 18h.\n" };
  const e = extracao({ ...EXTRACAO, ...mais }).ler(), u = e.units.find((x) => x.nome === "emprestimo");
  // o EMP-04 está no ambiguity_log (AMB-001), o RISK-007 no risk_register pelo id, o horário pelo texto; a riscada não conta
  assert.deepEqual(u.perguntas.map((p) => [p.id, p.texto, p.cor]), [["emprestimo/LAC-03", "O sábado conta no prazo?", "🔴"], ["emprestimo/LAC-09", "quem paga a multa do livro perdido?", "🔴"]]);
  assert.deepEqual(e.perguntas.filter((p) => p.unit === "emprestimo").map((p) => p.id), ["emprestimo/LAC-03", "emprestimo/LAC-09"]);
  // a pergunta é lacuna e precisa de dono
  assert.deepEqual(coberturaDe(e, { perguntas: ["AMB-001", "emprestimo/LAC-03"] }).lacunas.map((l) => l.id), ["emprestimo/LAC-09", "R-01"]);
  // sem a migration/, a seção não é lida
  assert.deepEqual(extracao({ ...SEM_MIGRACAO, ...mais }).ler().units[0].perguntas.map((p) => p.id), ["emprestimo/Q-01", "emprestimo/Q-02", "emprestimo/Q-03"]);
});

test("com a migration/, os Requisitos Não Funcionais da unit são candidatos a RNF, só lidos", () => {
  const rnf = "\n## Requisitos Não Funcionais\n\n| Tipo | Requisito inferido | Evidência no código | Confiança |\n|---|---|---|---|\n| Performance | o relatório sai em até 5 s | `rel.cob:12` | 🟡 |\n| ~~Segurança~~ | ~~retirado~~ | — | 🟢 |\n\n| ID | Requisito | Evidência | Confiança |\n|---|---|---|---|\n| RNF-07 | a senha expira em 90 dias | `seg.cob:3` | 🟢 |\n";
  const mais = { "emprestimo/requirements.md": EXTRACAO["emprestimo/requirements.md"] + rnf };
  const u = extracao({ ...EXTRACAO, ...mais }).ler().units.find((x) => x.nome === "emprestimo");
  assert.deepEqual(u.rnf.map((r) => [r.id, r.texto, r.tipo, r.evidencia, r.cor]), [["emprestimo/RNF-01", "o relatório sai em até 5 s", "Performance", "rel.cob:12", "🟡"], ["emprestimo/RNF-07", "a senha expira em 90 dias", "", "seg.cob:3", "🟢"]]);
  // não viram requisito nem regra; sem a migration/, nada muda
  assert.deepEqual([u.requisitos.map((r) => r.id), extracao({ ...SEM_MIGRACAO, ...mais }).ler().units[0].rnf], [["emprestimo/RF-01"], undefined]);
});

test("com a migration/, os candidatos a RNF vão à tabela do cobertura.md; o descartado sem motivo é aviso", () => {
  const rnf = "\n## Requisitos Não Funcionais\n\n| Tipo | Requisito inferido | Evidência no código | Confiança |\n|---|---|---|---|\n| Performance | o relatório sai em até 5 s | `rel.cob:12` | 🟡 |\n| Segurança | a senha expira em 90 dias | `seg.cob:3` | 🟢 |\n";
  const x = projeto(RASCUNHO, { ...EXTRACAO, "emprestimo/requirements.md": EXTRACAO["emprestimo/requirements.md"] + rnf });
  assert.equal(x.roda({ gravar: true }).gravou, true);
  assert.match(x.le("cobertura.md"), /\n## Candidato a RNF\n\n\| Candidato a RNF \| Unit \| Tipo \| Evidência \| Decisão \| Motivo \| Por \| Em \|\n\|---\|---\|---\|---\|---\|---\|---\|---\|\n\| o relatório sai em até 5 s \| emprestimo \| Performance \| rel\.cob:12 \| {2}\| {2}\| {2}\| {2}\|\n\| a senha expira/);
  assert.deepEqual(coberturaDoProjeto({ projeto: x.p }).partes.rnf.map((r) => [r.texto, r.unit, r.decisao]), [["o relatório sai em até 5 s", "emprestimo", ""], ["a senha expira em 90 dias", "emprestimo", ""]]);
  // quem tem produto decide: o aceito vira `requisitos novo RNF`; o descartado fica, com o motivo
  const f = path.join(x.p, PLAN, "cobertura.md"), texto = fs.readFileSync(f, "utf8");
  fs.writeFileSync(f, texto.replace("| rel.cob:12 |  |  |  |  |", "| rel.cob:12 | aceito |  | ana.souza | 2027-01-05 |").replace("| seg.cob:3 |  |  |  |  |", "| seg.cob:3 | descartado |  | ana.souza | 2027-01-05 |"));
  const c = coberturaDoProjeto({ projeto: x.p });
  assert.deepEqual([c.partes.rnf.map((r) => r.decisao), c.avisos.filter((a) => /RNF/.test(a))], [["aceito", "descartado"], ["candidato a RNF descartado sem o motivo: a senha expira em 90 dias"]]);
  // sem candidato, a tabela não vai
  const y = projeto(); y.roda({ gravar: true });
  assert.doesNotMatch(y.le("cobertura.md"), /Candidato a RNF/);
});

test("com a migration/, o RF só sai da seção Requisitos Funcionais, fora o Só no cálculo antigo", () => {
  const tab = (id) => `\n| ID | Requisito | Origem |\n|---|---|---|\n| ${id} | algo do legado | EMP-03 |\n`;
  const mais = { "emprestimo/requirements.md": EXTRACAO["emprestimo/requirements.md"] + "\n### Só no cálculo antigo\n" + tab("RF-02") + "\n## Visão Geral\n" + tab("RF-03") };
  const u = extracao({ ...EXTRACAO, ...mais }).ler().units.find((x) => x.nome === "emprestimo");
  assert.deepEqual(u.requisitos.map((r) => r.id), ["emprestimo/RF-01"]);
  // sem a migration/, nada muda: o RF entra de qualquer seção
  assert.deepEqual(extracao({ ...SEM_MIGRACAO, ...mais }).ler().units[0].requisitos.map((r) => r.id), ["emprestimo/RF-01", "emprestimo/RF-02", "emprestimo/RF-03"]);
});

test("com a migration/, a Prioridade (MoSCoW) da unit é lida como está", () => {
  const m = "\n## Prioridade (MoSCoW)\n\n| Requisito | MoSCoW | Justificativa |\n|---|---|---|\n| Recusar quem deve (RF-01) | Must | caminho crítico |\n| Aviso por e-mail | Could | raro |\n";
  const mais = { "emprestimo/requirements.md": EXTRACAO["emprestimo/requirements.md"] + m };
  const u = extracao({ ...EXTRACAO, ...mais }).ler().units.find((x) => x.nome === "emprestimo");
  assert.deepEqual(u.moscow.map((x) => [x.requisito, x.ids, x.moscow, x.justificativa]), [["Recusar quem deve (RF-01)", ["RF-01"], "Must", "caminho crítico"], ["Aviso por e-mail", [], "Could", "raro"]]);
  assert.equal(extracao({ ...SEM_MIGRACAO, ...mais }).ler().units[0].moscow, undefined);
});

test("com a migration/, de fora dela só o requirements.md da unit: o design, tasks e o catálogo fora da raiz não contam", () => {
  const mais = { "multa/design.md": "# Design\n\nVer MUL-09.\n", "antiga/business-rules.md": "# Regras\n\n| ID | Regra | Conf. |\n|---|---|---|\n| ANT-01 | x | 🟢 |\n" };
  const alvo = EXTRACAO["migration/target_business_rules.md"].replace("`_reversa_sdd/multa/requirements.md` § Regras de Negócio · `MUL-02`", "`MUL-02`").replace("| reserva |", "| A reserva vence… |");
  const com = extracao({ ...EXTRACAO, ...mais, "migration/target_business_rules.md": alvo }).ler(), sem = extracao({ ...SEM_MIGRACAO, ...mais }).ler();
  const unit = (e) => e.regras.find((r) => r.id === "MUL-02").unit, nao = (e) => e.naoLido.join("\n");
  // o tasks.md da multa cita MUL-02: sem a migration/, dá a unit; com ela, a Origem sem caminho deixa sem unit
  assert.deepEqual([unit(sem), unit(com)], ["multa", null]);
  assert.deepEqual([/MUL-09/.test(nao(sem)), /MUL-09/.test(nao(com))], [true, false]);
  assert.deepEqual([/outro catálogo/.test(nao(sem)), /outro catálogo/.test(nao(com))], [true, false]);
  // o texto cortado com "…" na migration/ vem inteiro da unit
  assert.equal(com.regras.find((r) => r.id === "EMP-06").texto, "A reserva vence em 2 dias");
});

test("o comando: o inventário lê, a cobertura sai com 1 quando falta", () => {
  const x = projeto(), roda = (...a) => spawnSync(process.execPath, [path.join(import.meta.dirname, "..", "sabia.mjs"), "reversa", ...a], { cwd: x.p, encoding: "utf8" });
  const i = roda("inventario", "legado");
  assert.deepEqual([i.status, /9 regras/.test(i.stdout)], [0, true]);
  assert.deepEqual(JSON.parse(roda("inventario", "legado", "--unit", "multa", "--json").stdout).units.map((u) => u.nome), ["multa"]);
  // com a migration/, não há molde: a grade só aponta o épico por contexto
  const g = roda("grade", "legado");
  assert.deepEqual([g.status, g.stdout.trim()], [0, "com a migration/, o épico é o contexto: veja `sabia reversa migracao`"]);
  x.g(".sabia/config/agentes.json", { equipes: [{ sigla: "bib", nome: "Biblioteca", branch_base: "main", planejamento: PLAN }] });
  assert.match(roda("cobertura").stderr, /cobertura\.md não existe/);
  x.roda({ gravar: true });
  assert.equal(roda("cobertura").status, 0, roda("cobertura").stderr);
  x.g("legado/_reversa_sdd/multa/requirements.md", `${EXTRACAO["multa/requirements.md"]}- MUL-05 · O feriado não conta 🟢\n`);
  // sem decisão na migration/, a regra nova não entra; com o migrar, falta num item
  assert.equal(roda("cobertura").status, 0);
  x.g("legado/_reversa_sdd/migration/target_business_rules.md", EXTRACAO["migration/target_business_rules.md"].replace("\n\n## Regras DESCARTAR", "\n| `BR-MIGRAR-010` | `MUL-05` | feriado |\n\n## Regras DESCARTAR"));
  const c = roda("cobertura");
  assert.deepEqual([c.status, /multa: MUL-05/.test(c.stdout)], [1, true]);
});
