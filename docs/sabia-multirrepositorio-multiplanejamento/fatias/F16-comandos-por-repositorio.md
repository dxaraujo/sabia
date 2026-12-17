# F16 — Comandos por repositório e base por repositório

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f16-comandos-por-repositorio` (a partir de `sabia3/integracao`) |
| **Depende de** | [F14](F14-repositorios.md) |
| **Tamanho** | M |
| **Decisões da demanda** | R6 |

**Na demanda (seção 10):** **Comandos e backpressure por repositório;** branch base da equipe por repositório (`branches_base`)

## Escopo e critérios de aceite

- `## Comandos` e `## Verificação de aceite` com uma coluna por repositório (ou módulo dele), com o caminho do
  repositório no comando; `branches_base` por repositório; `sa-setup` detecta stack e toolkit por repositório.
- CT-01 O validar de uma alteração em `repos/frontend` roda a coluna do frontend.
- CT-02 A base da COR no frontend é `dev-cor` quando `branches_base.frontend` diz isso.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F16 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f16-comandos-por-repositorio` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
