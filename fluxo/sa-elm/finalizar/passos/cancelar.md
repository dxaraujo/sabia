---
{"resumo": "Cancela no EWM o que o Sabiá cancelou, virou épico ou saiu da sprint."}
---
## Entrada

O id do item e o caso.

## Faça

1. **Cancelado** (status `cancelada` no `backlog.md`: `sa-triar.triar`, cancelar na `sa-refinar.moldar`,
   `sa-refinar.ajustar`) → ofereça cancelar o IB e as tarefas abertas.
2. **Virou épico** (obs `cancelada · virou ep-nn`, na `sa-desenvolver.iniciar`) → cancele as tarefas abertas
   e mantenha o IB, que a linha `ep-nn` já leva. Só no épico com a coluna `ib` vazia, prepare a cópia do número (mensagem
   `elm: ib do ep-nn`).
3. **Tirado da sprint** (`sa-planejamento.sprint`, na virada) → cancele a tarefa daquela sprint e mantenha o IB.

Tudo com prévia e um "sim" (`elm_transicao` cancelar). Já cancelada → `ja_estava`; concluída → diga e pule.

## Pare se

- Workflow sem cancelamento (`precondicao`) → diga e devolva.
