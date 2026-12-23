---
{"resumo": "Remove a worktree da IA autopilot, com o sim, apaga o loop do item, mostra o resultado e oferece a próxima."}
---
## Entrada

`git worktree list`, o loop do item e o resultado do merge, da conclusão, do archive e da publicação.

## Faça

Na raiz do projeto, nunca de dentro da worktree.

1. Com worktree `.sabia/local/wt/<id>` e o "sim": `git worktree remove .sabia/local/wt/<id>` (sem `--force`). Com mais de
   um repositório, uma por vez (`git -C <pasta> worktree remove <raiz>/.sabia/local/wt/<id>/<repositório>`) e, no fim, a
   pasta vazia (`rmdir`). Tem arquivos alterados → mostre quais; a pessoa decide.
2. Em toda autonomia, feche este passo (`npx sabia loop fechar <id>`) e apague o loop: `npx sabia loop apagar <id>`. Na
   trivial com o merge feito por fora, guarde antes o `npx sabia loop resumo <id>` para o item 3. Daqui em diante, nada se
   registra no loop.
3. Mostre: merge · `concluida` · épico `concluido` (se for o caso) · publicação (`publicada <data>`, `pendente` ou sem
   ELM) · a linha Execução. No `scrum`, lembre que as lições vão à retrospectiva (`sa-planejamento.retrospectiva`).
4. Ofereça "seguir para a próxima?": o topo da sprint (no modo kanban, do backlog), pela `sa-desenvolver.iniciar`.
