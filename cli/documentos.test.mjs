// Testes das telas de documentação do `sabia painel`: o que `documentos.mjs` lê dos arquivos do projeto.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { capacidadeDe, documentosDoProjeto, entregasDoHistorico, epicosSemRelease, linhaDeEntrega, metaMedida, projetoDoSabia, regrasAprendidas, releasesDoRoadmap, retroDaSprint } from "./documentos.mjs";
import { telasDe } from "./telas.mjs";
import { paginaHtml } from "./kanban.mjs";

const raiz = fs.mkdtempSync(path.join(os.tmpdir(), "sabia-documentos-"));
after(() => fs.rmSync(raiz, { recursive: true, force: true }));
const agora = new Date("2026-11-21T12:00:00Z");
function projeto(nome, arquivos) {
  const p = path.join(raiz, nome);
  for (const [f, c] of Object.entries(arquivos)) { fs.mkdirSync(path.dirname(path.join(p, f)), { recursive: true }); fs.writeFileSync(path.join(p, f), c); }
  return p;
}

test("documentos: o histórico de entregas em sprints, com a meta, o resultado e os grupos", () => {
  const s = entregasDoHistorico("# Histórico de entregas\n\n## 2026/Sprint 03 · 2026-11-09 → 2026-11-20\n\n**Meta:** o cliente consulta o extrato — atingida\n\n### Novidades\n\n- **Bloqueio de conta** — bloqueia sozinha · FT-031 · MR !42\n\n### Atendimentos\n\n- AT-012 · Extrair contas\n\n"
    + "## 2026/Sprint 02 · 2026-10-26 → 2026-11-06\n\n**Meta:** preparar\n");
  assert.deepEqual(s.map((x) => [x.chave, x.inicio, x.fim, x.meta, x.resultado, x.grupos.map((g) => `${g.titulo}:${g.itens.length}`).join()]),
    [["2026/Sprint 03", "2026-11-09", "2026-11-20", "o cliente consulta o extrato", "atingida", "Novidades:1,Atendimentos:1"], ["2026/Sprint 02", "2026-10-26", "2026-11-06", "preparar", null, ""]]);
  assert.deepEqual(s[0].grupos[0].itens[0], { id: "FT-031", titulo: "Bloqueio de conta", frase: "bloqueia sozinha", refs: ["FT-031", "MR !42"], nota: null });
  assert.deepEqual(s[0].grupos[1].itens[0], { id: "AT-012", titulo: "Extrair contas", frase: null, refs: [], nota: null });
  // a linha sem a frase (sem MR legível), a do épico concluído com as fatias e a fora do formato
  assert.deepEqual(linhaDeEntrega("**Erro 500 no login** · FT-034 · EP-03"), { id: "FT-034", titulo: "Erro 500 no login", frase: null, refs: ["FT-034", "EP-03"], nota: null });
  assert.deepEqual(linhaDeEntrega("**Extrato** — de 30 · para 90 dias · FT-033 · MR !44"), { id: "FT-033", titulo: "Extrato", frase: "de 30 · para 90 dias", refs: ["FT-033", "MR !44"], nota: null });
  assert.deepEqual(linhaDeEntrega("EP-03 · Bloqueio de conta (FT-030, FT-031)"), { id: "EP-03", titulo: "Bloqueio de conta", frase: null, refs: [], nota: "FT-030, FT-031" });
  assert.deepEqual(linhaDeEntrega("texto solto"), { id: null, titulo: "texto solto", frase: null, refs: [], nota: null });
  assert.deepEqual(entregasDoHistorico("# Histórico de entregas\n"), []);
});

