---
{"resumo": "Confirma pa, equipe, iteração, tipos e estado e lista os WIs por tipo."}
---
## Entrada

O pedido.

## Faça

Confirme o `pa`, a equipe (a ativa), a iteração (padrão: `backlog`, o da equipe), os tipos Defeito e Item de Backlog
e o estado inicial. Liste com `elm_listar_wi(equipe, iteracao, tipo)`, um
tipo por vez. Os itens entram no `backlog.md` dessa equipe.

## Saída

A lista → passo `so-os-novos`.

## Pare se

- Nada listado → diga e encerre.
