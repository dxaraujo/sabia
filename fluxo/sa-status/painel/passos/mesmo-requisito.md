---
{"resumo": "Avisa quando dois itens em aberto mudam o mesmo requisito."}
---
## Entrada

Os artefatos afetados das fichas, na branch base.

## Faça

O mesmo `<sigla>-<id>` com `altera` ou `exclui` em dois itens em aberto → aviso nos dois, dizendo qual é o outro. Ninguém
espera ninguém: com ELM, a `sa-elm.publicar` confere se o texto mudou no DOORS antes de subir. O `npx sabia status` já traz o
aviso (`mesmo-requisito`) em cada item.
