# Notas de trabalho — Etapa 3 (3.1.0): modo, escopo, métricas de fluxo e Monte Carlo

Passagem para outra sessão ou outro agente. Leia isto inteiro antes de mexer. Responda ao usuário em português.

## Contexto

- Projeto: o framework Sabiá (`~/Pessoal/sabia`). O roteiro está em `docs/plano-simplificacao.md`. As decisões D1–D22
  ficam no topo dele, e a Etapa 3 começa perto da linha 267.
- Roteiro de versões: Etapa 1 → 3.0.12, 2 → 3.0.13, 3 → 3.1.0, 4 → 3.2.0, 5 → 3.2.1, 6 → 3.3.0, 7 → 3.3.1, 8 → 3.3.2.
- Os commits são só locais: nada foi enviado ao remoto. Não faça push sem o usuário pedir.
- Regras do repositório:
  - `cli/framework/` é gerado: não edite;
  - `cli/migracao.mjs` não muda;
  - todo módulo novo importado pelo `sabia.mjs` entra no `files` do `cli/package.json` (um teste confere isso);
  - um script fora da fonte, como `exemplos.mjs`, fica fora do `files`;
  - siga o estilo do código: comentários em português, funções curtas, `python3` com heredoc para editar em bloco.
- Comandos, rodados em `cli/`:
  - testes: `node --test`, que hoje dá 314 testes passando;
  - achar as falhas: `node --test --test-reporter=spec 2>&1 | grep "✖"`;
  - validar a fonte: `node -e 'import("./compilar.mjs").then(({carregar,validar})=>console.log(validar(carregar("..")).join("\n")||"ok"))'`;
  - medidor das skills: `node sabia.mjs skills medir [--json]`.
- Pasta temporária liberada: `/private/var/folders/cz/7nxmdbyj7_v5xzj0zwmm9x3c0000gn/T/opencode`.

## Requisitos da Etapa 3 (o que o usuário pediu)

- `modo` por equipe no `acordos.json`:
  - `kanban`: sem sprint, review nem retrospectiva; o trabalho fica no `<planejamento>/kanban.md`;
  - `scrumban`: o Sabiá de hoje, que não muda.
- `escopo`: `aberto` ou `definido` (`fechado` é sinônimo de `definido`). O burn-up só existe em kanban + definido. O Monte
  Carlo, o farol, o tempo em revisão e o retrabalho valem nos dois modos.
- Lições:
  - no scrumban, como hoje: a retro e o `regras-aprendidas.md`;
  - no kanban, o sim no fim do item grava em Regras aprendidas do `.sabia/sabia.md`.
- Migração no `sabia atualizar` (já feita, `aplicarModo`):
  - a equipe com `sprints/` vira `scrumban`, com aviso;
  - a equipe sem `sprints/` recebe a pergunta (com `-y`, `kanban`);
  - sem escopo, fica `aberto`;
  - o commit no fim é `sabia: atualizar para versão x.x.x` (está em `docs/a-fazer.md`).
- Sem a review, as entregas saem do backlog (`concluida_em`). Sem sprint, a tela Equipe mostra as ausências das próximas
  2 semanas.
- No kanban, o quadro não tem a raia Product Backlog, e a raia `nova` se chama "Nova". `para-sprint` e `para-backlog`
  dão o erro "a equipe está no modo kanban: não há sprint".
- Previsão (D13 revista e D22, já gravadas no plano):
  - scrumban: a amostra é a sprint fechada, desde a primeira; a data vem do calendário (fim da aberta + timebox);
  - kanban: a amostra é a semana (de segunda a domingo); a data cai na sexta;
  - contam só fatias e bugs com `concluida_em` no backlog. Especificação e atendimento ficam fora, e o período sem
    entrega conta zero;
  - mínimo: 3 sprints ou 4 semanas (antes disso, o farol fica cinza); aviso "histórico curto" até 6 sprints ou
    8 semanas;
  - `data` = P85; `de`/`ate` = P50/P95;
  - farol: verde (P85 ≤ Fim), amarelo (P50 ≤ Fim < P85), vermelho (P50 > Fim), cinza (sem previsão);
  - "Quanto?" usa o campo `p85` de `quantos` (que é o P15 da quantidade);
  - `previsao.a_partir_de`: uma sprint ou uma data (no kanban, só a data). O que vem antes sai do sorteio e fica em cinza
    no gráfico. Se depois do ponto sobra menos que o mínimo, vale o histórico todo, com aviso. Sprint inexistente só gera
    aviso.
- Combinado sem implementar: o fator de escopo medido fica para a Etapa 5, e não há P70.

## Feito (commits)

