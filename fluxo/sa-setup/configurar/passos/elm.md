---
{"resumo": "No fim, com o Sabiá já configurado, pergunta se a pessoa deseja configurar o ELM agora."}
---
## Entrada

O Sabiá configurado e gravado.

## Faça

- **ELM ainda não configurado** (`elm: false`) → pergunte: "Deseja configurar o ELM? É opcional: ele guarda os itens de trabalho, os
  requisitos ou os dois. Dá para fazer depois, com \"configure o ELM\"." Com sim → a `sa-elm.setup`, que grava tudo o que é dela e volta
  aqui. Com não → siga; nada mais muda.
- **Já configurado** → não pergunte: diga numa linha o que está ligado e que "configure o ELM" o muda.

## Pare se

- Nunca escreva em `.sabia/config/elm/`: é da `sa-elm.setup`.
