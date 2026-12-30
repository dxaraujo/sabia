// A ficha, o status e o registro em JSON: o schema, o texto que as telas leem e a conversão do formato antigo.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { converter, converterDocumentos } from "../atualizacao/documentos.mjs";
import { TELA, abrir, docDe, errosDe, pastaComFicha, serializar, statusEmTexto, statusNaLista } from "./ficha.mjs";
import { tabela } from "./tabela.mjs";

const FICHA = `# bib-ft-007 · Título antigo

**Aprovado:** ana · 2026-10-05
**Tipo:** fatia · **Pai:** BIB-EP-02 · **Especificação:** IA supervisionada

## Entrada
**Pedido:** Reservar pelo site · **Quem pediu:** bia

## Objetivo
Menos fila no balcão.

## Regras
- R1 · Até 3 reservas · fonte: D-01
  por leitor

## Cenários
**CT-01 · Dentro do limite**
Dado um leitor com 2 reservas
E sem multa
Quando ele reserva
Então a reserva entra

**CT-02 · Fila cheia** · HF-reserva 1.2

## Artefatos afetados
- HF-reserva · altera · versão de referência 1.2

## Em aberto
| Pergunta | Para quem | Bloqueia |
|---|---|---|
| E o professor? | ana | nada |

## Decisões
| D-nn | Decisão | Por quê | Quem | Quando | Fonte |
|---|---|---|---|---|---|
| D-01 | Limite de 3 \\| por leitor | acervo pequeno | ana | 2026-10-04 | conversa |

## No sistema novo
| Regra | Situação |
|---|---|
| R1 | faz igual |

## DoR
- [x] ficha aprovada
`;
const LINHA = { id: "bib-ft-007", "título": "Reservar livro", tipo: "fatia", pai: "bib-ep-02", relator: "ana", "responsável": "" };

test("ficha: o Markdown vira JSON dentro do schema, com o título do backlog e sem a DoR nem as seções da migração", () => {
  const { doc, avisos } = converter("ficha", FICHA, { id: "bib-ft-007", linha: LINHA });
  // os cenários saem em lista e vão para o .feature no acerto seguinte do atualizar (atualizacao/cenarios.mjs)
  assert.deepEqual(errosDe("ficha", { ...doc, cenarios: "bib-ft-007-reservar-livro.feature" }), []);
  assert.deepEqual(avisos, ['quem pediu fica no backlog (ana); a ficha dizia "bia"']);
  assert.deepEqual(doc, { id: "bib-ft-007", titulo: "Reservar livro", tipo: "fatia", pai: "bib-ep-02", aprovado_por: "ana", aprovado_em: "2026-10-05", especificacao: "IA supervisionada", pedido: "Reservar pelo site\n\nMenos fila no balcão.",
    regras: [{ numero: 1, texto: "Até 3 reservas\npor leitor", fonte: "D-01" }], cenarios: [{ numero: 1, titulo: "Dentro do limite", dado: "um leitor com 2 reservas e sem multa", quando: "ele reserva", entao: "a reserva entra" }, { numero: 2, titulo: "Fila cheia", requisito: "HF-reserva 1.2" }],
    artefatos_afetados: [{ requisito: "HF-reserva", acao: "altera", versao: "1.2" }], em_aberto: [{ pergunta: "E o professor?", para_quem: "ana" }],
    decisoes: [{ numero: 1, decisao: "Limite de 3 | por leitor", por_que: "acervo pequeno", quem: "ana", quando: "2026-10-04", fonte: "conversa" }] });
});

test("ficha: a página mostra as seções em Markdown, com o requisito do cenário e a barra na tabela", () => {
  const { doc } = converter("ficha", FICHA, { id: "bib-ft-007", linha: LINHA }), t = TELA.ficha(doc), sec = (n) => t.secoes.find((s) => s.titulo === n).texto;
  assert.deepEqual([t.titulo, t.campos.Pai, t.aprovado.usuario], ["bib-ft-007 · Reservar livro", "bib-ep-02", "ana"]);
  assert.match(sec("Cenários"), /\*\*CT-002 · Fila cheia\*\* · HF-reserva 1\.2$/);
  assert.equal(tabela(sec("Decisões"), "D-nn")[0]["Decisão"], "Limite de 3 | por leitor");
});

