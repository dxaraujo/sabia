---
{"resumo": "Traz a branch do MR com git fetch e git checkout -B (a branch pode ter sido rebaseada); árvore suja avisa e para; a revisão humana não faz commit nela."}
---
## Entrada

O item com o MR aberto da branch `<id>` (passo `entrada`).

## Faça

1. Anote a branch atual, para voltar no fim.
2. `git status --porcelain` com alteração → avise e pare. Nunca `reset`, `stash` nem `rebase`.
3. `git fetch origin <id>` e `git checkout -B <id> origin/<id>`: a branch pode ter sido rebaseada e publicada com
   `--force-with-lease`, e a cópia local, sem commit da revisão, é só trocada pela do remoto.
   Com mais de um repositório, os itens 1 a 3 em cada um do item (`git -C <pasta> …`): a tela e a API precisam estar na mesma branch.
4. A revisão humana não faz commit nessa branch.

## Saída

A branch `<id>` atualizada → passo `cenarios`.

## Pare se

- Árvore suja → avise e pare.
