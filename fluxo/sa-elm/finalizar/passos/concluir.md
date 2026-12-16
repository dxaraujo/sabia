---
{"resumo": "Conclui a tarefa no EWM."}
---
## Entrada

A tarefa, com as horas decididas.

## Faça

Prévia e "sim" → `elm_transicao(<id>, concluir)`. Campo que a PA exige → pergunte. Erro com o caminho
(`não chegou a`, `nenhuma ação leva`) → o `pa` não mapeia a passagem: mostre o caminho e ofereça a `sa-elm.setup`. Já concluída →
`ja_estava`: siga.

## Saída

Segue para o passo `ligar-artefatos`.

## Pare se

- Recusa que persiste → mostre o campo e devolva.
