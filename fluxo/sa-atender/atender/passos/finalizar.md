---
{"resumo": "A pessoa declara resolvido: Resposta e Horas no registro, concluida e concluida_em no backlog e na linha da sprint (ou cancelada com o motivo); avisa a fatia de origem; oferece finalizar a tarefa no ELM."}
---
## Entrada

"resolvido", "conclui o `<ID>`" ou "o pedido foi retirado", dito pela pessoa que atende.

## Faça

1. Quem declara resolvido é a pessoa, nunca a IA. Não há confirmação do solicitante.
2. No registro: a `resposta` enviada (sem dado de cliente) e, se a pessoa informar, a linha de `horas` (`data` e `horas`).
3. No `backlog.md`: status `concluida` e `concluida_em` = hoje; na linha Item · `atendimento` da sprint,
   `concluida_em` = hoje. Pedido retirado: status `cancelada` com
   `<texto> · desde <hoje>` na coluna `motivo`.
4. O commit sai no passo `desdobramentos`.
5. Item com `origem ft-nnn` (ex.: a DDL de uma fatia) → avise que a `ft-nnn` pode seguir; quem desenvolve tira o
   `<ID>` do Em aberto do `status.json` dela.
6. Com os itens de trabalho no ELM: "deseja finalizar a <DEV|ESP|ATD> <n> do <id> no ELM e lançar as horas?" → `sa-elm.finalizar`. Qualquer resposta
   segue.

## Saída

Registro e backlog prontos, sem commit ainda → passo `desdobramentos`.