test("documentos: as regras aprendidas com a origem e a data; a linha sem elas ainda é regra", () => {
  assert.deepEqual(regrasAprendidas("# P\n\n## Regras aprendidas\n\n- Filtrar antes de paginar · origem FT-031 · 2026-11-20\n- Regra solta\n\n## Outra\n- não é regra\n", { repositorio: true }),
    [{ regra: "Filtrar antes de paginar", origem: "FT-031", desde: "2026-11-20", repositorio: true }, { regra: "Regra solta", origem: null, desde: null, repositorio: true }]);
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
    ".sabia/planejamento/acordos.json": JSON.stringify({ timebox_semanas: 2, sle: { percentual: 85, dias: 5 }, reserva_capacidade_pct: 20, tamanhos: { P: "horas", M: "≈ 1 dia" } }),
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n| FT-001 | Extrato | fatia | concluida |  | M | ana |  |  |  |  | 2026-11-09 | 2026-11-12 |\n",
    ".sabia/planejamento/sprints/2026/sprint-02.md": "# 2026/Sprint 02 · 2026-11-09 → 2026-11-20\n## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| FT-001 | desenvolvimento | ana | | 2026-11-10 | 2026-11-12 |\n",
    ".sabia/planejamento/historico-de-entregas.md": "# Histórico de entregas\n",
    ".sabia/sabia.md": "# P\n## Regras aprendidas\n- Já é regra · origem FT-000 · 2026-11-06\n",
    ".sabia/planejamento/regras-aprendidas.md": "# Regras aprendidas\n\n- Da equipe · origem FT-009 · 2026-11-07\n",
    ".kiro/specs/ft-001-extrato/status.md": "# FT-001\n## Lições aprendidas\n| Lição | Regra proposta |\n|---|---|\n| O filtro vinha depois | Filtrar antes de paginar |\n| Repetida | Já é regra |\n",
  });
  const d = documentosDoProjeto(p, [{ id: "FT-001", status: "concluida" }], { agora });
  // a sprint atual: sem o cabeçalho de capacidade e de reserva, só as linhas (com o responsável)
  assert.deepEqual(d.sprint, { chave: "2026/Sprint 02", inicio: "2026-11-09", fim: "2026-11-20", capacidade: null, reserva: null, linhas: [{ item: "FT-001", trabalho: "desenvolvimento", responsavel: "ana", concluida: true }] });
  assert.deepEqual(d.equipe.map((m) => [m.usuario, m.ativo, m.desenvolvedor, m.produto, m.horas_semana, m.ausencias.length, m.elm_login]), [["ana", true, true, false, 40, 1, null], ["eva", false, false, false, null, 0, null]]);
  // a capacidade da sprint atual: os ativos, as horas por papel, a ausência que cai na sprint e quem decide (ninguém tem produto)
  assert.deepEqual(d.capacidade, { ativos: 1, inativos: 1, horas: { total: 40, desenvolvimento: 40, "especificação": 0, produto: 0 }, ausencias: [{ nome: "Ana Souza", usuario: "ana", inicio: "2026-11-18", fim: "2026-11-19", dias: 2 }], dias_ausentes: 2, decide: [] });
  assert.deepEqual(telasDe(d), [["equipe", "Equipe"], ["acordos", "Acordos"], ["entregas", "Entregas"], ["metricas", "Métricas"], ["regras", "Lições aprendidas"], ["backlog", "Backlog"], ["projeto", "Projeto"]]);
  assert.deepEqual([d.acordos.valores.timebox_semanas, d.acordos.medido.sle, d.acordos.duracao_por_tamanho], [2, { dias: 5, alvo: 85, medidos: 1, dentro: 1, pct: 100 }, { M: { itens: 1, mediana: 2, p85: 2 } }]);
  assert.deepEqual(d.entregas, []);
  // sem roadmap.md não há a tela; as métricas existem com a primeira sprint, com o SLE e o lead time dela
  assert.equal(d.roadmap, null);
  assert.deepEqual([d.metricas.vazao_media.desenvolvimento, d.metricas.sprints[0].resumo.sle.pct, d.metricas.sprints[0].resumo.lead_medio.desenvolvimento], [1, 100, 2]);
  assert.deepEqual(d.metricas.sprints.map((s) => [s.chave, s.aberta, s.vazao.desenvolvimento, s.resumo.concluidas, s.entregas.map((e) => `${e.id} ${e.tamanho} ${e.lead_time}`).join()]), [["2026/Sprint 02", false, 1, 1, "FT-001 M 2"]]);
  // a lição que já é regra não espera retrospectiva
  assert.deepEqual(d.regras, { regras: [{ regra: "Da equipe", origem: "FT-009", desde: "2026-11-07", repositorio: false }, { regra: "Já é regra", origem: "FT-000", desde: "2026-11-06", repositorio: true }], licoes: [{ origem: "FT-001", texto: "Filtrar antes de paginar", detalhe: "O filtro vinha depois" }] });
  // a página leva os documentos no JSON e o cliente das telas; a sprint fica na barra do quadro
  const html = paginaHtml({ sabia: "0", projeto: "cheio", quadro: { config: { arquivo: "k.json" } }, documentos: d });
  assert.match(html, /<html lang="pt-BR" data-sobria="sobria-sabia" data-tela="quadro">/);
  assert.match(html, /<div class="lista" id="telas"><\/div>/);
  assert.match(html, /function telasCliente\(\)/);
  // a aba Backlog (o endereço antigo #documentos leva a ela), com as subabas Itens, Atas e Glossário
  assert.match(html, /\["backlog", "Backlog", "Backlog", "indice"\]/);
  assert.match(html, /=== "documentos" \? "backlog"/);
  assert.match(html, /\["itens", "Itens", [^\]]*\], \["atas", "Atas", [^\]]*\], \["glossario", "Glossário"/);
  // o + Novo item: o tipo em botões, quem pediu, o urgente com o porquê, o IB, o épico pai, a origem, o bug e a sustentação
  for (const campo of ['role="radiogroup" aria-label="Tipo"', 'data-q="externo"', 'name="urgente"', 'name="porque"', 'name="ib"', 'name="pai"', 'name="origem"', 'name="esperado"', 'name="passos"', 'name="prazo"', 'name="origem_pedido"', "pedido como urgente"])
    assert.ok(html.includes(campo), campo);
  // o texto mais longo vai em caixa de várias linhas; os campos curtos seguem de uma linha
  for (const n of ["pedido", "porque", "esperado", "passos", "origem_pedido"]) assert.match(html, new RegExp('<textarea name="' + n + '" rows="[3-5]"'), n);
  for (const n of ["titulo", "ib", "origem"]) assert.match(html, new RegExp('<input type="text" name="' + n + '"'), n);
  assert.match(html, /<input type="date" name="prazo">/);
});

