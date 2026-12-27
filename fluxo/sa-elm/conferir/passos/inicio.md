---
{"resumo": "Entrada: 'confere com o EWM' (tarefas) ou 'o DOORS mudou?' (artefatos); inclui as regras."}
---
## Entrada

Pedido direto: "confere com o EWM" (modo tarefas) ou "o DOORS mudou?" (modo artefatos).

## Faça

Inclua as regras (`sa-elm.regras`). Modo artefatos sem a fatia → pergunte qual.

## Saída

Modo tarefas → passo `tarefas`. Modo artefatos → passo `artefatos`. ELM não configurado → fim.
