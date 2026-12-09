---
{"resumo": "Sem horas lançadas, oferece lançar antes de concluir."}
---
## Entrada

A tarefa.

## Faça

`elm_horas(<id>)`. Mostre o total lançado. Sem horas lançadas → pergunte, dizendo o total: "a <DEV|ESP|ATD|REV> <n> do
<id> tem 0 h lançadas. Deseja lançar antes de finalizar?". Com "sim", chame a `sa-elm.horas`,
que volta para cá. Com "não", siga.

## Saída

Segue para o passo `concluir`.

## Pare se

- Nunca: horas nunca travam a conclusão.
