---
{"resumo": "Na migração do Sabiá 2, lê do EWM os títulos pedidos pelo sabia migracao verificar, grava em .sabia/local/migracao-ewm.json e roda o comando de novo."}
---
## Entrada

A migração do Sabiá 2 em curso (`ids_com_sigla: false`), com os títulos do EWM já trocados.

## Faça

1. `npx sabia migracao verificar --json`: o `ewm.conferir` lista os work items por ler (`numero`, `tipo`, `id`). Vazio → nada a ler; vá ao item 4.
   `ewm` nulo: com `ids_com_sigla: true`, a migração já terminou; senão, o projeto não tem ELM.
2. Leia o título de cada um (`elm_ler_wi`, ou `elm_listar_wi` em lote). Copie o título como está: quem confere é o comando.
3. Grave `.sabia/local/migracao-ewm.json` com `{"titulos": {"<numero>": "<título>"}}`, somando ao que já há nele. Id que o EWM não tem
   (`nao_encontrado`) → mostre; a linha do `backlog.md` ou do sprint é que se corrige.
4. Rode `npx sabia migracao verificar` e mostre o resultado. Título ainda com o id antigo → a troca é pela `sa-elm.item`, com a prévia e o
   "sim"; depois, leia de novo só os trocados e atualize o arquivo.
5. Tudo certo → ofereça `npx sabia migracao verificar --gravar`, que vira a chave.

## Saída

Títulos conferidos → passo `devolver`.

## Pare se

- Nunca escreva no arquivo um título que você não leu do EWM.
