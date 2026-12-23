---
{"resumo": "Mostra o item cadastrado, pergunta uma vez o que vem agora: triar, registrar mais um ou encerrar."}
---
## Entrada

O item gravado nos passos `cadastrar` e `commit-na-branch-base`.

## Faça

Mostre "cadastrado `<id>` · `<tipo>` · `<status>`" e pergunte uma vez. Fatia ou bug `nova`: "triar agora, registrar mais um ou
encerrar?" (`sa-triar.triar`, na mesma sessão). Os outros: "registrar mais um?", dizendo de quem é a fila: sustentação,
`sa-atender.atender`; épico, `sa-refinar.moldar`.

O item de backlog no ELM não se oferece aqui: a oferta é da triagem ou de quem assume o item.

## Saída

Triar agora → passa à `sa-triar.triar`. Mais um item → passo `cadastrar`. "não" → fim.
