---
{"resumo": "Modo artefato: lê o artefato pelo id, sem gravar."}
---
## Entrada

A fatia e o id do requisito (`<sigla>-<id>`).

## Faça

1. `elm_ler_req(<id>)`: o texto inteiro, o título e o `modificado_em`. ELM indisponível ou sem permissão → devolva o
   motivo a quem chamou, sem pedir valor à pessoa.

## Pare se

- Nunca grave o arquivo em `elm/` aqui: quem grava e faz o commit de referência é a `sa-especificar.elm`.
