---
{"resumo": "Com os itens de trabalho no ELM, oferece criar a iteração no EWM; depois, seguir para puxar o topo."}
---
## Entrada

A sprint gravada.

## Faça

1. Com os itens de trabalho no ELM, ofereça, numa tabela só (`sa-elm.iteracao`): "deseja criar a Sprint <nn> (<início> a <fim>) no ELM?" e, com
   itens da sprint que já têm tarefa, "deseja mover para a Sprint <nn> as tarefas dos <n> itens planejados?". No
   reabastecimento, por item que entrou: "<id> entrou na Sprint <nn>. Deseja incluir esse item no ELM na Sprint <nn>?"
   (`sa-elm.item`, o IB na iteração). Sem o sim, siga.
2. Pergunte "seguir para puxar o topo?".

## Saída

Sim → `sa-desenvolver.iniciar`, na mesma sessão. Sem o sim → o fluxo termina.
