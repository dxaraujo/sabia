# F12 — ELM por equipe

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f12-elm-por-equipe` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md) |
| **Tamanho** | M |
| **Decisões da demanda** | Q7 |

**Na demanda (seção 10):** **ELM por equipe:** time, categoria, linha do tempo, backlog, importar, conferir, horas

## Escopo e critérios de aceite

- `equipes[].elm` (time, categoria, linha do tempo, backlog) preenchido pela `sa-elm.setup` por equipe; `sa-elm.item`,
  `iteracao`, `importar-backlog`, `conferir`, `horas` usam os da equipe ativa; `skills/sa-elm/references/pa.md`.
- CT-01 Com a COR ativa, a chamada de criar IB leva o time, a categoria e a iteração de backlog da COR (MCP simulado).
- CT-02 `importar-backlog` filtra pelo backlog da equipe ativa.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F12 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f12-elm-por-equipe` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
