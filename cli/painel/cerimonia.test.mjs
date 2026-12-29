// Testes da cerimônia (a review e a retrospectiva do `sabia painel`): o estado, as etapas da retrospectiva e a visão de cada
// pessoa, as linhas do sprint-<nn>.md e o servidor.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { numerosDaSprint } from "../calculo/metricas.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-cerimonia-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const SPRINT = ".sabia/planejamento/sprints/2026/sprint-02.md";
const agora = new Date("2026-11-21T12:00:00Z");
// o git da máquina: o usuário é a ana (da equipe), na branch base
const git = (mais = {}) => (cmd, args) => {
  const a = args.slice(2).join(" ");
  if (a === "config user.email") return { status: 0, stdout: "ana@exemplo\n" };
  if (a === "config user.name") return { status: 0, stdout: "Ana\n" };
  if (a.startsWith("rev-parse")) return { status: 0, stdout: "main\n" };
  if (a.startsWith("status")) return { status: 0, stdout: mais.limpo ? "" : " M sprint-02.md\n" };
  if (a.startsWith("push")) return mais.push ?? { status: 0, stdout: "" };
  if (a.startsWith("commit") && mais.commit) return mais.commit;
  (mais.chamadas ?? []).push(a);
  return { status: 0, stdout: "" };
};
function projeto(nome) {
  const p = path.join(raiz, nome), arquivos = {
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + "| pab-ft-001 | Extrato | fatia | concluida |  | M | ana |  |  |  |  | 2026-11-09 | 2026-11-12 |\n| pab-ft-002 | Filtro | fatia | em-andamento |  | M | bia |  |  |  |  | 2026-11-09 |  |\n| pab-at-001 | Contas | sustentação | concluida |  |  | bia |  |  |  |  | 2026-11-09 | 2026-11-24 |\n",
    ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Ana Souza", usuario: "ana", produto: true }, { nome: "Bia Lima", usuario: "bia" }] }),
    ".sabia/local/perfil.json": JSON.stringify({ usuario: "ana", equipes: ["pab"], ativa: "pab", autonomia: "IA supervisionada" }),
    ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", escopo: "aberto" }),
    [SPRINT]: "# 2026/Sprint 02 · 2026-11-09 → 2026-11-20\n**Meta:** Entregar o extrato\n## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n"
      + "| pab-ft-001 | especificação | bia | | 2026-11-09 | 2026-11-10 |\n| pab-ft-001 | desenvolvimento | ana | | 2026-11-10 | 2026-11-12 |\n| pab-ft-002 | desenvolvimento | bia | | 2026-11-12 | |\n| pab-at-001 | atendimento | bia | | 2026-11-10 | 2026-11-24 |\n## Review\n## Retro\n",
  };
  for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), c); }
  return p;
}
const ler = (p) => fs.readFileSync(path.join(p, SPRINT), "utf8");

test("cerimônia: os números da sprint, os grupos da retro e os itens entregues da review", () => {
  const p = projeto("dados"), retro = cerimoniaDoProjeto({ projeto: p, modo: "retrospective", exec: git(), agora });
  assert.deepEqual(retro.grupos.map((g) => `${g.id} ${g.tag}`), ["positivo Positivo", "negativo Negativo", "melhoria Melhoria", "licao Lição", "acao Ação"]);
  assert.deepEqual(retro.numeros, [
    { trabalho: "especificação", linhas: 1, no_prazo: 1, depois: 0, abertas: 0, lead_medio: 1 },
    { trabalho: "desenvolvimento", linhas: 2, no_prazo: 1, depois: 0, abertas: 1, lead_medio: 2 },
    { trabalho: "atendimento", linhas: 1, no_prazo: 0, depois: 1, abertas: 0, lead_medio: 14 },
  ]);
  assert.deepEqual(numerosDaSprint({ fim: "2026-11-20", itens: [] }), []);
  // o resumo do painel: 3 de 4 linhas concluídas, 2 até o fim; sem acordos, sem SLE nem reserva
  const r = retro.resumo;
  assert.deepEqual([r.linhas, r.itens, r.concluidas, r.no_prazo, r.depois, r.abertas, r.pct_conclusao, r.pct_no_prazo], [4, 3, 3, 2, 1, 1, 75, 50]);
  assert.deepEqual(r.vazao, { planejavel: 2, desenvolvimento: 1, atendimento: 1, "especificação": 1, "prototipação": 0 });
  assert.deepEqual([r.ultima_conclusao, r.dias_alem, r.sle, r.atendimento], ["2026-11-24", 4, null, { linhas: 1, pct: 25, reserva_pct: null }]);
  fs.writeFileSync(path.join(p, ".sabia/planejamento/acordos.json"), JSON.stringify({ modo: "scrum", sle: { percentual: 85, dias: 7 }, reserva_capacidade_pct: 20 }));
  const r2 = cerimoniaDoProjeto({ projeto: p, modo: "retrospective", exec: git(), agora }).resumo;
  assert.deepEqual(r2.sle, { dias: 7, alvo: 85, medidos: 2, dentro: 1, pct: 50 });
  assert.equal(r2.atendimento.reserva_pct, 20);
  // a review: um grupo por entrega (o trabalho principal concluído na sprint) e o das novas ideias e necessidades
  const review = cerimoniaDoProjeto({ projeto: p, modo: "review", exec: git(), agora });
  assert.deepEqual(review.grupos.map((g) => g.id), ["pab-at-001", "pab-ft-001", "ideia"]);
  assert.deepEqual([review.grupos[1].nome, review.grupos[1].tag, review.grupos[1].sub], ["pab-ft-001 · Extrato", "Feedback", "fatia · Ana Souza · concluída em 12/11"]);
  assert.deepEqual(review.etapas.map((e) => e.id), ["feedback", "ideias", "backlog"]);
  // o épico é entrega quando teve fatia entregue na sprint (ou foi concluído, ou a especificação dele fechou nela): vem antes das fatias dele
  const pe = projeto("epico"), bl = path.join(pe, ".sabia/planejamento/backlog.md");
  fs.writeFileSync(bl, fs.readFileSync(bl, "utf8").replace("| pab-ft-001 | Extrato | fatia | concluida |  | M | ana |  |", "| pab-ft-001 | Extrato | fatia | concluida |  | M | ana | pab-ep-01 |")
    + "| pab-ep-01 | Extratos | épico | fatiado |  |  |  |  |  |  |  | 2026-11-01 |  |\n| pab-ft-003 | Exportar | fatia | aceita |  | P |  | pab-ep-01 |  |  |  | 2026-11-09 |  |\n| pab-ft-004 | Fora | fatia | cancelada |  | P |  | pab-ep-01 |  |  |  | 2026-11-09 |  |\n| pab-ep-02 | Sem entrega | épico | fatiado |  |  |  |  |  |  |  | 2026-11-01 |  |\n");
  const ge = cerimoniaDoProjeto({ projeto: pe, modo: "review", exec: git(), agora }).grupos;
  assert.deepEqual(ge.map((g) => `${g.id}${g.filho ? " (filho)" : ""} | ${g.sub}`), ["pab-at-001 | sustentação · Bia Lima · concluída em 24/11", "pab-ep-01 | épico · em andamento · 1 de 2 fatias", "pab-ft-001 (filho) | fatia · Ana Souza · concluída em 12/11 · do pab-ep-01", "ideia | cada uma entra no backlog como item novo, para a triagem"]);
  assert.throws(() => cerimoniaDoProjeto({ projeto: p, modo: "daily", exec: git(), agora }), /cerimônia desconhecida/);
});

