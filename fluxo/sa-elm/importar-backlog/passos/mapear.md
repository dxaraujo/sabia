---
{"resumo": "Mapeia cada WI para o cadastro: tipo, relator, ib, obs e o corpo mínimo."}
---
## Entrada

Os WIs novos.

## Faça

Para cada WI, os dados do cadastro: tipo Defeito → `bug`, Item de Backlog → `fatia` (série `ft-nnn`); status
`nova`; pai vazio; relator = o `usuario` do `equipe.json` cujo `elm_login` criou o WI, senão o nome do criador
(`externo: <nome>`); `ib` = o número do WI; tamanho sugerido pelos Pontos de História do WI ([pontos.md](~/.sabia/framework/skills/sa-elm/references/pontos.md)), para a triagem confirmar; obs `origem EWM <n>`; a descrição do WI vira o `pedido` da
ficha (no bug, `passos`, `atual` e `esperado`, só com o que ela diz). Mostre a prévia do lote; uma confirmação vale para todos.

## Saída

O lote confirmado → passo `cadastro`, um WI por vez, e um commit único no passo `gravar`.

## Pare se

- Sem o "sim" → nada entra; encerre.
