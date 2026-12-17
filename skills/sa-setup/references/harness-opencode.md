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
