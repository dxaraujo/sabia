// node --test   (nesta pasta)
// A página do item do quadro (item.mjs): os documentos, os requisitos e a spec, a timeline, os dados e as rotas, com um projeto
// sintético.
import { arquivoDoPainel } from "./codigo.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { artefatosAfetados } from "../projeto/ficha.mjs";
import { abrirPainel as abrirQuadro } from "./painel.mjs";
import { TELA, errosDe, statusEmTexto } from "../projeto/ficha.mjs";
import { rastroDe } from "../projeto/backlog.mjs";
import { emLinha, lerDocumento, mdParaHtml } from "./item/markdown.mjs";
import { lerFeature } from "../projeto/cenarios.mjs";
import { lerCsv } from "../projeto/texto.mjs";
import { itemDoProjeto } from "./item/dados.mjs";
import { timelineDe } from "./item/timeline.mjs";
import { paginaItem } from "./item/pagina.mjs";
import { especificacaoDe, LIMITE_ARQUIVO } from "./item/arquivos.mjs";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
let raiz;
before(() => { raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-item-")); delete process.env.GITLAB_API_URL; delete process.env.GITLAB_API_TOKEN; });
after(() => fs.rmSync(raiz, { recursive: true, force: true }));

function escrever(base, arquivos) {
  for (const [f, conteudo] of Object.entries(arquivos)) {
    fs.mkdirSync(path.dirname(path.join(base, f)), { recursive: true });
    fs.writeFileSync(path.join(base, f), typeof conteudo === "string" ? conteudo : JSON.stringify(conteudo));
  }
  return base;
}
const modelo = (rel, n = 0) => [...fs.readFileSync(path.join(REPO, "template", rel), "utf8").matchAll(/```markdown\n([\s\S]*?)\n```/g)][n][1];
const docDoModelo = (rel, n = 0) => JSON.parse([...fs.readFileSync(path.join(REPO, "template", rel), "utf8").matchAll(/```json\n([\s\S]*?)\n```/g)][n][1]);
/** O n-ésimo .feature de um modelo. */
const gherkinDoModelo = (rel, n = 0) => [...fs.readFileSync(path.join(REPO, "template", rel), "utf8").matchAll(/```gherkin\n([\s\S]*?)\n```/g)][n][1] + "\n";
/** O modelo em JSON, dentro do schema. */
const modeloJson = (tipo, rel, n = 0) => {
  const doc = docDoModelo(rel, n);
  assert.deepEqual(errosDe(tipo, doc), [], rel);
  return doc;
};

test("ficha: a página mostra o modelo do framework inteiro, com o Aprovado, os campos e as seções; o do P é curto e o do bug traz os passos", () => {
  // a ficha do P (0) e a do M (2) citam o .feature do modelo (o 1.º e o 2.º do arquivo); a do bug (1), nenhum
  const de = (n) => { const d = modeloJson("ficha", "sa-refinar/ficha.md", n); return TELA.ficha(d.cenarios ? { ...d, cenarios: lerFeature(gherkinDoModelo("sa-refinar/ficha.md", n === 2 ? 1 : 0)).cenarios } : d); }, f = de(2), titulos = (x) => x.secoes.map((s) => s.titulo);
  assert.equal(f.titulo, "cor-ft-031 · Limitar o desconto de pontualidade");
  assert.deepEqual(f.aprovado, { usuario: "ana.souza", data: "2026-10-15" });
  assert.deepEqual(f.campos, { Tipo: "fatia", Pai: "cor-ep-03", "Especificação": "IA supervisionada" });
  assert.deepEqual(titulos(f), ["Pedido", "Regras", "Cenários", "Não muda", "Artefatos afetados", "Em aberto", "Decisões"]);
  assert.deepEqual(titulos(de(0)), ["Pedido", "Cenários", "Não muda"]);
  assert.match(de(1).secoes[0].texto, /\*\*Passos:\*\*\n1\. Abrir uma parcela vencida\n2\. /);
  assert.match(statusEmTexto(modeloJson("status", "sa-desenvolver/status.md")), /\| Fase \| pr-aberto \|/);
});

test("documentos: o pitch, o PRD, a ficha do épico e o registro dos modelos; o texto solto entra", () => {
  const pitch = lerDocumento(modelo("sa-refinar/pitch.md")), prd = lerDocumento(modelo("sa-prd/prd.md")), ep = TELA.epico(modeloJson("epico", "sa-refinar/epico.md"));
  assert.deepEqual([pitch.titulo, pitch.secoes.length, prd.secoes.map((s) => s.titulo)], ["cor-ep-04 · Renegociação de dívidas pelo app", 4, ["Problema", "Objetivos e métricas", "Atores", "Fora do escopo"]]);
  assert.deepEqual([ep.titulo, ep.campos, ep.secoes.map((s) => s.titulo)], ["cor-ep-04 · Renegociação de dívidas pelo app", { "Limite de investimento": "6 semanas", "Decisão": "investir" }, ["Pedido", "Requisitos", "Em aberto", "Decisões", "Mudanças do PRD"]]);
  assert.deepEqual(lerDocumento("# a\n\nsolto\n\n## b\nc\n").secoes, [{ titulo: "", texto: "solto" }, { titulo: "b", texto: "c" }]);
  const reg = TELA.registro(modeloJson("registro", "sa-atender/registro.md"));
  assert.equal(reg.aprovado, undefined);  // o registro não tem Aprovado
  assert.deepEqual(reg.campos, { Categoria: "AT", Origem: "chamado 4521", "Pedido por": "área de segurança", Prazo: "2026-10-16", "Responsável": "joao.lima" });
  // fora do modelo, nada falha: vira texto da seção
  const solto = lerDocumento("sem título\n\n## Regras\ntexto corrido, sem R1\n\n## Outra\n| a | b |\n");
  assert.deepEqual([solto.titulo, solto.secoes.map((s) => s.texto)], [null, ["sem título", "texto corrido, sem R1", "| a | b |"]]);
  assert.deepEqual(lerDocumento("").secoes, []);
});

test("markdown para HTML: escapa tudo, desenha lista, caixa de marcar, tabela, código e os ids com link", () => {
  assert.equal(emLinha('<img src=x onerror=alert(1)> **forte** `cod<i>go`'), "&#60;img src=x onerror=alert(1)&#62; <b>forte</b> <code>cod&#60;i&#62;go</code>");
  assert.equal(emLinha("depende da pab-ft-030 e da pab-ft-999", new Set(["pab-ft-030"])), 'depende da <a href="/item/pab-ft-030">pab-ft-030</a> e da pab-ft-999');
  const h = mdParaHtml("um <script>alert(1)</script>\nsegue\n\n- item **a**\n- item b\n  continua\n\n- [x] feito\n- [ ] por fazer\n\n| A | B |\n|---|---|\n| 1 | <b>2</b> |\n\n### Sub\n\n```\n<x> & y\n```\n<!-- comentário -->");
  assert.ok(!/<script|<b>2<\/b>|comentário/.test(h));
  assert.match(h, /<p>um &#60;script&#62;alert\(1\)&#60;\/script&#62;<br>segue<\/p>/);
  assert.match(h, /<ul><li>item <b>a<\/b><\/li><li>item b continua<\/li><\/ul>/);
  assert.match(h, /<ul class="dor"><li class="ok">.*feito.*<li class="">.*por fazer/s);
  assert.match(h, /<table><thead><tr><th>A<\/th><th>B<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td>&#60;b&#62;2&#60;\/b&#62;<\/td><\/tr><\/tbody><\/table>/);
  assert.match(h, /<h3>Sub<\/h3>\n<pre>&#60;x&#62; &#38; y<\/pre>/);
  assert.equal(mdParaHtml(""), "");
});

// ---------- o projeto sintético ----------

const CAB = "| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n";
const FICHA = { ...docDoModelo("sa-refinar/ficha.md", 2), aprovado_em: "2026-11-18" };
const ARQUIVOS = {
  ".sabia/local/perfil.json": { usuario: "caio.reis", equipes: ["pab"], ativa: "pab", autonomia: "IA supervisionada" },
  ".sabia/config/agentes.json": { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], alvos: ["kiro"] },
  ".sabia/planejamento/equipe.json": { membros: [{ nome: "Ana Souza", usuario: "ana.souza", produto: true }, { nome: "Bia Lima", usuario: "bia.lima", especificador: true }, { nome: "Caio Reis", usuario: "caio.reis", desenvolvedor: true }] },
  ".sabia/planejamento/backlog.md": "# Backlog\n\n" + CAB
    + "| pab-ep-03 | Desconto <b>de</b> pontualidade | épico | fatiado | | | | | ana.souza | | | | 2026-10-20 | |\n"
    + "| pab-ft-030 | Calcular o desconto | fatia | concluida | | M | caio.reis | pab-ep-03 | ana.souza | | | | 2026-10-28 | 2026-11-18 |\n"
    + "| pab-ft-031 | Limitar o desconto de pontualidade | fatia | em-andamento | | M | caio.reis | pab-ep-03 | ana.souza | 4512 | | impedida 2026-11-25 a 2026-11-26: homologação fora do ar · veio de pab-ep-03 | 2026-10-28 | |\n"
    + "| pab-ft-036 | Total no rodapé | fatia | elegivel | | P | | | bia.lima | | | origem review 2026/Sprint 03 | 2026-11-20 | |\n"
    + "| pab-ft-039 | Avisar por e-mail | fatia | impedida | | M | | pab-ep-03 | ana.souza | | servidor em migração · por externo: infra · desde 2026-11-27 · até 2026-12-10 · de aceita | | 2026-10-28 | |\n"
    + "| pab-ep-04 | Renegociação | épico | em-especificacao | | | | | ana.souza | | | | 2026-11-10 | |\n"
    + "| pab-at-011 | Reprocessar os boletos | sustentação | em-andamento | | | caio.reis | | externo: cobrança | | | | 2026-11-24 | |\n",
  ".sabia/planejamento/acordos.json": { modo: "scrum", escopo: "aberto" },
  ".sabia/planejamento/sprints/2026/sprint-03.md": "# 2026/Sprint 03 · 2026-11-09 → 2026-11-20\n\n**Meta:** m\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n"
    + "| pab-ft-031 | especificação | bia.lima | ESP 4520 | 2026-11-16 | 2026-11-18 |\n| pab-ft-030 | desenvolvimento | caio.reis | | 2026-11-11 | 2026-11-18 |\n\n## Review\n\n- pab-ft-031 · sem feedback\n- pab-ft-030 · cliente aprovou o cálculo — por Ana Souza\n- ideia ou necessidade · total no rodapé (pab-ft-036)\n\n## Retro\n\n- pab-ft-030 · isto é da retro, não da review\n",
  ".sabia/planejamento/sprints/2026/sprint-04.md": "# 2026/Sprint 04 · 2026-11-23 → 2026-12-04\n\n**Meta:** m\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n"
    + "| pab-ft-031 | desenvolvimento | caio.reis | DEV 4530 | 2026-11-24 | |\n| pab-ft-036 | desenvolvimento | — | | | |\n| pab-ep-04 | especificação | bia.lima | | 2026-11-12 | |\n| pab-at-011 | atendimento | caio.reis | | 2026-11-25 | |\n",
  ".sabia/planejamento/fatias/pab-ft-031-limitar-desconto-pontualidade/pab-ft-031-limitar-desconto-pontualidade.json": FICHA,
  [`.sabia/planejamento/fatias/pab-ft-031-limitar-desconto-pontualidade/${FICHA.cenarios}`]: gherkinDoModelo("sa-refinar/ficha.md", 1),
  ".sabia/planejamento/fatias/pab-ft-0310-outra/pab-ft-0310-outra.json": JSON.stringify({ id: "pab-ft-0310", titulo: "não é a pab-ft-031", pedido: "x", tipo: "fatia" }),
  ".sabia/planejamento/epicos/pab-ep-03-desconto/pitch.md": "# pab-ep-03 · Desconto\n\n## Problema\nQuem paga em dia não tem vantagem.\n",
  ".sabia/planejamento/epicos/pab-ep-03-desconto/pab-ep-03-desconto.json": JSON.stringify({ id: "pab-ep-03", titulo: "Desconto", investimento: { decisao: "investir", por: "ana.souza", em: "2026-10-22" }, prd: { aprovado_por: "ana.souza", aprovado_em: "2026-10-27" },
    decisoes: [{ numero: 2, decisao: "O desconto aparece no comprovante", por_que: "transparência", quem: "Ana Souza (P.O.)", quando: "2026-10-26", fonte: "conversa" }], comentarios: [{ autor: "ana.souza", quando: "2026-11-05 10:00", texto: "Combinado com o financeiro." }] }),
  ".sabia/planejamento/epicos/pab-ep-03-desconto/prd.md": "# pab-ep-03 · Desconto\n\n## Problema\n\nx\n",
  ".sabia/planejamento/epicos/pab-ep-04-renegociacao/pitch.md": "# pab-ep-04 · Renegociação\n\n## Problema\nx\n",
  ".sabia/planejamento/epicos/pab-ep-04-renegociacao/pab-ep-04-renegociacao.json": JSON.stringify({ id: "pab-ep-04", titulo: "Renegociação", investimento: { decisao: "investir", por: "ana.souza", em: "2026-11-12" } }),
  ".sabia/planejamento/epicos/pab-ep-04-renegociacao/prd.md": "# pab-ep-04 · Renegociação\n\n## Problema\n\nx\n",
  ".sabia/planejamento/sustentacao/pab-at-011-reprocessar-boletos.json": JSON.stringify({ id: "pab-at-011", titulo: "Reprocessar os boletos", origem: "pedido", responsavel: "caio.reis", pedido: "x", atividade: [{ data: "2026-11-25", feito: "levantou os 212 boletos", proximo: "reprocessar" }, { data: "2026-11-27", feito: "reprocessou em homologação" }] }),
  // a Fase da pab-ft-031 vem do status.json (aqui, o da worktree do autopilot, que o status.mjs já lê)
  ".sabia/local/wt/pab-ft-031/.sabia/planejamento/fatias/pab-ft-031-limitar-desconto-pontualidade/status.json": JSON.stringify({ id: "pab-ft-031", titulo: "pab-ft-031", trilha: "rapida", autonomia: "IA supervisionada", fase: "implementando" }),
};
const execDe = (email, branch = "develop") => (cmd, args) => {
  if (cmd !== "git") return { status: 1, stdout: "" };
  const a = args.slice(2);
  if (a[0] === "config") return { status: 0, stdout: (a[1] === "user.email" ? email : "") + "\n" };
  if (a[0] === "rev-parse" && a[1] === "--abbrev-ref") return { status: 0, stdout: branch + "\n" };
  if (a[0] === "status") return { status: 0, stdout: "" };
  return { status: 1, stdout: "" };
};
const AGORA = new Date("2026-12-02T12:00:00Z");
const CLIS = [{ id: "kiro", nome: "Kiro", binario: "kiro-cli", comando: "kiro-cli", agentes: ["sa-especificador", "sa-desenvolvedor"] }];
const caio = { usuario: "caio.reis", nome: "Caio Reis", produto: false, desenvolvedor: true, especificador: false };
const dadosDe = (proj, id, extra = {}) => itemDoProjeto({ projeto: proj, id, exec: execDe("caio.reis@x"), agora: AGORA, usuario: caio, local: true, terminal: { disponivel: true, pacote: "node-pty", versao: "1" }, clis: CLIS, gravacao: { ok: true }, ...extra });

test("dados do item: o card, as tarefas, o documento, o passo com os comandos e a branch da pasta", () => {
  const proj = escrever(path.join(raiz, "dados"), ARQUIVOS);
  const d = dadosDe(proj, "pab-ft-031");
  assert.deepEqual([d.versao, d.item.id, d.item.coluna, d.item.fase, d.item.relator, d.item.ib, d.pai], [1, "pab-ft-031", "implementando", "implementando", "ana.souza", "4512", { id: "pab-ep-03", titulo: "Desconto <b>de</b> pontualidade" }]);
  assert.deepEqual(d.tarefas.map((t) => [t.sprint, t.trabalho, t.responsavel, t.iniciada_em, t.concluida_em]), [["2026/Sprint 04", "desenvolvimento", "caio.reis", "2026-11-24", null], ["2026/Sprint 03", "especificação", "bia.lima", "2026-11-16", "2026-11-18"]]);
  assert.equal(d.em_curso.trabalho, "desenvolvimento");
  assert.deepEqual(d.documentos.map((x) => [x.tipo, x.arquivo, x.regras.length]), [["ficha", ".sabia/planejamento/fatias/pab-ft-031-limitar-desconto-pontualidade/pab-ft-031-limitar-desconto-pontualidade.json", 2]]);  // pab-ft-0310 não é a pab-ft-031
  assert.deepEqual([d.passo.caso, d.passo.dispara.ok, d.passo.troca_branch, d.passo.alternativas.map((a) => a.caso)], ["codificar", true, true, ["consultar"]]);
  assert.deepEqual(d.passo.comandos, { kiro: { tui: 'kiro-cli chat --tui --agent-engine v3 --trust-workspace --agent sa-desenvolvedor "retoma a pab-ft-031"', simples: 'kiro-cli chat --agent-engine v3 --trust-workspace --agent sa-desenvolvedor "retoma a pab-ft-031"' } });
  assert.deepEqual(d.pasta, { branch: "develop", base: "develop", na_base: true });
  assert.deepEqual(d.modos.lista, ["tui", "simples"]);
  // fora da branch base, a página avisa
  assert.deepEqual(itemDoProjeto({ projeto: proj, id: "pab-ft-031", exec: execDe("caio.reis@x", "pab-ft-031"), agora: AGORA, usuario: caio, clis: CLIS }).pasta, { branch: "pab-ft-031", base: "develop", na_base: false });
  // o épico leva o pitch, o PRD e as fatias; com o PRD sem Aprovado, o passo é o PRD (da Bia, ou de quem tem produto)
  const ep = dadosDe(proj, "pab-ep-03"), ep4 = dadosDe(proj, "pab-ep-04");
  assert.deepEqual([ep.documentos.map((x) => x.tipo), ep.filhas.map((f) => f.id), ep.passo.caso], [["pitch", "prd", "epico"], ["pab-ft-030", "pab-ft-031", "pab-ft-039"], "fatiado"]);
  assert.deepEqual([ep4.passo.caso, ep4.passo.dispara.ok, ep4.passo.dispara.motivo, ep4.passo.cabe.usuarios], ["prd", false, "papel", ["bia.lima", "ana.souza"]]);
  assert.deepEqual([dadosDe(proj, "pab-at-011").documentos[0].tipo, dadosDe(proj, "pab-ft-036").documentos], ["registro", []]);
  // o que não é item do backlog não tem página
  for (const id of ["pab-ft-999", "../x", "", "pab-ft-031/..", "pab-ft-0310", null]) assert.equal(dadosDe(proj, id), null, String(id));
  assert.equal(dadosDe(proj, "pab-ft-031").item.id, "pab-ft-031");  // o id vale sem contar maiúscula
});

test("timeline: só datas, do dia mais novo para o mais antigo, com a fonte de cada fato", () => {
  const proj = escrever(path.join(raiz, "tl"), ARQUIVOS);
  const tl = dadosDe(proj, "pab-ft-031").timeline, chato = tl.flatMap((g) => g.eventos.map((e) => [g.data, e.quem, e.texto, e.fonte]));
  assert.deepEqual(tl.map((g) => g.data), ["2026-11-26", "2026-11-25", "2026-11-24", "2026-11-18", "2026-11-16", "2026-10-28", "2026-10-15"]);
  assert.deepEqual(chato.filter(([d]) => d >= "2026-11-24"), [
    ["2026-11-26", null, "item **liberado**", "backlog.md"], ["2026-11-25", null, "item **impedido**", "backlog.md"], ["2026-11-24", "caio.reis", "iniciou a **desenvolvimento**", "sprint-04.md"]]);
  assert.equal(tl[1].eventos[0].nota, "homologação fora do ar");
  assert.deepEqual(chato.filter(([d]) => d === "2026-11-18"), [["2026-11-18", "ana.souza", "aprovou a ficha", "pab-ft-031-limitar-desconto-pontualidade.json"], ["2026-11-18", "bia.lima", "concluiu a **especificação** · 2 dias", "sprint-03.md"]]);
  assert.deepEqual(chato.at(-3), ["2026-10-28", "ana.souza", "cadastrou o item no backlog", "backlog.md"]);
  assert.equal(tl.at(-2).eventos[0].nota, "veio de pab-ep-03");
  assert.deepEqual(chato.slice(-2).map((e) => [e[1], e[2].slice(0, 16)]), [["ana.souza", "decidiu **D-02**"], ["ana.souza", "decidiu **D-01**"]]);  // "ana.souza (P.O.)" perde o papel
  assert.ok(!JSON.stringify(tl).match(/T\d\d:\d\d/));  // sem hora
  // a review entra no último dia da sprint, só a do item e só a que tem feedback; a retro não é review
  const t30 = dadosDe(proj, "pab-ft-030").timeline;
  assert.deepEqual(t30.find((g) => g.data === "2026-11-20").eventos.map((e) => [e.texto, e.fonte]), [["review da **2026/Sprint 03**: cliente aprovou o cálculo — por Ana Souza", "sprint-03.md"]]);
  assert.match(t30.find((g) => g.data === "2026-11-18").eventos.map((e) => e.texto).join("|"), /item \*\*concluído\*\* · lead time 7 dias/);
  assert.ok(!dadosDe(proj, "pab-ft-031").timeline.some((g) => g.data === "2026-11-20"));
  // o impedido de hoje (do motivo), a atividade do registro e o item sem data nenhuma
  assert.deepEqual(dadosDe(proj, "pab-ft-039").timeline[0], { data: "2026-11-27", eventos: [{ quem: null, texto: "item **impedido**", nota: "servidor em migração · por externo: infra · até 10/12/2026", fonte: "backlog.md" }] });
  assert.deepEqual(dadosDe(proj, "pab-at-011").timeline[0].eventos, [{ quem: null, texto: "reprocessou em homologação", nota: null, fonte: "pab-at-011-reprocessar-boletos.json" }]);
  assert.deepEqual(timelineDe({ linha: {}, card: { id: "X-1" }, sprints: [], documentos: [] }), []);
});

test("comentários do item: a aba lê a seção Comentários da ficha, mostra quem e quando, entra na timeline e some da ficha; sem permissão a caixa desliga", () => {
  const F = ".sabia/planejamento/fatias/pab-ft-031-limitar-desconto-pontualidade/pab-ft-031-limitar-desconto-pontualidade.json";
  const proj = escrever(path.join(raiz, "coment"), { ...ARQUIVOS, [F]: { ...FICHA, comentarios: [{ autor: "bia.lima", quando: "2026-11-30 09:05", texto: "Falta o teto para **renegociados** <b>x</b>." }, { autor: "caio.reis", quando: "2026-12-01 14:30", texto: "Vale o da D-01." }] } });
  const d = dadosDe(proj, "pab-ft-031");
  assert.deepEqual(d.comentarios, [{ data: "2026-11-30", hora: "09:05", usuario: "bia.lima", texto: "Falta o teto para **renegociados** <b>x</b>." }, { data: "2026-12-01", hora: "14:30", usuario: "caio.reis", texto: "Vale o da D-01." }]);
  assert.deepEqual(d.comenta, { ok: true, motivo: null });
  // o card do quadro leva a contagem, com o ícone e o link para o item; o item sem comentário não leva
  assert.deepEqual([d.item.comentarios, dadosDe(proj, "pab-ft-036").item.comentarios, dadosDe(proj, "pab-ep-03").item.comentarios], [2, 0, 1]);
  // o épico guarda os comentários na ficha dele
  assert.deepEqual(dadosDe(proj, "pab-ep-03").comentarios, [{ data: "2026-11-05", hora: "10:00", usuario: "ana.souza", texto: "Combinado com o financeiro." }]);
  assert.deepEqual(d.timeline.find((g) => g.data === "2026-12-01").eventos.filter((e) => e.texto === "comentou"), [{ quem: "caio.reis", texto: "comentou", nota: "Vale o da D-01.", fonte: path.basename(F) }]);
  const html = paginaItem(d, "tok");
  assert.ok(html.includes('data-aba="comentarios" aria-pressed="false">Comentários<b>2</b>'));
  // o mais novo em cima, com o nome da pessoa, a data e a hora; o texto vai escapado
  const painel = html.slice(html.indexOf('data-painel="comentarios"'), html.indexOf('data-painel="timeline"'));
  assert.ok(painel.indexOf("Caio Reis") < painel.indexOf("Bia Lima") && painel.includes('<time datetime="2026-11-30T09:05">30/11/2026 às 09:05</time>'));
  assert.ok(painel.includes("<b>renegociados</b> &#60;b&#62;x") && !painel.includes("<b>x</b>") && /<textarea id="comentario"[^>]* required>/.test(painel) && !/type="submit" class="btn pri" disabled/.test(painel));
  assert.ok(!html.slice(html.indexOf('data-painel="doc"'), html.indexOf('data-painel="comentarios"')).includes("Vale o da D-01."));  // a ficha não repete os comentários
  // quem não está na equipe, o quadro que não grava e a rede: a lista aparece e a caixa fica desligada, com o motivo
  const fora = paginaItem(dadosDe(proj, "pab-ft-031", { usuario: null }));
  assert.ok(/<textarea id="comentario"[^>]* disabled>/.test(fora) && fora.includes("Bia Lima"));
  assert.ok(paginaItem(dadosDe(proj, "pab-ft-031", { gravacao: { ok: false, motivo: "há alteração pendente no projeto" } })).includes("<span>O quadro não grava agora: há alteração pendente no projeto.</span>"));
  assert.ok(paginaItem(dadosDe(proj, "pab-ft-031", { local: false, clis: [] })).includes("pela rede, a página só mostra"));
  // o item sem documento: não há onde gravar
  const sem = dadosDe(proj, "pab-ft-036");
  assert.deepEqual([sem.comentarios, sem.comenta.ok, /não tem ficha/.test(sem.comenta.motivo)], [[], false, true]);
  assert.ok(paginaItem(sem).includes("Sem comentários neste item."));
});

test("página do item: o cabeçalho, o botão com o dono, as abas, a barra e o que só vai com o terminal", () => {
  const proj = escrever(path.join(raiz, "pag"), ARQUIVOS);
  const html = paginaItem(dadosDe(proj, "pab-ft-031"), "tok");
  for (const pedaco of ['<meta name="sabia-token" content="tok">', "<title>pab-ft-031 · Limitar o desconto de pontualidade</title>", 'data-tipo="fatia"', '<a href="/">', "Em andamento · Em desenvolvimento",
    'id="proximo" data-caso="codificar" data-fluxo="sa-desenvolver.codificar">', "Retomar a codificação", '<span class="rot">Próximo passo</span>', '<p class="passo">Cabe a Caio Reis.</p>', '<article class="doc"><header class="doc-topo">', '<section class="sec"><h2>Regras</h2>', 'data-fluxo="sa-status.item">Consultar o item<span>Cabe a qualquer pessoa da equipe.</span>', "Cabe a Caio Reis.", 'data-aba="doc" aria-pressed="true">Ficha<', 'data-aba="timeline"',
    '<span class="n">R1</span>', '<span class="n">CT-002</span>', "<b>Então</b> o desconto segue a regra do contrato", "<td>150,00</td>", "Responsável da tarefa em execução", "<strong>Caio Reis</strong>", "<dt>Fase</dt><dd>implementando</dd>",
    '<a href="/item/pab-ep-03">pab-ep-03</a>', '<link rel="stylesheet" href="/vendor/xterm.css">', '<script src="/vendor/xterm.js"></script><script src="/vendor/addon-fit.js"></script>', 'id="term"', "No quadro como Caio Reis (desenvolvedor)", 'id="alternativas"', 'id="term-expandir" hidden>Expandir</button><button type="button" id="term-recolher" hidden>Recolher</button><button type="button" id="term-encerrar" hidden>Encerrar</button>',
    "/_codigo/painel/estilo/item.css", "/_codigo/painel/navegador/item.mjs"])
    assert.ok(html.includes(pedaco), pedaco);
  assert.ok(!html.includes('id="faixa-branch"') && !html.includes("Pela rede"));
  assert.ok(!/cdn|unpkg|jsdelivr|https?:\/\/(?!github\.com\/microsoft\/node-pty)[a-z]/.test(html.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")), "a página não busca nada fora");
  // sem o node-pty: o botão desabilitado, o link para habilitar, o comando para copiar e nada do xterm
  const sem = paginaItem(dadosDe(proj, "pab-ft-031", { terminal: { disponivel: false, motivo: "nao-encontrado" } }));
  assert.match(sem, /id="habilitar">Como habilitar o terminal<\/button><button type="button" class="btn" id="copiar-cmd">Copiar o comando<\/button><button type="button" class="btn grande" id="proximo" data-caso="codificar" data-fluxo="sa-desenvolver.codificar" disabled>/);
  assert.ok(!sem.includes("/vendor/xterm") && sem.includes('id="term" aria-label="Terminal" hidden'));
  const comoHabilitar = arquivoDoPainel("/_codigo/painel/navegador/item/passo.mjs").corpo;
  assert.ok(comoHabilitar.includes("github.com/microsoft/node-pty") && comoHabilitar.includes("npm i -g node-pty") && comoHabilitar.includes("@lydell/node-pty") && comoHabilitar.includes("Verificar de novo"));
  // pela rede: a faixa, sem terminal nem xterm; fora da branch base: a faixa da branch
  const rede = paginaItem(dadosDe(proj, "pab-ft-031", { local: false, clis: [] }));
  assert.ok(rede.includes("Pela rede, a página só mostra") && !rede.includes('id="term"') && !rede.includes("/vendor/xterm") && /id="proximo" data-caso="codificar" data-fluxo="sa-desenvolver.codificar" disabled/.test(rede));
  const fora = paginaItem(itemDoProjeto({ projeto: proj, id: "pab-ft-031", exec: execDe("caio.reis@x", "pab-ft-031"), agora: AGORA, usuario: caio, clis: CLIS, terminal: { disponivel: true } }));
  assert.match(fora, /id="faixa-branch">A pasta do projeto está na branch <code>pab-ft-031<\/code>: o quadro mostra o estado dela e só grava na <code>develop<\/code>/);
  // o épico: a Ficha, o Pitch e o PRD em abas próprias e as fatias com o link; o título com HTML sai escapado, também no JSON
  const ep = paginaItem(dadosDe(proj, "pab-ep-03"));
  for (const pedaco of ['data-aba="doc" aria-pressed="true">Ficha</button><button type="button" data-aba="pitch" aria-pressed="false">Pitch</button><button type="button" data-aba="prd" aria-pressed="false">PRD</button>', '<div class="painel" data-painel="pitch" hidden><article', '<div class="painel" data-painel="prd" hidden><article', "<h2>Fatias</h2>", '<a href="/item/pab-ft-039">pab-ft-039</a>Avisar por e-mail<span>Impedido</span>', "Desconto &#60;b&#62;de&#60;/b&#62; pontualidade", "Épico fatiado: o trabalho segue nas fatias.", "<dt>PRD</dt><dd>aprovado · 27/10</dd>"])
    assert.ok(ep.includes(pedaco), pedaco);
  // sem o documento, sem a aba dele; a Ficha fica sempre
  const semTextos = paginaItem({ ...dadosDe(proj, "pab-ep-03"), documentos: [] });
  assert.ok(semTextos.includes('aria-pressed="true">Ficha<') && semTextos.includes("O pedido não foi gravado") && !semTextos.includes('data-aba="pitch"') && !semTextos.includes('data-aba="prd"'));
  // a Ficha do épico começa pelo Pedido, com quem pediu e quando; o épico antigo sem pedido segue abrindo, e a folha diz por quê
  const daFicha = (html) => html.slice(html.indexOf('<article class="doc">'), html.indexOf("</article>")), titulos = (html) => [...daFicha(html).matchAll(/<h2>([^<]+)</g)].map((m) => m[1]);
  const comPedido = paginaItem({ ...dadosDe(proj, "pab-ep-03"), documentos: dadosDe(proj, "pab-ep-03").documentos.map((x) => (x.tipo === "epico" ? { ...x, secoes: [{ titulo: "Em aberto", texto: "x" }, { titulo: "Pedido", texto: "Pagar menos <b>em dia</b>" }] } : x)) });
  assert.deepEqual(titulos(comPedido), ["Pedido", "Em aberto"]);
  assert.match(daFicha(comPedido), /Pagar menos &#60;b&#62;em dia[^]*Pedido por <b>Ana Souza<\/b> em 20\/10\/2026/);
  assert.match(daFicha(ep), /<h2>Pedido<\/h2>[^]*O pedido não foi gravado/);
  // a ficha que não abre (um conflito do git) não se confunde com a do épico antigo; o pedido que só tem marca de HTML aparece
  const comFicha = (texto) => {
    const f = path.join(proj, ".sabia/planejamento/epicos/pab-ep-03-desconto/pab-ep-03-desconto.json"), antes = fs.readFileSync(f, "utf8");
    fs.writeFileSync(f, texto);
    try { return daFicha(paginaItem(dadosDe(proj, "pab-ep-03"))); } finally { fs.writeFileSync(f, antes); }
  };
  assert.match(comFicha("<<<<<<< HEAD\n{}"), /A ficha não é um JSON válido/);
  assert.match(comFicha(JSON.stringify({ id: "pab-ep-03", titulo: "Desconto", pedido: "<!-- x -->" })), /&#60;!-- x --&#62;/);
  assert.ok(!ep.includes("Desconto <b>de</b>") && !ep.includes('id="proximo"'));
  // a sustentação: Registro; o impedido: Liberar, sem agente; o item sem documento diz onde ele nasce
  assert.ok(paginaItem(dadosDe(proj, "pab-at-011")).includes('aria-pressed="true">Registro<'));
  const imp = paginaItem(dadosDe(proj, "pab-ft-039", { usuario: { usuario: "ana.souza", nome: "Ana Souza", produto: true } }));
  assert.match(imp, /id="proximo" data-caso="impedida">Liberar o item<\/button>/);
  assert.ok(imp.includes("Grava pelo quadro, sem abrir o agente.") && imp.includes('<p class="impedimento">') && paginaItem(dadosDe(proj, "pab-ft-039")).includes('data-caso="impedida" disabled'));
  assert.ok(paginaItem(dadosDe(proj, "pab-ft-036")).includes("O item ainda não tem ficha"));
});

test("rotas do item: a página, o JSON, o xterm.js servido daqui e o 404", async () => {
  const proj = escrever(path.join(raiz, "rotas"), ARQUIVOS);
  const porta = await new Promise((r) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
  let verificou = 0;
  const q = await abrirQuadro({ projeto: proj, exec: execDe("caio.reis@x"), log: () => {}, porta, agora: AGORA, terminal: { detectar: (forcar) => { if (forcar) verificou++; return { disponivel: false, motivo: "nao-encontrado", detalhe: "nem o node-pty nem o @lydell/node-pty foram achados" }; }, clis: CLIS } });
  try {
    const pega = async (rota) => { const r = await fetch(q.url + rota); return [r.status, r.headers.get("content-type"), await r.text()]; };
    const [st, tipo, html] = await pega("item/pab-ft-031");
    assert.deepEqual([st, tipo], [200, "text/html; charset=utf-8"]);
    assert.ok(html.includes(`content="${q.token}"`) && html.includes("Como habilitar o terminal"));
    const d = JSON.parse((await pega("item/pab-ft-031/dados.json"))[2]);
    assert.deepEqual([d.item.id, d.usuario.usuario, d.usuario.desenvolvedor, d.local, d.terminal.motivo, d.passo.dispara.motivo, d.gravacao.ok], ["pab-ft-031", "caio.reis", true, true, "nao-encontrado", "sem-terminal", true]);
    // o "Verificar de novo" refaz a detecção; a carga comum, não
    assert.equal(verificou, 0);
    await pega("item/pab-ft-031/dados.json?verificar=1");
    assert.equal(verificou, 1);
    for (const rota of ["item/pab-ft-999", "item/..%2Fbacklog", "item/pab-ft-031/outra", "item/pab-ft-031/dados.json/x", "item/", "vendor/outro.js", "vendor/..%2Fpackage.json"]) assert.equal((await pega(rota))[0], 404, rota);
    assert.equal((await fetch(q.url + "item/pab-ft-031", { method: "POST" })).status, 405);
    // o xterm.js vem do próprio pacote, sem CDN
    const js = await pega("vendor/xterm.js"), css = await pega("vendor/xterm.css"), fit = await pega("vendor/addon-fit.js");
    assert.deepEqual([js[0], js[1], css[0], css[1], fit[0]], [200, "text/javascript; charset=utf-8", 200, "text/css; charset=utf-8", 200]);
    assert.ok(js[2].length > 100000 && css[2].includes(".xterm") && fit[2].includes("FitAddon"));
    // liberar pela página é o /acao do quadro: sem agente
    const r = await fetch(q.url + "acao", { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": q.token }, body: JSON.stringify({ tipo: "liberar", id: "pab-ft-031" }) });
    assert.equal(r.status, 400);
    assert.ok((await r.json()).erro);  // chegou à ação do quadro, que recusa: a pab-ft-031 não está impedida (e o git do teste é de mentira)
  } finally { q.fechar(); await q.fechou; }
});

test("rastro: quem cadastrou, triou e refinou sai da obs e entra na timeline, com o relator como quem pediu", () => {
  const obs = "origem chamado 9 · cadastro por bia em 2026-11-02 · triagem por ana em 2026-11-03 · refinamento por caio em 2026-11-05";
  assert.deepEqual(rastroDe(obs), { cadastro: { quem: "bia", data: "2026-11-02" }, triagem: { quem: "ana", data: "2026-11-03" }, refinamento: { quem: "caio", data: "2026-11-05" }, cancelamento: null });
  assert.deepEqual(rastroDe("nota livre"), { cadastro: null, triagem: null, refinamento: null, cancelamento: null });
  const tl = timelineDe({ linha: { relator: "externo: financeiro", entrou_em: "2026-11-02", obs }, card: { id: "pab-ft-001", status: "aceita" }, sprints: [], documentos: [] });
  assert.deepEqual(tl.map((g) => [g.data, g.eventos.map((e) => `${e.quem} ${e.texto}${e.nota ? ` (${e.nota})` : ""}`)]), [
    ["2026-11-05", ["caio fez o **refinamento** do item"]], ["2026-11-03", ["ana fez a **triagem** do item"]],
    ["2026-11-02", ["bia cadastrou o item no backlog (pedido por externo: financeiro · origem chamado 9)"]]]);
  const fim = timelineDe({ linha: { obs: "cancelamento por ana em 2026-11-09" }, card: { id: "pab-ft-001", status: "cancelada", motivo: { texto: "sem valor", desde: "2026-11-09" } }, sprints: [], documentos: [] });
  assert.deepEqual(fim[0].eventos.map((e) => [e.quem, e.texto, e.nota]), [["ana", "item **cancelado**", "sem valor"]]);
  // sem a anotação, o cadastro segue com o relator e a data de entrada
  assert.equal(timelineDe({ linha: { relator: "rui", entrou_em: "2026-11-02", obs: "" }, card: { id: "pab-ft-001", status: "nova" }, sprints: [], documentos: [] })[0].eventos[0].quem, "rui");
});

// ---------- as abas ELM e Spec ----------

test("markdown do leitor: títulos de todos os níveis, lista numerada, fio, a quebra do ELM e a linha com | sem tabela", () => {
  const h = mdParaHtml("# Design\n## Why\ntexto \\\nsegue\n\n1. um <b>\n2. dois\n   continua\n\n3) três\n- [x] 1. feita\n  - nota da tarefa\n---\n#### Scenario: x\n```json\n{\"a\": \"<x>\"}\n```", null, { documento: true });
  assert.equal(h, '<h2>Design</h2>\n<h3>Why</h3>\n<p>texto<br>segue</p>\n<ol><li>um &#60;b&#62;</li><li>dois continua</li></ol>\n<ol start="3"><li>três</li></ol>\n<ul><li>☑ 1. feita</li><li>nota da tarefa</li></ul>\n<hr>\n<h5>Scenario: x</h5>\n<pre>{&#34;a&#34;: &#34;&#60;x&#62;&#34;}</pre>');
  // fora do leitor nada muda: o `#` e o `1.` seguem como texto da seção
  assert.equal(mdParaHtml("# não é título\n1. um\n2. dois"), "<p># não é título<br>1. um<br>2. dois</p>");
  // a linha que começa com | sem a linha |---| embaixo é texto (antes, o conversor não saía dela)
  assert.equal(mdParaHtml("| a | b |\nsegue\n| c |"), "<p>| a | b |<br>segue</p>\n<p>| c |</p>");
});

test("os Artefatos afetados da ficha", () => {
  assert.deepEqual(artefatosAfetados(modeloJson("ficha", "sa-refinar/ficha.md", 2)), [{ id: "REG-2101", acao: "altera", versao: "2026-10-12T14:03" }, { id: "MSG-desconto-02", acao: "inclui", versao: null }]);
  assert.deepEqual(artefatosAfetados(undefined), []);
});

test("CT.csv: o separador ;, o campo entre aspas com quebra de linha e aspas dobradas, o BOM e a linha vazia", () => {
  const csv = "﻿Tipo;Resumo;Responsável;Descrição\nCaso de Teste;pab-ft-031 CT-01 - Limita;caio.reis;\"OBJETIVO:\nLimitar; em \"\"10%\"\"\n\nPASSOS:\n1. pagar\"\n\nCaso de Teste;pab-ft-031 CT-02 - Não muda;caio.reis;\"x\"\n";
  assert.deepEqual(lerCsv(csv), { cab: ["Tipo", "Resumo", "Responsável", "Descrição"], linhas: [["Caso de Teste", "pab-ft-031 CT-01 - Limita", "caio.reis", 'OBJETIVO:\nLimitar; em "10%"\n\nPASSOS:\n1. pagar'], ["Caso de Teste", "pab-ft-031 CT-02 - Não muda", "caio.reis", "x"]] });
  assert.deepEqual([lerCsv(""), lerCsv("a,b\r\n1,2\r\n")], [{ cab: [], linhas: [] }, { cab: ["a", "b"], linhas: [["1", "2"]] }]);
});

const ELM = (campos, corpo) => `---\n${campos}\n---\n${corpo}\n`;
const FICHA_ELM = { ...FICHA, artefatos_afetados: FICHA.artefatos_afetados.flatMap((a) => (a.requisito !== "MSG-desconto-02" ? [a]
  : [{ requisito: "GL-ft031-01", acao: "inclui" }, { requisito: "HF-1880", acao: "altera", versao: "2026-10-30T09:15" }, { requisito: "EL-0977", acao: "exclui", versao: "2026-09-01T08:00" }])) };
const CT_CSV = "﻿Tipo;Resumo;Responsável;Descrição\nCaso de Teste;pab-ft-031 CT-01 - Limita;caio.reis;\"OBJETIVO:\nLimitar <b>o</b> desconto\"\nCaso de Teste;pab-ft-031 CT-02 - Não muda;caio.reis;\"x\"\n";
// os requisitos na pasta da fatia (a branch base) e o plano na worktree do item, num projeto Kiro com ELM; as specs do
// OpenSpec da pab-ft-036 (aberta) e da pab-ft-030 (arquivada)
const DELA = ".sabia/planejamento/fatias/pab-ft-031-limitar-desconto-pontualidade", REQS = `${DELA}/requisitos`, KIRO = ".kiro/specs/pab-ft-031-limitar", WT = `.sabia/local/wt/pab-ft-031/${KIRO}`, WTF = `.sabia/local/wt/pab-ft-031/${DELA}`;
const COM_SPEC = {
  ...ARQUIVOS,
  ".sabia/config/agentes.json": { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], alvos: ["kiro"], elm: { pa: "cobranca" } },
  ".sabia/planejamento/fatias/pab-ft-031-limitar-desconto-pontualidade/pab-ft-031-limitar-desconto-pontualidade.json": FICHA_ELM,
  [`${REQS}/REG-2101-limite-saque.md`]: ELM("type: Regra\ntitle: Limite de saque <diário>\nstatus: stable\nverified: {by: human:bia.lima, at: 2026-12-01}\nsources: [{id: D-01}, {id: REG-2101}]", "**Regra:** O teto é de 10% \\\nda parcela.\n\n**1. Perfis**\n\n| Perfil | Teto |\n|---|---|\n| Padrão | 10% |\n\n1. primeiro\n2. segundo <script>alert(1)</script>"),
  [`${REQS}/GL-ft031-01-teto.md`]: ELM("type: Termo\ntitle: Teto\nstatus: draft\nsources: [{id: D-02}]", "**Termo:** teto"),
  [`${REQS}/HF-1880-sacar-em-caixa.md`]: ELM("type: História de Usuário\ntitle: Sacar em caixa\nstatus: stable\nsources: [{id: HF-1880}]", "**Narrativa:** como cliente"),
  [`${REQS}/MSG-ep03-02-limite-atingido.md`]: ELM("type: Mensagem\ntitle: Limite atingido\nstatus: draft", "**Texto:** limite"),
  [`${REQS}/notas.md`]: "sem frontmatter\n",
  [`${REQS}/leia.txt`]: "não é .md",
  [`${DELA}/status.json`]: { id: "pab-ft-031", titulo: "x", publicacao: "publicada" },  // perde para o da worktree
  [`${WTF}/status.json`]: { id: "pab-ft-031", titulo: "x", trilha: "rapida", autonomia: "IA supervisionada", fase: "implementando", publicacao: "pendente" },
  [`${WT}/requirements.md`]: "# Requirements\n\n## Requirement 1\n\n1. WHEN o desconto passa do teto THE SYSTEM SHALL limitar\n",
  [`${WT}/design.md`]: "# Design\n\nx\n",
  [`${WT}/tasks.md`]: "# Tasks\n\n- [x] 1. Teste do teto\n- [X] 2. Regra\n  - [ ] 2.1 Mensagem\n  - _Requirements: 1.1_\n",
  [`${WT}/notas-do-dev.md`]: "livre\n",
  [`${WT}/.config.kiro`]: "{}",
  [`${WTF}/CT.csv`]: CT_CSV,
  "openspec/changes/pab-ft-036-total-rodape/proposal.md": "## Why\nporque sim\n",
  "openspec/changes/pab-ft-036-total-rodape/tasks.md": "## 1. Rodapé\n\nsem caixa\n",
  "openspec/changes/pab-ft-036-total-rodape/specs/rodape/spec.md": "## ADDED Requirements\n\n### Requirement: Total\n\n#### Scenario: soma\n",
  "openspec/changes/pab-ft-036-total-rodape/specs/rodape/notas.md": "não é delta",
  ".sabia/planejamento/fatias/pab-ft-036-total-rodape/CT.csv": "Cenário;Resultado\nCT-01;aceito\nCT-02;rejeitado\nCT-03;aceito\n",
  "openspec/changes/pab-ft-0360-outra/proposal.md": "não é a pab-ft-036",
  "openspec/changes/archive/2026-11-18-pab-ft-030-calcular/proposal.md": "## Why\nx\n",
  "openspec/changes/archive/2026-11-18-pab-ft-030-calcular/specs/desconto/spec.md": "## ADDED Requirements\n",
};

test("dados das abas ELM e Spec: os estados, o sem arquivo, o arquivo fora da ficha, a spec em Kiro e em OpenSpec e a aba que não existe", () => {
  const proj = escrever(path.join(raiz, "esp"), COM_SPEC);
  fs.writeFileSync(path.join(proj, WTF, "research.md"), "# Research\n" + "x".repeat(LIMITE_ARQUIVO));  // grande: não vai embutido
  let comLink = true;  // o link para fora do projeto não é lido (sem permissão de criar link, o teste segue sem ele)
  try { fs.writeFileSync(path.join(raiz, "fora.md"), "segredo de fora"); fs.symlinkSync(path.join(raiz, "fora.md"), path.join(proj, WT, "bugfix.md")); fs.symlinkSync(path.join(raiz, "fora.md"), path.join(proj, REQS, "REG-9999-de-fora.md")); } catch { comLink = false; }
  const d = dadosDe(proj, "pab-ft-031"), e = d.elm, s = d.spec;
  // os requisitos: na ordem dos Artefatos afetados, depois os que a ficha não cita; o nome fora do padrão não entra
  assert.deepEqual(e.arquivos.map((a) => [a.id, a.arquivo, a.acao, a.versao, a.estado]), [
    ["REG-2101", "REG-2101-limite-saque.md", "altera", "2026-10-12T14:03", "aprovado"], ["GL-ft031-01", "GL-ft031-01-teto.md", "inclui", null, "rascunho"],
    ["HF-1880", "HF-1880-sacar-em-caixa.md", "altera", "2026-10-30T09:15", "vigente"], ["EL-0977", null, "exclui", "2026-09-01T08:00", "sem-arquivo"],
    ["MSG-ep03-02", "MSG-ep03-02-limite-atingido.md", null, null, "rascunho"]]);
  const reg = e.arquivos[0];
  assert.deepEqual([reg.titulo, reg.aprovado, reg.tipo, reg.fontes, reg.publicado, reg.caminho, reg.grande], ["Limite de saque <diário>", { por: "bia.lima", em: "2026-12-01" }, "Regra", ["D-01", "REG-2101"], null, `${REQS}/REG-2101-limite-saque.md`, false]);
  assert.ok(reg.texto.startsWith("**Regra:**") && !reg.texto.includes("sources"), "o frontmatter não entra no corpo");
  assert.deepEqual([e.resumo, e.publicacao, e.pastas], [{ arquivos: 4, aprovados: 1, vigentes: 1, rascunho: 2, sem_arquivo: 1 }, "pendente", [{ caminho: REQS, origem: "projeto" }]]);
  // a spec em Kiro: os .md da raiz da pasta (a worktree vale primeiro) e o CT.csv, na ordem do fluxo; o .config.kiro fica fora
  assert.deepEqual(s.arquivos.map((a) => [a.nome, a.arquivo, a.origem, a.resumo]), [["Pesquisa", "research.md", "worktree", null], ["Requisitos", "requirements.md", "worktree", null], ["Design", "design.md", "worktree", null],
    ["Tarefas", "tasks.md", "worktree", "2 de 3 marcadas"], ["Status", "status.json", "worktree", null], ["notas-do-dev", "notas-do-dev.md", "worktree", null], ["Casos de teste", "CT.csv", "worktree", "2 casos"]]);
  assert.deepEqual(s.pastas, [{ caminho: WTF, origem: "worktree" }, { caminho: WT, origem: "worktree" }]);
  assert.deepEqual([s.arquivos[0].grande, s.arquivos[0].texto, s.arquivos[0].linhas, s.arquivos[0].bytes > LIMITE_ARQUIVO, s.arquivos[2].linhas, s.arquivos.at(-1).formato], [true, null, null, true, 3, "csv"]);
  if (comLink) assert.ok(!JSON.stringify(d).includes("segredo de fora") && !s.arquivos.some((a) => a.arquivo === "bugfix.md") && !e.arquivos.some((a) => a.id === "REG-9999"));
  // a spec em OpenSpec: a proposta, o delta de cada capacidade, as tarefas (sem caixa, sem resumo) e o CT.csv com a coluna Resultado
  const os = dadosDe(proj, "pab-ft-036");
  assert.deepEqual(os.spec.arquivos.map((a) => [a.nome, a.arquivo, a.resumo]), [["Proposta", "proposal.md", null], ["Delta · rodape", "specs/rodape/spec.md", null], ["Tarefas", "tasks.md", null], ["Casos de teste", "CT.csv", "2 aceito · 1 rejeitado"]]);
  assert.deepEqual([os.spec.pastas, os.elm], [[{ caminho: ".sabia/planejamento/fatias/pab-ft-036-total-rodape", origem: "projeto" }, { caminho: "openspec/changes/pab-ft-036-total-rodape", origem: "projeto" }], null]);  // sem ficha, sem aba Requisitos
  // a spec arquivada do item concluído
  const arq = dadosDe(proj, "pab-ft-030").spec;
  assert.deepEqual([arq.pastas, arq.arquivos.map((a) => a.arquivo)], [[{ caminho: "openspec/changes/archive/2026-11-18-pab-ft-030-calcular", origem: "arquivada" }], ["proposal.md", "specs/desconto/spec.md"]]);
  // sem pasta de spec, sem aba; o épico e a sustentação nunca têm
  for (const id of ["pab-ft-039", "pab-ep-03", "pab-at-011"]) assert.deepEqual([dadosDe(proj, id).elm, dadosDe(proj, id).spec], [null, null], id);
  assert.deepEqual(especificacaoDe(proj, { id: "pab-ft-031", tipo: "épico" }, d.documentos, { comElm: true }), { elm: null, spec: null });
  // sem a chave elm no agentes.json e sem arquivo, os Artefatos afetados não viram "sem arquivo"
  const semElm = dadosDe(escrever(path.join(raiz, "esp-sem-elm"), ARQUIVOS), "pab-ft-031");
  assert.deepEqual([semElm.elm, semElm.spec.arquivos.map((a) => a.arquivo)], [null, ["status.json"]]);
  // com ELM e ainda sem a pasta: todos os artefatos afetados sem arquivo
  const soFicha = dadosDe(escrever(path.join(raiz, "esp-so-ficha"), { ...ARQUIVOS, ".sabia/config/agentes.json": { equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "develop" }], elm: {} } }), "pab-ft-031").elm;
  assert.deepEqual([soFicha.resumo, soFicha.pastas, soFicha.arquivos.map((a) => a.estado)], [{ arquivos: 0, aprovados: 0, vigentes: 0, rascunho: 0, sem_arquivo: 2 }, [], ["sem-arquivo", "sem-arquivo"]]);
});

test("página do item: as abas ELM e Spec com a contagem, as linhas, o conteúdo escapado no leitor e o item sem elas", () => {
  const proj = escrever(path.join(raiz, "esp-pag"), COM_SPEC);
  fs.writeFileSync(path.join(proj, WTF, "research.md"), "# Research\n" + "x".repeat(LIMITE_ARQUIVO));
  const html = paginaItem(dadosDe(proj, "pab-ft-031"), "tok");
  // as abas novas entre a Ficha e a Timeline, cada uma com a contagem de arquivos
  assert.match(html, /data-aba="doc" aria-pressed="true">Ficha<\/button><button type="button" data-aba="elm" aria-pressed="false">Requisitos<b>4<\/b><\/button><button type="button" data-aba="spec" aria-pressed="false">Spec<b>7<\/b><\/button><button type="button" data-aba="comentarios" aria-pressed="false">Comentários<b>—<\/b><\/button><button type="button" data-aba="timeline"/);
  for (const pedaco of ['<div class="painel" data-painel="elm" hidden>', '<div class="painel" data-painel="spec" hidden>', '<dialog id="leitor" aria-labelledby="l-tit">', `<code>${REQS}/</code> · na pasta do projeto, na branch <code>develop</code>`, `<code>${WT}/</code> · na worktree do item`,
    "<span><b>4</b> arquivos</span>", "<b>1</b> aprovado</span>", "<b>1</b> vigente</span>", "<b>2</b> em rascunho</span>", "<b>1</b> sem arquivo</span>", "<span>Publicação: <b>pendente</b></span>",
    '<span class="arq-id">REG-2101</span><span class="arq-tit"><b>Limite de saque &#60;diário&#62;</b><small>REG-2101-limite-saque.md</small></span><span class="arq-acao altera">altera</span>', "Aprovado<small>Bia Lima · 01/12/2026</small>",
    '<span class="arq-acao inclui">inclui</span>', "Rascunho<small>falta a aprovação do especificador</small>", "Vigente<small>o original do commit de referência</small>",
    '<div class="arq-l falta"><span class="arq-id">EL-0977</span><span class="arq-tit"><b>Está nos Artefatos afetados da ficha, ainda sem arquivo</b>', '<span class="arq-acao exclui">exclui</span>', "Sem arquivo</span>",
    '<span class="arq-id">MSG-ep03-02</span>', '<span class="arq-acao sem" title="Fora dos Artefatos afetados da ficha">—</span>', 'data-titulo="REG-2101 · Limite de saque &#60;diário&#62;" data-arquivo=".sabia/planejamento/fatias/pab-ft-031-limitar-desconto-pontualidade/requisitos/REG-2101-limite-saque.md"',
    // o leitor do requisito: a linha de metadados no lugar do frontmatter e o corpo formatado
    '<template><p class="l-meta"><span>Tipo <b>Regra</b></span><span>Ação <b>altera</b></span><span>Versão de referência <b>12/10/2026 14:03</b></span><span>Fontes <b>D-01 · REG-2101</b></span></p><p><b>Regra:</b> O teto é de 10%<br>da parcela.</p>',
    "<table><thead><tr><th>Perfil</th><th>Teto</th></tr></thead>", "<ol><li>primeiro</li><li>segundo &#60;script&#62;alert(1)&#60;/script&#62;</li></ol></template>",
    // a spec: o nome, o arquivo com as linhas, o resumo que o arquivo dá, o CT.csv em tabela e o arquivo grande
    '<span class="arq-tit"><b>Tarefas</b><small>tasks.md · 6 linhas</small></span><span class="arq-est">2 de 3 marcadas</span>', '<span class="arq-tit"><b>Casos de teste</b><small>CT.csv</small></span><span class="arq-est">2 casos</span>',
    "<template><table><thead><tr><th>Tipo</th><th>Resumo</th><th>Responsável</th><th>Descrição</th></tr></thead><tbody><tr><td>Caso de Teste</td><td>pab-ft-031 CT-01 - Limita</td><td>caio.reis</td><td>OBJETIVO:<br>Limitar &#60;b&#62;o&#60;/b&#62; desconto</td></tr>",
    "<template><h2>Requirements</h2>\n<h3>Requirement 1</h3>\n<ol><li>WHEN o desconto passa do teto THE SYSTEM SHALL limitar</li></ol></template>", `Arquivo grande (${Math.round((LIMITE_ARQUIVO + 11) / 1024)} KB): abra no editor, em <code>${WTF}/research.md</code>.`])
    assert.ok(html.includes(pedaco), pedaco);
  assert.ok(!html.includes("<script>alert(1)") && !html.includes("<diário>") && !html.includes("sources:") && !html.includes("x".repeat(1000)));
  assert.equal(html.match(/class="arq-l" data-ler/g).length, 4 + 7);  // uma linha que abre o leitor por arquivo; o "sem arquivo" não abre
  // a página pela rede mostra as mesmas abas (só leitura)
  assert.ok(paginaItem(dadosDe(proj, "pab-ft-031", { local: false, clis: [] })).includes('data-aba="elm"'));
  // OpenSpec, sem requisito: só a aba Spec; o item sem pasta, o épico e a sustentação seguem com as duas abas de sempre
  const os = paginaItem(dadosDe(proj, "pab-ft-036"));
  assert.ok(os.includes('data-aba="spec" aria-pressed="false">Spec<b>4</b>') && os.includes("<b>Delta · rodape</b><small>specs/rodape/spec.md · 5 linhas</small>") && os.includes('<span class="arq-est">2 aceito · 1 rejeitado</span>') && !os.includes('data-aba="elm"') && os.includes('id="leitor"'));
  assert.ok(paginaItem(dadosDe(proj, "pab-ft-030")).includes("<code>openspec/changes/archive/2026-11-18-pab-ft-030-calcular/</code> · spec arquivada"));
  for (const id of ["pab-ft-039", "pab-ep-03", "pab-at-011"]) { const p = paginaItem(dadosDe(proj, id)); assert.ok(!p.includes('data-aba="elm"') && !p.includes('data-aba="spec"') && !p.includes('<dialog id="leitor"') && p.includes('data-aba="timeline"'), id); }
});

test("protótipos: as versões da pasta da fatia, a imagem servida só do item, o HTML isolado e a aba com o leitor", async () => {
  const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
  const proj = escrever(path.join(raiz, "proto"), { ...ARQUIVOS, [`${DELA}/prototipos/v1/index.html`]: "<!DOCTYPE html><script>alert(1)</script>", [`${DELA}/prototipos/v2/notas.txt`]: "não entra" });
  fs.mkdirSync(path.join(proj, DELA, "prototipos/v2"), { recursive: true });
  for (const f of ["v1/01-lista.png", "v2/01-lista.png", "v2/02-exportar.png", "03-ajuste.png"]) fs.writeFileSync(path.join(proj, DELA, "prototipos", f), png);
  // o link sai do projeto para um vizinho de nome parecido: o começo igual do caminho não basta
  let comLink = true;
  try { fs.writeFileSync(path.join(raiz, "proto-fora.png"), png); fs.symlinkSync(path.join(raiz, "proto-fora.png"), path.join(proj, DELA, "prototipos/v2/fora.png")); } catch { comLink = false; }
  const d = dadosDe(proj, "pab-ft-031");
  assert.deepEqual(d.prototipos.versoes.map((v) => [v.versao, v.arquivos.map((a) => a.arquivo)]), [[null, ["03-ajuste.png"]], ["v2", ["01-lista.png", "02-exportar.png"]], ["v1", ["01-lista.png", "index.html"]]]);
  assert.deepEqual(d.prototipos.pastas, [{ caminho: `${DELA}/prototipos`, origem: "projeto" }]);
  // a página: a aba com as versões numeradas, a miniatura que abre no leitor e o HTML numa aba nova
  const html = paginaItem(d);
  assert.ok(html.includes('data-aba="prototipos" aria-pressed="false">Protótipos<b>2</b>'));
  assert.ok(html.includes(`<img src="/item/pab-ft-031/arquivo?c=${encodeURIComponent(`${DELA}/prototipos/v2/02-exportar.png`)}"`));
  assert.ok(html.includes('class="proto-arq"') && html.includes('target="_blank"') && !html.includes("alert(1)"));
  // a rota: só arquivo da lista do item; a imagem com nosniff, o HTML com sandbox sem allow-same-origin
  const porta = await new Promise((r) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
  const q = await abrirQuadro({ projeto: proj, exec: execDe("caio.reis@x"), log: () => {}, porta, agora: AGORA, terminal: { detectar: () => ({ disponivel: false, motivo: "nao-encontrado" }), clis: CLIS } });
  try {
    const pega = (c) => fetch(`${q.url}item/pab-ft-031/arquivo?c=${encodeURIComponent(c)}`);
    const img = await pega(`${DELA}/prototipos/v2/01-lista.png`);
    assert.deepEqual([img.status, img.headers.get("content-type"), img.headers.get("x-content-type-options")], [200, "image/png", "nosniff"]);
    assert.deepEqual(Buffer.from(await img.arrayBuffer()), png);
    const pag = await pega(`${DELA}/prototipos/v1/index.html`);
    assert.equal(pag.status, 200);
    assert.match(pag.headers.get("content-security-policy"), /^sandbox allow-scripts;/);
    assert.ok(!pag.headers.get("content-security-policy").includes("allow-same-origin"));
    for (const c of [`${DELA}/prototipos/v2/notas.txt`, `${DELA}/prototipos/../ficha.md`, ".sabia/planejamento/backlog.md", `${DELA}/prototipos/v2/fora.png`, "../fora.png"]) assert.equal((await pega(c)).status, 404, c);
    if (comLink) assert.ok(!d.prototipos.versoes.flatMap((v) => v.arquivos).some((a) => a.arquivo === "fora.png"));
  } finally { q.fechar(); await q.fechou; }
  // o épico: a pasta do planejamento; o item sem protótipo não tem a aba
  const ep = escrever(path.join(raiz, "proto"), { ".sabia/planejamento/prototipos/pab-ep-03-saque/v1/01-tela.png": "x" });
  assert.equal(dadosDe(ep, "pab-ep-03").prototipos?.versoes[0].arquivos[0].caminho, ".sabia/planejamento/prototipos/pab-ep-03-saque/v1/01-tela.png");
  assert.equal(dadosDe(escrever(path.join(raiz, "sem-proto"), ARQUIVOS), "pab-ft-031").prototipos, null);
});

test("página do item: na aba Spec, a worktree ganha da base também com o status ainda na pasta da spec; nos protótipos, que vão à base, a base ganha", async () => {
  const { prototiposDe } = await import("./item/arquivos.mjs");
  const p = path.join(raiz, "ordem-wt"), por = (f, t) => { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), t); };
  const F = ".sabia/planejamento/fatias/pab-ft-001-x", W = ".sabia/local/wt/pab-ft-001";
  por(`${F}/pab-ft-001-x.json`, "{}\n"); por(`${F}/research.md`, "# base velha\n"); por(`${W}/.kiro/specs/pab-ft-001-x/research.md`, "# worktree nova\n");
  por(`${F}/prototipos/v1/tela.png`, "base"); por(`${W}/${F}/prototipos/v1/tela.png`, "worktree velha");
  const card = { id: "pab-ft-001", tipo: "fatia" };
  const r = especificacaoDe(p, card, [], { plan: ".sabia/planejamento" }).spec.arquivos.find((a) => a.arquivo === "research.md");
  assert.deepEqual([r.caminho, r.origem], [`${W}/.kiro/specs/pab-ft-001-x/research.md`, "worktree"]);
  const v = prototiposDe(p, card, ".sabia/planejamento").versoes.flatMap((x) => x.arquivos);
  assert.deepEqual(v.map((a) => [a.caminho, a.origem]), [[`${F}/prototipos/v1/tela.png`, "projeto"]]);
});