test("documentos: o roadmap com o título, o status e as fatias de cada épico; a release em curso e a seguinte", () => {
  const itens = [{ id: "EP-03", titulo: "Bloqueio", tipo: "épico", status: "concluida" }, { id: "EP-04", titulo: "Extrato", tipo: "épico", status: "fatiado" }, { id: "EP-05", titulo: "Boleto", tipo: "épico", status: "a-moldar" },
    { id: "FT-030", pai: "EP-03", status: "concluida" }, { id: "FT-033", pai: "EP-04", status: "concluida" }, { id: "FT-036", pai: "EP-04", status: "elegivel" }, { id: "FT-037", pai: "EP-04", status: "cancelada" }];
  const r = releasesDoRoadmap("# Roadmap\n\n| Release | Objetivo | Épicos | Previsão |\n|---|---|---|---|\n| R0 | base | EP-03 | 2026/Sprint 01 |\n| R1 | extrato sozinho | EP-04 · EP-09 | 2026/Sprint 05 |\n| R2 | cobrança | EP-05 · a moldar (sa-refinar.moldar) | |\n| R3 | conciliação | | |\n", itens);
  assert.deepEqual(r.map((x) => [x.release, x.marca, x.previsao, `${x.concluidas}/${x.fatias}`, x.epicos.map((e) => `${e.id}:${e.status}:${e.concluidas}/${e.fatias}`).join(), x.outros.join()]),
    [["R0", "concluída", "2026/Sprint 01", "1/1", "EP-03:concluida:1/1", ""], ["R1", "em curso", "2026/Sprint 05", "1/2", "EP-04:fatiado:1/2,EP-09:null:0/0", ""],
      ["R2", "a seguir", null, "0/0", "EP-05:a-moldar:0/0", "a moldar (sa-refinar.moldar)"], ["R3", null, null, "0/0", "", ""]]);
  assert.equal(r[1].epicos[1].titulo, null);
  assert.deepEqual(releasesDoRoadmap("# Roadmap\n"), []);
});

