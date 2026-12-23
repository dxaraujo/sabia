---
{"resumo": "Entrega o texto do 🔎 da revisão humana e das threads da decisão para colar no MR; sem commit na branch; volta à branch anterior, oferece as horas no ELM e a próxima."}
---
## Entrada

As decisões (passo `decisao`) e os cadastros gravados, se houve.

## Faça

1. Entregue o bloco 🔎 da revisão humana (cenários, resultado e evidência sem dado real) e o texto das threads da
   decisão para a pessoa colar no MR: o MCP `gitlabpr` não comenta nem aprova.
2. Não há commit na branch: o `CT.csv` volta a ser escrito quando a `sa-desenvolver.codificar` reverifica depois da
   correção.
3. Volte à branch anterior (a anotada no passo `branch`).
4. Com os itens de trabalho no ELM: a tarefa `DEV` é do autor e o ELM aceita um só dono lançando horas por tarefa. Sem `REV` sua na linha do item, pergunte
   uma vez "deseja lançar as horas da revisão humana no ELM, numa tarefa REV da <id> no seu nome?": sim → a
   `sa-elm.item` (tarefa `REV`) e a `sa-elm.horas`. Já tem a `REV` → só a pergunta das horas.
5. Ofereça "seguir para a próxima?".

## Saída

A revisão humana no MR e a pessoa de volta à branch anterior. Aqui o fluxo termina.
