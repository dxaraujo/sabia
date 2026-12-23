---
{"resumo": "Na DEV, liga a tarefa aos requisitos dos artefatos afetados que já têm id do ELM."}
---
## Entrada

A tarefa concluída e a ficha do item.

## Faça

Só na `DEV`: para cada linha dos artefatos afetados da ficha com número do ELM (o do id ou o do campo `elm` do
arquivo), `elm_ligar(wi = <DEV>, req = <id>, tipo implementa)`, no mesmo "sim". O requisito novo é
ligado pela `sa-elm.publicar`. Sem artefatos afetados → siga.
