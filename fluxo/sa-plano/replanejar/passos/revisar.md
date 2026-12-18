---
{"resumo": "'Quer revisar agora?' sobre a parte alterada: sa-revisar.revisar com os critérios de revisão L num subagente com a skill do papel."}
---
## Entrada

A parte alterada do plano.

## Faça

1. Pergunte "quer revisar agora?" sobre a parte alterada, com a recomendação: sim no completo, não na rápida. Sim →
   lance a `sa-revisar.revisar` (critérios de revisão L) num subagente, com a pasta de trabalho e a parte alterada.
2. Achados triados como no plano: `corrige` → ajusta; `volta-spec` → Em aberto ao especificador; regra sem decisão →
   Em aberto ao P.O.

## Saída

Sem achado `corrige` → passo `validar`.

## Pare se

- Sim à revisão, sem a ferramenta de subagente → `precisa da pessoa: sem subagente para revisar`.
