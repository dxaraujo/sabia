# opencode — o que liberar para perguntar menos

Os agentes gerados (`.opencode/agents/sa-<nome>.md`) só trazem `mode` e a `permission` mínima (`task`, `skill` e
`external_directory`). Shell e MCP ficam no padrão do opencode. Para perguntar menos, quem
usa pode liberar no próprio `opencode.json` (nunca no agente gerado):

- `bash` para git em leitura (`"git status*": "allow"`, `"git diff*": "allow"`, `"git log*": "allow"`) e para os
  comandos de teste do projeto;
- as tools de leitura do MCP `gitlabpr` (`gitlabpr_gitlab_listar_mrs`, `gitlabpr_gitlab_obter_mr`,
  `gitlabpr_gitlab_comentarios_mr`).

Não libere: `git push*`, `git merge*`, `git rebase*`, `curl*`, `wget*`, `gitlabpr_gitlab_mesclar_mr` nem as tools de
escrita do ELM. A proteção forte é a da branch base no GitLab.

## Autopilot e subagentes

Basta um nível de subagente. Os dois agentes saem com `mode: all` (sessão e subagente) e o `task` liberado só para
eles mesmos: a sessão principal lança uma cópia de si mesma para a pesquisa, a revisão, a verificação e a tarefa de
código, e a cópia não lança outra (trava `um-nivel-de-subagente`). Nas versões atuais do opencode, o padrão do
`experimental.subagent_depth` é 2 e deixaria a cópia lançar outra: para a ferramenta também impedir, ponha `"experimental":
{"subagent_depth": 1}` no `opencode.json`. A IA autopilot é a mesma sessão, numa worktree `.sabia/local/wt/<id>`, e
não um coordenador: abra uma sessão por item.
