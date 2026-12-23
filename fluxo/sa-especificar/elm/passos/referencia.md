---
{"resumo": "Commit de referência só com as cópias abertas, antes de qualquer edição: é contra ele que a diferença aparece."}
---
## Entrada

As cópias de altera e exclui que o passo `baixar` abriu agora ou que estão sem commit.

## Faça

Grave só elas e a versão de referência nos artefatos afetados da ficha, sem edição, pelo commit direto na branch base (passo
`gravar`, commit `ft-nnn requisitos: original <ids>`), e volte aqui. O requisito novo não tem commit de referência. Daqui em
diante, `git diff <commit de referência> -- <arquivo>` mostra a edição.

## Saída

O commit de referência na branch base → passo `editar`.

## Pare se

- A gravação na branch base parou → as cópias ficam sem commit; a próxima sessão retoma daqui.
