---
{"resumo": "Mostra o item e a skill.fluxo dona; quem tem a booleana segue na mesma sessão."}
---
## Entrada

O estado e a dona.

## Faça

Mostre `🔀 <id> — <título> · <tipo> · <status> · branch de <usuario> · MR <estado> · <Fase>` e
`Próximo: <skill.fluxo> (<quem pode>)`. Quem pode sai das booleanas (regras da skill). A pessoa sem a booleana → diga
quem tem (`equipe.json`) e pare. Com ela → "seguir agora?".

Com os itens de trabalho no ELM, diga o que falta no ELM para o item, com a oferta: sem `ib` → "deseja criar o IB do <id> no ELM?"; em andamento
sem tarefa → "<id> está em andamento e não tem tarefa no ELM. Deseja incluí-lo no ELM na Sprint <nn>?"; requisito sem
aprovação ou publicação pendente → a linha do painel.

## Saída

Sim → a `skill.fluxo` dona, na mesma sessão. Sem o sim → o fluxo termina.

## Pare se

Sem a booleana → diga quem tem e pare.
