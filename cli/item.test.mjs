// node --test   (nesta pasta)
// A página do item do quadro (item.mjs): os documentos, a timeline, os dados e as rotas, com um projeto sintético.
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { emLinha, itemDoProjeto, lerDocumento, lerFicha, mdParaHtml, paginaItem, rastroDe, timelineDe } from "./item.mjs";
import { abrirPainel as abrirQuadro } from "./painel.mjs";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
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
const modelo = (rel) => fs.readFileSync(path.join(REPO, "template", rel), "utf8").match(/```markdown\n([\s\S]*?)\n```/)[1];

test("ficha: o modelo do framework é lido inteiro — Aprovado, campos, regras, cenários, Em aberto, Decisões e DoR", () => {
  const f = lerFicha(modelo("sa-refinar/ficha.md"));
  assert.equal(f.titulo, "FT-031 · Limitar o desconto de pontualidade");
  assert.deepEqual(f.aprovado, { usuario: "ana.souza", data: "2026-10-15", anuencia: null });
  assert.deepEqual(f.campos, { Tipo: "fatia", Pai: "EP-03", "Especificação": "IA supervisionada" });
  assert.deepEqual(f.secoes.map((s) => s.titulo), ["Entrada", "Objetivo", "Regras", "Cenários", "Não muda", "Artefatos afetados", "Em aberto", "Decisões", "DoR"]);
  assert.deepEqual(f.regras, [{ n: "R1", texto: "O desconto de pontualidade nunca passa de 10% do valor da parcela", fonte: "D-01" }, { n: "R2", texto: "O teto vale por parcela, não por contrato", fonte: "D-02" }]);
  assert.deepEqual(f.cenarios.map((c) => ({ ...c })), [
    { n: "CT-01", titulo: "Desconto acima do teto é limitado", dado: "uma parcela de R$ 1.000,00 com desconto de pontualidade calculado em R$ 150,00", quando: "o pagamento é feito até o vencimento", entao: "o desconto aplicado é de R$ 100,00" },
    { n: "CT-02", titulo: "Desconto abaixo do teto não muda", dado: "uma parcela de R$ 1.000,00 com desconto de pontualidade calculado em R$ 50,00", quando: "o pagamento é feito até o vencimento", entao: "o desconto aplicado é de R$ 50,00" }]);
  assert.deepEqual(f.em_aberto, [{ Pergunta: "O teto vale para contratos renegociados?", "Para quem": "ana.souza", Bloqueia: "CT-02" }]);
  assert.deepEqual(f.decisoes.map((d) => [d["D-nn"], d.Quem, d.Quando]), [["D-01", "ana.souza (P.O.)", "2026-10-15"], ["D-02", "ana.souza (P.O.)", "2026-10-15"]]);
  assert.deepEqual([f.dor.length, f.dor.filter((d) => d.ok).length, f.dor[5]], [10, 9, { ok: false, texto: "com ELM, arquivos de elm/ aprovados pelo especificador" }]);
});

test("documentos: o pitch, o PRD e o registro dos modelos; o Aprovado vazio, com anuência e ausente", () => {
  const pitch = lerDocumento(modelo("sa-refinar/pitch.md"));
  assert.deepEqual([pitch.titulo, pitch.aprovado, pitch.secoes.length], ["EP-04 · Renegociação de dívidas pelo app", null, 8]);
  const prd = lerFicha(modelo("sa-prd/prd.md").replace("**Aprovado:** <usuario> · <AAAA-MM-DD> | —", "**Aprovado:** bia.lima · 2026-11-03 · anuência de ana.souza"));
  assert.deepEqual(prd.aprovado, { usuario: "bia.lima", data: "2026-11-03", anuencia: "ana.souza" });
  assert.ok(prd.secoes.some((s) => s.titulo === "Requisitos") && prd.decisoes.length === 1);
  const reg = lerDocumento(modelo("sa-atender/registro.md"));
  assert.equal(reg.aprovado, undefined);  // o registro não tem Aprovado
  assert.deepEqual(reg.campos, { Categoria: "AT (Atendimento)", Origem: "chamado 4521", "Pedido por": "área de segurança", Prazo: "2026-10-16", "Responsável": "joao.lima" });
  // fora do modelo, nada falha: vira texto da seção
  const solto = lerFicha("sem título\n\n## Regras\ntexto corrido, sem R1\n\n## Outra\n| a | b |\n");
  assert.deepEqual([solto.titulo, solto.regras, solto.cenarios, solto.dor, solto.secoes[0].texto], [null, [], [], [], "texto corrido, sem R1"]);
  assert.deepEqual(lerFicha("").secoes, []);
});

