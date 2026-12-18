---
{"resumo": "Traz a branch do MR com git fetch e git checkout -B, na worktree dela quando existe (a branch pode ter sido rebaseada); árvore suja ou commit local à frente do remoto avisa e para; a revisão humana não faz commit nela."}
---
## Entrada

O item com o MR aberto da branch `<branch>` (passo `entrada`).

## Faça

1. Anote a branch atual, para voltar no fim.
2. `git worktree list` com a `<branch>` numa worktree (como `.sabia/local/wt/<id>`) → a revisão roda nela, como pasta
   de trabalho: o git não deixa trocar para a branch na raiz.
3. `git status --porcelain` com alteração (na raiz ou na worktree) → avise e pare. Nunca `reset`, `stash` nem `rebase`.
4. `git fetch origin <branch>`. A `<branch>` local com commit à frente do remoto (`git rev-list origin/<branch>..<branch>`
   não vazio) → avise e pare: é commit do autor ainda não publicado.
5. `git checkout -B <branch> origin/<branch>` (na worktree, `git -C <worktree> checkout -B …`): a branch pode ter sido
   rebaseada e publicada com `--force-with-lease`, e a cópia local, sem commit à frente, é só trocada pela do remoto.
   Com mais de um repositório, os itens 1 a 5 em cada um do item (`git -C <pasta> …`): a tela e a API precisam estar na mesma branch.
6. A revisão humana não faz commit nessa branch.

## Saída

A branch `<branch>` atualizada, na raiz ou na worktree → passo `cenarios`, com a pasta de trabalho.

## Pare se

- Árvore suja → avise e pare.
- Commit local à frente do remoto → avise e pare: quem publica é o autor.
