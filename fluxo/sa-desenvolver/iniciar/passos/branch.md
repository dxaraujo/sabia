---
{"resumo": "Cria a branch <id> a partir da branch base: na sessão (IA supervisionada e manual) ou numa worktree (autopilot)."}
---
## Entrada

A autonomia escolhida, o nome de branch confirmado no passo `assumir` e a `branch_base` da equipe (`npx sabia equipe --id <id>`).

## Faça

Volta da virada (branch `<id>` publicada, do mesmo responsável) → `git fetch` e `git switch <branch>` (IA autopilot:
`git worktree add .sabia/local/wt/<id> <branch>`), sem criar outra; siga.

1. Use o nome confirmado no passo `assumir`.
2. IA supervisionada e manual: `git fetch` e `git switch -c <branch> origin/<branch_base>`.
3. IA autopilot: `git worktree add -b <branch> .sabia/local/wt/<id> origin/<branch_base>`; a pessoa continua na branch base.
4. Sem remoto, a branch sai da branch base local.
5. **Com mais de um repositório**, crie a mesma branch em cada um dos confirmados no passo `assumir`, e sempre no principal:
   - supervisionada e manual: `git -C <pasta> fetch` e `git -C <pasta> switch -c <branch> origin/<base da equipe nele>`, com a árvore limpa;
   - autopilot: `git -C <pasta> worktree add -b <branch> <raiz>/.sabia/local/wt/<id>/<repositório> origin/<base da equipe nele>`, com `<raiz>` absoluta.
   Repositório que não está na máquina → `npx sabia repos clonar <nome>` (com o "sim"). Na volta da virada, a branch publicada de cada um.

## Saída

Branch criada (ou a worktree) → passo `pasta`.

## Pare se

- Com mais de um repositório, um deles com a árvore suja → mostre qual, sem criar a branch nos outros.
- A branch já existe no remoto com outro dono → mostre de quem é e pare.
