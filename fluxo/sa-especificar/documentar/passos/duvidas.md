---
{"resumo": "Leva à pessoa, de uma vez, só o que não deu para confirmar, com o que o código faz hoje e a recomendação."}
---
## Entrada

As dúvidas dos passos `levantar` e `escrever`.

## Faça

1. Sem dúvida → siga, sem perguntar.
2. Mostre todas numa lista numerada: o que o código faz hoje (`arquivo:linha`), por que há dúvida e a sua recomendação. A pessoa responde o
   que souber.
3. Respondida → escreva a condição, com a origem "confirmado por <usuário> em <data>". Era erro do sistema → ofereça a `sa-triar.cadastrar`; o
   requisito fica com o comportamento que a pessoa confirmar como certo, e a condição só entra quando o código a cumprir.
4. Sem resposta → a condição fica fora do texto, e a pergunta vai a uma seção `## Dúvidas` no fim do corpo. Requisito com
   Dúvidas não vai à aprovação.
