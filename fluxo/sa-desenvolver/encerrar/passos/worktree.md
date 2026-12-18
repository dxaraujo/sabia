---
{"resumo": "Na raiz do projeto: remove a worktree da IA autopilot sem --force, se houver, e apaga o loop do item, em toda autonomia."}
---
## Entrada

`git worktree list` e o loop do item (`npx sabia loop mostrar <id>`).

## Faça

Na raiz do projeto, nunca de dentro da worktree.

1. Sem worktree `.sabia/local/wt/<id>` → siga ao item 3.
2. Com o "sim": `git worktree remove .sabia/local/wt/<id>` (sem `--force`). Com mais de um repositório, uma por vez
   (`git -C <pasta> worktree remove <raiz>/.sabia/local/wt/<id>/<repositório>`) e, no fim, a pasta vazia
   (`rmdir .sabia/local/wt/<id>`). A worktree tem arquivos alterados → mostre quais; a pessoa decide.
3. Em toda autonomia, feche este passo (`npx sabia loop fechar <id>`) e apague o loop: `npx sabia loop apagar <id>`.
   O resumo dele já está na linha Execução do `status.md` (passo `concluir`) ou na mensagem do squash (passo `merge`);
   na trivial com o merge feito por fora, guarde antes o `npx sabia loop resumo <id>` para o passo `seguir`.
   Daqui em diante, nada se registra no loop.

## Saída

Worktree removida (ou mantida pela pessoa) e loop apagado → passo `seguir`.

## Pare se

Nunca.
