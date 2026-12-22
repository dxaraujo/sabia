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

## Etapa concluída

- `cli/exemplos.mjs` e `cli/exemplos-dados.mjs` (fora do `files`): os quatro projetos. `node exemplos.mjs <pasta> [--hoje AAAA-MM-DD]
  [--sem-skills] [--forcar]`.
- `cli/exemplos.test.mjs`: gera os quatro e roda o JS do cliente (`telasCliente`) num DOM falso, aba por aba.
- `sabia equipe` devolve `modo`, `escopo` e `trabalho` (o `kanban.md` ou a sprint aberta). É por ele que os fluxos sabem onde
  gravar; a regra está em `fluxo/commit-na-branch-base.md` (A linha do trabalho) e `fluxo/sa-status/regras.md`.
- No modo kanban, param com a frase própria: `sa-planejamento.sprint`, `.review`, `.retrospectiva`, `sa-elm.iteracao`,
  `sa-status.licoes-aprendidas` e o devolver da `sa-status.situacao`. O painel leva `/review/` e `/retrospectiva/` ao quadro.
- A iteração de acompanhamento do EWM fica em `ccm.equipes.<sigla>.iteracoes.acompanhamento`: o schema do `mcp-elm` já aceita, e a
  tool resolve pelo nome. Não testado contra um ELM de verdade.
- A lição do refinamento (D20) não foi feita: a ficha não tem seção de lições. Ela é decidida no encerrar e no atendimento.

## Próximos passos

1. Etapa 1, itens 3, 7 e 8, e o teste de ponta a ponta (ver o plano).
2. No site (`sabia-pages`), os dados dos mapas da Arquitetura (`skills-dados.js`, `sabia-dados.js`) ainda são da 3.0.8.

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
