---
{"resumo": "Quem desenvolve aprova a mudança (no autopilot, o subagente registra); Retomar, commit e volta à tarefa."}
---
## Entrada

O plano atualizado, revisado e, com `validar_spec`, validado pelo `openspec`.

## Faça

1. Mostre o que mudou e quem desenvolve aprova; no autopilot, o subagente aprova e registra em Desvios.
2. Atualize o Retomar do `status.md` e faça commit na branch.

## Saída

Aprovado → devolve à `sa-desenvolver.codificar`, no passo da tarefa.

## Pare se

- Quem desenvolve não aprova → volte ao passo `atualizar` com o ajuste.