test("retrospectiva: as etapas — pontos ocultos, agrupamento, votação oculta e ações por item; as linhas da Retro e a volta do .md; a review em etapas, em que só quem apresenta registra", () => {
  const p = projeto("linhas"), dados = cerimoniaDoProjeto({ projeto: p, modo: "retrospective", exec: git(), agora }), estado = { etapa: "pontos", itens: [] };
  const AP = { apresentador: true }, faz = (acao, quando, papel) => aplicar(estado, acao, dados, quando, papel), textos = (v) => v.itens.map((i) => i.texto);
  assert.deepEqual(dados.etapas.map((e) => e.id), ["pontos", "agrupar", "votar", "acoes", "licoes"]);
  assert.throws(() => faz({ tipo: "incluir", grupo: "positivo", texto: "x" }), /diga o seu nome/);
  assert.throws(() => faz({ tipo: "incluir", nome: "Ana", grupo: "nada", texto: "x" }), /grupo desconhecido/);
  assert.throws(() => faz({ tipo: "incluir", nome: "Ana", grupo: "positivo", texto: "  " }), /escreva o ponto/);
  assert.throws(() => faz({ tipo: "incluir", nome: "Ana", grupo: "acao", texto: "x" }), /as ações entram depois da votação/);
  assert.throws(() => faz({ tipo: "incluir", nome: "Ana", grupo: "licao", texto: "x" }, 0, AP), /vêm dos itens concluídos do ciclo/);

  // etapa 1, os pontos: cada um inclui, altera e remove os seus, e só vê os seus; quem apresenta vê todos
  faz({ tipo: "incluir", nome: "Ana", grupo: "positivo", texto: "Entrega | no prazo\n · sem susto" }, 1);
  faz({ tipo: "incluir", nome: "Bia", grupo: "positivo", texto: "Pareamento" }, 2);
  faz({ tipo: "incluir", nome: "Bia", grupo: "negativo", texto: "MR parado" }, 3);
  faz({ tipo: "incluir", nome: "Ana", grupo: "negativo", texto: "MR parado" }, 4);  // o mesmo ponto, de outra pessoa: ela não vê o da Bia
  faz({ tipo: "incluir", nome: "Ana", grupo: "negativo", texto: "Revisão demorou" }, 5);
  assert.throws(() => faz({ tipo: "incluir", nome: "ana", grupo: "negativo", texto: "MR parado" }), /já está na lista/);
  const [a, b, c, d, e] = estado.itens;
  assert.equal(a.texto, "Entrega no prazo - sem susto");  // sem barra, quebra nem o separador das partes
  assert.deepEqual(textos(visaoDe(estado, { chave: "bia" })), ["Pareamento", "MR parado"]);
  assert.deepEqual(textos(visaoDe(estado, {})), []);  // sem nome, nada
  assert.equal(visaoDe(estado, { chave: "bia", apresentador: true }).itens.length, 5);
  assert.throws(() => faz({ tipo: "editar", nome: "Bia", id: a.id, texto: "y" }), /só quem criou/);
  assert.throws(() => faz({ tipo: "remover", nome: "Bia", id: a.id }, 0, AP), /só quem criou/);  // nem quem apresenta mexe no ponto alheio
  faz({ tipo: "editar", nome: "Ana", id: e.id, texto: "Revisão demorou 3 dias" });
  assert.equal(e.texto, "Revisão demorou 3 dias");
  assert.throws(() => faz({ tipo: "votar", nome: "Ana", id: b.id }), /ainda não foi liberada/);
  assert.throws(() => faz({ tipo: "avancar", nome: "Bia", de: "pontos" }), /de quem apresenta/);
  assert.throws(() => faz({ tipo: "avancar", nome: "Ana", de: "votar" }, 0, AP), /a etapa já mudou/);
  faz({ tipo: "avancar", nome: "Ana", de: "pontos" }, 0, AP);

  // etapa 2, o agrupamento: todos veem tudo, só texto; quem apresenta ainda inclui e junta os pontos da mesma categoria
  assert.equal(estado.etapa, "agrupar");
  assert.equal(visaoDe(estado, { chave: "bia" }).itens.length, 5);
  assert.throws(() => faz({ tipo: "editar", nome: "Ana", id: e.id, texto: "z" }), /terminou: nada mais se altera/);
  assert.throws(() => faz({ tipo: "remover", nome: "Ana", id: e.id }, 0, AP), /terminou: nada mais se altera/);
  assert.throws(() => faz({ tipo: "incluir", nome: "Bia", grupo: "positivo", texto: "Tarde" }), /só quem apresenta inclui/);
  faz({ tipo: "incluir", nome: "Ana", grupo: "melhoria", texto: "Fila de revisão" }, 6, AP);
  assert.throws(() => faz({ tipo: "agrupar", nome: "Bia", ids: [c.id, d.id], titulo: "MR" }), /de quem apresenta/);
  assert.throws(() => faz({ tipo: "agrupar", nome: "Ana", ids: [c.id], titulo: "MR" }, 0, AP), /pelo menos dois/);
  assert.throws(() => faz({ tipo: "agrupar", nome: "Ana", ids: [a.id, c.id], titulo: "MR" }, 0, AP), /mesma categoria/);
  assert.throws(() => faz({ tipo: "agrupar", nome: "Ana", ids: [c.id, d.id], titulo: " " }, 0, AP), /escolha o título/);
  assert.throws(() => faz({ tipo: "agrupar", nome: "Ana", ids: [c.id, d.id], titulo: "Revisão demorou 3 dias" }, 0, AP), /já existe um item com esse título/);
  faz({ tipo: "agrupar", nome: "Ana", ids: [c.id, d.id], titulo: "MR parado" }, 0, AP);  // o título de um dos pontos serve
  const g = estado.itens.find((i) => i.agrupa);
  assert.deepEqual([g.grupo, g.texto, g.em, c.em_grupo, d.em_grupo], ["negativo", "MR parado", 3, g.id, g.id]);
  assert.throws(() => faz({ tipo: "agrupar", nome: "Ana", ids: [d.id, e.id], titulo: "x" }, 0, AP), /ponto que está solto/);
  faz({ tipo: "editar-grupo", nome: "Ana", id: g.id, ids: [c.id, d.id, e.id], titulo: "Revisão de MR lenta" }, 0, AP);
  assert.deepEqual([g.texto, e.em_grupo], ["Revisão de MR lenta", g.id]);
  faz({ tipo: "editar-grupo", nome: "Ana", id: g.id, ids: [c.id, d.id], titulo: "Revisão de MR lenta" }, 0, AP);
  assert.equal(e.em_grupo, undefined);  // o ponto que saiu do grupo volta a ser item
  faz({ tipo: "desagrupar", nome: "Ana", id: g.id }, 0, AP);
  assert.deepEqual([estado.itens.includes(g), c.em_grupo], [false, undefined]);
  faz({ tipo: "agrupar", nome: "Ana", ids: [c.id, d.id], titulo: "Revisão de MR lenta" }, 0, AP);
  const gr = estado.itens.find((i) => i.agrupa);
  faz({ tipo: "avancar", nome: "Ana", de: "agrupar" }, 0, AP);

  // etapa 3, a votação: no ponto solto ou no grupo (que conta como um item); cada um vê só o próprio voto
  assert.throws(() => faz({ tipo: "desagrupar", nome: "Ana", id: gr.id }, 0, AP), /etapa Agrupamento/);
  assert.throws(() => faz({ tipo: "votar", nome: "Ana", id: c.id }), /vota-se no ponto ou no grupo/);
  faz({ tipo: "votar", nome: "Ana", id: gr.id });
  faz({ tipo: "votar", nome: "Bía", id: gr.id });
  faz({ tipo: "votar", nome: "Bia", id: b.id });
  faz({ tipo: "votar", nome: "Ana", id: b.id });
  faz({ tipo: "votar", nome: "ana", id: b.id });  // a mesma pessoa de novo: tira o voto
  const votosNaVisao = (quem) => visaoDe(estado, quem).itens.filter((i) => i.votos.length).map((i) => `${i.texto}: ${i.votos.map((v) => v.chave).join()}`);
  assert.deepEqual(votosNaVisao({ chave: "ana" }), ["Revisão de MR lenta: ana"]);
  assert.deepEqual(votosNaVisao({ chave: "bia" }), ["Pareamento: bia", "Revisão de MR lenta: bia"]);
  assert.deepEqual(votosNaVisao({}), []);
  assert.deepEqual(votosNaVisao({ chave: "ana", apresentador: true }), ["Pareamento: bia", "Revisão de MR lenta: ana,bia"]);
  assert.equal(gr.votos.length, 2);  // a visão não mexe no estado
  faz({ tipo: "avancar", nome: "Ana", de: "votar" }, 0, AP);

  // etapa 4, as ações: o resultado à vista; a ação é de um item (ou grupo) ou geral, e o autor a altera
  assert.deepEqual(votosNaVisao({ chave: "ana" }), ["Pareamento: bia", "Revisão de MR lenta: ana,bia"]);
  assert.throws(() => faz({ tipo: "votar", nome: "Ana", id: b.id }), /a votação terminou/);
  assert.throws(() => faz({ tipo: "incluir", nome: "Ana", grupo: "acao", texto: "x", dono: "zé" }), /não está no equipe\.json/);
  assert.throws(() => faz({ tipo: "incluir", nome: "Ana", grupo: "acao", texto: "x", sobre: c.id }), /atrelada a um item ou a um grupo/);
  faz({ tipo: "incluir", nome: "Ana", grupo: "acao", texto: "Revisar em 1 dia", dono: "bia", sobre: gr.id }, 7);
  faz({ tipo: "incluir", nome: "Bia", grupo: "acao", texto: "Rever o quadro toda segunda" }, 8);
  faz({ tipo: "incluir", nome: "Bia", grupo: "acao", texto: "Engano" }, 9);
  const [x, y, z] = estado.itens.slice(-3);
  assert.equal(x.sobre, gr.id);
  faz({ tipo: "editar", nome: "Ana", id: x.id, texto: "Revisar o MR em 1 dia", dono: "ana" });
  assert.deepEqual([x.texto, x.dono], ["Revisar o MR em 1 dia", "ana"]);
  faz({ tipo: "remover", nome: "Bia", id: z.id });
  assert.throws(() => faz({ tipo: "remover", nome: "Bia", id: z.id }), /não existe mais/);
  const linhas = linhasDaSecao(dados, estado);
  assert.deepEqual(linhas, [
    "- Positivo: Pareamento · por Bia · 1 voto (Bia)", "- Positivo: Entrega no prazo - sem susto · por Ana",
    "- Negativo: Revisão de MR lenta · 2 votos (Ana, Bía)", "  - MR parado · por Bia", "  - MR parado · por Ana", "- Negativo: Revisão demorou 3 dias · por Ana",
    "- Melhoria: Fila de revisão · por Ana",
    "- Ação: Revisar o MR em 1 dia · sobre Negativo: Revisão de MR lenta · por Ana · dono ana", "- Ação: Rever o quadro toda segunda · por Bia"]);
  // a seção troca de corpo e a linha Números (do passo fechar) fica
  const md = trocarSecao(ler(p).replace("## Retro\n", "## Retro\n- Positivo: velho\n- Números: concluídas 1\n"), "Retro", linhas, /^- Números:/);
  assert.ok(md.endsWith("## Review\n## Retro\n" + linhas.join("\n") + "\n- Números: concluídas 1\n"));
  assert.equal(trocarSecao("# S\n\n## Itens\n\nx\n", "Retro", ["- Positivo: a"]), "# S\n\n## Itens\n\nx\n\n## Retro\n\n- Positivo: a\n");  // a seção que falta, no .md arejado
  // de volta: o grupo com os pontos dele, quem levantou, quem votou e a ação apontando o item
  const lidos = importarSecao(dados, md), grupoLido = lidos.find((i) => i.agrupa);
  assert.deepEqual(lidos.map((i) => [i.grupo, i.texto, i.autor, i.em_grupo ? "no grupo" : i.dono ?? null, i.votos.map((v) => v.chave).join()]), [
    ["positivo", "Pareamento", "Bia", null, "bia"], ["positivo", "Entrega no prazo - sem susto", "Ana", null, ""],
    ["negativo", "Revisão de MR lenta", null, null, "ana,bia"], ["negativo", "MR parado", "Bia", "no grupo", ""], ["negativo", "MR parado", "Ana", "no grupo", ""], ["negativo", "Revisão demorou 3 dias", "Ana", null, ""],
    ["melhoria", "Fila de revisão", "Ana", null, ""], ["acao", "Revisar o MR em 1 dia", "Ana", "ana", ""], ["acao", "Rever o quadro toda segunda", "Bia", null, ""]]);
  assert.equal(lidos.find((i) => i.grupo === "acao").sobre, grupoLido.id);
  assert.deepEqual(linhasDaSecao(dados, { itens: lidos }), linhas);
  // a linha escrita à mão: o voto sem nome conta como base; o `sobre` sem o item volta ao texto da ação
  assert.deepEqual(importarSecao(dados, "## Retro\n- Positivo: a\n- Melhoria: b · 2 votos\n- Ação: c · sobre Negativo: sumiu\n").map((i) => [i.grupo, i.texto, i.base ?? 0]), [["positivo", "a", 0], ["melhoria", "b", 2], ["acao", "c - sobre Negativo: sumiu", 0]]);
  faz({ tipo: "avancar", nome: "Ana", de: "acoes" }, 0, AP);

  // etapa 5: as ações ficam só texto; quem apresenta ainda inclui; não há etapa depois
  assert.throws(() => faz({ tipo: "remover", nome: "Bia", id: y.id }), /terminou: nada mais se altera/);
  assert.throws(() => faz({ tipo: "incluir", nome: "Bia", grupo: "acao", texto: "Tarde" }), /só quem apresenta inclui/);
  faz({ tipo: "incluir", nome: "Ana", grupo: "acao", texto: "Avisar o time", sobre: b.id }, 10, AP);
  assert.throws(() => faz({ tipo: "avancar", nome: "Ana", de: "licoes" }, 0, AP), /última etapa/);

  // a review: o feedback de cada entrega e, liberada a etapa, as novas ideias e necessidades; tudo à vista, sem votos,
  // e só quem apresenta registra (inclui, dizendo de quem é, altera e remove): os demais acompanham
  const rv = cerimoniaDoProjeto({ projeto: p, modo: "review", exec: git(), agora }), er = { etapa: "feedback", itens: [] }, rf = (acao, quando, papel = AP) => aplicar(er, { nome: "Ana", ...acao }, rv, quando, papel);
  rf({ tipo: "incluir", grupo: "pab-ft-001", texto: "Aprovado; faltou o filtro", autor: "Cliente" }, 1);
  rf({ tipo: "incluir", grupo: "pab-ft-001", texto: "Tela clara", autor: "Cliente" }, 2);
  for (const acao of [{ tipo: "incluir", grupo: "pab-ft-001", texto: "Meu" }, { tipo: "editar", id: er.itens[1].id, texto: "x" }, { tipo: "remover", id: er.itens[1].id }, { tipo: "avancar", de: "feedback" }])
    assert.throws(() => rf({ ...acao, nome: "Cliente" }, 0, {}), /só quem apresenta registra/);
  assert.throws(() => rf({ tipo: "incluir", grupo: "pab-ft-001", texto: "Tela clara" }), /já está na lista/);
  assert.throws(() => rf({ tipo: "incluir", grupo: "ideia", texto: "Filtro por data" }), /vêm depois do feedback/);
  rf({ tipo: "editar", id: er.itens[1].id, texto: "Tela clara — e rápida" });
  assert.deepEqual([er.itens[1].texto, er.itens[1].autor], ["Tela clara - e rápida", "Cliente"]);  // o texto muda, de quem é fica
  rf({ tipo: "avancar", de: "feedback" });
  rf({ tipo: "incluir", grupo: "pab-at-001", texto: "Resolveu no mesmo dia" }, 3);  // o feedback ainda entra depois da etapa; sem `autor`, é de quem apresenta
  rf({ tipo: "incluir", grupo: "ideia", texto: "Filtro por data", autor: "Cliente" }, 4);
  rf({ tipo: "incluir", grupo: "ideia", texto: "Engano", autor: "Rui" }, 5);
  rf({ tipo: "remover", id: er.itens.at(-1).id });
  assert.throws(() => rf({ tipo: "votar", nome: "Ana", id: er.itens[1].id }, 0, AP), /a review não tem votação/);
  rf({ tipo: "avancar", de: "ideias" });
  assert.throws(() => rf({ tipo: "avancar", de: "backlog" }), /última etapa/);
  assert.equal(visaoDe(er, {}), er);  // a review mostra tudo a todos
  const lr = linhasDaSecao(rv, er);
  assert.deepEqual(lr, ["- pab-at-001 · Resolveu no mesmo dia — por Ana", "- pab-ft-001 · Aprovado, faltou o filtro — por Cliente; Tela clara - e rápida — por Cliente", "- ideia ou necessidade · Filtro por data — por Cliente"]);
  assert.deepEqual(importarSecao(rv, trocarSecao(ler(p), "Review", lr)).map((i) => [i.grupo, i.texto, i.autor]), [["pab-at-001", "Resolveu no mesmo dia", "Ana"], ["pab-ft-001", "Aprovado, faltou o filtro", "Cliente"], ["pab-ft-001", "Tela clara - e rápida", "Cliente"], ["ideia", "Filtro por data", "Cliente"]]);
  // o id que o cadastro pôs no fim da linha não vira nome de quem levantou, e volta ao republicar
  const cadastrada = importarSecao(rv, "## Review\n- pab-at-001 · sem feedback\n- pab-ft-001 · bom — por Rui\n- ideia ou necessidade · Filtro — por Rui Prado (pab-ft-040)\n");
  assert.deepEqual(cadastrada.map((i) => [i.grupo, i.texto, i.autor, i.cadastrado ?? null]), [["pab-ft-001", "bom", "Rui", null], ["ideia", "Filtro", "Rui Prado", "pab-ft-040"]]);
  assert.deepEqual(importarSecao(rv, "## Review\n- ideia ou necessidade · Filtro — por Rui Prado (PAB-FT-041)\n").map((i) => [i.autor, i.cadastrado]), [["Rui Prado", "PAB-FT-041"]]);  // F01: o id com a sigla
  assert.deepEqual(linhasDaSecao(rv, { itens: cadastrada }), ["- pab-at-001 · sem feedback", "- pab-ft-001 · bom — por Rui", "- ideia ou necessidade · Filtro — por Rui Prado (pab-ft-040)"]);
});

