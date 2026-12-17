# F15 — MCP `gitlabpr`

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f15-mcp-gitlabpr` (a partir de `sabia3/integracao` e no repositório do `mcp-gitlabpr`) |
| **Depende de** | — |
| **Tamanho** | M (fora deste repositório) |
| **Decisões da demanda** | Q19, R5 |

**Na demanda (seção 10):** **MCP `gitlabpr`** com o projeto em cada chamada

## Escopo e critérios de aceite

- No repositório do `mcp-gitlabpr`: parâmetro de projeto em todas as tools (padrão: o `origin`, para não quebrar);
  versão nova; o `mcp.json` do Sabiá aponta para ela.
- A máquina da implementação terá acesso ao repositório do `mcp-gitlabpr` (E3); a branch da fatia existe nos dois
  repositórios com o mesmo nome.
- CT-01 Criar, ler e mesclar MR num projeto que não é o `origin`.
- CT-02 Sem o parâmetro, o comportamento é o de hoje.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F15 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f15-mcp-gitlabpr` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
