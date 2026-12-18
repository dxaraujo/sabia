# Kiro — o que liberar para perguntar menos

Os agentes gerados (`.kiro/agents/sa-<nome>.json`) só listam capacidades em `tools`; o Kiro pede confirmação no
resto. Para perguntar menos, quem usa pode liberar na própria configuração (nunca no agente gerado):

- leitura de arquivos e busca (`read`) — já liberada;
- `shell` para git em leitura (`git status`, `git diff`, `git log`) e para os comandos de teste do projeto;
- as tools de leitura do MCP `gitlabpr` (`gitlab_listar_mrs`, `gitlab_obter_mr`, `gitlab_comentarios_mr`).

Não libere: push, merge, rebase, `curl`/`wget`, `gitlab_mesclar_mr` nem as tools de escrita do ELM. A proteção forte é
a da branch base no GitLab.

## Autopilot e subagentes

Basta um nível de subagente. A sessão principal (`sa-desenvolvedor` ou `sa-especificador`) lança uma cópia de si mesma
para a pesquisa, a revisão, a verificação e a tarefa de código (a ferramenta `subagent`, que os dois têm), e a cópia
não lança outra (trava `um-nivel-de-subagente`, em texto: o Kiro não limita a profundidade). A IA autopilot é a mesma
sessão, numa worktree `.sabia/local/wt/<id>`, e não um coordenador: abra uma sessão por item e siga trabalhando em
outra. As tools que o subagente chama passam pela política da sessão que o lançou: sem regra para elas, o Kiro
pergunta na sessão principal.
