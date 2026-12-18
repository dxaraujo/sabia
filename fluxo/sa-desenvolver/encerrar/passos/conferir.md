---
{"resumo": "Confere o estado merged no GitLab (sem o MCP: git fetch e diff vazio com a branch base)."}
---
## Entrada

O MR depois do merge (deste fluxo ou feito por fora).

## Faça

1. Estado `merged` pelo `gitlab_obter_mr`. Sem o MCP: `git fetch` e diff vazio entre `origin/<branch_base>` e a branch nos
   arquivos da fatia.
   Com mais de um repositório, o de cada um. A data do item é a do último merge. Trivial fora do principal → com o "sim", apague a branch de
   atribuição no principal.
2. Guarde a data do merge (vira o `concluida_em` do item e da tarefa de desenvolvimento).

## Saída

Mergeado → passo `concluir`.

## Pare se

- Falta o MR de outro repositório (algum ainda aberto) → `falta o MR do <repositório>: !<iid> (<estado>)` e pare: nem `concluida` nem archive.
- Não mergeado → mostre o estado e pare.
