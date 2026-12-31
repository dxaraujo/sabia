// Testes das telas de documentação do `sabia painel`: o que `documentos.mjs` lê dos arquivos do projeto.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { capacidadeDe, documentosDoProjeto, entregasDoHistorico, linhaDeEntrega, metaMedida, projetoDoSabia, regrasAprendidas, retroDaSprint } from "./documentos.mjs";
import { arquivoDoPainel } from "../painel/codigo.mjs";
import { telasDe } from "../painel/navegador/abas.mjs";
import { paginaHtml } from "../painel/quadro.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-documentos-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const agora = new Date("2026-11-21T12:00:00Z");
function projeto(nome, arquivos) {
  const p = path.join(raiz, nome);
  for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), c); }
  return p;
}

test("documentos: o histórico de entregas em sprints, com a meta, o resultado e os grupos", () => {
  const s = entregasDoHistorico("# Histórico de entregas\n\n## 2026/Sprint 03 · 2026-11-09 → 2026-11-20\n\n**Meta:** o cliente consulta o extrato — atingida\n\n### Novidades\n\n- **Bloqueio de conta** — bloqueia sozinha · pab-ft-031 · MR !42\n\n### Atendimentos\n\n- pab-at-012 · Extrair contas\n\n"
    + "## 2026/Sprint 02 · 2026-10-26 → 2026-11-06\n\n**Meta:** preparar\n");
  assert.deepEqual(s.map((x) => [x.chave, x.inicio, x.fim, x.meta, x.resultado, x.grupos.map((g) => `${g.titulo}:${g.itens.length}`).join()]),
    [["2026/Sprint 03", "2026-11-09", "2026-11-20", "o cliente consulta o extrato", "atingida", "Novidades:1,Atendimentos:1"], ["2026/Sprint 02", "2026-10-26", "2026-11-06", "preparar", null, ""]]);
  assert.deepEqual(s[0].grupos[0].itens[0], { id: "pab-ft-031", titulo: "Bloqueio de conta", frase: "bloqueia sozinha", refs: ["pab-ft-031", "MR !42"], nota: null });
  assert.deepEqual(s[0].grupos[1].itens[0], { id: "pab-at-012", titulo: "Extrair contas", frase: null, refs: [], nota: null });
  // a linha sem a frase (sem MR legível), a do épico concluído com as fatias e a fora do formato
  assert.deepEqual(linhaDeEntrega("**Erro 500 no login** · pab-ft-034 · pab-ep-03"), { id: "pab-ft-034", titulo: "Erro 500 no login", frase: null, refs: ["pab-ft-034", "pab-ep-03"], nota: null });
  assert.deepEqual(linhaDeEntrega("**Extrato** — de 30 · para 90 dias · pab-ft-033 · MR !44"), { id: "pab-ft-033", titulo: "Extrato", frase: "de 30 · para 90 dias", refs: ["pab-ft-033", "MR !44"], nota: null });
  assert.deepEqual(linhaDeEntrega("pab-ep-03 · Bloqueio de conta (pab-ft-030, pab-ft-031)"), { id: "pab-ep-03", titulo: "Bloqueio de conta", frase: null, refs: [], nota: "pab-ft-030, pab-ft-031" });
  assert.deepEqual(linhaDeEntrega("texto solto"), { id: null, titulo: "texto solto", frase: null, refs: [], nota: null });
  assert.deepEqual(entregasDoHistorico("# Histórico de entregas\n"), []);
});

test("documentos: as regras aprendidas com a origem e a data; a linha sem elas ainda é regra", () => {
  assert.deepEqual(regrasAprendidas("# P\n\n## Regras aprendidas\n\n- Filtrar antes de paginar · origem pab-ft-031 · 2026-11-20\n- Regra solta\n\n## Outra\n- não é regra\n", { repositorio: true }),
    [{ regra: "Filtrar antes de paginar", origem: "pab-ft-031", desde: "2026-11-20", repositorio: true }, { regra: "Regra solta", origem: null, desde: null, repositorio: true }]);
  // o arquivo da equipe é só de regras
  assert.deepEqual(regrasAprendidas("# Regras aprendidas\n\n- Da equipe · origem cor-ft-002 · 2026-12-01\n"), [{ regra: "Da equipe", origem: "cor-ft-002", desde: "2026-12-01", repositorio: false }]);
  assert.deepEqual(regrasAprendidas(null), []);
});

