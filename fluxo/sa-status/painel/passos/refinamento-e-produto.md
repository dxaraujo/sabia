---
{"resumo": "Aceitas a detalhar, épicos a moldar, PRD a aprovar, PRD a fatiar e andamento dos épicos fatiados."}
---
## Entrada

O backlog, as fichas dos épicos e as fatias por `pai`.

## Faça

- Fatias e bugs `aceita` → `sa-refinar.detalhar`.
- Épico `a-moldar` → `sa-refinar.moldar`.
- Épico `em-especificacao` sem o PRD aprovado (`prd`, na ficha do épico) → `sa-prd.prd`; com ele aprovado e sem fatias →
  `sa-refinar.fatiar`.
- Épico `fatiado` → o andamento das fatias (`pai` = `ep-nn`).
