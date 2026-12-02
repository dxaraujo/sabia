---
{"resumo": "Só com validar_spec (OpenSpec): openspec validate no plano atualizado; reprovado volta ao atualizar."}
---
## Entrada

O plano atualizado e revisado e o `formato_spec` e o `validar_spec` do `agentes.json`.

## Faça

1. Kiro, ou `validar_spec` diferente de `true` → nada a fazer; siga.
2. Rode `openspec validate ft-<nnn>-<slug> --type change --strict --no-interactive` e mostre o comando e a saída.
3. `ERROR` ou `WARNING` → corrija no passo `atualizar`, sem mudar o texto aprovado. `INFO` de merge → Em aberto do
   `status.md`.

## Saída

Válido, ou nada a validar → passo `aprovar`. Reprovado → passo `atualizar`.

## Pare se

- `validar_spec` ligado e o CLI `openspec` não achado → mostre como instalar e pare; no autopilot, devolva à pessoa.
