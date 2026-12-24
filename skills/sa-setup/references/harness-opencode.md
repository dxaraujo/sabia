# opencode — o que liberar para perguntar menos

Os agentes gerados (`.opencode/agents/sa-<nome>.md`) só trazem `mode` e as `permissions` mínimas (`subagent`,
`skill` e `external_directory`), no formato da V2. Shell e MCP ficam no padrão do opencode. Para perguntar menos, quem
usa pode liberar no próprio `opencode.json` (nunca no agente gerado), em `permissions`, uma regra por item. A última
que casa vence: a geral vem antes da exceção.

```json
"permissions": [
  { "action": "shell", "resource": "git status *", "effect": "allow" },
  { "action": "shell", "resource": "git diff *", "effect": "allow" },
  { "action": "shell", "resource": "git log *", "effect": "allow" }
]
```

- `shell` para git em leitura, como acima, e para os comandos de teste do projeto;
- as tools de leitura do MCP `gitlabpr` (`gitlabpr_gitlab_listar_mrs`, `gitlabpr_gitlab_obter_mr`,
  `gitlabpr_gitlab_comentarios_mr`), cada uma como `action`, com `"resource": "*"`.

Não libere: `git push*`, `git merge*`, `git rebase*`, `curl*`, `wget*`, `gitlabpr_gitlab_mesclar_mr` nem as tools de
escrita do ELM. A proteção forte é a da branch base no GitLab.

## Autopilot e subagentes

Basta um nível de subagente. Os dois agentes saem com `mode: all` (sessão e subagente) e o `subagent` liberado só para
eles mesmos: a sessão principal lança uma cópia de si mesma para a pesquisa, a revisão, a verificação e a tarefa de
código, e a cópia não lança outra (trava `um-nivel-de-subagente`). Nas versões atuais do opencode, o padrão do
`experimental.subagent_depth` é 2 e deixaria a cópia lançar outra: para a ferramenta também impedir, ponha `"experimental":
{"subagent_depth": 1}` no `opencode.json`. A IA autopilot é a mesma sessão, numa worktree `.sabia/local/wt/<id>`, e
não um coordenador: abra uma sessão por item.