test("documentos: cada tela só existe com o arquivo dela; a equipe, os acordos com o medido na sprint atual e as lições à espera", () => {
  const vazio = documentosDoProjeto(projeto("vazio", { "x.txt": "" }), [], { agora });
  assert.deepEqual([vazio.equipe, vazio.capacidade, vazio.acordos, vazio.entregas, vazio.regras, vazio.sprint, vazio.roadmap, vazio.metricas, vazio.indice, vazio.projeto], [null, null, null, null, null, null, null, null, null, null]);
  assert.deepEqual(telasDe(vazio), []);
  const p = projeto("cheio", {
    ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Ana Souza", usuario: "ana", desenvolvedor: true, horas_semana: 40, ausencias: [{ inicio: "2026-11-18", fim: "2026-11-19" }, { inicio: "errada" }] }, { nome: "Eva", usuario: "eva", ativo: false }] }),
    ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", timebox_semanas: 2, sle: { percentual: 85, dias: 5 }, reserva_capacidade_pct: 20, tamanhos: { P: "horas", M: "≈ 1 dia" } }),
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n| pab-ft-001 | Extrato | fatia | concluida |  | M | ana |  |  |  |  | 2026-11-09 | 2026-11-12 |\n",
    ".sabia/planejamento/sprints/2026/sprint-02.md": "# 2026/Sprint 02 · 2026-11-09 → 2026-11-20\n## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | desenvolvimento | ana | | 2026-11-10 | 2026-11-12 |\n",
    ".sabia/planejamento/historico-de-entregas.md": "# Histórico de entregas\n",
    ".sabia/sabia.md": "# P\n## Regras aprendidas\n- Já é regra · origem pab-ft-000 · 2026-11-06\n",
    ".sabia/planejamento/regras-aprendidas.md": "# Regras aprendidas\n\n- Da equipe · origem pab-ft-009 · 2026-11-07\n",
    ".sabia/planejamento/fatias/pab-ft-001-extrato/status.json": JSON.stringify({ id: "pab-ft-001", titulo: "pab-ft-001", licoes_aprendidas: [{ licao: "O filtro vinha depois", regra_proposta: "Filtrar antes de paginar" }, { licao: "Repetida", regra_proposta: "Já é regra" }] }),
  });
  const d = documentosDoProjeto(p, [{ id: "pab-ft-001", status: "concluida" }], { agora });
  // a sprint atual: sem o cabeçalho de capacidade e de reserva, só as linhas (com o responsável)
  assert.deepEqual(d.sprint, { chave: "2026/Sprint 02", inicio: "2026-11-09", fim: "2026-11-20", capacidade: null, reserva: null, linhas: [{ item: "pab-ft-001", trabalho: "desenvolvimento", responsavel: "ana", concluida: true }] });
  assert.deepEqual(d.equipe.map((m) => [m.usuario, m.ativo, m.desenvolvedor, m.produto, m.horas_semana, m.ausencias.length, m.elm_login]), [["ana", true, true, false, 40, 1, null], ["eva", false, false, false, null, 0, null]]);
  // a capacidade da sprint atual: os ativos, as horas por papel, a ausência que cai na sprint e quem decide (ninguém tem produto)
  assert.deepEqual(d.capacidade, { ativos: 1, inativos: 1, horas: { total: 40, desenvolvimento: 40, "especificação": 0, produto: 0 }, ausencias: [{ nome: "Ana Souza", usuario: "ana", inicio: "2026-11-18", fim: "2026-11-19", dias: 2 }], dias_ausentes: 2, decide: [] });
  assert.deepEqual(telasDe(d), [["entregas", "Entregas"], ["equipe", "Equipe"], ["backlog", "Backlog"], ["regras", "Lições aprendidas"], ["acordos", "Acordos"], ["projeto", "Projeto"]]);
  assert.deepEqual([d.acordos.valores.timebox_semanas, d.acordos.medido.sle, d.acordos.duracao_por_tamanho], [2, { dias: 5, alvo: 85, medidos: 1, dentro: 1, pct: 100 }, { M: { itens: 1, mediana: 2, p85: 2 } }]);
  assert.deepEqual(d.entregas, []);
  // sem roadmap.md não há a tela; as métricas existem com a primeira sprint, com o SLE e o lead time dela
  assert.equal(d.roadmap, null);
  assert.deepEqual([d.metricas.vazao_media.desenvolvimento, d.metricas.sprints[0].resumo.sle.pct, d.metricas.sprints[0].resumo.lead_medio.desenvolvimento], [1, 100, 2]);
  assert.deepEqual(d.metricas.sprints.map((s) => [s.chave, s.aberta, s.vazao.desenvolvimento, s.resumo.concluidas, s.entregas.map((e) => `${e.id} ${e.tamanho} ${e.lead_time}`).join()]), [["2026/Sprint 02", false, 1, 1, "pab-ft-001 M 2"]]);
  // a lição que já é regra não espera retrospectiva
  assert.deepEqual(d.regras, { regras: [{ regra: "Da equipe", origem: "pab-ft-009", desde: "2026-11-07", repositorio: false }, { regra: "Já é regra", origem: "pab-ft-000", desde: "2026-11-06", repositorio: true }], licoes: [{ origem: "pab-ft-001", texto: "Filtrar antes de paginar", detalhe: "O filtro vinha depois" }] });
  // a página leva os documentos no JSON e o cliente das telas; a sprint fica na barra do quadro
  const html = paginaHtml({ sabia: "0", projeto: "cheio", quadro: { config: { arquivo: "k.json" } }, documentos: d });
  assert.match(html, /<html lang="pt-BR" data-sobria="sobria-sabia" data-tela="quadro">/);
  assert.match(html, /<div class="lista" id="telas"><\/div>/);
  assert.match(html, /navegador\/quadro\.mjs"><\/script>\n<script type="module" src="[^"]*navegador\/telas\.mjs">/);
  const doNavegador = (f) => arquivoDoPainel(`/_codigo/painel/navegador/${f}`).corpo, novo = doNavegador("quadro/novo-item.mjs");
  // o + Novo item: o tipo em botões, quem pediu, o urgente com o porquê, o IB, o épico pai, a origem, o bug e a sustentação
  for (const campo of ['role="radiogroup" aria-label="Tipo"', 'data-q="externo"', 'name="urgente"', 'name="porque"', 'name="ib"', 'name="pai"', 'name="origem"', 'name="esperado"', 'name="passos"', 'name="prazo"', 'name="origem_pedido"', "pedido como urgente"])
    assert.ok(novo.includes(campo), campo);
  // o texto mais longo vai em caixa de várias linhas; os campos curtos seguem de uma linha
  for (const n of ["pedido", "porque", "esperado", "passos", "origem_pedido"]) assert.match(novo, new RegExp('<textarea name="' + n + '" rows="[3-5]"'), n);
  for (const n of ["titulo", "ib", "origem"]) assert.match(novo, new RegExp('<input type="text" name="' + n + '"'), n);
  assert.match(novo, /<input type="date" name="prazo">/);
});


test("documentos: as métricas pelas sprints fechadas, o índice dos documentos de cada item, as atas, o glossário e a tela Projeto", () => {
  const sprint = (n, de, ate, linhas) => `# 2026/Sprint ${n} · ${de} → ${ate}\n\n**Capacidade:** vazão prevista 2 · migrados 0 · sobra 2\n\n## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n${linhas}`;
  const p = projeto("telas", {
    ".sabia/planejamento/acordos.json": JSON.stringify({ modo: "scrum", sle: { percentual: 85, dias: 5 }, reserva_capacidade_pct: 20 }),
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + "| pab-ep-04 | Extrato | épico | fatiado | | | | | | | | | 2026-10-01 | |\n| pab-ep-05 | Boleto | épico | em-especificacao | | | | | | | | | 2026-10-01 | |\n| pab-ep-06 | Régua | épico | a-moldar | | | | | | | | | 2026-10-01 | |\n"
      + "| pab-ft-001 | Extrato | fatia | concluida | | M | ana | pab-ep-04 | | | | | 2026-10-12 | 2026-10-21 |\n| pab-ft-002 | PDF | fatia | concluida | | G | ana | pab-ep-04 | | | | | 2026-10-12 | 2026-11-06 |\n| pab-ft-003 | Filtro | fatia | elegivel | | P | | pab-ep-04 | | | | | 2026-11-01 | |\n"
      + "| pab-ft-004 | Login | bug | aceita | | P | | | | | | | 2026-11-01 | |\n| pab-at-001 | Extrair | sustentação | nova | | | | | | | | | 2026-11-01 | |\n",
    ".sabia/planejamento/sprints/2026/sprint-01.md": sprint("01", "2026-10-12", "2026-10-23", "| pab-ft-001 | desenvolvimento | ana | | 2026-10-19 | 2026-10-21 |\n"),
    ".sabia/planejamento/sprints/2026/sprint-02.md": sprint("02", "2026-10-26", "2026-11-06", "| pab-ft-002 | desenvolvimento | ana | | 2026-10-27 | 2026-11-06 |\n| pab-at-001 | atendimento | ana | | 2026-10-27 | 2026-10-28 |\n"),
    ".sabia/planejamento/sprints/2026/sprint-03.md": sprint("03", "2026-11-09", "2026-11-27", "| pab-ft-003 | desenvolvimento | — | | | |\n"),
    ".sabia/planejamento/epicos/pab-ep-04-extrato/pitch.md": "# Pitch\n", ".sabia/planejamento/epicos/pab-ep-04-extrato/prd.md": "# PRD\n", ".sabia/planejamento/epicos/pab-ep-04-extrato/pab-ep-04-extrato.json": JSON.stringify({ id: "pab-ep-04", titulo: "Extrato", prd: { aprovado_por: "bia", aprovado_em: "2026-10-05" } }),
    ".sabia/planejamento/epicos/pab-ep-05-boleto/pitch.md": "# Pitch\n", ".sabia/planejamento/epicos/pab-ep-05-boleto/pab-ep-05-boleto.json": JSON.stringify({ id: "pab-ep-05", titulo: "Boleto", investimento: { decisao: "investir", por: "bia", em: "2026-10-02" } }),
    ".sabia/planejamento/fatias/pab-ft-001-extrato/pab-ft-001-extrato.json": JSON.stringify({ id: "pab-ft-001", titulo: "pab-ft-001", pedido: "x", tipo: "fatia" }), ".sabia/planejamento/fatias/pab-ft-003-filtro/pab-ft-003-filtro.json": JSON.stringify({ id: "pab-ft-003", titulo: "pab-ft-003", pedido: "x", tipo: "fatia" }),
    ".kiro/specs/pab-ft-001-extrato/tasks.md": "- [x] 1\n", ".sabia/planejamento/fatias/pab-ft-001-extrato/status.json": JSON.stringify({ id: "pab-ft-001", titulo: "pab-ft-001" }),
    ".sabia/planejamento/atas/pab-ata-02-2026-11-11-kickoff-da-cobranca.md": "---\ntype: Ata de Reunião\ntitle: ATA - 2026-11-11 Kickoff da cobrança\nstatus: stable\nverified: {by: human:bia, at: 2026-11-12}\n---\n**Reunião:** 2026-11-11 · 10h00 · Kickoff · **Item:** pab-ep-05 · pab-ft-003\n\n## Participantes\n\n| Nome | Papel |\n|---|---|\n| Bia Lima | P.O. |\n| Rui Prado | cliente |\n\n## Discussão\n\n### Regras\n\n| R-nn | Regra |\n|---|---|\n| R-01 | não é decisão |\n\n"
      + "## Decisões\n\n| D-nn | Item | Decisão | Por quê | Quem | Quando | Fonte |\n|---|---|---|---|---|---|---|\n| D-01 | pab-ep-05 | a | — | Bia | 2026-11-11 | pab-ata-02 |\n| D-02 | pab-ft-003 | b | — | — | 2026-11-11 | pab-ata-02 |\n\n## Em aberto\n\n## Encaminhamentos\n\n| O quê | Quem | Até |\n|---|---|---|\n| Levantar o volume | Caio (dev) | 2026-12-02 |\n| Sem prazo | Bia | — |\n",
    ".sabia/planejamento/atas/pab-ata-01-2026-10-02-alinhamento.md": "sem frontmatter\n", ".sabia/planejamento/atas/rascunho.md": "fora do nome\n",
    ".sabia/glossario.md": "# Glossário\n\n| Termo | Definição | Evitar | Fonte |\n|---|---|---|---|\n| Tentativa de login | Envio de credenciais | acesso | D-02 |\n",
    ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Ana Souza", usuario: "ana", elm_login: "asouza", desenvolvedor: true, horas_semana: 40, ausencias: [{ inicio: "2026-11-05", fim: "2026-11-10" }, { inicio: "2026-12-22", fim: "2026-12-31" }] },
      { nome: "Bia Lima", usuario: "bia", especificador: true, produto: true, horas_semana: 30 }, { nome: "Eva", usuario: "eva", produto: true, horas_semana: 40, ausencias: [{ inicio: "2026-11-09", fim: "2026-11-27" }], ativo: false }] }),
    ".sabia/config/agentes.json": JSON.stringify({ alvos: ["kiro", "opencode"], sabia: "2.2.0", formato_spec: "openspec", validar_spec: true, equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], glossario: ".sabia/glossario.md", adr: null, elm: { pa: "cobranca" }, toolkits: { java: { versao: "1.2.0" } }, agentes: { "sa-pesquisador": { mcp: ["sqlcl/sql_run"] }, "sa-revisor": { mcp: ["sqlcl/sql_run"] } } }),
    ".sabia/sabia.md": "# Sabiá\n\n## Projeto\n\n| Item | Valor | Fonte |\n|---|---|---|\n| Stack | Node 22 | package.json |\n| Módulos | `<módulo: o que faz>` | |\n\n## Comandos\n\n**CI:** `não há`\n\n| Ação | `api` | `web` |\n|---|---|---|\n| Compilar | `npm run build` | — |\n| Testes | `npm test` | `npm run test:web` |\n| Lint | `<comando>` | — |\n\n"
      + "## Verificação de aceite\n\n| Item | `api` | `web` |\n|---|---|---|\n| Executar | `npm run dev` | |\n| URL de teste | `http://localhost:8080` | |\n\n## Regras aprendidas\n",
    ".sabia/fluxo/sa-desenvolver/codificar/passos/mr.md": "---\n{\"base\": \"abc\", \"resumo\": \"inclui o checklist de segurança\"}\n---\ntexto\n",
    ".sabia/template/sa-refinar/ficha.md": "---\n{\"base\": \"abc\"}\n---\ntexto\n",
    ".sabia/fluxo/sa-desenvolver/codificar/passos/seguranca.md": "---\n{\"resumo\": \"confere o checklist do time\"}\n---\ntexto\n",
    ".sabia/fluxo/sa-desenvolver/codificar/codificar.md": "---\n{\"inserir\": [{\"id\": \"seguranca\", \"depois\": \"mr\"}], \"remover\": [\"licoes\"]}\n---\n",
  });
  const itens = [["pab-ep-04", "épico", "fatiado"], ["pab-ep-05", "épico", "em-especificacao"], ["pab-ep-06", "épico", "a-moldar"], ["pab-ft-001", "fatia", "concluida", "pab-ep-04"], ["pab-ft-002", "fatia", "concluida", "pab-ep-04"], ["pab-ft-003", "fatia", "elegivel", "pab-ep-04"],
    ["pab-ft-004", "bug", "aceita"], ["pab-at-001", "sustentação", "nova"]].map(([id, tipo, status, pai]) => ({ id, tipo, status, pai: pai ?? null }));
  const d = documentosDoProjeto(p, itens, { agora });
  // a vazão média é do histórico (as sprints fechadas); o SLE e o lead time são de cada sprint, como na `sabia metricas`
  const m = d.metricas;
  assert.deepEqual([m.vazao_media.desenvolvimento, Object.keys(m).includes("sle"), m.sprints[1].resumo.sle.medidos > 0], [1, false, true]);
  assert.deepEqual(m.sprints.map((s) => [s.chave, s.aberta, s.prevista, s.vazao.desenvolvimento, s.vazao.atendimento, s.entregas.map((e) => e.id).join()]),
    [["2026/Sprint 03", true, 2, 0, 0, ""], ["2026/Sprint 02", false, 2, 1, 1, "pab-ft-002,pab-at-001"], ["2026/Sprint 01", false, 2, 1, 0, "pab-ft-001"]]);
  // o previsto contra o feito: a soma das mesmas sprints da vazão média (as fechadas), e o arquivo de cada sprint
  assert.deepEqual([m.previsto_feito, m.sprints[1].arquivo], [{ sprints: ["2026/Sprint 02", "2026/Sprint 01"], prevista: 4, feita: 2, pct: 50 }, ".sabia/planejamento/sprints/2026/sprint-02.md"]);
  // a capacidade: só os ativos contam; a ausência é recortada à sprint atual (09/11 a 27/11) e a de dezembro fica fora; com ELM, o elm_login aparece
  assert.deepEqual(d.capacidade, { ativos: 2, inativos: 1, horas: { total: 70, desenvolvimento: 40, "especificação": 30, produto: 30 }, ausencias: [{ nome: "Ana Souza", usuario: "ana", inicio: "2026-11-09", fim: "2026-11-10", dias: 2 }], dias_ausentes: 2, decide: ["Bia Lima"] });
  assert.deepEqual([d.equipe[0].elm_login, capacidadeDe(d.equipe, null).ausencias, capacidadeDe(d.equipe, null).horas.total], ["asouza", [], 70]);
  assert.deepEqual([m.duracao_por_tamanho, d.acordos.duracao_por_tamanho], [{ G: { itens: 1, mediana: 10, p85: 10 }, M: { itens: 1, mediana: 2, p85: 2 } }, m.duracao_por_tamanho]);
  // o índice: o que existe na pasta e o que falta para a etapa; o plano e o status não são cobrados (vivem na branch do item)
  assert.deepEqual(d.indice.itens.map((x) => [x.id, x.docs.join(), x.falta.join(), x.fatias, x.prd_aprovado, x.decisao]), [["pab-ep-04", "Pitch,PRD", "", 3, true, null], ["pab-ep-05", "Pitch", "PRD", 0, null, "investir"], ["pab-ep-06", "", "Pitch", 0, null, null],
    ["pab-ft-001", "Ficha,Plano,Status", "", null, null, null], ["pab-ft-002", "", "", null, null, null], ["pab-ft-003", "Ficha", "", null, null, null], ["pab-ft-004", "", "Ficha", null, null, null], ["pab-at-001", "", "Registro", null, null, null]]);
  // a ata: a aprovação de quem conduziu, os participantes, as decisões (só as da seção Decisões) e os encaminhamentos; a sem frontmatter não quebra
  assert.deepEqual(d.indice.atas.map((a) => [a.id, a.data, a.titulo, a.item, a.decisoes.length, a.arquivo]), [["pab-ata-02", "2026-11-11", "Kickoff da cobrança", "pab-ep-05", 2, ".sabia/planejamento/atas/pab-ata-02-2026-11-11-kickoff-da-cobranca.md"], ["pab-ata-01", "2026-10-02", "alinhamento", null, 0, ".sabia/planejamento/atas/pab-ata-01-2026-10-02-alinhamento.md"]]);
  assert.deepEqual([d.indice.atas[0].aprovada, d.indice.atas[0].participantes, d.indice.atas[0].decisoes, d.indice.atas[0].encaminhamentos],
    [{ por: "bia", em: "2026-11-12" }, ["Bia Lima", "Rui Prado"], [{ id: "D-01", item: "pab-ep-05", decisao: "a", quem: "Bia" }, { id: "D-02", item: "pab-ft-003", decisao: "b", quem: null }], [{ oque: "Levantar o volume", quem: "Caio (dev)", ate: "2026-12-02" }, { oque: "Sem prazo", quem: "Bia", ate: null }]]);
  assert.deepEqual(d.indice.atas[0].itens, ["pab-ep-05", "pab-ft-003"]);
  assert.deepEqual([d.indice.atas[1].aprovada, d.indice.atas[1].participantes, d.indice.atas[1].decisoes, d.indice.atas[1].encaminhamentos], [null, [], [], []]);
  assert.deepEqual(d.indice.glossario, { arquivo: ".sabia/glossario.md", termos: [{ termo: "Tentativa de login", definicao: "Envio de credenciais", evitar: "acesso", fonte: "D-02" }] });
  // a tela Projeto: os comandos de teste e de execução primeiro, sem o que é só o modelo; a configuração e as cópias do fluxo
  const pr = d.projeto;
  assert.deepEqual([pr.modulos, pr.ci, pr.comandos.map((l) => `${l.acao}: ${l.valores.map((v) => v ?? "").join(" | ")}`)], [["api", "web"], "não há", ["Testes: npm test | npm run test:web", "Executar: npm run dev | ", "URL de teste: http://localhost:8080 | ", "Compilar: npm run build | "]]);
  // a configuração é a do agentes.json: nada além do nome da tool de consulta dos agentes (uma vez só)
  assert.deepEqual(pr.config, { formato_spec: "OpenSpec", pasta_spec: "openspec/changes", validar_spec: true, branch_base: "main", prefixo_branch: null, alvos: ["kiro", "opencode"], sabia: "2.2.0", elm: { pa: "cobranca", bundle: null, itens: true, requisitos: true } });
  // as personalizações: o `<fluxo>.md` com o que insere e remove, o passo trocado (tem a base), o passo novo e o template trocado
  assert.deepEqual(pr.mudancas, [{ nome: "sa-desenvolver.codificar · o fluxo", arquivo: ".sabia/fluxo/sa-desenvolver/codificar/codificar.md", forma: "insere seguranca · remove licoes", resumo: null },
    { nome: "sa-desenvolver.codificar · passo mr", arquivo: ".sabia/fluxo/sa-desenvolver/codificar/passos/mr.md", forma: "trocado", resumo: "inclui o checklist de segurança" },
    { nome: "sa-desenvolver.codificar · passo seguranca", arquivo: ".sabia/fluxo/sa-desenvolver/codificar/passos/seguranca.md", forma: "novo", resumo: "confere o checklist do time" },
    { nome: "template sa-refinar/ficha.md", arquivo: ".sabia/template/sa-refinar/ficha.md", forma: "trocado", resumo: null }]);
  assert.deepEqual(telasDe(d).map(([id]) => id), ["entregas", "equipe", "backlog", "acordos", "projeto"]);
  // o glossário que o agentes.json desliga (null) ou aponta para fora do projeto não é lido
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], glossario: null }));
  const semElm = documentosDoProjeto(p, itens, { agora });
  // sem ELM, o elm_login não sai do arquivo; o formato de spec padrão é o Kiro
  assert.deepEqual([semElm.indice.glossario, semElm.equipe[0].elm_login, semElm.projeto.config.formato_spec, semElm.projeto.config.pasta_spec, semElm.projeto.config.elm], [null, null, "Kiro", ".kiro/specs", null]);
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], glossario: "../telas/.sabia/glossario.md" }));
  assert.equal(documentosDoProjeto(p, itens, { agora }).indice.glossario, null);
});

