# F18 — Painel com N MRs

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f18-painel-n-mrs` (a partir de `sabia3/integracao`) |
| **Depende de** | [F11](F11-painel-equipes.md), [F17](F17-item-em-n-repositorios.md) |
| **Tamanho** | M |
| **Decisões da demanda** | R4 |

**Na demanda (seção 10):** **Painel com N MRs** por item

## Escopo e critérios de aceite

- O card e a página do item mostram um MR por repositório, com o estado de cada um; "mesclado" só com todos.
- CT-01 Card de item com dois MRs, um mesclado → o card mostra 1/2.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F18 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f18-painel-n-mrs` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
