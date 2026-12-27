---
{"resumo": "Muda a ficha ou o tamanho; a mudança tira o Aprovado; cenário novo que não cabe nela vira fatia nova do épico pelo cadastro."}
---
## Entrada

A fatia ou o bug e a mudança aprovados no passo `previa`.

## Faça

1. Mude a ficha (regras, cenários, artefatos afetados) ou o tamanho.
2. A mudança tira o Aprovado (`aprovado_por` e `aprovado_em` saem) até alguém aprovar de novo, e o item volta de `elegivel` para
   `aceita`.
3. Cenário novo: entra na fatia ou numa fatia nova do épico (pelo passo `cadastro`, `veio de ep-nn`). A fatia já
   entregue não chega aqui (a entrada para no status terminal): o cenário novo dela é item novo pelo cadastro comum,
   com `origem ft-nnn`.

## Saída

Cenário novo que vira item (fatia nova do épico) → passo `cadastro`. Os demais → passo `gravar`.