test("retrospectiva: as lições do ciclo aparecem na última etapa; quem apresenta marca Sim ou Não e só as marcadas Sim vão para o sprint-<nn>.md", () => {
  const p = projeto("licoes");
  const arquivos = {
    ".sabia/planejamento/fatias/pab-ft-001-extrato/status.json": JSON.stringify({ id: "pab-ft-001", titulo: "pab-ft-001", licoes_aprendidas: [{ licao: "L-1 · teste criou a coluna errada", origem: "tarefa 2", regra_proposta: "Conferir as colunas no banco antes do DDL de teste" }, { licao: "L-2 · JaCoCo não rodou", origem: "revisão 1", regra_proposta: "— (descartada: ambiente)" }] }),
    ".sabia/planejamento/fatias/pab-ft-002-filtro/status.json": JSON.stringify({ id: "pab-ft-002", licoes_aprendidas: [{ licao: "item em andamento não entra", origem: "t", regra_proposta: "fora" }], titulo: "x" }),
    ".sabia/planejamento/sustentacao/pab-at-001-contas.json": JSON.stringify({ id: "pab-at-001", titulo: "pab-at-001", licoes_aprendidas: [{ licao: "extração grande trava a sprint", regra_proposta: "Quebrar a extração grande em lotes" }], pedido: "x" }),
    ".sabia/sabia.md": "# Sabiá\n## Regras aprendidas\n- Quebrar a extração grande em lotes · origem pab-at-001 · 2026-11-20\n",
  };
  for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), c); }
  const dados = cerimoniaDoProjeto({ projeto: p, modo: "retrospective", exec: git(), agora }), AP = { apresentador: true };
  // só dos itens concluídos; o texto é a regra proposta ou, sem ela, a lição; a que já é regra vem marcada
  assert.deepEqual(dados.licoes, [
    { origem: "pab-ft-001", texto: "Conferir as colunas no banco antes do DDL de teste", detalhe: "L-1 - teste criou a coluna errada", ja_esta: false },
    { origem: "pab-ft-001", texto: "L-2 - JaCoCo não rodou", detalhe: null, ja_esta: false },
    { origem: "pab-at-001", texto: "Quebrar a extração grande em lotes", detalhe: "extração grande trava a sprint", ja_esta: true },
  ]);
  // a regra da equipe também conta, e a de outra equipe não
  const regras = path.join(p, ".sabia/planejamento/regras-aprendidas.md"), jaEsta = (plan) => licoesDoCiclo(p, { itens: [{ Item: "pab-ft-001" }] }, [{ id: "pab-ft-001", status: "concluida" }], plan).map((l) => l.ja_esta);
  fs.writeFileSync(regras, "# Regras aprendidas\n\n- Conferir as colunas no banco antes do DDL de teste · origem pab-ft-001 · 2026-11-21\n");
  fs.cpSync(path.join(p, ".sabia/planejamento/fatias"), path.join(p, ".sabia/planejamento/pag/fatias"), { recursive: true });
  assert.deepEqual([jaEsta(".sabia/planejamento"), jaEsta(".sabia/planejamento/pag")], [[true, false], [false, false]]);
  fs.rmSync(regras);
  const estado = juntarLicoes({ etapa: "acoes", itens: [] }, dados.licoes), [a, b, c] = estado.itens;
  // antes da etapa delas, as lições não saem do servidor para quem não apresenta, e ninguém responde
  assert.deepEqual([visaoDe(estado, { chave: "bia" }).itens.length, visaoDe(estado, { apresentador: true }).itens.length], [0, 3]);
  assert.throws(() => aplicar(estado, { tipo: "manter", nome: "Ana", id: a.id, valor: true }, dados, 0, AP), /na última etapa/);
  estado.etapa = "licoes";
  assert.equal(visaoDe(estado, { chave: "bia" }).itens.length, 3);
  assert.deepEqual(linhasDaSecao(dados, estado), []);  // sem resposta, nada é gravado
  assert.throws(() => aplicar(estado, { tipo: "manter", nome: "Bia", id: a.id, valor: true }, dados), /de quem apresenta/);
  aplicar(estado, { tipo: "manter", nome: "Ana", id: a.id, valor: true }, dados, 0, AP);
  aplicar(estado, { tipo: "manter", nome: "Ana", id: b.id, valor: true }, dados, 0, AP);
  aplicar(estado, { tipo: "manter", nome: "Ana", id: b.id, valor: false }, dados, 0, AP);  // mudou de ideia: Não
  // ninguém cria lição na página, nem quem apresenta: só as dos itens concluídos, para não poluir as Regras aprendidas
  assert.throws(() => aplicar(estado, { tipo: "incluir", nome: "Ana", grupo: "licao", texto: "Combinar a massa antes" }, dados, 9, AP), /vêm dos itens concluídos do ciclo/);
  aplicar(estado, { tipo: "incluir", nome: "Ana", grupo: "acao", texto: "Rever a massa" }, dados, 11, AP);
  assert.deepEqual(estado.itens.slice(0, 3).map((i) => i.manter), [true, false, null]);
  assert.throws(() => aplicar(estado, { tipo: "manter", nome: "Ana", id: c.id, valor: true }, dados, 0, AP), /já é Regra aprendida/);
  assert.throws(() => aplicar(estado, { tipo: "remover", nome: "Ana", id: b.id }, dados, 0, AP), /não se altera nem se remove/);
  // só as marcadas Sim, antes das ações
  const linhas = linhasDaSecao(dados, estado);
  assert.deepEqual(linhas, ["- Lição: Conferir as colunas no banco antes do DDL de teste · origem pab-ft-001", "- Ação: Rever a massa · por Ana"]);
  // de volta do .md: a marcada casa com a do ciclo (sem duplicar) e volta Sim; as outras do ciclo voltam sem resposta
  const lido = juntarLicoes({ itens: importarSecao(dados, trocarSecao(ler(p), "Retro", linhas)) }, dados.licoes);
  assert.deepEqual(lido.itens.filter((i) => i.grupo === "licao").map((i) => `${i.texto} | ${i.origem ?? "-"} | ${i.manter} | ${!!i.do_ciclo}`), [
    "Conferir as colunas no banco antes do DDL de teste | pab-ft-001 | true | true", "L-2 - JaCoCo não rodou | pab-ft-001 | null | true", "Quebrar a extração grande em lotes | pab-at-001 | null | true"]);
  assert.deepEqual(linhasDaSecao(dados, lido), linhas);
});

