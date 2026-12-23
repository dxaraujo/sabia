---
{"resumo": "Propõe o próximo passo pelo que a situação mostrou, uma vez só."}
---
## Entrada

A tabela do passo `mostrar`.

## Faça

Ofereça só o que se aplica, numa lista curta, uma vez:

| O que apareceu | Ofereça |
|---|---|
| falta aprovar, com item | aprovar ou editar pela `sa-especificar.elm` |
| a fatia terminou e o requisito ficou na pasta dela | `npx sabia requisitos levar <item>`, com o motivo que ele disser, pelo commit direto na branch base da `sa-desenvolver.encerrar` |
| o código ligado não existe mais, ou falta ligar | achar o arquivo que cumpre o requisito e rodar `npx sabia requisitos ligar`, com o "sim" |
| fora do padrão, ou funcionalidade sem nenhum requisito | "documente a funcionalidade <nome>": a `sa-especificar.documentar` |
| falta subir, mais novo no ELM ou mudou nos dois lados | "deseja sincronizar com o ELM?": a `sa-elm.sincronizar` |

## Saída

O escolhido → a skill dona. Nada a fazer, ou sem o "sim" → o fluxo termina.
