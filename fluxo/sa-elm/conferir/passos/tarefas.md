---
{"resumo": "Lista as divergências entre a coluna Tarefas do sprint e o EWM."}
---
## Entrada

O `sprint-<nn>.md` aberto (no modo kanban, as linhas do `kanban.md` sem `concluida_em`) e o `backlog.md` da equipe ativa, na branch base dela.

## Faça

Leia as tarefas da coluna Tarefas (`elm_ler_wi`, ou `elm_listar_wi` com a iteração da
sprint e a `equipe`) e liste as divergências: tarefa concluída no
EWM com o item aberto aqui; tarefa aberta no EWM com o item concluído ou cancelado aqui; id que não existe no
EWM (`nao_encontrado`).

## Saída

A lista → passo `corrigir`.

## Pare se

- Nada diverge → diga e vá ao passo `devolver`.
