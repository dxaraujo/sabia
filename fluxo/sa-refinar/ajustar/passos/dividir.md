---
{"resumo": "Divide a fatia: a original fica com a primeira parte e o mesmo id; cada outra parte nasce aceita pelo cadastro, com ficha, artefatos afetados e cenários próprios."}
---
## Entrada

A fatia ou o bug e o corte aprovados no passo `previa` (inclusive a fatia sem pai que veio do detalhar).

## Faça

1. A original fica com a primeira parte, e o id dela não muda: a ficha perde as regras e os artefatos afetados que saem, e o `.feature` dela,
   os cenários que saem.
2. Cada outra parte nasce pelo passo `cadastro`, já `aceita` (com o tamanho), com o mesmo tipo e pai,
   `veio de ft-nnn` na `obs`, a linha logo abaixo da original e ficha própria com os seus artefatos afetados e cenários.
3. Cada requisito fica numa parte só; quando não dá, ligue as partes com `depende de`. A cópia que já existe em
   `fatias/<id>-<slug>/requisitos/` vai para a pasta da parte que ficou com ele (`git mv`).
4. As fichas mexidas perdem o Aprovado (`aprovado_por` e `aprovado_em`), e a `elegivel` volta a `aceita`.

## Saída

As partes novas → passo `cadastro`.
