# F15 — MCP `gitlabpr`

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f15-mcp-gitlabpr` (a partir de `sabia3/integracao` e no repositório do `mcp-gitlabpr`) |
| **Depende de** | — |
| **Tamanho** | M (fora deste repositório) |
| **Decisões da demanda** | Q19, R5 |

**Na demanda (seção 10):** **MCP `gitlabpr`** com o projeto em cada chamada

## Escopo

- No repositório do `mcp-gitlabpr`: parâmetro de projeto em todas as tools (padrão: o `origin`, para não quebrar);
  versão nova; o `mcp.json` do Sabiá aponta para ela.
- A máquina da implementação terá acesso ao repositório do `mcp-gitlabpr` (E3); a branch da fatia existe nos dois
  repositórios com o mesmo nome.

## Mudanças em relação ao plano

- **D1 — O parâmetro é `projeto`, e recebe o `remoto` do repositório** como está no `agentes.json` (`git@…`, `ssh://…`, `https://…`)
  ou `grupo/projeto`. Sem ele, vale o projeto do workspace, como antes: a versão é a 2.3.0, sem quebra.
- **D2 — O host precisa ser o do GitLab configurado** (R5): a url de outro servidor é recusada antes de qualquer chamada.
- **D3 — Ao criar o MR com `projeto`, `origem` é obrigatória:** a branch atual da `pasta` é de outro repositório.
- **D4 — Quem passa o `projeto` são os fluxos da F17.** Aqui muda só a versão no `mcp.json`.
- **Falta publicar** o `mcp-gitlabpr` 2.3.0 no PyPI antes da 3.0.0, como o `mcp-elm` 4.2.0. Os testes usam um GitLab simulado.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | `projeto` nas cinco tools do `mcp-gitlabpr` (2.3.0, branch `sabia3/f15-mcp-gitlabpr`, só local), com 47 testes passando; o `mcp.json` aponta para ela. |
