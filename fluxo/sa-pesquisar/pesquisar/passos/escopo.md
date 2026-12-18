---
{"resumo": "Recebe de quem chamou o escopo, as perguntas e as pistas; só leitura, sem pasta nem arquivo próprio."}
---
## Entrada

O pedido de quem chamou: o escopo (ficha, artefatos afetados e `elm/`; PRD; pedido; defeito ou item de Sustentação), as
perguntas e as pistas, se houver.

## Faça

1. Anote o escopo, as perguntas e as pistas como vieram.
2. Não conheça o plano nem decida nada: a pesquisa devolve fatos, e o que fazer com eles é de quem chamou.
3. Só leitura: nenhum arquivo é criado ou alterado, nenhum commit.

## Saída

Escopo anotado → passo `perguntas`.

## Pare se

- Sem escopo → devolva "falta o escopo: ficha, PRD, pedido ou defeito" a quem chamou e pare.
