---
{"resumo": "Divide a fatia: a original fica com a primeira parte e o mesmo id; cada outra parte nasce aceita pelo cadastro, com ficha, artefatos afetados e cenários próprios."}
---
## Entrada

A fatia ou o bug e o corte aprovados no passo `previa` (inclusive a fatia sem pai que veio do detalhar).

## Faça

1. A original fica com a primeira parte, e o id dela não muda: a ficha perde as regras, os cenários e os artefatos afetados que
   saem.
2. Cada outra parte nasce pelo passo `cadastro`, já `aceita` (com o tamanho), com o mesmo tipo e pai,
   `veio de ft-nnn` na `obs`, a linha logo abaixo da original e ficha própria com os seus artefatos afetados e cenários.
3. O requisito que muda de fatia: troque o id no campo `itens` do arquivo em `<planejamento>/requisitos/` (as duas, se as duas
   o mudam).
4. As fichas mexidas voltam para `**Aprovado:** —`, e a `elegivel` volta a `aceita`.

## Saída

As partes novas → passo `cadastro`.
