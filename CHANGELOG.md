# Mudanças

## 3.1.0

- **Modo da equipe** no `acordos.json`: `kanban` (sem sprint, review nem retrospectiva, com o trabalho no `kanban.md`) ou
  `scrum` (o Sabiá de sempre). O `sabia atualizar` grava `scrum` na equipe que já tem sprint e pergunta nas outras.
- **Escopo da equipe**: `aberto` ou `fechado`, este com `meta` e `prazo` (opcional). Os nomes `scrumban` e
  `definido` são aceitos na leitura.
- **O tipo do projeto no topo do painel** (`Scrum · Escopo fechado · prazo 02/04/2027`), explicado na tela Projeto.
- **Burn-up do projeto** na tela Entregas, no escopo `fechado`: o percentual feito por sprint ou semana até 100%, o planejado,
  a previsão, o prazo e os itens que entraram depois. 100% são as fatias e os bugs do backlog, sem os cancelados.
- **Escopo aberto só tem previsão com data**: a release com o Fim declarado ganha, em Entregas, o que falta, o que cabe e
  quando termina. Sem o Fim, não há previsão.
- **Filtros por release e por tipo** na tela Entregas.
- **Previsão por Monte Carlo** no roadmap, com a faixa P50 a P95 e o farol verde, amarelo, vermelho ou cinza;
  `previsao.a_partir_de` no `acordos.json` para deixar o começo do histórico de fora.
- **Métricas também por semana**: no `kanban`, o mesmo painel da sprint (vazão, lead time, SLE e entregas) conta por semana. A
  meta de cada sprint vira uma bolinha ao lado do nome. O tempo em revisão, o retrabalho, o cycle time e o envelhecimento
  ficam na `sabia metricas`.
- **`sabia equipe`** diz o modo, o escopo e o arquivo das linhas do trabalho.
- **Corrigido**: a review e a retrospectiva abriam em branco no `sabia painel` (defeito já presente na 3.0.11).
- **Quatro projetos de exemplo**: `node cli/exemplos.mjs <pasta>`, neste repositório.

### Passar uma equipe de `scrum` para `kanban`

À mão, entre sprints, num commit só (a `sa-planejamento.inicial` conduz):

1. Troque o `modo` no `acordos.json` e tire `timebox_semanas` e `reserva_capacidade_pct`.
2. Junte as tabelas Itens de todos os `sprint-<nn>.md` num `kanban.md`. A linha que passou de uma sprint a outra fica uma
   só, com o primeiro `iniciada_em`.
3. Passe as linhas do `regras-aprendidas.md` para as Regras aprendidas do `.sabia/sabia.md`.
4. Apague `sprints/` e `regras-aprendidas.md`.
