---
{"resumo": "Só com os itens de trabalho no ELM: oferece finalizar a tarefa no ELM (sa-elm.finalizar); qualquer resposta segue."}
---
## Entrada

A chave `elm.itens` do `agentes.json` e a linha do item no `sprint-<nn>.md` (Tarefas).

## Faça

1. Sem eles → não pergunte; siga.
2. Com eles lá, pergunte "deseja finalizar a <DEV|ESP|ATD> <n> do <id> no ELM e lançar as horas?". Sim → chame a `sa-elm.finalizar`, que lança as horas, comenta o resumo com o link do MR, fecha o IB quando é a última tarefa dele e, na
   última fatia do épico, pergunta "<id> era a última fatia do <ep-nn>. Deseja finalizar o épico no ELM?", e volta para cá.
3. Item que passou pela IA autopilot: as linhas `ELM a fazer: …` do Em aberto do `status.md` entram na mesma tabela de
   ofertas, antes da finalização.

## Saída

Com qualquer resposta → passo `archive`.
