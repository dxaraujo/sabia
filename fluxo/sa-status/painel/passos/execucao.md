---
{"resumo": "Onde cada item está no loop (fluxo, passo, tentativa) e os itens da IA autopilot parados."}
---
## Entrada

Os `.sabia/local/loop-<id>.json` da raiz do projeto, lidos por `npx sabia loop mostrar <id> --json` (nunca direto do
arquivo), e as worktrees `.sabia/local/wt/<id>`.

## Faça

Para cada loop, em toda autonomia:
- passo aberto → o item está em `<fluxo>.<passo>` (com a tarefa, se há), na autonomia do loop; o `loop mostrar`
  aponta o passo interrompido quando a sessão caiu;
- na IA autopilot, a última tentativa fechou com `teto` ou numa saída de destino `fim` antes do MR aberto → marque
  `parado em <fluxo>.<passo>: <saída ou teto>` → o responsável resolve na worktree e manda "autopilot `<id>`" (agente
  `sa-desenvolvedor`).

As worktrees sem loop aparecem em andamento, pela branch.

## Saída

A posição de cada item e os parados → passo `publicacao-pendente`.

## Pare se

Sem condição própria.
