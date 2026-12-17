# Kiro — o que liberar para perguntar menos

Os agentes gerados (`.kiro/agents/sa-<nome>.json`) só listam capacidades em `tools`; o Kiro pede confirmação no
resto. Para perguntar menos, quem usa pode liberar na própria configuração (nunca no agente gerado):

- leitura de arquivos e busca (`read`) — já liberada;
- `shell` para git em leitura (`git status`, `git diff`, `git log`) e para os comandos de teste do projeto;
- as tools de leitura do MCP `gitlabpr` (`gitlab_listar_mrs`, `gitlab_obter_mr`, `gitlab_comentarios_mr`).

Não libere: push, merge, rebase, `curl`/`wget`, `gitlab_mesclar_mr` nem as tools de escrita do ELM. A proteção forte é
a da branch base no GitLab.

## Autopilot

O `sa-autopilot` precisa de três coisas da ferramenta: lançar outro agente com um pedido em texto, o agente lançado
chamar o revisor e o verificador, e o `sa-desenvolvedor` rodar na sessão e lançado por outro. No Kiro, qualquer agente
pode ser subagente (a ferramenta `subagent` no `sa-autopilot`). Na CLI, a sessão do `sa-autopilot` espera os
subagentes terminarem: abra o `sa-autopilot` numa sessão própria e siga trabalhando em outra. As tools que o
subagente chama passam pela política da sessão que o lançou: sem regra para elas, o Kiro pergunta na sessão do
`sa-autopilot`.
