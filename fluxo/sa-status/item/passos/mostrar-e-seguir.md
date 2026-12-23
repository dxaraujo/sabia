---
{"resumo": "Mostra o item e a skill.fluxo dona; quem tem a booleana segue na mesma sessão."}
---
## Entrada

O estado e a dona.

## Faça

Mostre `🔀 <id> — <título> · <tipo> · <status> · branch de <usuario> · MR <estado> · <Fase>` e
`Próximo: <skill.fluxo> (<quem pode>)`. Quem pode sai das booleanas (regras da skill). A pessoa sem a booleana → diga
quem tem (`equipe.json`) e pare. Com ela → "seguir agora?"; o pedido já era trabalhar no item → siga, sem perguntar.

Com os itens de trabalho no ELM, diga numa linha o que falta nele para o item, sem perguntar: sem IB; em andamento sem tarefa ("criar o item no
ELM" resolve); requisito sem aprovação ou publicação pendente → a linha do painel.

## Saída

Sim → a `skill.fluxo` dona, na mesma sessão. Sem o sim → o fluxo termina.

## Pare se

Sem a booleana → diga quem tem e pare.
