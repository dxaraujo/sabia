---
{"resumo": "Leitura de entrada e regras comuns aos fluxos da sa-desenvolver."}
---
# Regras comuns da `sa-desenvolver`

Valem em todos os fluxos da skill.

Leia antes: `.sabia/sabia.md` (Projeto, Especificação, Comandos, Verificação de aceite, ELM, Regras aprendidas do repositório), as da equipe (`<planejamento>/regras-aprendidas.md`) e o
`.sabia/config/agentes.json` (`equipes`, `prefixo_branch`, `formato_spec`, `elm`). Sem o `.sabia/sabia.md` →
ofereça a `sa-setup.configurar` e pare.

- **CI e validação verde.** A linha CI da seção Comandos do `.sabia/sabia.md` diz se o projeto tem CI e qual MCP lê o
  pipeline. Com CI: vale o pipeline do último commit da branch, lido por esse MCP, e o baseline é o último pipeline
  da branch base. Sem CI declarado, ou com o MCP fora do ar: vale a suíte completa rodada localmente pelos Comandos,
  com a saída na Evidência do MR, e o baseline é a suíte rodada antes de mexer. Nos dois casos o teste que já estava
  vermelho no baseline não conta; nenhum teste verde pode ficar vermelho. Onde um fluxo diz "CI verde", leia
  "validação verde" por esta regra. Nenhum fluxo presume um CI que o `sabia.md` não declara.
- **Autonomia da codificação** (linha Autonomia do `status.md`): IA supervisionada, IA autopilot ou manual, escolhido ao assumir
  e fixo até o fim da tarefa. No manual, só a geração do código-fonte é da pessoa; o resto do fluxo segue igual.
  Pedido de trocar no meio → diga isso e siga na autonomia atual.
- **Trilha**: trivial (sem arquivo de spec, tudo no MR), rápida ou completo. Com artefatos afetados, nunca trivial.
- **Onde se grava**: as linhas do `backlog.md` e do `sprint-<nn>.md` só por commit direto na branch base; código,
  delta, design, tasks, `research.md`, `status.md` e `CT.csv` só na branch `<id>`, com MR. MR só para código.
- **Branch**: atualiza por rebase na branch base (`git fetch` e `git rebase origin/<branch_base>`), publicada com
  `git push --force-with-lease origin <id>`, só a própria branch. Nunca merge da base na branch, rebase interativo nem
  `--force`. Se o que entrou na base desde a última reconciliação é só `<planejamento>/` (triagem, refinamento, cadastro, sprint), não reconcilie: esses arquivos não tocam o código da fatia.
- **Autopilot**: o `sa-desenvolvedor` como subagente na worktree `.sabia/local/wt/<id>`. Liberados: push da própria
  branch (com `--force-with-lease` depois do rebase), o rebase dela na branch base e abrir ou atualizar o MR dela. Bloqueados: merge do MR, ELM e rede. Ele não grava na branch base: o que gravaria vai ao Em aberto do `status.md` e volta à pessoa no resumo.
- **ELM**: só com a chave `elm` do `agentes.json`; a skill só oferece a `sa-elm`, e a resposta não muda o fluxo.
- Nunca invente dado de work item, regra ou valor.
- Fim de cada fluxo: ofereça seguir na mesma sessão quando é a mesma tarefa; pedido sobre outra tarefa → sugira uma
  sessão nova, sem impor.

## Item em mais de um repositório

Só vale com a seção Repositórios no `.sabia/sabia.md`. O `npx sabia equipe --id <id> --json` dá, de cada um, a pasta nesta máquina, o remoto
e a branch base da equipe.

- **Os repositórios do item** são os da tabela Repositórios do `status.md`. O principal está sempre nela: guarda a spec, o `status.md` e o
  `CT.csv`, e, sem código tocado nele, a branch dele leva só isso. A trilha trivial não tem `status.md`: ela serve para o item de um repositório
  só; se ele não é o principal, a branch do principal é publicada sem commit (é a atribuição) e não tem MR.
- **Em cada um:** onde um passo diz a branch, a árvore limpa, o `pull`, o rebase, o push, a validação ou o MR, faça em todos os do item, com
  `git -C <pasta>` e a branch base dele. A branch tem o mesmo nome em todos. Um "sim" pode valer para todos, se a pergunta os lista.
- **Commit:** o do código vai no repositório do arquivo; `tasks.md`, `status.md` e `CT.csv`, sempre no principal.
- **`gitlabpr`:** nos outros repositórios, passe `projeto` com o `remoto` dele (no `gitlab_criar_mr`, também a `origem`). O pipeline é o do projeto
  de cada um.
- **Autopilot:** uma worktree por repositório, `.sabia/local/wt/<id>/<repositório>`, inclusive a do principal, que é a pasta de trabalho. Nos Comandos,
  o caminho do repositório vira o da worktree dele (`repos/frontend` → `../frontend`).
- **Fim:** o item só fica `concluida`, e a spec só é arquivada, com todos os MRs mesclados.
