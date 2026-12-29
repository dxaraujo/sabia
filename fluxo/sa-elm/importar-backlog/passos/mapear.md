---
{"resumo": "Mapeia cada WI para o cadastro: tipo, relator, ib, obs e o corpo mínimo."}
---
## Entrada

Os WIs novos.

## Faça

Para cada WI, os dados do cadastro: tipo Defeito → `bug`, Item de Backlog → `fatia` (série `ft-nnn`), ou `épico` (série `ep-nn`) quando a pessoa disser; status
`nova` (épico: `a-moldar`); pai vazio; relator = o `usuario` do `equipe.json` cujo `elm_login` criou o WI, senão o nome do criador
(`externo: <nome>`); `ib` = o número do WI; tamanho sugerido pelos Pontos de História do WI ([pontos.md](~/.sabia/framework/skills/sa-elm/references/pontos.md)), para a triagem confirmar; obs `origem EWM <n>`; a descrição do WI vira o `pedido` da
ficha, também no épico (no bug, `passos`, `atual` e `esperado`, só com o que ela diz). WI sem descrição: peça o pedido à pessoa na prévia; sem resposta, ele sai do lote e é listado no fim. Mostre a prévia do lote; uma confirmação vale para todos.

## Saída

O lote confirmado → passo `cadastro`, um WI por vez, e um commit único no passo `gravar`.

## Pare se

- Sem o "sim" → nada entra; encerre.
