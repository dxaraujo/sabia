---
{"resumo": "Itens devolvidos pelo disjuntor do autopilot e worktrees em andamento."}
---
## Entrada

`.sabia/local/loop-<id>.md` e as worktrees.

## Faça

Para cada `.sabia/local/loop-<id>.md` com a linha `Devolvido:` (teto do `acordos.json` ou 2 reprovações seguidas),
marque o item como `devolvido pelo autopilot → <dono> resolve e relança (sa-desenvolver.autopilot, agente sa-autopilot)`. As worktrees em
autopilot aparecem em andamento.

## Saída

Devolvidos → passo `publicacao-pendente`.

## Pare se

Sem condição própria.
