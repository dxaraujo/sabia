# Item em mais de um repositório

_Vale quando a lista `repositorios` do `status.json` lista mais de um repositório (ou o item toca outro além do principal)._

Só vale com a seção Repositórios no `.sabia/sabia.md`. O `npx sabia equipe --id <id> --json` dá, de cada um, a pasta nesta máquina, o remoto
e a branch base da equipe.

- **Os repositórios do item** são os da lista `repositorios` do `status.json`. O principal está sempre nela: guarda a spec, o `status.json` e o
  `CT.csv`, e, sem código tocado nele, a branch dele leva só isso. A trilha trivial não tem `status.json`: ela serve para o item de um repositório
  só; se ele não é o principal, a branch do principal é publicada sem commit (é a atribuição) e não tem MR.
- **Em cada um:** onde um passo diz a branch, a árvore limpa, o `pull`, o rebase, o push, a validação ou o MR, faça em todos os do item, com
  `git -C <pasta>` e a branch base dele. A branch tem o mesmo nome em todos. Um "sim" pode valer para todos, se a pergunta os lista.
- **Commit:** o do código vai no repositório do arquivo; `tasks.md`, `status.json` e `CT.csv`, sempre no principal.
- **`gitlabpr`:** nos outros repositórios, passe `projeto` com o `remoto` dele (no `gitlab_criar_mr`, também a `origem`). O pipeline é o do projeto
  de cada um.
- **Loop:** um só por item, com a pasta e a branch do principal; um registro por passo do fluxo, não um por repositório.
- **Fim:** o item só fica `concluida`, e a spec só é arquivada, com todos os MRs mesclados.