test("documentos: a retro (lições, melhorias pelos votos e ações com o dono) e a meta medida da sprint", () => {
  const sprint = "# 2026/Sprint 01 · 2026-11-10 → 2026-11-24\n## Retro\n- Positivo: deu certo · por Ana · 2 votos (Ana, Bia)\n- Melhoria: revisar antes · por Bia · 1 voto (Ana)\n- Melhoria: fechar no prazo · por Ana · 4 votos (Ana, Bia, Caio, Duda)\n"
    + "  - ponto recuado · por Caio\n- Lição: a base certa é a de pagamentos · origem pab-at-005\n- Ação: … · por Bia\n- Ação: dobrar a revisão · sobre Negativo: MR lento · por Ana · dono ana.souza\n## Métricas\n- Medida em: 2026-11-25 · meta não atingida — a pab-ft-002 voltou ao backlog\n- Conclusão: 1 de 2\n";
  assert.deepEqual(retroDaSprint(sprint), { licoes: [{ texto: "a base certa é a de pagamentos", origem: "pab-at-005" }], melhorias: [{ texto: "fechar no prazo", votos: 4 }, { texto: "revisar antes", votos: 1 }], acoes: [{ texto: "dobrar a revisão", dono: "ana.souza" }] });
  assert.deepEqual(retroDaSprint("# sem retro\n"), { licoes: [], melhorias: [], acoes: [] });
  assert.deepEqual(metaMedida(sprint), { resultado: "não atingida", porque: "a pab-ft-002 voltou ao backlog" });
  assert.deepEqual(metaMedida("## Métricas\n- Medida em: 2026-11-25 · meta atingida\n"), { resultado: "atingida", porque: null });
  assert.equal(metaMedida("## Métricas\n- Conclusão: 1 de 2\n"), null);
});

