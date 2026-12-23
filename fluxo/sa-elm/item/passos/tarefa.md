---
{"resumo": "Cria a tarefa filha do IB com o título padrão, a pessoa como dona, e assume."}
---
## Entrada

O IB e a linha do sprint.

## Faça

A coluna Tarefas já tem o prefixo do trabalho → use essa tarefa (idempotência). Na prototipação, serve também a `ESP` da linha de
especificação, se é da mesma pessoa: anote-a nas duas linhas. Senão, crie a tarefa filha do
IB, na iteração da sprint, com o título `[<DEV|ESP|ATD|REV>] <id> <título>` e a pessoa como dona (`elm_criar_wi`, `equipe` = a
sigla do item).
No modo kanban, a iteração é a de acompanhamento da equipe (`iteracao` = `acompanhamento`, gravada no `pa` pela
`sa-elm.setup`). Falta no `pa` → pergunte qual iteração usar nesta tarefa, e lembre que a `sa-elm.setup` a deixa gravada.
Campo que a PA exige (ex.: estimativa) → pergunte; nunca chute. Depois, `elm_transicao` assumir.

## Pare se

- Recusa `precondicao` → mostre o campo, pergunte o valor e tente uma vez; de novo → mostre os ids criados e
  devolva.
