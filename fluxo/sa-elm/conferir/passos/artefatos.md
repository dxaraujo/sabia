---
{"resumo": "Para cada requisito da fatia, compara o DOORS atual com a versão de referência e mostra a diferença."}
---
## Entrada

A fatia e o `npx sabia requisitos situacao <id>`.

## Faça

Para cada requisito com número do ELM, `elm_ler_req(<id>)` e compare o `modificado_em` atual com a versão de referência dos artefatos afetados. Mudou → mostre o texto do DOORS atual contra o commit de referência do arquivo (o original baixado). O
especificador decide: baixar de novo e mesclar (na `sa-especificar.elm`) ou seguir.

## Saída

Mesclar → passa à `sa-especificar.elm`. Seguir → passo `devolver`.

## Pare se

- Nunca altere o requisito aqui.
