---
{"resumo": "Mostra as fatias gravadas, na ordem do P.O., e oferece detalhar a primeira na mesma sessão."}
---
## Entrada

As fatias gravadas no passo `commit-na-branch-base`.

## Faça

Mostre as fatias (`ft-nnn · título · tamanho · depende de`), na ordem do P.O. Elas ainda passam pelo detalhar para
chegar a `elegivel`. Ofereça "detalhar a primeira?" (`sa-refinar.detalhar`).

Com ELM: "as <n> fatias do <ep-nn> foram aprovadas. Deseja criar os itens de backlog delas no ELM, ligados ao
épico?" (`sa-elm.item`, IB em lote, com a lista dos ids dessas fatias).

## Saída

"sim" → passa à `sa-refinar.detalhar`, com a primeira fatia. "não" → fim.

## Pare se

Nenhuma condição própria.