test("ficha: o bug separa os passos; sem detalhe, não os exige", () => {
  const de = (entrada) => converter("ficha", `# bib-ft-008 · Erro\n\n**Tipo:** bug\n\n## Pedido\n${entrada}\n`, { id: "bib-ft-008" }).doc;
  const b = de("**Passos:** 1. entrar 2. salvar · **Atual:** erro 500 · **Esperado:** salva · **Reproduzido:** sim");
  assert.deepEqual([b.passos, b.atual, b.esperado, b.reproduzido, errosDe("ficha", b)], [["entrar", "salvar"], "erro 500", "salva", "sim", []]);
  const s = de("**Passos:** — · **Atual:** erro 500 · **Esperado:** — · **Reproduzido:** detalhe insuficiente");
  assert.deepEqual([s.passos, errosDe("ficha", s)], [undefined, []]);
  assert.notDeepEqual(errosDe("ficha", { ...s, reproduzido: "sim" }), []);
  // a data tem o formato certo e não existe no calendário
  assert.ok(errosDe("registro", { id: "pab-at-001", titulo: "x", prazo: "2027-02-31" }).some((e) => e === 'prazo: "2027-02-31" não existe no calendário'));
  assert.ok(!errosDe("registro", { id: "pab-at-001", titulo: "x", prazo: "2028-02-29" }).some((e) => /^prazo/.test(e)));
});

test("ficha da migração: o tipo da fatia, a verificação e o que não implementar, opcionais e dentro da lista", () => {
  const f = { id: "bib-ft-001", titulo: "O quarto livro é recusado", tipo: "fatia", pedido: "x" };
  assert.deepEqual(errosDe("ficha", f), []);
  assert.deepEqual(errosDe("ficha", { ...f, tipo_fatia: "paridade", verificacao: "reforçada", nao_implementar: ["MUL-03"] }), []);
  assert.deepEqual(errosDe("ficha", { ...f, tipo_fatia: "teste", verificacao: "dupla", nao_implementar: [] }), [
    'tipo_fatia: "teste" não existe: use fundação, especificação, implementação, paridade',
    'verificacao: "dupla" não existe: use padrão, reforçada',
    "nao_implementar: está vazia: sem conteúdo, tire o campo"]);
  assert.deepEqual(errosDe("ficha", { ...f, nao_implementar: [""] }), ["nao_implementar[1]: está vazio: sem conteúdo, tire o campo"]);
  assert.deepEqual(docDe("fatias/x.json", '{"id":"a","tipo_fatia":"fundação","nao_implementar":["EMP-09",3]}'), { id: "a", tipo_fatia: "fundação", nao_implementar: ["EMP-09"] });
  assert.deepEqual(Object.keys(JSON.parse(serializar("ficha", { ...f, nao_implementar: ["MUL-03"], verificacao: "padrão", tipo_fatia: "implementação" }))),
    ["$schema", "id", "titulo", "tipo", "tipo_fatia", "verificacao", "pedido", "nao_implementar"]);
});

test("status: a Fase antiga, o MR, a execução e o desvio com tipo de fora da lista", () => {
  const md = "# bib-ft-007 — Reservar livro\n\n| Campo | Valor |\n|---|---|\n| Trilha | completo |\n| Autonomia | IA autopilot |\n| Fase | mr |\n| MR | !12 https://gitlab.example.com/x/-/merge_requests/12 |\n| Execução | 2 tentativas · 1h05 · 1 reprovação · teto: horas · 1 volta de revisão · em revisão 0h30 |\n\n## Desvios\n| Data | Tipo | O quê | Decisão |\n|---|---|---|---|\n| 2026-10-08 | pesquisa | feita à mão | segue |\n| 2026-10-08 | manual | sem massa | registrado |\n";
  const { doc } = converter("status", md, { id: "bib-ft-007", linha: LINHA });
  assert.deepEqual(errosDe("status", doc), []);
  assert.deepEqual([doc.fase, doc.mr.iid, doc.execucao, doc.desvios.map((d) => [d.tipo, d.o_que])], ["pr-aberto", 12, { tentativas: 2, minutos: 65, reprovacoes: 1, teto: "horas", voltas_de_revisao: 1, minutos_em_revisao: 30 }, [["subagente", "feita à mão"], ["plano", "manual: sem massa"]]]);
  assert.match(statusEmTexto(doc), /\| Fase \| pr-aberto \|\n\| MR \| !12 https/);
});

test("registro: a atividade, as horas com vírgula e o que não coube vira aviso", () => {
  const md = "# bib-at-001 · Extrair\n\n**Categoria:** AT · **Origem:** chamado 9 · **Pedido por:** externo: Cadastro · **Prazo:** antes da virada · **Responsável:** ana\n\n## Pedido\nplanilha\n\n## Atividade\n- 2026-10-02 · consulta feita · próximo: enviar\n\n## Horas\n| Data | Horas |\n|---|---|\n| 2026-10-02 | 1,5 |\n\n## Comentários\n### 2026-10-02 09:05 · ana\nok\n";
  const { doc, avisos } = converter("registro", md, { id: "bib-at-001", linha: { id: "bib-at-001", "título": "Extrair", "responsável": "ana" } });
  assert.deepEqual([errosDe("registro", doc), avisos], [[], ['o prazo "antes da virada" ficou vazio']]);
  assert.deepEqual([doc.atividade, doc.horas, doc.comentarios], [[{ data: "2026-10-02", feito: "consulta feita", proximo: "enviar" }], [{ data: "2026-10-02", horas: 1.5 }], [{ autor: "ana", quando: "2026-10-02 09:05", texto: "ok" }]]);
});

