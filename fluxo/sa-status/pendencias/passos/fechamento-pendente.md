---
{"resumo": "Fatia ou bug concluida ou cancelada com o fechamento pela metade: spec do OpenSpec por arquivar, worktree ou loop sobrando."}
---
## Entrada

O `backlog.md`, as pastas de spec da branch base, as worktrees e os `.sabia/local/loop-<id>.json`.

## Faça

- Fatia ou bug `concluida` com a pasta `openspec/changes/<id>-<slug>/` ainda fora de `archive/`, ou com a worktree
  `.sabia/local/wt/<id>` ou o `.sabia/local/loop-<id>.json` no lugar → o autor termina pela
  `sa-desenvolver.encerrar`, que retoma do archive. O `sabia status` e o Quadro Kanban mostram os da spec e
  os da worktree em "Aguardando encerramento", com o que falta em cada card; o loop que sobrou só aparece aqui.
- Fatia ou bug `cancelada` com a worktree `.sabia/local/wt/<id>` ou o `.sabia/local/loop-<id>.json` no lugar → a pessoa
  remove a worktree (`git worktree remove`, sem `--force`) e apaga o loop (`npx sabia loop apagar <id>`).

A publicação pendente no ELM é do passo `publicacao-pendente`.

## Saída

→ o próximo passo da lista.

## Pare se

Sem condição própria: nenhuma pendência trava.
