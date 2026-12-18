---
{"resumo": "Confere a worktree .sabia/local/wt/<id> do item, limpa e na branch dele; sem ela, cria a partir da branch publicada."}
---
## Entrada

O item da fila e a branch `<id>` publicada.

## Faça

1. `git worktree list`. Com `.sabia/local/wt/<id>` na branch `<id>` e a árvore limpa (`cd .sabia/local/wt/<id> &&
   git status --porcelain` vazio) → siga.
2. Sem a worktree (volta da virada, ou removida) → `git fetch` e `git worktree add .sabia/local/wt/<id> <branch>`.
   Com mais de um repositório, confira ou crie uma por repositório da tabela do `status.md`, em `.sabia/local/wt/<id>/<repositório>`
   (`git -C <pasta> worktree add <raiz>/.sabia/local/wt/<id>/<repositório> <branch>`).
3. A pessoa continua na branch base: nunca troque a branch da pasta do projeto.

## Saída

Worktree pronta → passo `lancar`.

## Pare se

- A worktree está suja ou em outra branch → mostre o `git status` dela e devolva o item: quem resolve é a pessoa.
