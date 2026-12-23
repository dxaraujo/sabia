---
{"resumo": "Numa prévia só, conclui a tarefa, comenta nela o resumo e o link do MR e, quando é a última do item, inclui o IB dele e o do épico."}
---
## Entrada

A tarefa, com as horas decididas.

## Faça

Prévia numerada e "sim", um só para tudo (`ok`, ou os números que ficam de fora):

- `elm_transicao(<id>, concluir)` e um comentário na tarefa, com o que foi feito em 1 a 3 linhas e, na `DEV`, o link do MR (como no
  `sa-elm.item.comentar`);
- na `DEV`, a ligação com os requisitos (passo `ligar-artefatos`);
- era a última tarefa aberta do IB (`elm_listar_wi(pai = IB)`) → concluir o IB; e, com o épico `concluido` no `backlog.md`, o IB do épico
  (passo `ib`). IB sem Descrição (`elm_ler_wi`) → a prévia traz a montada do documento do item (como no `sa-elm.item.ib`).

Campo que a PA exige → pergunte. Erro com o caminho
(`não chegou a`, `nenhuma ação leva`) → o `pa` não mapeia a passagem: mostre o caminho e ofereça a `sa-elm.setup`. Já concluída →
`ja_estava`: siga.

## Pare se

- Recusa que persiste → mostre o campo e devolva.