test("documentos: as métricas pelas sprints fechadas, o índice dos documentos de cada item, as atas, o glossário e a tela Projeto", () => {
  const sprint = (n, de, ate, linhas) => `# 2026/Sprint ${n} · ${de} → ${ate}\n\n**Capacidade:** vazão prevista 2 · migrados 0 · sobra 2\n\n## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n${linhas}`;
  const p = projeto("telas", {
    ".sabia/planejamento/acordos.json": JSON.stringify({ sle: { percentual: 85, dias: 5 }, reserva_capacidade_pct: 20 }),
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | motivo | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n"
      + "| EP-04 | Extrato | épico | fatiado | | | | | | | | | 2026-10-01 | |\n| EP-05 | Boleto | épico | em-especificacao | | | | | | | | | 2026-10-01 | |\n| EP-06 | Régua | épico | a-moldar | | | | | | | | | 2026-10-01 | |\n"
      + "| FT-001 | Extrato | fatia | concluida | | M | ana | EP-04 | | | | | 2026-10-12 | 2026-10-21 |\n| FT-002 | PDF | fatia | concluida | | G | ana | EP-04 | | | | | 2026-10-12 | 2026-11-06 |\n| FT-003 | Filtro | fatia | elegivel | | P | | EP-04 | | | | | 2026-11-01 | |\n"
      + "| FT-004 | Login | bug | aceita | | P | | | | | | | 2026-11-01 | |\n| AT-001 | Extrair | sustentação | nova | | | | | | | | | 2026-11-01 | |\n",
    ".sabia/planejamento/sprints/2026/sprint-01.md": sprint("01", "2026-10-12", "2026-10-23", "| FT-001 | desenvolvimento | ana | | 2026-10-19 | 2026-10-21 |\n"),
    ".sabia/planejamento/sprints/2026/sprint-02.md": sprint("02", "2026-10-26", "2026-11-06", "| FT-002 | desenvolvimento | ana | | 2026-10-27 | 2026-11-06 |\n| AT-001 | atendimento | ana | | 2026-10-27 | 2026-10-28 |\n"),
    ".sabia/planejamento/sprints/2026/sprint-03.md": sprint("03", "2026-11-09", "2026-11-27", "| FT-003 | desenvolvimento | — | | | |\n"),
    ".sabia/planejamento/epicos/ep-04-extrato/pitch.md": "# Pitch\n", ".sabia/planejamento/epicos/ep-04-extrato/prd.md": "# PRD\n\n**Aprovado:** bia · 2026-10-05\n",
    ".sabia/planejamento/epicos/ep-05-boleto/pitch.md": "# Pitch\n\n**Aprovado:** bia · 2026-10-02\n\n## Decisão\n\nDecisão: investir\n",
    ".sabia/planejamento/fatias/ft-001-extrato.md": "# FT-001\n", ".sabia/planejamento/fatias/ft-003-filtro.md": "# FT-003\n",
    ".kiro/specs/ft-001-extrato/tasks.md": "- [x] 1\n", ".kiro/specs/ft-001-extrato/status.md": "# FT-001\n",
    ".sabia/planejamento/atas/ATA-02-2026-11-11-kickoff-da-cobranca.md": "---\ntype: Ata de Reunião\ntitle: ATA - 2026-11-11 Kickoff da cobrança\nstatus: stable\nverified: {by: human:bia, at: 2026-11-12}\n---\n**Reunião:** 2026-11-11 · 10h00 · Kickoff · **Item:** EP-05 · FT-003\n\n## Participantes\n\n| Nome | Papel |\n|---|---|\n| Bia Lima | P.O. |\n| Rui Prado | cliente |\n\n## Discussão\n\n### Regras\n\n| R-nn | Regra |\n|---|---|\n| R-01 | não é decisão |\n\n"
      + "## Decisões\n\n| D-nn | Item | Decisão | Por quê | Quem | Quando | Fonte |\n|---|---|---|---|---|---|---|\n| D-01 | EP-05 | a | — | Bia | 2026-11-11 | ATA-02 |\n| D-02 | FT-003 | b | — | — | 2026-11-11 | ATA-02 |\n\n## Em aberto\n\n## Encaminhamentos\n\n| O quê | Quem | Até |\n|---|---|---|\n| Levantar o volume | Caio (dev) | 2026-12-02 |\n| Sem prazo | Bia | — |\n",
    ".sabia/planejamento/atas/ATA-01-2026-10-02-alinhamento.md": "sem frontmatter\n", ".sabia/planejamento/atas/rascunho.md": "fora do nome\n",
    ".sabia/glossario.md": "# Glossário\n\n| Termo | Definição | Evitar | Fonte |\n|---|---|---|---|\n| Tentativa de login | Envio de credenciais | acesso | D-02 |\n",
    ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Ana Souza", usuario: "ana", elm_login: "asouza", desenvolvedor: true, horas_semana: 40, ausencias: [{ inicio: "2026-11-05", fim: "2026-11-10" }, { inicio: "2026-12-22", fim: "2026-12-31" }] },
      { nome: "Bia Lima", usuario: "bia", especificador: true, produto: true, horas_semana: 30 }, { nome: "Eva", usuario: "eva", produto: true, horas_semana: 40, ausencias: [{ inicio: "2026-11-09", fim: "2026-11-27" }], ativo: false }] }),
    ".sabia/config/agentes.json": JSON.stringify({ alvos: ["kiro", "opencode"], sabia: "2.2.0", formato_spec: "openspec", validar_spec: true, equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], ids_com_sigla: false, glossario: ".sabia/glossario.md", adr: null, elm: { pa: "cobranca" }, toolkits: { java: { versao: "1.2.0" } }, agentes: { "sa-pesquisador": { mcp: ["sqlcl/sql_run"] }, "sa-revisor": { mcp: ["sqlcl/sql_run"] } } }),
    ".sabia/sabia.md": "# Sabiá\n\n## Projeto\n\n| Item | Valor | Fonte |\n|---|---|---|\n| Stack | Node 22 | package.json |\n| Módulos | `<módulo: o que faz>` | |\n\n## Comandos\n\n**CI:** `não há`\n\n| Ação | `api` | `web` |\n|---|---|---|\n| Compilar | `npm run build` | — |\n| Testes | `npm test` | `npm run test:web` |\n| Lint | `<comando>` | — |\n\n"
      + "## Verificação de aceite\n\n| Item | `api` | `web` |\n|---|---|---|\n| Executar | `npm run dev` | |\n| URL de teste | `http://localhost:8080` | |\n\n## Regras aprendidas\n",
    ".sabia/fluxo/sa-desenvolver/codificar/passos/mr.md": "---\n{\"base\": \"abc\", \"resumo\": \"inclui o checklist de segurança\"}\n---\ntexto\n",
    ".sabia/template/sa-refinar/ficha.md": "---\n{\"base\": \"abc\"}\n---\ntexto\n",
    ".sabia/fluxo/sa-desenvolver/codificar/passos/seguranca.md": "---\n{\"resumo\": \"confere o checklist do time\"}\n---\ntexto\n",
    ".sabia/fluxo/sa-desenvolver/codificar/codificar.md": "---\n{\"inserir\": [{\"id\": \"seguranca\", \"depois\": \"mr\"}], \"remover\": [\"licoes\"]}\n---\n",
  });
  const itens = [["EP-04", "épico", "fatiado"], ["EP-05", "épico", "em-especificacao"], ["EP-06", "épico", "a-moldar"], ["FT-001", "fatia", "concluida", "EP-04"], ["FT-002", "fatia", "concluida", "EP-04"], ["FT-003", "fatia", "elegivel", "EP-04"],
    ["FT-004", "bug", "aceita"], ["AT-001", "sustentação", "nova"]].map(([id, tipo, status, pai]) => ({ id, tipo, status, pai: pai ?? null }));
  const d = documentosDoProjeto(p, itens, { agora });
  // a vazão média é do histórico (as sprints fechadas); o SLE e o lead time são de cada sprint, como na `sabia metricas`
  const m = d.metricas;
  assert.deepEqual([m.vazao_media.desenvolvimento, Object.keys(m).includes("sle"), m.sprints[1].resumo.sle.medidos > 0], [1, false, true]);
  assert.deepEqual(m.sprints.map((s) => [s.chave, s.aberta, s.prevista, s.vazao.desenvolvimento, s.vazao.atendimento, s.entregas.map((e) => e.id).join()]),
    [["2026/Sprint 03", true, 2, 0, 0, ""], ["2026/Sprint 02", false, 2, 1, 1, "FT-002,AT-001"], ["2026/Sprint 01", false, 2, 1, 0, "FT-001"]]);
  // o previsto contra o feito: a soma das mesmas sprints da vazão média (as fechadas), e o arquivo de cada sprint
  assert.deepEqual([m.previsto_feito, m.sprints[1].arquivo], [{ sprints: ["2026/Sprint 02", "2026/Sprint 01"], prevista: 4, feita: 2, pct: 50 }, ".sabia/planejamento/sprints/2026/sprint-02.md"]);
  // a capacidade: só os ativos contam; a ausência é recortada à sprint atual (09/11 a 27/11) e a de dezembro fica fora; com ELM, o elm_login aparece
  assert.deepEqual(d.capacidade, { ativos: 2, inativos: 1, horas: { total: 70, desenvolvimento: 40, "especificação": 30, produto: 30 }, ausencias: [{ nome: "Ana Souza", usuario: "ana", inicio: "2026-11-09", fim: "2026-11-10", dias: 2 }], dias_ausentes: 2, decide: ["Bia Lima"] });
  assert.deepEqual([d.equipe[0].elm_login, capacidadeDe(d.equipe, null).ausencias, capacidadeDe(d.equipe, null).horas.total], ["asouza", [], 70]);
  assert.deepEqual([m.duracao_por_tamanho, d.acordos.duracao_por_tamanho], [{ G: { itens: 1, mediana: 10, p85: 10 }, M: { itens: 1, mediana: 2, p85: 2 } }, m.duracao_por_tamanho]);
  // o índice: o que existe na pasta e o que falta para a etapa; o plano e o status não são cobrados (vivem na branch do item)
  assert.deepEqual(d.indice.itens.map((x) => [x.id, x.docs.join(), x.falta.join(), x.fatias, x.prd_aprovado, x.decisao]), [["EP-04", "Pitch,PRD", "", 3, true, null], ["EP-05", "Pitch", "PRD", 0, null, "investir"], ["EP-06", "", "Pitch", 0, null, null],
    ["FT-001", "Ficha,Plano,Status", "", null, null, null], ["FT-002", "", "", null, null, null], ["FT-003", "Ficha", "", null, null, null], ["FT-004", "", "Ficha", null, null, null], ["AT-001", "", "Registro", null, null, null]]);
  // a ata: a aprovação de quem conduziu, os participantes, as decisões (só as da seção Decisões) e os encaminhamentos; a sem frontmatter não quebra
  assert.deepEqual(d.indice.atas.map((a) => [a.id, a.data, a.titulo, a.item, a.decisoes.length, a.arquivo]), [["ata-02", "2026-11-11", "Kickoff da cobrança", "EP-05", 2, ".sabia/planejamento/atas/ATA-02-2026-11-11-kickoff-da-cobranca.md"], ["ata-01", "2026-10-02", "alinhamento", null, 0, ".sabia/planejamento/atas/ATA-01-2026-10-02-alinhamento.md"]]);
  assert.deepEqual([d.indice.atas[0].aprovada, d.indice.atas[0].participantes, d.indice.atas[0].decisoes, d.indice.atas[0].encaminhamentos],
    [{ por: "bia", em: "2026-11-12" }, ["Bia Lima", "Rui Prado"], [{ id: "D-01", item: "EP-05", decisao: "a", quem: "Bia" }, { id: "D-02", item: "FT-003", decisao: "b", quem: null }], [{ oque: "Levantar o volume", quem: "Caio (dev)", ate: "2026-12-02" }, { oque: "Sem prazo", quem: "Bia", ate: null }]]);
  assert.deepEqual(d.indice.atas[0].itens, ["EP-05", "FT-003"]);
  assert.deepEqual([d.indice.atas[1].aprovada, d.indice.atas[1].participantes, d.indice.atas[1].decisoes, d.indice.atas[1].encaminhamentos], [null, [], [], []]);
  assert.deepEqual(d.indice.glossario, { arquivo: ".sabia/glossario.md", termos: [{ termo: "Tentativa de login", definicao: "Envio de credenciais", evitar: "acesso", fonte: "D-02" }] });
  // a tela Projeto: os comandos de teste e de execução primeiro, sem o que é só o modelo; a configuração e as cópias do fluxo
  const pr = d.projeto;
  assert.deepEqual([pr.modulos, pr.ci, pr.comandos.map((l) => `${l.acao}: ${l.valores.map((v) => v ?? "").join(" | ")}`)], [["api", "web"], "não há", ["Testes: npm test | npm run test:web", "Executar: npm run dev | ", "URL de teste: http://localhost:8080 | ", "Compilar: npm run build | "]]);
  // a configuração é a do agentes.json: nada além do nome da tool de consulta dos agentes (uma vez só)
  assert.deepEqual(pr.config, { formato_spec: "OpenSpec", pasta_spec: "openspec/changes", validar_spec: true, branch_base: "main", prefixo_branch: null, alvos: ["kiro", "opencode"], sabia: "2.2.0", elm: { pa: "cobranca" } });
  // as personalizações: o `<fluxo>.md` com o que insere e remove, o passo trocado (tem a base), o passo novo e o template trocado
  assert.deepEqual(pr.mudancas, [{ nome: "sa-desenvolver.codificar · o fluxo", arquivo: ".sabia/fluxo/sa-desenvolver/codificar/codificar.md", forma: "insere seguranca · remove licoes", resumo: null },
    { nome: "sa-desenvolver.codificar · passo mr", arquivo: ".sabia/fluxo/sa-desenvolver/codificar/passos/mr.md", forma: "trocado", resumo: "inclui o checklist de segurança" },
    { nome: "sa-desenvolver.codificar · passo seguranca", arquivo: ".sabia/fluxo/sa-desenvolver/codificar/passos/seguranca.md", forma: "novo", resumo: "confere o checklist do time" },
    { nome: "template sa-refinar/ficha.md", arquivo: ".sabia/template/sa-refinar/ficha.md", forma: "trocado", resumo: null }]);
  assert.deepEqual(telasDe(d).map(([id]) => id), ["equipe", "acordos", "metricas", "backlog", "projeto"]);
  // o glossário que o agentes.json desliga (null) ou aponta para fora do projeto não é lido
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], ids_com_sigla: false, glossario: null }));
  const semElm = documentosDoProjeto(p, itens, { agora });
  // sem ELM, o elm_login não sai do arquivo; o formato de spec padrão é o Kiro
  assert.deepEqual([semElm.indice.glossario, semElm.equipe[0].elm_login, semElm.projeto.config.formato_spec, semElm.projeto.config.pasta_spec, semElm.projeto.config.elm], [null, null, "Kiro", ".kiro/specs", null]);
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ equipes: [{ sigla: "pab", nome: "PAB", planejamento: ".sabia/planejamento", branch_base: "main" }], ids_com_sigla: false, glossario: "../telas/.sabia/glossario.md" }));
  assert.equal(documentosDoProjeto(p, itens, { agora }).indice.glossario, null);
});

