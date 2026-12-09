---
{"resumo": "Tudo fica no MR; diz o próximo passo do autor (merge pela sa-desenvolver.encerrar ou retrabalho pela sa-desenvolver.codificar), oferece a tarefa REV e as horas com ELM e a próxima revisão."}
---
## Entrada

O MR aprovado ou com mudanças pedidas (passo `veredito`) e os cadastros gravados, se houve.

## Faça

1. Sem o MCP `gitlabpr`, entregue o texto das threads e da aprovação para a pessoa colar no MR.
2. Diga o próximo passo do autor: com aprovação e CI verde, o merge pela `sa-desenvolver.encerrar`; com mudanças
   pedidas, o retrabalho pela `sa-desenvolver.codificar`, no mesmo MR.
3. Com ELM configurado: a tarefa `DEV` é do autor e o ELM aceita um só dono lançando horas por tarefa. Sem `REV` sua
   na linha do item, ofereça "deseja criar a tarefa REV da <id> no seu nome, na Sprint <nn>, para lançar as horas da
   revisão do MR !<n>?" (`sa-elm.item`, tarefa `REV`); com ela, "deseja lançar horas na REV <n> do <id>?"
   (`sa-elm.horas`).
4. Ofereça "seguir para a próxima?": outro MR à espera de revisão, ou o próprio trabalho pela `sa-status.painel`.

## Saída

O revisor fora do MR, com o próximo passo do autor dito. Aqui o fluxo termina.

## Pare se

—
