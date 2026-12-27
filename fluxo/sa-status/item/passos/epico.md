---
{"resumo": "Épico a moldar, em especificação (com ou sem PRD aprovado) ou fatiado."}
---
## Entrada

O estado.

## Faça

- `a-moldar` → `sa-refinar.moldar`.
- `em-especificacao` sem o PRD aprovado (`prd`, na ficha do épico) → `sa-prd.prd`; com ele aprovado → `sa-refinar.fatiar`.
- `fatiado` → liste as fatias (`pai` = `ep-nn`) com o próximo passo de cada uma; ajuste de fatias ou do épico →
  `sa-refinar.ajustar`.