test("documentos: a retro (lições, melhorias pelos votos e ações com o dono) e a meta medida da sprint", () => {
  const sprint = "# 2026/Sprint 01 · 2026-11-10 → 2026-11-24\n## Retro\n- Positivo: deu certo · por Ana · 2 votos (Ana, Bia)\n- Melhoria: revisar antes · por Bia · 1 voto (Ana)\n- Melhoria: fechar no prazo · por Ana · 4 votos (Ana, Bia, Caio, Duda)\n"
    + "  - ponto recuado · por Caio\n- Lição: a base certa é a de pagamentos · origem AT-005\n- Ação: … · por Bia\n- Ação: dobrar a revisão · sobre Negativo: MR lento · por Ana · dono ana.souza\n## Métricas\n- Medida em: 2026-11-25 · meta não atingida — a FT-002 voltou ao backlog\n- Conclusão: 1 de 2\n";
  assert.deepEqual(retroDaSprint(sprint), { licoes: [{ texto: "a base certa é a de pagamentos", origem: "AT-005" }], melhorias: [{ texto: "fechar no prazo", votos: 4 }, { texto: "revisar antes", votos: 1 }], acoes: [{ texto: "dobrar a revisão", dono: "ana.souza" }] });
  assert.deepEqual(retroDaSprint("# sem retro\n"), { licoes: [], melhorias: [], acoes: [] });
  assert.deepEqual(metaMedida(sprint), { resultado: "não atingida", porque: "a FT-002 voltou ao backlog" });
  assert.deepEqual(metaMedida("## Métricas\n- Medida em: 2026-11-25 · meta atingida\n"), { resultado: "atingida", porque: null });
  assert.equal(metaMedida("## Métricas\n- Conclusão: 1 de 2\n"), null);
});

