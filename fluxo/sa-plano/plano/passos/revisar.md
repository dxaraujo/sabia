---
{"resumo": "'Quer revisar agora?': sa-revisar.revisar com os critérios de revisão L num subagente com a skill do papel e a triagem dos achados."}
---
## Entrada

A parte escrita (completo) ou o plano inteiro (rápida).

## Faça

1. No completo, ao fim de cada parte; na rápida, uma vez no fim. Pergunte "quer revisar agora?", com a recomendação:
   sim no completo, não na rápida. Só essa pergunta: a resposta não aprova o plano.
2. Sim → lance a `sa-revisar.revisar` (critérios de revisão L) num subagente, com a pasta de trabalho e a parte.
3. Achados triados: `corrige` → ajusta o plano; `volta-spec` → Em aberto ao especificador; regra sem decisão → Em
   aberto ao P.O.

## Saída

Completo com parte por escrever, ou achado `corrige` → passo `escrever`; senão → passo `validar`.

## Pare se

- Achado `corrige` ou BLOQUEANTE aberto → volta ao passo `escrever`: nunca aprove o plano com BLOQUEANTE aberto.
- Sim à revisão, sem a ferramenta de subagente → `precisa da pessoa: sem subagente para revisar`.