| Commit | O quê |
|---|---|
| até `a33af03` | `cli/modo.mjs` (`modoDe`, `escopoDe`, `tipoDe`, `modoGravado`, `escopoGravado`, `aPartirDe`, `modoAMigrar`, `gravarModo`), schema e `aplicarModo` no `atualizar` |
| `0946c6c` | `trabalhoDe`, `lerKanban` e `KANBAN_VAZIO` (status.mjs); ações gravando no `kanban.md`; quadro kanban; remoto pelo modo |
| `475a40b` | telas no kanban (Equipe, Acordos, Entregas, Métricas, Regras); `cerimonia.mjs` recusa review e retro; `item.mjs` sem review |
| `66cb9e3` | `amostraDaPrevisao`, `previsaoDe` e `fluxoDe` novos (metricas.mjs); roadmap com a previsão por período; testes |
| `41b1efa` | `historicoDe().capacidade_85` (Monte Carlo das linhas por sprint), passo `fluxo/sa-planejamento/sprint/passos/capacidade.md`; `corteDoBacklog` e `DOC.corte`, a linha de corte na tela Backlog |
| `daab048` | `burnupDe` e a opção `burnup` em `roadmapDaEquipe` (roadmap.mjs, documentos.mjs, remoto.mjs `burnupDoRemoto`); SVG `.burnup` na lista do Roadmap |
| `64d9c01` | loop.mjs: `revisaoDoLoop`, `revisaoDaExecucao` e a linha Execução com `· N voltas de revisão · em revisão XhYY`; metricas.mjs: `revisaoDosItens`, `execucoesDe` e `fluxo.revisao`; tile "Tempo em revisão"; texto do passo `encerrar/concluir.md` |
| `f5b2135` | `envelhecimentoDe`, `fluxo.dispersao` e `fluxo.envelhecimento` (metricas.mjs); SVGs "Dispersão do cycle time" e "Envelhecimento" (com a linha do SLE) na tela Métricas |

O formato de `fluxoDe` hoje é `{modo, unidade, periodos[{periodo,inicio,fim,vazao,fora}], pouco, curto, avisos, media,
quantos{periodos,p50,p85,p95}, cycle_time{itens,p50,p85}, duracao_por_tamanho, revisao, dispersao[{id,dias,concluida_em}],
envelhecimento[{id,dias,status}]}`.

## Próximos passos (em ordem)

1. **Teste de fumaça das telas.** Ninguém executou o JS do cliente (`telasCliente` em `cli/telas.mjs`) desde as últimas
   mudanças: burn-up, linha de corte, tile de revisão, dispersão e envelhecimento. Monte um teste que:
   - roda `telasCliente` com um DOM falso: `document.getElementById("dados").textContent` com `{quadro, documentos}`,
     `#abas`, `#telas`, `#onde`, `location.hash`, `addEventListener` e `localStorage`, e a global `ID_FONTE` de
     `equipes.mjs`;
   - passa por cada aba (troca `location.hash` e chama o `hashchange`).

   Os dados vêm de `statusDoProjeto({ projeto, exec })` (status.mjs) e de
   `documentosDoProjeto(projeto, st.quadro.itens, { agora })` (documentos.mjs), como em `cli/painel.mjs:47-57`. O `exec`
   pode ser um falso que devolve `{status:1, stdout:""}`, como nos testes existentes. A tela Roadmap usa
   `window.sabiaGantt` (de `scriptDoGantt()` em roadmap.mjs): defina-o ou rode o script.
2. **`cli/exemplos.mjs`** (fora do `files`): gera os 4 projetos (kanban/scrumban × aberto/definido). Uso:
   `node exemplos.mjs [pasta] [--hoje AAAA-MM-DD]`. Cada um com `git init` e um commit. As datas são relativas a hoje.

   Arquivos por projeto:
   - `.sabia/config/agentes.json`:
     `{alvos:["opencode"], sabia:"3.1.0", formato_spec:"openspec", validar_spec:false, equipes:[{sigla:"exk", nome:"…", planejamento:".sabia/planejamento", branch_base:"main"}], ids_com_sigla:false}`.
     A sigla tem de 3 a 10 caracteres, minúsculas, e não pode ser reservada (ft, ep, at…). Com uma equipe só, o
     planejamento é sempre `.sabia/planejamento`;
   - `.sabia/sabia.md`, com o modelo em `skills/sa-setup/assets/steering/sabia.md` e as seções Projeto, Comandos,
     Especificação e Regras aprendidas;
   - `.sabia/planejamento/backlog.md`, com as colunas
     `| id | título | tipo | status | prioridade | tamanho | responsável | pai | relator | ib | tags | motivo | obs | entrou_em | concluida_em |`
     (exemplo em `skills/sa-triar/references/backlog.md`). Deve ter itens em todas as raias: nova, aceita, elegivel,
     em-andamento, impedida (motivo `texto · por … · desde AAAA-MM-DD · de elegivel`), concluida, cancelada; épicos
     `a-moldar`, `em-especificacao`, `fatiado` e `concluido`; e sustentação;
   - `acordos.json`, pelo `template/sa-planejamento/acordos.md`, com `modo`, `escopo`, `sle` e `wip` (no scrumban,
     também `timebox_semanas: 2` e `reserva_capacidade_pct: 20`). Num dos exemplos, ponha `previsao.a_partir_de`;
   - `equipe.json`, pelo `schemas/equipe.schema.json` (todos os campos obrigatórios), com uma ausência nas próximas
     2 semanas;
   - `roadmap.md`, pelo `template/sa-planejamento/roadmap.md`: R1 concluída, R2 em curso (Fim = hoje + 3 semanas), R3
     futura e uma sub-release;
   - kanban: `kanban.md`, com a tabela `| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |`;
   - scrumban: `sprints/AAAA/sprint-nn.md` (template `template/sa-planejamento/sprint.md`, cabeçalho
     `# AAAA/Sprint nn · início → fim`), 6 sprints fechadas mais a aberta, com Review, Retro e Métricas nas fechadas;
     também `historico-de-entregas.md` e `regras-aprendidas.md`;
   - fichas em `fatias/ft-nnn-<slug>.md` e pitch e PRD em `epicos/ep-nn-<slug>/`;
   - alguns `openspec/changes/archive/AAAA-MM-DD-ft-nnn-<slug>/status.md` com a linha Execução, para o tile de revisão.

   Histórico: 12 semanas, com a vazão semanal de fatias e bugs [2,3,1,4,2,3,0,3,2,4,3,2]. As linhas de desenvolvimento
   têm `iniciada_em` e `concluida_em` (dispersão), e há itens em andamento antigos (envelhecimento acima do SLE).

   Depois de gerar, rode o teste de fumaça sobre os 4 e diga ao usuário como abrir:
   `node ~/Pessoal/sabia/cli/sabia.mjs painel --projeto <pasta>`.
