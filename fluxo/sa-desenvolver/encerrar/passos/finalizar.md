---
{"resumo": "Só com ELM: oferece finalizar a tarefa no ELM (sa-elm.finalizar); qualquer resposta segue."}
---
## Entrada

A chave `elm` do `agentes.json` e a linha do item no `sprint-<nn>.md` (Tarefas).

## Faça

1. Sem ELM → não pergunte; siga.
2. Com ELM: pergunte "deseja finalizar a <DEV|ESP|ATD> <n> do <id> no ELM?". Sim → chame a `sa-elm.finalizar`, que oferece as horas, fecha o IB quando é a última tarefa dele e, na
   última fatia do épico, pergunta "<id> era a última fatia do <EP-nn>. Deseja finalizar o épico no ELM?", e volta para cá.

## Saída

Com qualquer resposta → passo `archive`.

## Pare se

Nunca: o ELM não trava o fluxo.