test("documentos: do sabia.md, as regras críticas, a especificação e as categorias; os épicos abertos fora do roadmap", () => {
  const sabia = "# P\n## Projeto\n| Item | Valor | Fonte |\n|---|---|---|\n| Stack | `Java` | pom |\n| Regras críticas | `Banco só leitura` | a |\n| Regras críticas | `Sem var` | b |\n"
    + "## Especificação\n| Item | Valor |\n|---|---|\n| Telas | `não` — sim: o protótipo só vale aprovado |\n| Glossário · ADRs | `GL do DOORS` · `.sabia/adr/` |\n| Vazio | — |\n"
    + "## Sustentação\nTexto.\n| Categoria | Descrição | Exemplo |\n|---|---|---|\n| `AT` | atendimento: chamado do cliente | AT-005 |\n";
  assert.deepEqual(projetoDoSabia(sabia), { regras_criticas: ["Banco só leitura", "Sem var"], especificacao: [{ item: "Telas", valor: "não" }, { item: "Glossário · ADRs", valor: "GL do DOORS · .sabia/adr/" }], categorias: [{ codigo: "AT", nome: "atendimento" }] });
  assert.deepEqual(projetoDoSabia(""), { regras_criticas: [], especificacao: [], categorias: [] });
  const backlog = [{ id: "EP-01", "título": "Importar", tipo: "épico", status: "a-moldar", relator: "externo: INSS", obs: "pedido da diretoria · cadastro por ana em 2026-11-25", entrou_em: "2026-11-25" },
    { id: "EP-02", "título": "No roadmap", tipo: "épico", status: "fatiado" }, { id: "EP-03", "título": "Feito", tipo: "épico", status: "concluida" }, { id: "FT-001", "título": "Fatia", tipo: "fatia", status: "nova" }];
  assert.deepEqual(epicosSemRelease([{ epicos: [{ id: "EP-02" }] }], backlog), [{ id: "EP-01", titulo: "Importar", status: "a-moldar", relator: "externo: INSS", nota: "pedido da diretoria", entrou_em: "2026-11-25" }]);
});
