---
{"resumo": "'Quer revisar agora?': sa-revisar.revisar com os critérios de revisão L no sa-revisor e a triagem dos achados."}
---
## Entrada

A parte escrita (completo) ou o plano inteiro (rápida).

## Faça

1. No completo, ao fim de cada parte; na rápida, uma vez no fim. Pergunte "quer revisar agora?", com a recomendação:
   sim no completo, não na rápida. Só essa pergunta: a resposta não aprova o plano.
2. Sim → chame a `sa-revisar.revisar` (critérios de revisão L) no subagente `sa-revisor`.
3. Achados triados: `corrige` → ajusta o plano; `volta-spec` → Em aberto ao especificador; regra sem decisão → Em
   aberto ao P.O.

## Saída

Completo com parte por escrever, ou achado `corrige` → passo `escrever`; senão → passo `validar`.

## Pare se

- Nunca aprove o plano com achado BLOQUEANTE aberto.