test("markdown para HTML: escapa tudo, desenha lista, caixa de marcar, tabela, código e os ids com link", () => {
  assert.equal(emLinha('<img src=x onerror=alert(1)> **forte** `cod<i>go`'), "&#60;img src=x onerror=alert(1)&#62; <b>forte</b> <code>cod&#60;i&#62;go</code>");
  assert.equal(emLinha("depende da FT-030 e da FT-999", new Set(["FT-030"])), 'depende da <a href="/item/FT-030">FT-030</a> e da FT-999');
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
const FICHA = modelo("sa-refinar/ficha.md").replace("2026-10-15\n**Tipo", "2026-11-18\n**Tipo");
const ARQUIVOS = {
  ".sabia/config/agentes.json": { branch_base: "develop", alvos: ["kiro"] },
  ".sabia/planejamento/equipe.json": { membros: [{ nome: "Ana Souza", usuario: "ana.souza", produto: true }, { nome: "Bia Lima", usuario: "bia.lima", especificador: true }, { nome: "Caio Reis", usuario: "caio.reis", desenvolvedor: true }] },
  ".sabia/planejamento/backlog.md": "# Backlog\n\n" + CAB
    + "| EP-03 | Desconto <b>de</b> pontualidade | épico | fatiado | | | | | ana.souza | | | | 2026-10-20 | |\n"
    + "| FT-030 | Calcular o desconto | fatia | concluida | | M | caio.reis | EP-03 | ana.souza | | | | 2026-10-28 | 2026-11-18 |\n"
    + "| FT-031 | Limitar o desconto de pontualidade | fatia | em-andamento | | M | caio.reis | EP-03 | ana.souza | 4512 | | impedida 2026-11-25 a 2026-11-26: homologação fora do ar · veio de EP-03 | 2026-10-28 | |\n"
    + "| FT-036 | Total no rodapé | fatia | elegivel | | P | | | bia.lima | | | origem review 2026/Sprint 03 | 2026-11-20 | |\n"
    + "| FT-039 | Avisar por e-mail | fatia | impedida | | M | | EP-03 | ana.souza | | servidor em migração · por externo: infra · desde 2026-11-27 · até 2026-12-10 · de aceita | | 2026-10-28 | |\n"
    + "| EP-04 | Renegociação | épico | em-especificacao | | | | | ana.souza | | | | 2026-11-10 | |\n"
    + "| AT-011 | Reprocessar os boletos | sustentação | em-andamento | | | caio.reis | | externo: cobrança | | | | 2026-11-24 | |\n",
  ".sabia/planejamento/sprints/2026/sprint-03.md": "# 2026/Sprint 03 · 2026-11-09 → 2026-11-20\n\n**Meta:** m\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n"
    + "| FT-031 | especificação | bia.lima | ESP 4520 | 2026-11-16 | 2026-11-18 |\n| FT-030 | desenvolvimento | caio.reis | | 2026-11-11 | 2026-11-18 |\n\n## Review\n\n- FT-031 · sem feedback\n- FT-030 · cliente aprovou o cálculo — por Ana Souza\n- ideia ou necessidade · total no rodapé (FT-036)\n\n## Retro\n\n- FT-030 · isto é da retro, não da review\n",
  ".sabia/planejamento/sprints/2026/sprint-04.md": "# 2026/Sprint 04 · 2026-11-23 → 2026-12-04\n\n**Meta:** m\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n"
    + "| FT-031 | desenvolvimento | caio.reis | DEV 4530 | 2026-11-24 | |\n| FT-036 | desenvolvimento | — | | | |\n| EP-04 | especificação | bia.lima | | 2026-11-12 | |\n| AT-011 | atendimento | caio.reis | | 2026-11-25 | |\n",
  ".sabia/planejamento/fatias/FT-031-limitar-desconto-pontualidade.md": FICHA,
  ".sabia/planejamento/fatias/FT-0310-outra.md": "# FT-0310 · não é a FT-031\n",
  ".sabia/planejamento/epicos/EP-03-desconto/pitch.md": "# EP-03 · Desconto\n\n**Aprovado:** ana.souza · 2026-10-22\n\n## Problema\nQuem paga em dia não tem vantagem.\n",
  ".sabia/planejamento/epicos/EP-03-desconto/prd.md": "# PRD — EP-03 Desconto\n**Aprovado:** ana.souza · 2026-10-27\n\n## Problema\n\nx\n\n## Decisões\n\n| D-nn | Decisão | Por quê | Quem | Quando | Fonte |\n|---|---|---|---|---|---|\n| D-02 | O desconto aparece no comprovante | transparência | Ana Souza (P.O.) | 2026-10-26 | conversa |\n",
  ".sabia/planejamento/epicos/EP-04-renegociacao/pitch.md": "# EP-04 · Renegociação\n\n**Aprovado:** ana.souza · 2026-11-12\n\n## Problema\nx\n",
  ".sabia/planejamento/epicos/EP-04-renegociacao/prd.md": "# PRD — EP-04 Renegociação\n**Aprovado:** —\n\n## Problema\n\nx\n",
  ".sabia/planejamento/sustentacao/AT-011-reprocessar-boletos.md": "# AT-011 · Reprocessar os boletos\n\n**Categoria:** AT (Atendimento) · **Origem:** pedido · **Responsável:** caio.reis\n\n## Pedido\nx\n\n## Atividade\n- 2026-11-25 · levantou os 212 boletos · próximo: reprocessar\n- 2026-11-27 · reprocessou em homologação · próximo: —\n",
  // a Fase da FT-031 vem do status.md (aqui, o da worktree do autopilot, que o status.mjs já lê)
  ".sabia/local/wt/FT-031/.kiro/specs/ft-031-limitar/status.md": "# FT-031\n\n| Campo | Valor |\n|---|---|\n| Trilha | rapida |\n| Autonomia | IA supervisionada |\n| Fase | implementando |\n| MR | — |\n",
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
  const d = dadosDe(proj, "FT-031");
  assert.deepEqual([d.versao, d.item.id, d.item.coluna, d.item.fase, d.item.relator, d.item.ib, d.pai], [1, "FT-031", "implementando", "implementando", "ana.souza", "4512", { id: "EP-03", titulo: "Desconto <b>de</b> pontualidade" }]);
  assert.deepEqual(d.tarefas.map((t) => [t.sprint, t.trabalho, t.responsavel, t.iniciada_em, t.concluida_em]), [["2026/Sprint 04", "desenvolvimento", "caio.reis", "2026-11-24", null], ["2026/Sprint 03", "especificação", "bia.lima", "2026-11-16", "2026-11-18"]]);
  assert.equal(d.em_curso.trabalho, "desenvolvimento");
  assert.deepEqual(d.documentos.map((x) => [x.tipo, x.arquivo, x.regras.length]), [["ficha", ".sabia/planejamento/fatias/FT-031-limitar-desconto-pontualidade.md", 2]]);  // FT-0310 não é a FT-031
  assert.deepEqual([d.passo.caso, d.passo.dispara.ok, d.passo.troca_branch, d.passo.alternativas.map((a) => a.caso)], ["codificar", true, true, ["consultar"]]);
  assert.deepEqual(d.passo.comandos, { kiro: { tui: 'kiro-cli chat --tui --agent-engine v3 --trust-workspace --agent sa-desenvolvedor "retoma a FT-031"', simples: 'kiro-cli chat --agent-engine v3 --trust-workspace --agent sa-desenvolvedor "retoma a FT-031"' } });
  assert.deepEqual(d.pasta, { branch: "develop", base: "develop", na_base: true });
  assert.deepEqual(d.modos.lista, ["tui", "simples"]);
  // fora da branch base, a página avisa
  assert.deepEqual(itemDoProjeto({ projeto: proj, id: "FT-031", exec: execDe("caio.reis@x", "FT-031"), agora: AGORA, usuario: caio, clis: CLIS }).pasta, { branch: "FT-031", base: "develop", na_base: false });
  // o épico leva o pitch, o PRD e as fatias; com o PRD sem Aprovado, o passo é o PRD (da Bia, ou de quem tem produto)
  const ep = dadosDe(proj, "EP-03"), ep4 = dadosDe(proj, "EP-04");
  assert.deepEqual([ep.documentos.map((x) => x.tipo), ep.filhas.map((f) => f.id), ep.passo.caso], [["pitch", "prd"], ["FT-030", "FT-031", "FT-039"], "fatiado"]);
  assert.deepEqual([ep4.passo.caso, ep4.passo.dispara.ok, ep4.passo.dispara.motivo, ep4.passo.cabe.usuarios], ["prd", false, "papel", ["bia.lima", "ana.souza"]]);
  assert.deepEqual([dadosDe(proj, "AT-011").documentos[0].tipo, dadosDe(proj, "FT-036").documentos], ["registro", []]);
  // o que não é item do backlog não tem página
  for (const id of ["FT-999", "ft-031", "../x", "", "FT-031/..", "FT-0310", null]) assert.equal(dadosDe(proj, id), null, String(id));
});

test("timeline: só datas, do dia mais novo para o mais antigo, com a fonte de cada fato", () => {
  const proj = escrever(path.join(raiz, "tl"), ARQUIVOS);
  const tl = dadosDe(proj, "FT-031").timeline, chato = tl.flatMap((g) => g.eventos.map((e) => [g.data, e.quem, e.texto, e.fonte]));
  assert.deepEqual(tl.map((g) => g.data), ["2026-11-26", "2026-11-25", "2026-11-24", "2026-11-18", "2026-11-16", "2026-10-28", "2026-10-15"]);
  assert.deepEqual(chato.filter(([d]) => d >= "2026-11-24"), [
    ["2026-11-26", null, "item **liberado**", "backlog.md"], ["2026-11-25", null, "item **impedido**", "backlog.md"], ["2026-11-24", "caio.reis", "iniciou a **desenvolvimento**", "sprint-04.md"]]);
  assert.equal(tl[1].eventos[0].nota, "homologação fora do ar");
  assert.deepEqual(chato.filter(([d]) => d === "2026-11-18"), [["2026-11-18", "ana.souza", "aprovou a ficha", "FT-031-limitar-desconto-pontualidade.md"], ["2026-11-18", "bia.lima", "concluiu a **especificação** · 2 dias", "sprint-03.md"]]);
  assert.deepEqual(chato.at(-3), ["2026-10-28", "ana.souza", "cadastrou o item no backlog", "backlog.md"]);
  assert.equal(tl.at(-2).eventos[0].nota, "veio de EP-03");
  assert.deepEqual(chato.slice(-2).map((e) => [e[1], e[2].slice(0, 16)]), [["ana.souza", "decidiu **D-02**"], ["ana.souza", "decidiu **D-01**"]]);  // "ana.souza (P.O.)" perde o papel
  assert.ok(!JSON.stringify(tl).match(/T\d\d:\d\d/));  // sem hora
  // a review entra no último dia da sprint, só a do item e só a que tem feedback; a retro não é review
  const t30 = dadosDe(proj, "FT-030").timeline;
  assert.deepEqual(t30.find((g) => g.data === "2026-11-20").eventos.map((e) => [e.texto, e.fonte]), [["review da **2026/Sprint 03**: cliente aprovou o cálculo — por Ana Souza", "sprint-03.md"]]);
  assert.match(t30.find((g) => g.data === "2026-11-18").eventos.map((e) => e.texto).join("|"), /item \*\*concluído\*\* · lead time 7 dias/);
  assert.ok(!dadosDe(proj, "FT-031").timeline.some((g) => g.data === "2026-11-20"));
  // o impedido de hoje (do motivo), a atividade do registro e o item sem data nenhuma
  assert.deepEqual(dadosDe(proj, "FT-039").timeline[0], { data: "2026-11-27", eventos: [{ quem: null, texto: "item **impedido**", nota: "servidor em migração · por externo: infra · até 10/12/2026", fonte: "backlog.md" }] });
  assert.deepEqual(dadosDe(proj, "AT-011").timeline[0].eventos, [{ quem: null, texto: "reprocessou em homologação", nota: null, fonte: "AT-011-reprocessar-boletos.md" }]);
  assert.deepEqual(timelineDe({ linha: {}, card: { id: "X-1" }, sprints: [], documentos: [] }), []);
});

test("página do item: o cabeçalho, o botão com o dono, as abas, a barra e o que só vai com o terminal", () => {
  const proj = escrever(path.join(raiz, "pag"), ARQUIVOS);
  const html = paginaItem(dadosDe(proj, "FT-031"), "tok");
  for (const pedaco of ['<meta name="sabia-token" content="tok">', "<title>FT-031 · Limitar o desconto de pontualidade</title>", 'data-tipo="fatia"', '<a href="/">', "Em andamento · Em desenvolvimento",
    'id="proximo" data-caso="codificar" data-fluxo="sa-desenvolver.codificar">', "Retomar a codificação", '<span class="rot">Próximo passo</span>', '<p class="passo">Cabe a Caio Reis.</p>', '<article class="doc"><header class="doc-topo">', '<section class="sec"><h2>Regras</h2>', 'data-fluxo="sa-status.item">Consultar o item<span>Cabe a qualquer pessoa da equipe.</span>', "Cabe a Caio Reis.", 'data-aba="doc" aria-pressed="true">Ficha<', 'data-aba="timeline"',
    '<span class="n">R1</span>', '<span class="n">CT-02</span>', "<b>Então</b> o desconto aplicado é de R$ 50,00", "Responsável da tarefa em execução", "<strong>Caio Reis</strong>", "<dt>Fase</dt><dd>implementando</dd>", "<dt>DoR</dt><dd>9 de 10</dd>",
    '<a href="/item/EP-03">EP-03</a>', '<link rel="stylesheet" href="/vendor/xterm.css">', '<script src="/vendor/xterm.js"></script><script src="/vendor/addon-fit.js"></script>', 'id="term"', "No quadro como Caio Reis (desenvolvedor)", 'id="alternativas"', 'id="term-expandir" hidden>Expandir</button><button type="button" id="term-recolher" hidden>Recolher</button><button type="button" id="term-encerrar" hidden>Encerrar</button>',
    ".term.expandido{position:fixed;inset:0", "--item-max:1560px", ".av{flex:none;display:grid;place-items:center;width:28px;height:28px;min-width:28px;aspect-ratio:1"])
    assert.ok(html.includes(pedaco), pedaco);
  assert.ok(!html.includes('id="faixa-branch"') && !html.includes("Pela rede"));
  assert.ok(!/cdn|unpkg|jsdelivr|https?:\/\/(?!github\.com\/microsoft\/node-pty)[a-z]/.test(html.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")), "a página não busca nada fora");
  // sem o node-pty: o botão desabilitado, o link para habilitar, o comando para copiar e nada do xterm
  const sem = paginaItem(dadosDe(proj, "FT-031", { terminal: { disponivel: false, motivo: "nao-encontrado" } }));
  assert.match(sem, /id="habilitar">Como habilitar o terminal<\/button><button type="button" class="btn" id="copiar-cmd">Copiar o comando<\/button><button type="button" class="btn grande" id="proximo" data-caso="codificar" data-fluxo="sa-desenvolver.codificar" disabled>/);
  assert.ok(!sem.includes("/vendor/xterm") && sem.includes('id="term" aria-label="Terminal" hidden'));
  assert.ok(sem.includes("github.com/microsoft/node-pty") && sem.includes("npm i -g node-pty") && sem.includes("@lydell/node-pty") && sem.includes("Verificar de novo"));
  // pela rede: a faixa, sem terminal nem xterm; fora da branch base: a faixa da branch
  const rede = paginaItem(dadosDe(proj, "FT-031", { local: false, clis: [] }));
  assert.ok(rede.includes("Pela rede, a página só mostra") && !rede.includes('id="term"') && !rede.includes("/vendor/xterm") && /id="proximo" data-caso="codificar" data-fluxo="sa-desenvolver.codificar" disabled/.test(rede));
  const fora = paginaItem(itemDoProjeto({ projeto: proj, id: "FT-031", exec: execDe("caio.reis@x", "FT-031"), agora: AGORA, usuario: caio, clis: CLIS, terminal: { disponivel: true } }));
  assert.match(fora, /id="faixa-branch">A pasta do projeto está na branch <code>FT-031<\/code>: o quadro mostra o estado dela e só grava na <code>develop<\/code>/);
  // o épico: Documentos, o pitch e o PRD com o Aprovado e as fatias com o link; o título com HTML sai escapado, também no JSON
  const ep = paginaItem(dadosDe(proj, "EP-03"));
  for (const pedaco of ['aria-pressed="true">Documentos<', "<h2>Pitch</h2>", "<h2>PRD</h2>", "<h2>Fatias</h2>", '<a href="/item/FT-039">FT-039</a>Avisar por e-mail<span>Impedido</span>', "Desconto &#60;b&#62;de&#60;/b&#62; pontualidade", "Épico fatiado: o trabalho segue nas fatias.", "<dt>PRD</dt><dd>aprovado · 27/10</dd>"])
    assert.ok(ep.includes(pedaco), pedaco);
  assert.ok(!ep.includes("Desconto <b>de</b>") && !ep.includes('id="proximo"'));
  // a sustentação: Registro; o impedido: Liberar, sem agente; o item sem documento diz onde ele nasce
  assert.ok(paginaItem(dadosDe(proj, "AT-011")).includes('aria-pressed="true">Registro<'));
  const imp = paginaItem(dadosDe(proj, "FT-039", { usuario: { usuario: "ana.souza", nome: "Ana Souza", produto: true } }));
  assert.match(imp, /id="proximo" data-caso="impedida">Liberar o item<\/button>/);
  assert.ok(imp.includes("Grava pelo quadro, sem abrir o agente.") && imp.includes('<p class="impedimento">') && paginaItem(dadosDe(proj, "FT-039")).includes('data-caso="impedida" disabled'));
  assert.ok(paginaItem(dadosDe(proj, "FT-036")).includes("O item ainda não tem ficha"));
});

test("rotas do item: a página, o JSON, o xterm.js servido daqui, o 404 e o link no card do quadro", async () => {
  const proj = escrever(path.join(raiz, "rotas"), ARQUIVOS);
  const porta = await new Promise((r) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => r(port)); }); });
  let verificou = 0;
  const q = await abrirQuadro({ projeto: proj, exec: execDe("caio.reis@x"), log: () => {}, porta, agora: AGORA, terminal: { detectar: (forcar) => { if (forcar) verificou++; return { disponivel: false, motivo: "nao-encontrado", detalhe: "nem o node-pty nem o @lydell/node-pty foram achados" }; }, clis: CLIS } });
  try {
    const pega = async (rota) => { const r = await fetch(q.url + rota); return [r.status, r.headers.get("content-type"), await r.text()]; };
    const [st, tipo, html] = await pega("item/FT-031");
    assert.deepEqual([st, tipo], [200, "text/html; charset=utf-8"]);
    assert.ok(html.includes(`content="${q.token}"`) && html.includes("Como habilitar o terminal"));
    const d = JSON.parse((await pega("item/FT-031/dados.json"))[2]);
    assert.deepEqual([d.item.id, d.usuario.usuario, d.usuario.desenvolvedor, d.local, d.terminal.motivo, d.passo.dispara.motivo, d.gravacao.ok], ["FT-031", "caio.reis", true, true, "nao-encontrado", "sem-terminal", true]);
    // o "Verificar de novo" refaz a detecção; a carga comum, não
    assert.equal(verificou, 0);
    await pega("item/FT-031/dados.json?verificar=1");
    assert.equal(verificou, 1);
    for (const rota of ["item/FT-999", "item/ft-031", "item/..%2Fbacklog", "item/FT-031/outra", "item/FT-031/dados.json/x", "item/", "vendor/outro.js", "vendor/..%2Fpackage.json"]) assert.equal((await pega(rota))[0], 404, rota);
    assert.equal((await fetch(q.url + "item/FT-031", { method: "POST" })).status, 405);
    // o xterm.js vem do próprio pacote, sem CDN
    const js = await pega("vendor/xterm.js"), css = await pega("vendor/xterm.css"), fit = await pega("vendor/addon-fit.js");
    assert.deepEqual([js[0], js[1], css[0], css[1], fit[0]], [200, "text/javascript; charset=utf-8", 200, "text/css; charset=utf-8", 200]);
    assert.ok(js[2].length > 100000 && css[2].includes(".xterm") && fit[2].includes("FitAddon"));
    // o quadro: o id do card é o link, e o clique no card leva à página
    const quadro = (await pega(""))[2];
    assert.ok(quadro.includes(`<a class="id" href="/item/' + encodeURIComponent(c.id) + '"`) && quadro.includes('location.href = "/item/" + encodeURIComponent(cartaoDoClique.dataset.card)'));
    // liberar pela página é o /acao do quadro: sem agente
    const r = await fetch(q.url + "acao", { method: "POST", headers: { "content-type": "application/json", "x-sabia-token": q.token }, body: JSON.stringify({ tipo: "liberar", id: "FT-031" }) });
    assert.equal(r.status, 400);
    assert.ok((await r.json()).erro);  // chegou à ação do quadro, que recusa: a FT-031 não está impedida (e o git do teste é de mentira)
  } finally { q.fechar(); await q.fechou; }
});

