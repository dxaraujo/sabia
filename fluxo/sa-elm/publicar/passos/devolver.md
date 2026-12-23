---
{"resumo": "Mostra o publicado e o pendente, atualiza a pasta local, se há uma, e devolve ao archive."}
---
## Entrada

O commit da publicação.

## Faça

Mostre `📤 DOORS · publicados <n> · pulados <n> · manuais <n> · Publicação: <publicada | pendente>`. Com
pasta local (`elm.bundle` do `agentes.json`), chame a `sa-elm.baixar` no modo bundle, sem perguntar: ela só lê do ELM. Sem ela, siga. Devolva à
`sa-especificar.archive`. No pedido direto, encerre.
