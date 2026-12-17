# Kiro — o que liberar para perguntar menos

Os agentes gerados (`.kiro/agents/sa-<nome>.json`) só listam capacidades em `tools`; o Kiro pede confirmação no
resto. Para perguntar menos, quem usa pode liberar na própria configuração (nunca no agente gerado):

- leitura de arquivos e busca (`read`) — já liberada;
- `shell` para git em leitura (`git status`, `git diff`, `git log`) e para os comandos de teste do projeto;
- as tools de leitura do MCP `gitlabpr` (`gitlab_listar_mrs`, `gitlab_obter_mr`, `gitlab_comentarios_mr`).

Não libere: push, merge, rebase, `curl`/`wget`, `gitlab_mesclar_mr` nem as tools de escrita do ELM. A proteção forte é
a da branch base no GitLab.