test("documentos: do sabia.md, as regras críticas, a especificação e as categorias", () => {
  const sabia = "# P\n## Projeto\n| Item | Valor | Fonte |\n|---|---|---|\n| Stack | `Java` | pom |\n| Regras críticas | `Banco só leitura` | a |\n| Regras críticas | `Sem var` | b |\n"
    + "## Especificação\n| Item | Valor |\n|---|---|\n| Telas | `não` — sim: o protótipo só vale aprovado |\n| Glossário · ADRs | `GL do DOORS` · `.sabia/adr/` |\n| Vazio | — |\n"
    + "## Sustentação\nTexto.\n| Categoria | Descrição | Exemplo |\n|---|---|---|\n| `AT` | atendimento: chamado do cliente | pab-at-005 |\n";
  assert.deepEqual(projetoDoSabia(sabia), { regras_criticas: ["Banco só leitura", "Sem var"], especificacao: [{ item: "Telas", valor: "não" }, { item: "Glossário · ADRs", valor: "GL do DOORS · .sabia/adr/" }], categorias: [{ codigo: "AT", nome: "atendimento" }] });
  assert.deepEqual(projetoDoSabia(""), { regras_criticas: [], especificacao: [], categorias: [] });
});

test("documentos: no kanban, a conclusão com data no futuro não tira as semanas da tela: a atual existe sempre", () => {
  const P = ".sabia/planejamento", linha = (fim) => `# Kanban\n\n## Itens\n\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | desenvolvimento | ana | | 2026-11-16 | ${fim} |\n`;
  const semanas = (nome, fim) => documentosDoProjeto(projeto(nome, { ".sabia/config/agentes.json": JSON.stringify({ sabia: "3.9.3", equipes: [{ sigla: "pab", nome: "A", planejamento: P, branch_base: "main" }] }),
    [`${P}/acordos.json`]: '{ "modo": "kanban" }', [`${P}/backlog.md`]: "| id | tipo | titulo | status |\n|---|---|---|---|\n| pab-ft-001 | fatia | A | concluida |\n", [`${P}/kanban.md`]: linha(fim) }), [], { agora }).metricas?.sprints?.map((s) => s.inicio);
  assert.deepEqual(semanas("futuro", "2027-01-05"), ["2026-11-16"]);
  assert.deepEqual(semanas("passado", "2026-11-10"), ["2026-11-16", "2026-11-09"]);
});