import { abrirPainel } from "./painel.mjs";
import { licoesDoCiclo } from "../conferencia/licoes.mjs";
import { cerimoniaDoProjeto, cerimoniaPassada, juntarLicoes } from "./cerimonia/dados.mjs";
import { aplicar, visaoDe } from "./cerimonia/regras.mjs";
import { acoesDoBacklog, importarSecao, linhasDaSecao, trocarSecao } from "./cerimonia/secao.mjs";
import { paginaCerimonia } from "./cerimonia/pagina.mjs";
import { publicar } from "./cerimonia/publicar.mjs";

// a cerimônia já iniciada: sobe o painel, aperta o Iniciar e devolve o endereço dela (/review/ ou /retrospectiva/)
const abrirCerimonia = async ({ modo, ...o }) => {
  const q = await abrirPainel(o), url = q.url + (modo === "review" ? "review/" : "retrospectiva/");
  const r = await fetch(url + "iniciar", { method: "POST", headers: { "x-sabia-token": q.token }, body: "{}" });
  if (r.status !== 200) { q.fechar(); await q.fechou; throw new Error((await r.json()).erro); }
  return { ...q, url };
};

test("painel: a review e a retrospectiva nascem paradas e só começam no Iniciar; as abas levam de uma página à outra", async () => {
  const p = projeto("painel"), logs = [];
  const q = await abrirPainel({ projeto: p, exec: git(), log: (x) => logs.push(String(x)), agora });
  try {
    assert.match(logs.at(-1), /^Painel do projeto painel: o quadro Kanban, a review e a retrospectiva \(Ctrl\+C encerra\):\n\n {2}http:\/\/127\.0\.0\.1:\d+\/\n$/);
    // o quadro leva às duas cerimônias pelo ⋯ da sprint (o cliente o desenha), não pelas abas
    assert.match(await (await fetch(q.url)).text(), /id="sprint-mais" popovertarget="sprint-menu"/);
    // sem a barra, redireciona: os caminhos da página são relativos
    const semBarra = await fetch(q.url + "retrospectiva?sprint=x", { redirect: "manual" });
    assert.deepEqual([semBarra.status, semBarra.headers.get("location")], [302, "/retrospectiva/?sprint=x"]);
    for (const [caminho, titulo] of [["review/", "Review"], ["retrospectiva/", "Retrospectiva"]]) {
      const antes = await (await fetch(q.url + caminho)).text();
      assert.match(antes, new RegExp(`<h1>${titulo} da 2026/Sprint 02</h1>`));
      assert.match(antes, new RegExp(`<button type="button" class="btn pri" id="iniciar">Iniciar a ${titulo.toLowerCase()}</button>`));
      assert.match(antes, new RegExp(`<a href="/">Quadro</a>.*<i></i><a href="/${caminho}" aria-current="page">${titulo}</a></nav>`));
      assert.deepEqual([(await (await fetch(q.url + caminho + "dados.json")).json()).iniciada], [false]);
      // antes do Iniciar, nada se registra; e o Iniciar pede o token
      const recusa = await fetch(q.url + caminho + "acao", { method: "POST", headers: { "x-sabia-token": q.token }, body: JSON.stringify({ tipo: "incluir", nome: "Ana", grupo: "positivo", texto: "x" }) });
      assert.deepEqual([recusa.status, (await recusa.json()).erro], [400, `a ${titulo.toLowerCase()} ainda não começou`]);
      assert.equal((await fetch(q.url + caminho + "iniciar", { method: "POST", body: "{}" })).status, 403);
    }
    // quem espera o início é avisado e a página passa a ser a da cerimônia; a outra segue parada
    const espera = await fetch(q.url + "retrospectiva/vivo"), leitor = espera.body.getReader(), dec = new TextDecoder();
    assert.equal(dec.decode((await leitor.read()).value), ": vivo\n\n");
    assert.equal((await fetch(q.url + "retrospectiva/iniciar", { method: "POST", headers: { "x-sabia-token": q.token }, body: "{}" })).status, 200);
    assert.equal(dec.decode((await leitor.read()).value), 'data: {"iniciada":true}\n\n');
    assert.match(await (await fetch(q.url + "retrospectiva/")).text(), /<title>Retrospectiva · 2026\/Sprint 02 · painel<\/title>/);
    assert.equal((await (await fetch(q.url + "retrospectiva/dados.json")).json()).estado.etapa, "pontos");
    assert.equal((await (await fetch(q.url + "review/dados.json")).json()).iniciada, false);
    assert.deepEqual([q.cerimonias.retrospective.iniciada(), q.cerimonias.review.iniciada()], [true, false]);
  } finally { q.fechar(); await q.fechou; }
});

