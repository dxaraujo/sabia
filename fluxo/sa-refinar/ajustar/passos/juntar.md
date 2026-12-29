---
{"resumo": "Junta fatias: a primeira na ordem absorve as outras, que ficam canceladas com virou ft-nnn."}
---
## Entrada

As fatias aprovadas no passo `previa`, todas antes de `em-andamento`.

## Faça

1. A primeira na ordem absorve as outras: Regras, os cenários do `.feature` (renumerados na série dela), artefatos afetados; as
   cópias de `fatias/<id>-<slug>/requisitos/` das outras vão para a pasta dela (`git mv`).
2. As absorvidas ficam `cancelada`, com `virou ft-nnn` na `obs`.
3. A ficha que absorveu perde o Aprovado (`aprovado_por` e `aprovado_em`); o tamanho se atualiza (maior que G → não
   junte: diga e volte à prévia).

## Saída

A junção → passo `gravar`.

## Pare se

- A soma passa de G → diga "a junção passa de G" e volte ao passo `previa`.
