---
{"resumo": "Mostra o que está igual, o que falta subir, o que é mais novo lá e o que mudou nos dois lados."}
---
## Entrada

A cópia atualizada.

## Faça

1. `npx sabia requisitos situacao [<funcionalidade> | <requisito>]`. Mostre só o que não está igual, agrupado:

   | Situação | Proposta |
   |---|---|
   | falta subir · mais novo no projeto | subir |
   | mais novo no ELM | trazer |
   | mudou nos dois lados | ver os dois textos e escolher |
   | sem os dados no começo do arquivo | completar o arquivo antes (`sa-especificar.elm`) |

2. Para o mais novo no ELM e o que mudou nos dois lados, rode `npx sabia requisitos diferenca <requisito>` e mostre o que mudou em
   cada lado. Mudou só a forma (rótulo, espaço, link) → diga: não há o que decidir sobre a regra.

## Saída

Tudo igual → passo `devolver`. Senão → passo `decidir`.