test("cerimônia: o servidor leva a página no tema do quadro, dá a cada pessoa a visão dela, anda pelas etapas com quem abriu e só grava o sprint-<nn>.md no Publicar", async () => {
  const p = projeto("servidor"), logs = [];
  const q = await abrirCerimonia({ projeto: p, modo: "retrospective", exec: git(), log: (x) => logs.push(String(x)), porta: 0, host: "127.0.0.1", agora });
  const embutidoDe = (html) => JSON.parse(html.match(/<script id="dados" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  try {
    const html = await (await fetch(q.url)).text();
    assert.match(html, /<title>Retrospectiva · 2026\/Sprint 02 · servidor<\/title>/);
    assert.match(html, /data-sobria="sobria-sabia"/);  // o tema do quadro
    assert.match(html, /id="publicar"/);  // quem abriu é da equipe e está na máquina
    assert.match(html, /<nav class="etapas" id="etapas"/);
    assert.match(html, /<code>## Retro<\/code> do <code>sprint-02\.md<\/code>/);
    // quem abriu, na máquina dele, é o apresentador; a retro começa vazia, na etapa dos pontos: só quem está na página inclui
    const embutido = embutidoDe(html);
    assert.deepEqual([embutido.apresentador, embutido.estado.etapa], [true, "pontos"]);
    assert.deepEqual(embutido.estado.itens, []);
    assert.equal(ler(p).endsWith("## Retro\n"), true);  // abrir a página não grava nada
    // a página de quem vem pela rede: sem o Publicar, sem ser apresentador, e com a visão de quem ainda não disse o nome
    const dados = cerimoniaDoProjeto({ projeto: p, modo: "retrospective", exec: git(), agora }), deFora = paginaCerimonia(dados, visaoDe({ etapa: "pontos", itens: [{ id: "a", grupo: "positivo", texto: "Vazão de 5", autor: "Ana Souza", votos: [] }] }, {}), "t");
    assert.doesNotMatch(deFora, /id="publicar"/);
    assert.deepEqual([embutidoDe(deFora).apresentador, embutidoDe(deFora).estado.itens], [false, []]);
    // gravar exige o token da página
    const post = (corpo, cab = { "x-sabia-token": q.token }) => fetch(q.url + "acao", { method: "POST", headers: cab, body: JSON.stringify(corpo) });
    const faz = async (corpo) => (await post(corpo)).json();
    assert.equal((await post({}, {})).status, 403);
    assert.equal((await post({}, { "x-sabia-token": q.token, origin: "http://outro.exemplo" })).status, 403);
    assert.match((await faz({ tipo: "incluir", grupo: "positivo", texto: "x" })).erro, /diga o seu nome/);
    await faz({ tipo: "incluir", nome: "Ana Souza", grupo: "positivo", texto: "Vazão de 5" });
    // o /vivo entrega a visão ao abrir e a cada mudança
    const vivo = await fetch(q.url + "vivo?nome=Ana%20Souza"), leitor = vivo.body.getReader(), dec = new TextDecoder();
    const proximo = async () => JSON.parse(dec.decode((await leitor.read()).value).replace(/^data: /, ""));
    assert.equal((await proximo()).itens.length, 1);
    const r = await faz({ tipo: "incluir", nome: "Bia", grupo: "melhoria", texto: "Review sem retorno" });
    assert.equal(r.estado.itens.length, 2);
    assert.equal((await proximo()).itens.at(-1).texto, "Review sem retorno");
    await leitor.cancel();
    assert.match((await faz({ tipo: "incluir", nome: "Bia", grupo: "melhoria", texto: "Review sem retorno" })).erro, /já está na lista/);
    // publica-se só na última etapa; quem abriu libera uma a uma
    assert.match((await faz({ tipo: "publicar", mensagem: "cedo" })).erro, /publicada na última etapa/);
    assert.equal((await faz({ tipo: "avancar", nome: "Ana Souza", de: "pontos" })).estado.etapa, "agrupar");
    assert.equal((await faz({ tipo: "avancar", nome: "Ana Souza", de: "agrupar" })).estado.etapa, "votar");
    assert.match((await faz({ tipo: "avancar", nome: "Ana Souza", de: "agrupar" })).erro, /a etapa já mudou/);  // o clique dobrado não pula etapa
    await faz({ tipo: "votar", nome: "Bia", id: r.estado.itens[1].id });
    await faz({ tipo: "avancar", nome: "Ana Souza", de: "votar" });
    await faz({ tipo: "incluir", nome: "Bia", grupo: "acao", texto: "Fechar no timebox", dono: "ana" });
    assert.equal((await faz({ tipo: "avancar", nome: "Ana Souza", de: "acoes" })).estado.etapa, "licoes");
    assert.equal(ler(p).endsWith("## Retro\n"), true);  // nada disso mexe no sprint-<nn>.md: só o Publicar
    assert.equal((await (await fetch(q.url + "dados.json")).json()).estado.nao_publicado, true);
    assert.deepEqual(fs.readdirSync(path.join(p, ".sabia/local")), ["perfil.json"]);  // e nada fora dele
    assert.match(html, /<input type="text" id="mensagem" maxlength="300" value="2026\/Sprint 02: retrospectiva"/);  // o popup já traz a mensagem
    const pub = await faz({ tipo: "publicar", mensagem: "Task 42 - retro da Sprint 02" });
    assert.deepEqual([pub.ok, pub.commit, pub.estado.nao_publicado], [true, "Task 42 - retro da Sprint 02", false]);
    // o Publicar grava a seção, com quem levantou e quem votou
    assert.ok(ler(p).endsWith("## Retro\n- Positivo: Vazão de 5 · por Ana Souza\n- Melhoria: Review sem retorno · por Bia · 1 voto (Bia)\n- Ação: Fechar no timebox · por Bia · dono ana\n"));
    assert.equal((await fetch(q.url + "outro")).status, 404);
  } finally { q.fechar(); await q.fechou; }
  // de novo: a retro já publicada abre na última etapa, com os pontos, o autor e os votos de volta do sprint-<nn>.md
  const q2 = await abrirCerimonia({ projeto: p, modo: "retrospective", exec: git(), log: () => {}, porta: 0, host: "127.0.0.1", agora });
  try {
    const e2 = (await (await fetch(q2.url + "dados.json")).json()).estado;
    assert.deepEqual([e2.etapa, e2.itens.map((i) => `${i.autor} ${i.votos.map((v) => v.nome).join()}`)], ["licoes", ["Ana Souza ", "Bia Bia", "Bia "]]);
  } finally { q2.fechar(); await q2.fechou; }
  // a review também tem etapas e apresentador, sem o agrupamento; começa no feedback e publica na última
  const q3 = await abrirCerimonia({ projeto: p, modo: "review", exec: git(), log: () => {}, porta: 0, host: "127.0.0.1", agora });
  try {
    const h3 = await (await fetch(q3.url)).text(), post3 = async (corpo) => (await fetch(q3.url + "acao", { method: "POST", headers: { "x-sabia-token": q3.token }, body: JSON.stringify(corpo) })).json();
    assert.match(h3, /<nav class="etapas" id="etapas" aria-label="Etapas da review"/);
    assert.match(h3, /id="modal-etapa"/);
    assert.doesNotMatch(h3, /id="modal-grupo"/);
    assert.deepEqual([embutidoDe(h3).apresentador, embutidoDe(h3).estado.etapa], [true, "feedback"]);
    assert.match((await post3({ tipo: "publicar" })).erro, /a review é publicada na última etapa \(Repriorização do backlog\)/);
    await post3({ tipo: "incluir", nome: "Ana Souza", autor: "Rui", grupo: "pab-ft-001", texto: "Aprovado" });
    assert.equal((await post3({ tipo: "avancar", nome: "Ana Souza", de: "feedback" })).estado.etapa, "ideias");
    await post3({ tipo: "incluir", nome: "Ana Souza", autor: "Rui", grupo: "ideia", texto: "Filtro por data" });
    // a última etapa traz o backlog aberto; quem abriu tem produto e reordena: a ordem só vai ao backlog.md no Publicar
    const e3 = (await post3({ tipo: "avancar", nome: "Ana Souza", de: "ideias" })).estado;
    assert.deepEqual([e3.etapa, e3.backlog.itens.map((i) => i.id), embutidoDe(h3).repriorizar], ["backlog", ["pab-ft-002"], true]);
    assert.equal((await post3({ tipo: "publicar" })).ok, true);
    assert.match(ler(p), /## Review\n- pab-at-001 · sem feedback\n- pab-ft-001 · Aprovado — por Rui\n- ideia ou necessidade · Filtro por data — por Rui\n## Retro\n/);
  } finally { q3.fechar(); await q3.fechou; }
  // a review já publicada abre na última etapa
  const q4 = await abrirCerimonia({ projeto: p, modo: "review", exec: git(), log: () => {}, porta: 0, host: "127.0.0.1", agora });
  try { assert.equal((await (await fetch(q4.url + "dados.json")).json()).estado.etapa, "backlog"); } finally { q4.fechar(); await q4.fechou; }
});

test("sprint passada: a review e a retrospectiva abrem só para leitura, com o que a seção do sprint-<nn>.md guarda; a cerimônia da sprint atual segue na memória", async () => {
  const p = projeto("passada"), S1 = ".sabia/planejamento/sprints/2026/sprint-01.md", texto1 = "# 2026/Sprint 01 · 2026-10-26 → 2026-11-06\n**Meta:** Preparar o extrato\n## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n"
    + "| pab-ft-000 | desenvolvimento | ana | | 2026-10-27 | 2026-10-30 |\n## Review\n- pab-ft-000 · Ficou bom — por Cliente\n- pab-ft-001 · Adiantada — por Bia Lima\n- ideia ou necessidade · Exportar em PDF — por Cliente (pab-ft-009)\n- Backlog: ordem pab-ft-002, pab-ft-001 — por ana\n"
    + "## Retro\n- Positivo: Vazão de 5 · por Ana Souza · 2 votos (Ana Souza, Bia Lima)\n- Lição: Filtrar antes de paginar · origem pab-ft-000\n- Ação: Rever o WIP · por Bia Lima · dono bia\n";
  fs.writeFileSync(path.join(p, S1), texto1);
  fs.appendFileSync(path.join(p, ".sabia/planejamento/backlog.md"), "| pab-ft-000 | Base | fatia | concluida |  | P | ana |  |  |  |  | 2026-10-26 | 2026-10-30 |\n");
  // os dados dizem as sprints do projeto e qual é a da cerimônia; a passada vem marcada como leitura, sem commit possível
  const atual = cerimoniaDoProjeto({ projeto: p, modo: "retrospective", exec: git(), agora });
  assert.deepEqual([atual.sprints.map((s) => s.chave), atual.atual, atual.leitura], [["2026/Sprint 02", "2026/Sprint 01"], "2026/Sprint 02", false]);
  const retro = cerimoniaPassada({ projeto: p, modo: "retrospective", exec: git(), agora, chave: "2026/Sprint 01" });
  assert.deepEqual([retro.dados.leitura, retro.dados.publicada, retro.dados.publicar.ok, retro.dados.sprint.chave, retro.estado.etapa], [true, true, false, "2026/Sprint 01", "licoes"]);
  assert.deepEqual(retro.estado.itens.map((i) => `${i.grupo}: ${i.texto}`), ["positivo: Vazão de 5", "licao: Filtrar antes de paginar", "acao: Rever o WIP"]);
  assert.equal(retro.dados.resumo.linhas, 1);  // os números são os da sprint pedida
  // a review passada: as entregas dela, a entrega com feedback gravado que a regra não lista (pab-ft-001) e o rastro do backlog
  const review = cerimoniaPassada({ projeto: p, modo: "review", exec: git(), agora, chave: "2026/Sprint 01" });
  assert.deepEqual(review.dados.grupos.map((g) => g.id), ["pab-ft-000", "pab-ft-001", "ideia"]);
  assert.deepEqual(review.estado.itens.map((i) => `${i.grupo}: ${i.texto} (${i.autor})${i.cadastrado ?? ""}`), ["pab-ft-000: Ficou bom (Cliente)", "pab-ft-001: Adiantada (Bia Lima)", "ideia: Exportar em PDF (Cliente)pab-ft-009"]);
  assert.deepEqual([review.dados.backlog, review.dados.backlog_gravado, review.estado.backlog], [[], ["ordem pab-ft-002, pab-ft-001 — por ana"], undefined]);
  assert.throws(() => cerimoniaPassada({ projeto: p, modo: "review", exec: git(), agora, chave: "2026/Sprint 02" }), /é a sprint da cerimônia/);
  assert.throws(() => cerimoniaDoProjeto({ projeto: p, modo: "review", exec: git(), agora, chave: "2026/Sprint 09" }), /não há a sprint 2026\/Sprint 09/);
  // a página da passada: sem apresentador nem Publicar, mesmo para quem abriu na própria máquina
  const html = paginaCerimonia(retro.dados, retro.estado, "t", { local: true }), embutidoDe = (h) => JSON.parse(h.match(/<script id="dados" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.doesNotMatch(html, /id="publicar"/);
  assert.match(html, /<select id="sprint">/);
  assert.match(html, /Sprint passada: o <code>sprint-01\.md<\/code> não muda por aqui/);
  assert.deepEqual([embutidoDe(html).apresentador, embutidoDe(html).leitura], [false, true]);
  // o servidor: / é a cerimônia da sprint atual; ?sprint=<chave> mostra a passada sem mexer nela nem no arquivo
  const q = await abrirCerimonia({ projeto: p, modo: "retrospective", exec: git(), log: () => {}, porta: 0, host: "127.0.0.1", agora });
  try {
    await fetch(q.url + "acao", { method: "POST", headers: { "x-sabia-token": q.token }, body: JSON.stringify({ tipo: "incluir", nome: "Ana Souza", grupo: "positivo", texto: "Em curso" }) });
    const passada = embutidoDe(await (await fetch(q.url + "?sprint=" + encodeURIComponent("2026/Sprint 01"))).text());
    assert.deepEqual([passada.leitura, passada.sprint.chave, passada.estado.itens.length], [true, "2026/Sprint 01", 3]);
    assert.equal((await (await fetch(q.url + "dados.json?sprint=" + encodeURIComponent("2026/Sprint 01"))).json()).leitura, true);
    assert.equal((await fetch(q.url + "?sprint=" + encodeURIComponent("2026/Sprint 09"))).status, 404);
    const deVolta = embutidoDe(await (await fetch(q.url + "?sprint=" + encodeURIComponent("2026/Sprint 02"))).text());
    assert.deepEqual([deVolta.leitura, deVolta.estado.etapa, deVolta.estado.itens.map((i) => i.texto)], [false, "pontos", ["Em curso"]]);
    assert.equal(fs.readFileSync(path.join(p, S1), "utf8"), texto1);
  } finally { q.fechar(); await q.fechou; }
});

test("review: a repriorização do backlog — quem apresenta, com produto, reordena e marca a cancelar; o backlog.md só muda no Publicar, no mesmo commit", () => {
  const p = projeto("backlog"), BACKLOG = ".sabia/planejamento/backlog.md", ana = { usuario: "ana", nome: "Ana Souza", produto: true }, AP = { apresentador: true };
  const l = (id, tipo, status, pai = "") => `| ${id} | ${id} | ${tipo} | ${status} |  | M |  | ${pai} |  |  |  | 2026-11-09 |  |  |\n`;
  fs.writeFileSync(path.join(p, BACKLOG), "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em | motivo |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
    + l("pab-ft-001", "fatia", "concluida") + l("pab-ft-002", "fatia", "em-andamento") + l("pab-ft-003", "fatia", "aceita") + l("pab-ft-004", "fatia", "elegivel") + l("pab-ep-01", "épico", "fatiado") + l("pab-ft-006", "fatia", "aceita", "pab-ep-01"));
  const backlog = () => fs.readFileSync(path.join(p, BACKLOG), "utf8"), ordem = () => backlog().split("\n").filter((x) => /^\| [\w-]+-\d+ /.test(x)).map((x) => x.split("|")[1].trim());
  const dados = cerimoniaDoProjeto({ projeto: p, modo: "review", exec: git(), agora, usuario: ana });
  // os itens abertos, na ordem do backlog; cancela-se aqui só o que não está em andamento nem é épico com fatia aberta
  assert.deepEqual(dados.backlog.map((i) => `${i.id} ${i.cancelavel}`), ["pab-ft-002 false", "pab-ft-003 true", "pab-ft-004 true", "pab-ep-01 false", "pab-ft-006 true"]);
  const er = { etapa: "ideias", itens: [], backlog: { itens: dados.backlog, ordem: null, cancelar: {} } }, rf = (acao, d = dados, papel = AP) => aplicar(er, { nome: "Ana", ...acao }, d, 0, papel);
  assert.throws(() => rf({ tipo: "ordenar", id: "pab-ft-004", antes: "pab-ft-002" }), /última etapa da review/);
  er.etapa = "backlog";
  assert.throws(() => rf({ tipo: "ordenar", id: "pab-ft-004", antes: "pab-ft-002" }, dados, {}), /só quem apresenta registra/);
  assert.throws(() => rf({ tipo: "ordenar", id: "pab-ft-004", antes: "pab-ft-002" }, { ...dados, publicar: { ok: true, usuario: { ...ana, produto: false } } }), /de quem tem produto/);
  assert.throws(() => rf({ tipo: "cancelar", id: "pab-ft-004", motivo: "x" }, { ...dados, publicar: { ok: false, motivo: "o projeto está na branch x", usuario: ana } }), /sem commit possível \(o projeto está na branch x\)/);
  assert.throws(() => rf({ tipo: "ordenar", id: "pab-ft-001", antes: "pab-ft-002" }), /pab-ft-001 não está no backlog aberto/);
  assert.throws(() => rf({ tipo: "ordenar", id: "pab-ft-004", antes: "pab-ft-004" }), /não serve de referência/);
  rf({ tipo: "ordenar", id: "pab-ft-004", antes: "pab-ft-002" });
  assert.deepEqual(er.backlog.ordem, ["pab-ft-004", "pab-ft-002", "pab-ft-003", "pab-ep-01", "pab-ft-006"]);
  rf({ tipo: "ordenar", id: "pab-ft-004", depois: "pab-ft-003" });
  assert.equal(er.backlog.ordem, null);  // voltou ao que era: nada a gravar
  assert.deepEqual(acoesDoBacklog(er), []);
  rf({ tipo: "ordenar", id: "pab-ft-006", antes: "pab-ft-003" });
  for (const id of ["pab-ft-002", "pab-ep-01"]) assert.throws(() => rf({ tipo: "cancelar", id, motivo: "x" }), /não se cancela na review/);
  assert.throws(() => rf({ tipo: "cancelar", id: "pab-ft-004", motivo: " " }), /diga o motivo/);
  rf({ tipo: "cancelar", id: "pab-ft-004", motivo: "fora (do) escopo" });
  rf({ tipo: "cancelar", id: "pab-ft-003", motivo: "engano" });
  rf({ tipo: "manter", id: "pab-ft-003" });
  assert.deepEqual(er.backlog, { itens: dados.backlog, ordem: ["pab-ft-002", "pab-ft-006", "pab-ft-003", "pab-ft-004", "pab-ep-01"], cancelar: { "pab-ft-004": "fora do escopo" } });
  // o rastro na ## Review: o trecho da ordem que mudou, o cancelado com o motivo e quem fez
  assert.equal(linhasDaSecao(dados, er).at(-1), "- Backlog: ordem pab-ft-006, pab-ft-003, pab-ft-004, pab-ep-01 · cancelada pab-ft-004 (fora do escopo) — por ana");
  const acoes = acoesDoBacklog(er);
  assert.deepEqual(acoes, [{ tipo: "reordenar", ids: er.backlog.ordem }, { tipo: "cancelar", id: "pab-ft-004", motivo: "fora do escopo" }]);
  // o commit que falha deixa os dois arquivos alterados, e o erro diz isso
  const antes = [backlog(), ler(p)];
  assert.throws(() => publicar(p, dados, er, { exec: git({ commit: { status: 1, stderr: "hook recusou" } }), usuario: ana, acoes }), /os arquivos foram alterados.*git commit: hook recusou.*backlog\.md/);
  assert.ok(backlog() !== antes[0] && ler(p) !== antes[1]); fs.writeFileSync(path.join(p, BACKLOG), antes[0]); fs.writeFileSync(path.join(p, SPRINT), antes[1]);
  // o item que o pull trouxe já concluído derruba o Publicar antes de gravar
  assert.throws(() => publicar(p, dados, er, { exec: git(), usuario: ana, acoes: [...acoes, { tipo: "cancelar", id: "pab-ft-001", motivo: "x" }] }), /pab-ft-001 está concluida/);
  assert.deepEqual([backlog(), ler(p)], antes);
  const chamadas = [];
  assert.deepEqual(publicar(p, dados, er, { exec: git({ chamadas }), usuario: ana, acoes }), { commit: "2026/Sprint 02: review" });
  assert.deepEqual(chamadas, ["pull --rebase", `add -- ${BACKLOG} ${SPRINT}`, `commit --quiet -m 2026/Sprint 02: review -- ${BACKLOG} ${SPRINT}`]);  // um commit só, com os dois
  assert.deepEqual(ordem(), ["pab-ft-001", "pab-ft-002", "pab-ft-006", "pab-ft-003", "pab-ft-004", "pab-ep-01"]);
  assert.match(backlog(), /\| pab-ft-004 \| pab-ft-004 \| fatia \| cancelada \|.*\| fora do escopo · desde \d{4}-\d{2}-\d{2} \|/);
  assert.match(ler(p), /## Review\n- pab-ft-001 · sem feedback\n- Backlog: ordem pab-ft-006, pab-ft-003, pab-ft-004, pab-ep-01 · cancelada pab-ft-004 \(fora do escopo\) — por ana\n## Retro/);
  // republicar sem mexer no backlog mantém a linha do rastro
  const depois = cerimoniaDoProjeto({ projeto: p, modo: "review", exec: git(), agora, usuario: ana }), limpo = { etapa: "backlog", itens: [], backlog: { itens: depois.backlog, ordem: null, cancelar: {} } };
  assert.deepEqual(depois.backlog.map((i) => i.id), ["pab-ft-002", "pab-ft-006", "pab-ft-003", "pab-ep-01"]);
  assert.throws(() => publicar(p, depois, limpo, { exec: git({ limpo: true }), usuario: ana }), /nada a publicar/);
});

test("cerimônia: publicar faz o commit só do sprint-<nn>.md, com a mensagem do fluxo, e diz quando o push falha", () => {
  const p = projeto("publicar"), dados = cerimoniaDoProjeto({ projeto: p, modo: "review", exec: git(), agora }), ana = { usuario: "ana", nome: "Ana Souza", produto: true };
  const chamadas = [];
  const estado = { itens: [] }, antes = ler(p);
  assert.throws(() => publicar(p, dados, estado, { exec: git({ commit: { status: 1, stderr: "hook recusou" } }), usuario: ana }), /os arquivos foram alterados.*git commit: hook recusou/);
  assert.notEqual(ler(p), antes); fs.writeFileSync(path.join(p, SPRINT), antes);  // o commit falhou: a seção fica no arquivo
  assert.deepEqual(publicar(p, dados, estado, { exec: git({ chamadas }), usuario: ana }), { commit: "2026/Sprint 02: review" });
  assert.ok(ler(p).endsWith("## Review\n- pab-at-001 · sem feedback\n- pab-ft-001 · sem feedback\n## Retro\n"));
  assert.deepEqual(chamadas, ["pull --rebase", `add -- ${SPRINT}`, `commit --quiet -m 2026/Sprint 02: review -- ${SPRINT}`]);
  assert.throws(() => publicar(p, dados, estado, { exec: git({ limpo: true }), usuario: ana }), /nada a publicar/);
  assert.throws(() => publicar(p, dados, estado, { exec: git({ push: { status: 1, stderr: "rejected" } }), usuario: ana, mensagem: "Task 7 - review\n" }), /o commit "Task 7 - review" ficou só nesta máquina; o push falhou: rejected/);
  assert.throws(() => publicar(p, dados, estado, { exec: git(), usuario: null }), /não está no equipe\.json/);
});

test("rede: o painel com --rede escuta na rede e dá o link local", async () => {
  const { abrirPainel: abrirQuadro } = await import("./painel.mjs");
  const p = projeto("quadro-rede"), logs = [];
  const q = await abrirQuadro({ projeto: p, exec: git(), log: (x) => logs.push(String(x)), rede: true, agora });
  try {
    assert.equal(q.host, "0.0.0.0");
    assert.match(q.url, /^http:\/\/127\.0\.0\.1:\d+\/$/);  // o link de quem abriu
    assert.ok(Array.isArray(q.urls) && q.urls.every((u) => /^http:\/\/\d+\.\d+\.\d+\.\d+:\d+\/$/.test(u)));  // os da rede
    assert.match(logs.at(-1), /^Painel do projeto quadro-rede: o quadro Kanban, a review e a retrospectiva \(Ctrl\+C encerra\):\n\n {2}http:\/\/127\.0\.0\.1:\d+\/\n/);
    // quem abriu, na máquina dela, não cai na regra da rede (só o pedido de fora fica "só mostra")
    assert.notEqual((await (await fetch(q.url + "dados.json")).json()).quadro.gravacao.motivo, "pela rede, o quadro só mostra");
  } finally { q.fechar(); await q.fechou; }
});

test("retrospectiva: com duas equipes, as lições vêm só das fatias da equipe; a pasta da outra equipe não entra", () => {
  const p = path.join(raiz, "licoes-equipes"), status = (licao) => JSON.stringify({ id: "pab-ft-001", titulo: "pab-ft-001", licoes_aprendidas: [{ licao, regra_proposta: "" }] });
  for (const [f, c] of Object.entries({
    ".sabia/planejamento/fatias/pab-ft-001-extrato/status.json": status("da equipe padrão"),
    ".sabia/planejamento/pag/fatias/pab-ft-001-saldo/status.json": status("da equipe pag"),
    ".sabia/planejamento/pag/fatias/pab-ft-002-filtro/status.json": status("só na pag"),
  })) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), c); }
  const textos = (plan, id = "pab-ft-001") => licoesDoCiclo(p, { itens: [{ Item: id }] }, [{ id, status: "concluida" }], plan).map((l) => l.texto);
  assert.deepEqual([textos(".sabia/planejamento"), textos(".sabia/planejamento/pag"), textos(".sabia/planejamento/pag", "pab-ft-002"), textos(".sabia/planejamento", "pab-ft-002")],
    [["da equipe padrão"], ["da equipe pag"], ["só na pag"], []]);
});
