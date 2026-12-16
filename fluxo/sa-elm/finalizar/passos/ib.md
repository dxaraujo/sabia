---
{"resumo": "Oferece concluir o IB e, com o épico concluído, o IB do épico."}
---
## Entrada

O IB do item (coluna `ib`).

## Faça

`elm_listar_wi(pai = IB)`: era a última tarefa aberta → ofereça concluir o IB. O item tem pai `EP-nn` e o épico
está `concluido` no `backlog.md` (gravado pela `sa-desenvolver.encerrar`) → ofereça concluir o IB do épico.

Antes de concluir, `elm_ler_wi(IB)`: sem Descrição → a prévia traz a montada do documento do item (como no
`sa-elm.item.ib`) e, com o "sim", grava (`elm_atualizar_wi`, `descricao_md`) e só então conclui
(`elm_transicao(IB, concluir)`). O caminho até o estado final vem de `transicoes` do tipo no `pa`; recusa
`precondicao` → mostre o campo, pergunte o valor e tente de novo; erro `não chegou a` ou `nenhuma ação leva` → o
workflow tem passagem que o `pa` não mapeia: mostre o caminho do erro e ofereça a `sa-elm.setup` (bloco 3), nunca
ações às cegas.

## Saída

Segue para o passo `devolver`.

## Pare se

- Nunca.
