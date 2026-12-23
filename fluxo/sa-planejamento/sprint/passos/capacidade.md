---
{"resumo": "Capacidade pela vazão de desenvolvimento, especificação e prototipação (85% de chance pelo Monte Carlo, com 3 sprints fechadas; antes, a média), ajustada pelas horas disponíveis; a reserva de capacidade, em itens, fica para o atendimento."}
---
## Entrada

O `equipe.json`, o `acordos.json`, o `backlog.md` e as sprints anteriores.

## Faça

1. **Vazão**: a média das linhas do time de desenvolvimento concluídas nas últimas 3 sprints fechadas: as linhas
   Trabalho = desenvolvimento (com a revisão e a verificação, que são tarefas da linha), especificação e prototipação, com
   `concluida_em` (a da linha). O atendimento não entra: tem a reserva de capacidade. Leia de `sabia metricas`
   (`historico.vazao_media.planejavel`), que calcula das sprints; sem o comando, conte nas sprints. Com 3 sprints
   fechadas ou mais, a vazão é a de 85% de chance (`historico.capacidade_85.p85`, o Monte Carlo de todas as sprints
   fechadas), e a média fica ao lado, para comparar. Na primeira sprint, 1 linha por desenvolvedor ativo por semana. Mostre também o previsto contra o realizado das sprints anteriores
   (`historico.sprints`: `prevista` e `vazao.planejavel`) e a duração por tamanho (`historico.duracao_por_tamanho`:
   mediana e percentil 85 em dias do item inteiro, do primeiro início à conclusão do desenvolvimento, para P, M e G): ajudam a julgar se a seleção cabe.
2. **Capacidade**: a vazão ajustada pela proporção das horas disponíveis (`horas_semana` × semanas do `timebox_semanas`, menos
   as `ausencias` que caem no período) sobre as horas sem ausências.
3. **Reserva de capacidade**: o `reserva_capacidade_pct` do `acordos.json` é a parte do tempo da sprint que vai para
   o atendimento. Sem as horas de cada tarefa, ela vira itens: a capacidade é o resto do tempo (100 − pct), então a
   reserva = capacidade × pct ÷ (100 − pct), arredondada para o inteiro mais próximo (20% sobre 13 dá 3). A reserva
   soma à capacidade; não sai dela.
4. **Sobra** para o desenvolvimento, a especificação e a prototipação = capacidade − as linhas desses trabalhos
   migradas na virada (elas consomem a sobra primeiro; são o `migrados` da Capacidade). A linha de atendimento
   migrada consome a reserva de capacidade, não a sobra, e aparece nela: `· migrados <n>` na Reserva de capacidade.

No reabastecimento, a capacidade é a da sprint aberta menos as linhas de desenvolvimento, especificação e prototipação que ela já tem.

## Saída

Vazão, capacidade, reserva de capacidade e sobra → passo `especificacao`.
