---
{"resumo": "Atribuição pelas branches <id> e worktrees; estado pelo status.md da pasta da spec."}
---
## Entrada

O backlog e a sprint.

## Faça

1. Uma branch `<id>` publicada (`refs/remotes/origin/<id>`) marca a atribuição. O dono é o `responsável` da linha
   do item no `backlog.md`, gravado na atribuição. Entram também as worktrees `.sabia/local/wt/<id>` (`git worktree list`).
2. Na pasta da spec do item, na branch dele, leia o `status.md`: Trilha · Autonomia · Fase (`implementando` ·
   `revisando` · `verificando` · `pr-aberto` · `retrabalho`) · MR · Desvios · Em aberto · Lições aprendidas · Retomar.
3. A trilha trivial não tem `status.md`: a autonomia e a Fase saem do loop (passo `execucao`) e, sem loop, a fase sai
   do MR. Item `concluida` ou `cancelada` no `backlog.md` → o `status.md` da branch não vale.

## Saída

Atribuição e estado por item → passo `mr`.

## Pare se

Sem condição própria.
