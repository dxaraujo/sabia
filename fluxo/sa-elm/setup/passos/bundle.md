---
{"resumo": "Com pasta local, pergunta se baixa os requisitos agora."}
---
## Entrada

A configuração gravada. Sem pasta local → siga, sem perguntar.

## Faça

Mostre se a pasta já tem requisitos (o `sync.md` com a data) e pergunte "baixar os requisitos do ELM
agora?". Com o "sim", chame a `sa-elm.baixar` no modo bundle e volte aqui. Com "não", siga.

## Saída

Segue para o passo `gravar`, commit `elm: configurar`.
