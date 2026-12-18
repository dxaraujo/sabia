---
{"resumo": "Branch certa, árvore limpa, pull --ff-only da própria branch e o baseline do último pipeline da branch base."}
---
## Entrada

A branch `<id>`, em cada repositório do item.

## Faça

1. Confira a branch `<id>`, a árvore limpa e, com a branch publicada, `git pull --ff-only origin <branch>`.
2. **Baseline**: com CI declarado no `.sabia/sabia.md` (linha CI dos Comandos), o último pipeline da branch base, lido
   pelo MCP do CI; sem CI, a suíte local rodada antes de mexer (Comandos do `.sabia/sabia.md`): antes, a linha
   Dependências de cada módulo que a tem (uma pasta nova, como uma worktree, não traz `node_modules`); depois, os Testes de todas as
   colunas. Dependência que não instala é ambiente, não teste vermelho: avise e pare.
   O baseline sem CI vai no Retomar do `status.md` (`baseline: <os vermelhos herdados | verde>`; no trivial, no
   commit `<FT> registrar progresso`). Na retomada, com a branch já com código e sem baseline anotado, meça-o em
   `origin/<branch_base>`, não na branch.
   Com mais de um repositório, o baseline é só dos que o item toca, cada um contra a branch base da equipe nele.
   Projeto do zero (o `## Projeto` com a Situação `do zero`, ainda sem código): o baseline é vazio, sem rodar, e a
   primeira tarefa do esqueleto faz os Comandos rodarem.
   Teste vermelho herdado entra no baseline e não bloqueia. A regra é que nenhum teste verde fique vermelho.

## Saída

Branch pronta e baseline anotado → passo `retrabalho`.

## Pare se

- Árvore suja ou `pull --ff-only` falhou → avise e pare (nunca `stash` nem `reset`).
- Dependência que não instala → é ambiente: avise e pare.