test("gravação: os campos na ordem do schema, sem os vazios; o JSON inválido não se abre", () => {
  const t = serializar("ficha", { pedido: "x", titulo: "A", id: "pab-ft-001", tipo: "fatia", pai: null, regras: [] });
  assert.deepEqual([Object.keys(JSON.parse(t)), JSON.parse(t).id], [["$schema", "id", "titulo", "tipo", "pedido"], "pab-ft-001"]);
  assert.throws(() => abrir("fatias/x.json", "{"), /fatias\/x\.json não é JSON válido/);
  // quem lê para mostrar não para: o que se perdeu e o que está com o tipo errado somem, e a conferência é que os aponta
  assert.deepEqual([docDe("fatias/x.json", "{"), docDe("fatias/x.json", "[]"), statusEmTexto({})], [{}, {}, ""]);
  assert.deepEqual(docDe("fatias/x.json", '{"id":"a","regras":"x","cenarios":[1,{"numero":"1","titulo":"t"}],"em_aberto":[{"pergunta":3}]}'), { id: "a", em_aberto: [{}] });
  assert.deepEqual(docDe("fatias/x.json", '{"id":"a","cenarios":"a.feature"}'), { id: "a", cenarios: "a.feature" });
});

test("conversão da pasta: o .md vira JSON; o JSON que já existe não é sobrescrito", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-ficha-")), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(raiz, f)), { recursive: true }); fs.writeFileSync(path.join(raiz, f), t); };
  const backlog = "| id | título | tipo |\n|---|---|---|\n| bib-ft-007 | Reservar livro | fatia |\n";
  try {
    por("p/fatias/bib-ft-007-x.md", FICHA); por("p/fatias/bib-ft-009-y.md", "# bib-ft-009 · Y\n"); por("p/fatias/bib-ft-009-y.json", "{}");
    por(".kiro/specs/bib-ft-007-x/status.md", "# x\n\n| Campo | Valor |\n|---|---|\n| Fase | plano |\n"); por(".kiro/specs/cor-ft-001-x/status.md", "# de outra equipe\n");
    const r = converterDocumentos(raiz, "p", backlog);
    assert.deepEqual(r.convertidos, ["p/fatias/bib-ft-007-x.json", ".kiro/specs/bib-ft-007-x/status.json"]);
    assert.match(r.avisos.join("\n"), /bib-ft-009-y\.md: já existe o bib-ft-009-y\.json/);
    assert.equal(fs.readFileSync(path.join(raiz, "p/fatias/bib-ft-009-y.json"), "utf8"), "{}");
    assert.ok(fs.existsSync(path.join(raiz, ".kiro/specs/cor-ft-001-x/status.md")) && !fs.existsSync(path.join(raiz, "p/fatias/bib-ft-007-x.md")));
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});

test("statusNaLista: na árvore da branch, só o status.json da pasta da fatia; o da pasta antiga da spec não vale", () => {
  const nomes = [
    ".kiro/specs/pab-ft-004-quatro/status.json",
    "openspec/changes/pab-ft-004-quatro/status.json",
    ".sabia/planejamento/fatias/pab-ft-004-quatro/pab-ft-004-quatro.json",
    ".sabia/planejamento/fatias/pab-ft-004-quatro/status.json",
  ];
  const serve = (pasta) => pasta.startsWith("pab-ft-004-");
  assert.equal(statusNaLista(nomes, serve), ".sabia/planejamento/fatias/pab-ft-004-quatro/status.json");
  // a branch antiga, que só tem o status na pasta da spec: nenhum
  assert.equal(statusNaLista(nomes.slice(0, 2), serve), null);
});

test("pastaComFicha: a pasta do id que tem a ficha; nem o arquivo solto, nem a pasta de outro slug sem ficha, nem o id parecido", () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-ficha-")), F = path.join(raiz, "fatias");
  try {
    for (const d of ["pab-ft-001-a", "pab-ft-001-b", "pab-ft-0011-c"]) fs.mkdirSync(path.join(F, d), { recursive: true });
    for (const f of ["pab-ft-001-b/pab-ft-001-b.json", "pab-ft-0011-c/pab-ft-0011-c.json", "pab-ft-001-a.txt", "pab-ft-001-a.json"]) fs.writeFileSync(path.join(F, f), "{}\n");
    const tem = (f) => fs.existsSync(path.join(F, f));
    assert.equal(pastaComFicha(fs.readdirSync(F), "pab-ft-001", tem), "pab-ft-001-b");
    assert.equal(pastaComFicha(fs.readdirSync(F), "PAB-FT-0011", tem), "pab-ft-0011-c");
    assert.equal(pastaComFicha(fs.readdirSync(F), "pab-ft-002", tem), null);
  } finally { fs.rmSync(raiz, { recursive: true, force: true }); }
});
