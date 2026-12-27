---
{"resumo": "Roda de novo o sabia atualizar e o planejamento conferir, e mostra o que ainda falta."}
---
## Entrada

Os arquivos acertados no passo `resolver`.

## Faça

1. Rode de novo `npx sabia atualizar --sem-commit -y` e `npx sabia planejamento conferir`.
2. Mostre em duas listas curtas: o que se resolveu e o que falta, com quem resolve cada um.

## Saída

- Falta algo que a pessoa quer resolver agora → passo `resolver`.
- O resto → passo `commit-na-branch-base`, com a mensagem `sabia: pendências da atualização`.

## Pare se

- Nunca diga que terminou com pendência na lista: diga o que ficou.
