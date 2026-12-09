---
{"resumo": "Comenta no MR o 🔎 da revisão humana e abre as threads da decisão, com o sim; sem commit na branch; volta à branch anterior, oferece as horas com ELM e a próxima."}
---
## Entrada

As decisões (passo `decisao`) e os cadastros gravados, se houve.

## Faça

1. Comente no MR o bloco 🔎 da revisão humana (cenários, resultado e evidência sem dado real) e abra as threads da decisão, com
   o "sim". Sem o MCP `gitlabpr`, entregue o texto para a pessoa colar.
2. Não há commit na branch: o `CT.csv` volta a ser escrito quando a `sa-desenvolver.codificar` reverifica depois da
   correção.
3. Volte à branch anterior (a anotada no passo `branch`).
4. Com ELM configurado: a tarefa `DEV` é do autor e o ELM aceita um só dono lançando horas por tarefa. Sem `REV` sua na linha do item, ofereça
   "deseja criar a tarefa REV da <id> no seu nome, na Sprint <nn>, para lançar as horas da revisão humana?"
   (`sa-elm.item`, tarefa `REV`) e, com ela criada, "deseja lançar horas na REV <n> do <id>?" (`sa-elm.horas`).
5. Ofereça "seguir para a próxima?".

## Saída

A revisão humana no MR e a pessoa de volta à branch anterior. Aqui o fluxo termina.

## Pare se

—
