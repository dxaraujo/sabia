// Testes das telas de documentação do `sabia painel`: o que `documentos.mjs` lê dos arquivos do projeto.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { documentosDoProjeto, entregasDoHistorico, linhaDeEntrega, regrasAprendidas, releasesDoRoadmap } from "./documentos.mjs";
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
  assert.deepEqual(regrasAprendidas("# P\n\n## Regras aprendidas\n\n- Filtrar antes de paginar · origem FT-031 · 2026-11-20\n- Regra solta\n\n## Outra\n- não é regra\n"),
    [{ regra: "Filtrar antes de paginar", origem: "FT-031", desde: "2026-11-20" }, { regra: "Regra solta", origem: null, desde: null }]);
});

test("documentos: cada tela só existe com o arquivo dela; a equipe, os acordos com o medido na sprint atual e as lições à espera", () => {
  const vazio = documentosDoProjeto(projeto("vazio", { "x.txt": "" }), [], { agora });
  assert.deepEqual([vazio.equipe, vazio.acordos, vazio.entregas, vazio.regras, vazio.sprint, vazio.roadmap, vazio.metricas, vazio.indice, vazio.projeto], [null, null, null, null, null, null, null, null, null]);
  const p = projeto("cheio", {
    ".sabia/planejamento/equipe.json": JSON.stringify({ membros: [{ nome: "Ana Souza", usuario: "ana", desenvolvedor: true, horas_semana: 40, ausencias: [{ inicio: "2026-11-18", fim: "2026-11-19" }, { inicio: "errada" }] }, { nome: "Eva", usuario: "eva", ativo: false }] }),
    ".sabia/planejamento/acordos.json": JSON.stringify({ timebox_semanas: 2, sle: { percentual: 85, dias: 5 }, reserva_capacidade_pct: 20, tamanhos: { P: "horas", M: "≈ 1 dia" } }),
    ".sabia/planejamento/backlog.md": "# Backlog\n| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | obs | entrou_em | concluida_em |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n| FT-001 | Extrato | fatia | concluida |  | M | ana |  |  |  |  | 2026-11-09 | 2026-11-12 |\n",
    ".sabia/planejamento/sprints/2026/sprint-02.md": "# 2026/Sprint 02 · 2026-11-09 → 2026-11-20\n## Itens\n| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |\n|---|---|---|---|---|---|\n| FT-001 | desenvolvimento | ana | | 2026-11-10 | 2026-11-12 |\n",
    ".sabia/planejamento/historico-de-entregas.md": "# Histórico de entregas\n",
    ".sabia/sabia.md": "# P\n## Regras aprendidas\n- Já é regra · origem FT-000 · 2026-11-06\n",
    ".kiro/specs/ft-001-extrato/status.md": "# FT-001\n## Lições aprendidas\n| Lição | Regra proposta |\n|---|---|\n| O filtro vinha depois | Filtrar antes de paginar |\n| Repetida | Já é regra |\n",
  });
  const d = documentosDoProjeto(p, [{ id: "FT-001", status: "concluida" }], { agora });
  assert.deepEqual(d.sprint, { chave: "2026/Sprint 02", inicio: "2026-11-09", fim: "2026-11-20" });
  assert.deepEqual(d.equipe.map((m) => [m.usuario, m.ativo, m.desenvolvedor, m.produto, m.horas_semana, m.ausencias.length]), [["ana", true, true, false, 40, 1], ["eva", false, false, false, null, 0]]);
  assert.deepEqual([d.acordos.valores.timebox_semanas, d.acordos.medido.sle, d.acordos.duracao_por_tamanho], [2, { dias: 5, alvo: 85, medidos: 1, dentro: 1, pct: 100 }, { M: { itens: 1, mediana: 2, p85: 2 } }]);
  assert.deepEqual(d.entregas, []);
  // sem roadmap.md não há a tela; as métricas existem com a primeira sprint (aqui já fechada: é a base do SLE e do lead time)
  assert.equal(d.roadmap, null);
  assert.deepEqual([d.metricas.base, d.metricas.base_fechada, d.metricas.vazao_media.desenvolvimento, d.metricas.sle.pct, d.metricas.lead_medio.desenvolvimento], [["2026/Sprint 02"], true, 1, 100, 2]);
  assert.deepEqual(d.metricas.sprints.map((s) => [s.chave, s.aberta, s.vazao.desenvolvimento, s.resumo.concluidas, s.entregas.map((e) => `${e.id} ${e.tamanho} ${e.lead_time}`).join()]), [["2026/Sprint 02", false, 1, 1, "FT-001 M 2"]]);
  // a lição que já é regra não espera retrospectiva
  assert.deepEqual(d.regras, { regras: [{ regra: "Já é regra", origem: "FT-000", desde: "2026-11-06" }], licoes: [{ origem: "FT-001", texto: "Filtrar antes de paginar", detalhe: "O filtro vinha depois" }] });
  // a página leva os documentos no JSON e o cliente das telas; a sprint fica na barra do quadro
  const html = paginaHtml({ sabia: "0", projeto: "cheio", quadro: { config: { arquivo: "k.json" } }, documentos: d });
  assert.match(html, /<html lang="pt-BR" data-sobria="sobria-sabia" data-tela="quadro">/);
  assert.match(html, /<div class="lista" id="telas"><\/div>/);
  assert.match(html, /function telasCliente\(\)/);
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
    ".sabia/planejamento/epicos/ep-05-boleto/pitch.md": "# Pitch\n",
    ".sabia/planejamento/fatias/ft-001-extrato.md": "# FT-001\n", ".sabia/planejamento/fatias/ft-003-filtro.md": "# FT-003\n",
    ".kiro/specs/ft-001-extrato/tasks.md": "- [x] 1\n", ".kiro/specs/ft-001-extrato/status.md": "# FT-001\n",
    ".sabia/planejamento/atas/ATA-02-2026-11-11-kickoff-da-cobranca.md": "---\ntype: Ata de Reunião\ntitle: ATA - 2026-11-11 Kickoff da cobrança\n---\n**Reunião:** 2026-11-11 · 10h00 · Kickoff · **Item:** EP-05\n\n## Decisões\n\n| D-nn | Decisão | Por quê | Quem | Quando | Fonte |\n|---|---|---|---|---|---|\n| D-01 | a | — | Bia | 2026-11-11 | ATA-02 |\n| D-02 | b | — | Bia | 2026-11-11 | ATA-02 |\n",
    ".sabia/planejamento/atas/ATA-01-2026-10-02-alinhamento.md": "sem frontmatter\n", ".sabia/planejamento/atas/rascunho.md": "fora do nome\n",
    ".sabia/glossario.md": "# Glossário\n\n| Termo | Definição | Evitar | Fonte |\n|---|---|---|---|\n| Tentativa de login | Envio de credenciais | acesso | D-02 |\n",
    ".sabia/config/agentes.json": JSON.stringify({ alvos: ["kiro", "opencode"], sabia: "2.2.0", formato_spec: "openspec", validar_spec: true, branch_base: "main", glossario: ".sabia/glossario.md", adr: null, elm: { pa: "cobranca" }, toolkits: { java: { versao: "1.2.0" } }, agentes: { "sa-pesquisador": { mcp: ["sqlcl/sql_run"] } } }),
    ".sabia/sabia.md": "# Sabiá\n\n## Projeto\n\n| Item | Valor | Fonte |\n|---|---|---|\n| Stack | Node 22 | package.json |\n| Módulos | `<módulo: o que faz>` | |\n\n## Comandos\n\n**CI:** `não há`\n\n| Ação | `api` | `web` |\n|---|---|---|\n| Compilar | `npm run build` | — |\n| Testes | `npm test` | `npm run test:web` |\n| Lint | `<comando>` | — |\n\n"
      + "## Verificação de aceite\n\n| Item | `api` | `web` |\n|---|---|---|\n| Executar | `npm run dev` | |\n| URL de teste | `http://localhost:8080` | |\n\n## Regras aprendidas\n",
    ".sabia/fluxo/sa-desenvolver/codificar/passos/mr.md": "---\n{\"base\": \"abc\", \"resumo\": \"inclui o checklist de segurança\"}\n---\ntexto\n",
    ".sabia/template/sa-refinar/ficha.md": "---\n{\"base\": \"abc\"}\n---\ntexto\n",
  });
  const itens = [["EP-04", "épico", "fatiado"], ["EP-05", "épico", "em-especificacao"], ["EP-06", "épico", "a-moldar"], ["FT-001", "fatia", "concluida", "EP-04"], ["FT-002", "fatia", "concluida", "EP-04"], ["FT-003", "fatia", "elegivel", "EP-04"],
    ["FT-004", "bug", "aceita"], ["AT-001", "sustentação", "nova"]].map(([id, tipo, status, pai]) => ({ id, tipo, status, pai: pai ?? null }));
  const d = documentosDoProjeto(p, itens, { agora });
  // a base das métricas são as sprints fechadas: a vazão média, o SLE (FT-002 levou 10 dias) e o lead time delas
  const m = d.metricas;
  assert.deepEqual([m.base, m.base_fechada, m.vazao_media.desenvolvimento, m.sle, m.lead_medio], [["2026/Sprint 02", "2026/Sprint 01"], true, 1, { dias: 5, alvo: 85, medidos: 3, dentro: 2, pct: 67 }, { desenvolvimento: 6, atendimento: 1, "especificação": null }]);
  assert.deepEqual(m.sprints.map((s) => [s.chave, s.aberta, s.prevista, s.vazao.desenvolvimento, s.vazao.atendimento, s.entregas.map((e) => e.id).join()]),
    [["2026/Sprint 03", true, 2, 0, 0, ""], ["2026/Sprint 02", false, 2, 1, 1, "FT-002,AT-001"], ["2026/Sprint 01", false, 2, 1, 0, "FT-001"]]);
  assert.deepEqual([m.duracao_por_tamanho, d.acordos.duracao_por_tamanho], [{ G: { itens: 1, mediana: 10, p85: 10 }, M: { itens: 1, mediana: 2, p85: 2 } }, m.duracao_por_tamanho]);
  // o índice: o que existe na pasta e o que falta para a etapa; o plano e o status não são cobrados (vivem na branch do item)
  assert.deepEqual(d.indice.itens.map((x) => [x.id, x.docs.join(), x.falta.join(), x.fatias, x.prd_aprovado]), [["EP-04", "Pitch,PRD", "", 3, true], ["EP-05", "Pitch", "PRD", 0, null], ["EP-06", "", "Pitch", 0, null],
    ["FT-001", "Ficha,Plano,Status", "", null, null], ["FT-002", "", "", null, null], ["FT-003", "Ficha", "", null, null], ["FT-004", "", "Ficha", null, null], ["AT-001", "", "Registro", null, null]]);
  assert.deepEqual(d.indice.atas.map((a) => [a.id, a.data, a.titulo, a.item, a.decisoes]), [["ATA-02", "2026-11-11", "Kickoff da cobrança", "EP-05", 2], ["ATA-01", "2026-10-02", "alinhamento", null, 0]]);
  assert.deepEqual(d.indice.glossario, { arquivo: ".sabia/glossario.md", termos: [{ termo: "Tentativa de login", definicao: "Envio de credenciais", evitar: "acesso" }] });
  // a tela Projeto: os comandos de teste e de execução primeiro, sem o que é só o modelo; a configuração e as cópias do fluxo
  const pr = d.projeto;
  assert.deepEqual([pr.modulos, pr.ci, pr.comandos.map((l) => `${l.acao}: ${l.valores.map((v) => v ?? "").join(" | ")}`)], [["api", "web"], "não há", ["Testes: npm test | npm run test:web", "Executar: npm run dev | ", "URL de teste: http://localhost:8080 | ", "Compilar: npm run build | "]]);
  assert.deepEqual(pr.projeto, [{ item: "Stack", valor: "Node 22" }]);
  assert.deepEqual(pr.config.map((l) => `${l.item}: ${l.valor}`), ["Formato de spec: OpenSpec · com validação", "Branch base: main", "Agentes: kiro · opencode", "ELM: ligado (pa_cobranca)", "Glossário: .sabia/glossario.md", "Toolkits: java 1.2.0", "MCPs do projeto: sqlcl/sql_run", "Configurado com o Sabiá: 2.2.0"]);
  assert.deepEqual(pr.mudancas, [{ nome: "sa-desenvolver.codificar · passo mr", arquivo: ".sabia/fluxo/sa-desenvolver/codificar/passos/mr.md", resumo: "inclui o checklist de segurança" }, { nome: "template sa-refinar/ficha.md", arquivo: ".sabia/template/sa-refinar/ficha.md", resumo: null }]);
  // o glossário que o agentes.json desliga (null) ou aponta para fora do projeto não é lido
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ glossario: null }));
  assert.equal(documentosDoProjeto(p, itens, { agora }).indice.glossario, null);
  fs.writeFileSync(path.join(p, ".sabia/config/agentes.json"), JSON.stringify({ glossario: "../telas/.sabia/glossario.md" }));
  assert.equal(documentosDoProjeto(p, itens, { agora }).indice.glossario, null);
});