test("documentos: na migração decidida com .feature, o burn-up conta os cenários das fatias; o bug não conta", () => {
  const P = ".sabia/planejamento", ft = (id, n) => ({ [`${P}/fatias/${id}-x/${id}-x.json`]: JSON.stringify({ id, tipo_fatia: "implementação", cenarios: `${id}-x.feature` }),
    [`${P}/fatias/${id}-x/${id}-x.feature`]: `# language: pt\n@${id}\nFuncionalidade: x\n\n${Array.from({ length: n }, (_, k) => `  @CT-00${k + 1} @paridade:a.feature:c${k}\n  Cenário: c${k}\n    Dado x\n    Então y\n`).join("\n")}` });
  const backlog = "| id | tipo | título | status | entrou_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | fatia | A | concluida | 2026-11-02 | 2026-11-12 |\n| pab-ft-002 | fatia | B | nova | 2026-11-02 | |\n| pab-bg-001 | bug | C | nova | 2026-11-02 | |\n";
  const arqs = { ".sabia/config/agentes.json": JSON.stringify({ sabia: "3.9.4", equipes: [{ sigla: "pab", nome: "A", planejamento: P, branch_base: "main" }] }),
    [`${P}/acordos.json`]: JSON.stringify({ modo: "kanban", escopo: "fechado", meta: "trocar", prazo: "2027-03-01" }), [`${P}/backlog.md`]: backlog, ...ft("pab-ft-001", 2), ...ft("pab-ft-002", 3) };
  const b = (nome, extra) => documentosDoProjeto(projeto(nome, { ...arqs, ...extra }), [], { agora }).burnup;
  const com = b("mig-cenarios", { [`${P}/extracao.json`]: JSON.stringify({ em: "2026-11-02", regras: { "EMP-01": { t: "x", c: "🟢", d: "migra" } } }) });
  assert.deepEqual([com.unidade_de_conta, com.total, com.feitos], ["cenário", 5, 2]);
  const sem = b("mig-sem-decisao", { [`${P}/extracao.json`]: JSON.stringify({ em: "2026-11-02", regras: { "EMP-01": { t: "x", c: "🟢", d: "" } } }) });
  assert.deepEqual([sem.unidade_de_conta, sem.total, sem.feitos], [undefined, 3, 1]);
});

