---
{"resumo": "Mostra o resumo do merge, pergunta 'Mergear?' e mergeia pelo gitlabpr sempre com squash (um commit por item), removendo a branch de origem; no projeto fast-forward ou semi-linear, a branch atrás da base volta ao rebase."}
---
## Entrada

O MR aprovado com CI verde.

## Faça

1. Mostre `🔀 Merge FT-nnn — <título> · MR !<iid> · aprovado por <usuario> · CI verde` e pergunte "Mergear?" (o
   merge está em ask). Com auto-merge, se o time usa, não pergunte.
2. Sim → `gitlab_mesclar_mr` com `remover_origem`, `squash: true` e `mensagem_squash` `<id>: <título> (!<iid>)` (o id
   do WI entra só se o `acordos.json` pedir). Os commits da fatia entram na base como um só. O resultado traz o
   `metodo_merge` do projeto:
   - `ff` (fast-forward) → 1 commit por item na base, sem commit de merge;
   - `merge` ou `rebase_merge` → o commit do squash mais o commit de merge. Diga uma vez, sem travar: "para entrar só
     um commit por item, quem administra o projeto liga o Fast-forward merge em Settings → Merge requests".
3. Recusado porque a branch está atrás da base (projeto fast-forward ou semi-linear) → saída para o retrabalho, que a
   reconcilia por rebase; com o CI verde de novo, o encerrar volta. Recusado porque o projeto não permite squash →
   mostre e pergunte se mergeia sem squash.
4. Sem o MCP ou sem permissão, a pessoa faz o merge na UI, com a caixa **Squash commits** marcada (e o botão
   **Rebase** do GitLab, se o projeto pedir), e diz "mergeado".

## Saída

Merge pedido → passo `conferir`.

## Pare se

- Sem o "sim" ao merge.
