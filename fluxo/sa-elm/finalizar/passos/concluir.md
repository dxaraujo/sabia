---
{"resumo": "Conclui a tarefa no EWM e grava nela um comentário com o resumo e o link do MR."}
---
## Entrada

A tarefa, com as horas decididas.

## Faça

Prévia e "sim", um só para as duas escritas: `elm_transicao(<id>, concluir)` e um comentário na tarefa, com o que foi
feito em 1 a 3 linhas e, na `DEV`, o link do MR (como no `sa-elm.item.comentar`). Campo que a PA exige → pergunte. Erro com o caminho
(`não chegou a`, `nenhuma ação leva`) → o `pa` não mapeia a passagem: mostre o caminho e ofereça a `sa-elm.setup`. Já concluída →
`ja_estava`: siga.

## Pare se

- Recusa que persiste → mostre o campo e devolva.