3. Pendências do kanban no CLI:
   - `cli/painel.mjs` (~linha 60, `ligarCerimonia` para review e retrospective): não ligar, e esconder os links no
     kanban (`modoDe(projeto, plan)`);
   - os textos de ajuda do `cli/sabia.mjs` (~2163-2220) devem citar o kanban.
4. Fonte (skills e fluxos, em `fluxo/`, `template/` e `skills/`):
   - criar `template/sa-planejamento/kanban.md`, com a mesma tabela Itens do sprint.md e o conteúdo de `KANBAN_VAZIO`
     em status.mjs;
   - parar no kanban: `sa-planejamento.sprint`, `.review` e `.retrospectiva`, `sa-elm.iteracao` e
     `sa-status.licoes-aprendidas`;
   - os fluxos que gravam a linha da sprint passam a gravar a do `kanban.md` no kanban (procure "linha da sprint");
   - no kanban, a lição grava no `.sabia/sabia.md`;
   - `sa-setup` e `sa-planejamento.inicial` perguntam o modo e o escopo;
   - em `sa-elm.setup` e `.item`, as iterações ficam opcionais;
   - rode o `validar` depois de cada mudança na fonte.
5. A nota no `CHANGELOG`, sobre passar de scrumban a kanban à mão (o texto está no plano, logo depois do item 10 da
   Etapa 3); depois `node sabia.mjs skills medir` e o ✅ na Etapa 3 do plano.
6. Depois: voltar à Etapa 1, itens 3, 7 e 8, e ao teste de ponta a ponta.

## Onde está cada coisa

- `cli/metricas.mjs`: `ENTREGA`, `MINIMO`, `amostraDaPrevisao`, `previsaoDe`, `monteCarlo`, `farolDe`, `corteDoBacklog`,
  `revisaoDosItens`, `execucoesDe`, `fluxoDe`, `envelhecimentoDe`, `historicoDe`, `metricasDoProjeto`, `secaoMetricas`.
- `cli/roadmap.mjs`: `roadmapDaEquipe` (previsão e burn-up), `burnupDe`, `itensDoBacklog`, `roadmapDoProjeto`, Gantt
  (`CSS_GANTT`, `scriptDoGantt`).
- `cli/documentos.mjs`: `documentosDoProjeto` (`roadmap`, `corte`, `metricas` e `fluxo`), `entregasDoBacklog`.
- `cli/telas.mjs`: o cliente. As telas são `metricas()`, `roadmap()`, `backlog()` e outras. As variáveis: `KB` (kanban),
  `M` (`DOC.metricas`), `F` (`M.fluxo`), `RM` (roadmap) e `DOC.corte`. O CSS fica em `CSS_TELAS`, no topo.
- `cli/loop.mjs`: `linhaExecucao`, `revisaoDoLoop`, `revisaoDaExecucao`.
- `cli/status.mjs`: `trabalhoDe`, `lerKanban`, `KANBAN_VAZIO`, `sprintsDe`, `lerSprint`, `tabela`, `pastasDaSpec`,
  `statusDoProjeto`.
- `cli/remoto.mjs`: `sprintsDoRemoto`, `burnupDoRemoto`, `roadmapCompleto`.
- Testes: `cli/roadmap.test.mjs` (fixture: sprints 21–23 fechadas e a 24 aberta, `hoje` 2026-12-21, itens FT-9nn com
  `concluida_em`), `cli/metricas.test.mjs`, `cli/loop.test.mjs`, `cli/documentos.test.mjs`, `cli/acoes.test.mjs`.

## Pendências que precisam do usuário

- Nenhuma.