test("rastro: quem cadastrou, triou e refinou sai da obs e entra na timeline, com o relator como quem pediu", () => {
  const obs = "origem chamado 9 · cadastro por bia em 2026-11-02 · triagem por ana em 2026-11-03 · refinamento por caio em 2026-11-05";
  assert.deepEqual(rastroDe(obs), { cadastro: { quem: "bia", data: "2026-11-02" }, triagem: { quem: "ana", data: "2026-11-03" }, refinamento: { quem: "caio", data: "2026-11-05" } });
  assert.deepEqual(rastroDe("nota livre"), { cadastro: null, triagem: null, refinamento: null });
  const tl = timelineDe({ linha: { relator: "externo: financeiro", entrou_em: "2026-11-02", obs }, card: { id: "FT-001", status: "aceita" }, sprints: [], documentos: [] });
  assert.deepEqual(tl.map((g) => [g.data, g.eventos.map((e) => `${e.quem} ${e.texto}${e.nota ? ` (${e.nota})` : ""}`)]), [
    ["2026-11-05", ["caio fez o **refinamento** do item"]], ["2026-11-03", ["ana fez a **triagem** do item"]],
    ["2026-11-02", ["bia cadastrou o item no backlog (pedido por externo: financeiro · origem chamado 9)"]]]);
  // sem a anotação, o cadastro segue com o relator e a data de entrada
  assert.equal(timelineDe({ linha: { relator: "rui", entrou_em: "2026-11-02", obs: "" }, card: { id: "FT-001", status: "nova" }, sprints: [], documentos: [] })[0].eventos[0].quem, "rui");
});
