# opencode — o que liberar para perguntar menos

Os agentes gerados (`.opencode/agents/sa-<nome>.md`) só trazem `mode` e a `permission` mínima (`edit: deny` na
leitura, `task`, `skill` e `external_directory`). Shell e MCP ficam no padrão do opencode. Para perguntar menos, quem
usa pode liberar no próprio `opencode.json` (nunca no agente gerado):

- `bash` para git em leitura (`"git status*": "allow"`, `"git diff*": "allow"`, `"git log*": "allow"`) e para os
  comandos de teste do projeto;
- as tools de leitura do MCP `gitlabpr` (`gitlabpr_gitlab_listar_mrs`, `gitlabpr_gitlab_obter_mr`,
  `gitlabpr_gitlab_comentarios_mr`).

Não libere: `git push*`, `git merge*`, `git rebase*`, `curl*`, `wget*`, `gitlabpr_gitlab_mesclar_mr` nem as tools de
escrita do ELM. A proteção forte é a da branch base no GitLab.

## Autopilot

O `sa-autopilot` precisa de três coisas da ferramenta: lançar outro agente com um pedido em texto, o agente lançado
chamar o revisor e o verificador, e o `sa-desenvolvedor` rodar na sessão e lançado por outro. No opencode, o
`sa-desenvolvedor` sai com `mode: all` (sessão e subagente) e o `sa-autopilot` com o `task` liberado só para ele. O
subagente roda em segundo plano, e o padrão de profundidade (2) deixa o `sa-desenvolvedor` lançado chamar o
`sa-revisor` e o `sa-verificador`; um projeto com `subagent_depth` abaixo de 2 não roda o autopilot.
