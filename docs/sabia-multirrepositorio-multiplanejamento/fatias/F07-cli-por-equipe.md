# F07 — CLI pela pasta da equipe

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f07-cli-por-equipe` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md) |
| **Tamanho** | G → 7a, 7b |
| **Decisões da demanda** | 6.6 |

**Na demanda (seção 10):** **CLI pela pasta da equipe:** `status`, `metricas`, `cerimonia`, `item`, `documentos`, `acoes`; `--equipe` e `--todas`

## Escopo e critérios de aceite

**7a — Leitura (M).** `cli/status.mjs`, `metricas.mjs`, `cerimonia.mjs`, `item.mjs`, `documentos.mjs` leem
`planejamentoDe(equipeAtiva)`; `sabia status` e `sabia metricas` com `--equipe` e `--todas`.
- CT-01 Fixture com COR e PAG: `sabia status --equipe PAG` só traz itens `PAG-*`; `--todas` traz as duas, separadas.
- CT-02 `sabia metricas --todas` não soma a vazão das duas equipes num número só.
- CT-03 A prova não acha `".sabia/planejamento` literal fora de `equipes.mjs`.

**7b — Escrita (M).** `cli/acoes.mjs`: `podeGravar` compara com a base da equipe ativa; identidade pelo `equipe.json`
da equipe; todas as ações gravam na pasta dela.
- CT-04 Na `develop-pag`, gravar um item da COR → recusa com "o quadro da COR grava na develop-cor".
- CT-05 Pessoa em duas equipes com papéis diferentes: o papel que vale é o do `equipe.json` da equipe ativa.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F07 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f07-cli-por-equipe` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