test("documentos: na migração com .feature, a release mostra os cenários, as fatias e as regras sem fatia do épico dela", () => {
  const P = ".sabia/planejamento", ft = (id, n) => ({ [`${P}/fatias/${id}-x/${id}-x.json`]: JSON.stringify({ id, tipo_fatia: "implementação", cenarios: `${id}-x.feature` }),
    [`${P}/fatias/${id}-x/${id}-x.feature`]: `# language: pt\n@${id}\nFuncionalidade: x\n\n${Array.from({ length: n }, (_, k) => `  @CT-00${k + 1} @paridade:a.feature:c${k}\n  Cenário: c${k}\n    Dado x\n    Então y\n`).join("\n")}` });
  const backlog = "| id | tipo | título | status | pai | release | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|\n| pab-ep-001 | épico | E | fatiado | | R1 | 2026-11-02 | |\n"
    + "| pab-ft-001 | fatia | A | concluida | pab-ep-001 | | 2026-11-02 | 2026-11-12 |\n| pab-ft-002 | fatia | B | nova | pab-ep-001 | | 2026-11-02 | |\n| pab-bg-001 | bug | C | nova | | R1 | 2026-11-02 | |\n";
  const cab = "| Regra | O que diz | No legado | Decisão | Contexto | Item | Cenário | Release | Situação no confronto | No sistema novo | Prova | Estado |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n";
  const arqs = { ".sabia/config/agentes.json": JSON.stringify({ sabia: "3.9.4", equipes: [{ sigla: "pab", nome: "A", planejamento: P, branch_base: "main" }] }),
    [`${P}/acordos.json`]: JSON.stringify({ modo: "kanban", escopo: "fechado", meta: "trocar", prazo: "2027-03-01" }), [`${P}/backlog.md`]: backlog, ...ft("pab-ft-001", 2), ...ft("pab-ft-002", 3),
    [`${P}/roadmap.md`]: "# Roadmap\n\n## R1\n\n| Campo | Valor |\n|---|---|\n| Objetivos | emprestar |\n",
    [`${P}/epicos/pab-ep-001-e/pab-ep-001-e.json`]: JSON.stringify({ id: "pab-ep-001", pedido: "E · Fonte: BC-01 Circulação" }),
    [`${P}/mapa-migracao.md`]: `# Mapa da migração\n\n## Regras\n\n${cab}| EMP-09 | x | | | BC-01 Circulação | | | | | | | sem destino |\n`,
    [`${P}/extracao.json`]: JSON.stringify({ em: "2026-11-02", regras: { "EMP-01": { t: "x", c: "🟢", d: "migra" } } }) };
  const cards = [["pab-ep-001", "épico", "fatiado", null], ["pab-ft-001", "fatia", "concluida", "pab-ep-001"], ["pab-ft-002", "fatia", "nova", "pab-ep-001"], ["pab-bg-001", "bug", "nova", null]].map(([id, tipo, status, pai]) => ({ id, tipo, status, pai }));
  const [r] = documentosDoProjeto(projeto("mig-release", arqs), cards, { agora }).roadmap.releases;
  assert.deepEqual([r.cenarios, r.concluidos, r.fatias, r.prontas, r.semFatia, r.total], [5, 2, 2, 1, ["EMP-09"], 3]);
});

