---
{"resumo": "Mostra o resumo do merge, pergunta 'Mergear?' e mergeia pelo gitlabpr sempre com squash (um commit por item), removendo a branch de origem; no projeto fast-forward ou semi-linear, a branch atrás da base volta ao rebase."}
---
## Entrada

O MR e os avisos do passo `aprovacao`.

## Faça

1. Mostre `🔀 Merge ft-nnn — <título> · MR !<iid> · <aprovado por <usuario> | sem outro revisor> · <CI verde | 🔴 CI: o que falhou>`, com os avisos do passo
   `aprovacao` (sem revisão de outro desenvolvedor, requisito sem aprovação), e pergunte uma vez "Mergear e concluir o item?": o "sim" cobre
   também a conclusão na branch base, o archive e a remoção da worktree limpa. No kanban, com lições da fatia, mostre-as antes numa tabela
   numerada, com a regra proposta, e na mesma pergunta: "quais viram regra? (os números | nenhuma)". Com auto-merge, se o time usa, pergunte uma vez se o deixa mergear.
2. Sim → `gitlab_mesclar_mr` com `remover_origem`, `squash: true` e `mensagem_squash` `<id>: <título> (!<iid>)` (o id
   do WI entra só se o `acordos.json` pedir). Na trivial, que não tem `status.json`, a mensagem leva no corpo a linha
   `Execução: …` de `npx sabia loop resumo <id>` (sem o loop nesta máquina, nenhuma). Os commits da fatia entram na base como um só. O resultado traz o
   `metodo_merge` do projeto:
   - `ff` (fast-forward) → 1 commit por item na base, sem commit de merge;
   - `merge` ou `rebase_merge` → o commit do squash mais o commit de merge. Diga uma vez, sem travar: "para entrar só
     um commit por item, quem administra o projeto liga o Fast-forward merge em Settings → Merge requests".
   Com 🔴 do passo `aprovacao`, mostre a lista antes, e a pergunta diz o que se aceita: "Aceito mergear com o CI vermelho e sem revisão?", com o
   motivo, que é opcional. Com o "sim", anote no MR a mesma lista, quem aceitou e o motivo. Sem CI verde, não ofereça o auto-merge.
3. Recusado porque o projeto do GitLab exige o pipeline verde ou a aprovação → a regra é do GitLab: mostre e não a contorne.
   Recusado porque a branch está atrás da base (projeto fast-forward ou semi-linear) → saída para o retrabalho, que a
   reconcilia por rebase; com o CI verde de novo, o encerrar volta. Recusado porque o projeto não permite squash →
   mostre e pergunte se mergeia sem squash.
4. Sem o MCP ou sem permissão, a pessoa faz o merge na UI, com a caixa **Squash commits** marcada (e o botão
   **Rebase** do GitLab, se o projeto pedir), e diz "mergeado".

5. **Com mais de um repositório:** mostre os MRs abertos e pergunte a ordem. Recomende o principal por último, porque a branch dele tem o
   `status.json` com a lista, ou a que o risco pede (a API antes da tela que a usa). Um "Mergear?" por MR, e a cada merge diga o que falta.
   Não faça commit na branch do principal entre um merge e outro: derrubaria a aprovação e o CI dele. "Para por aqui" → diga qual MR falta;
   o item segue `em-andamento`.

## Pare se

- Sem o "sim" ao merge.