test("documentos: a carga de revisão por período do cronograma, com a reforçada pesando 2; sem revisoes_semana, nada", () => {
  const P = ".sabia/planejamento", ficha = (id, verificacao) => ({ [`${P}/fatias/${id}-x/${id}-x.json`]: JSON.stringify({ id, tipo_fatia: "implementação", verificacao }) });
  const backlog = "| id | tipo | título | status | entrou_em | concluida_em |\n|---|---|---|---|---|---|\n| pab-ft-001 | fatia | A | nova | 2026-11-02 | |\n| pab-ft-002 | fatia | B | nova | 2026-11-02 | |\n";
  const cron = "# Cronograma\n\n| Período | Início | Fim | Itens |\n|---|---|---|---|\n| Semana 1 | 2026-12-07 | 2026-12-13 | pab-ft-001 |\n| Semana 2 | 2026-12-14 | 2026-12-20 | pab-ft-001, pab-ft-002 |\n";
  const membro = (revisoes_semana) => ({ nome: "Ana", usuario: "ana", desenvolvedor: true, horas_semana: 40, ausencias: [], ativo: true, revisoes_semana });
  const arqs = (membros) => ({ ".sabia/config/agentes.json": JSON.stringify({ sabia: "3.9.4", equipes: [{ sigla: "pab", nome: "A", planejamento: P, branch_base: "main" }] }),
    [`${P}/acordos.json`]: JSON.stringify({ modo: "kanban", escopo: "fechado", meta: "trocar", prazo: "2027-03-01" }), [`${P}/backlog.md`]: backlog, [`${P}/cronograma.md`]: cron,
    [`${P}/equipe.json`]: JSON.stringify({ membros }), ...ficha("pab-ft-001", "padrão"), ...ficha("pab-ft-002", "reforçada") });
  const r = documentosDoProjeto(projeto("revisao-com", arqs([membro(2)])), [], { agora }).revisao;
  assert.deepEqual(r, { periodos: [{ periodo: "Semana 1", carga: 1, capacidade: 2, acima: false }, { periodo: "Semana 2", carga: 3, capacidade: 2, acima: true }], acima: ["Semana 2"] });
  assert.equal(documentosDoProjeto(projeto("revisao-sem", arqs([membro(undefined)])), [], { agora }).revisao, null);
});
