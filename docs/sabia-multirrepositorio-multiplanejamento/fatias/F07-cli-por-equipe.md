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

## Escopo

**7a — Leitura (M).** `cli/status.mjs`, `metricas.mjs`, `cerimonia.mjs`, `item.mjs`, `documentos.mjs` leem
`planejamentoDe(equipeAtiva)`; `sabia status` e `sabia metricas` com `--equipe` e `--todas` (separadas por equipe; a vazão não é somada). A prova
passa a recusar `".sabia/planejamento` literal fora de `equipes.mjs`.

**7b — Escrita (M).** `cli/acoes.mjs`: `podeGravar` compara com a base da equipe ativa; identidade pelo `equipe.json`
da equipe; todas as ações gravam na pasta dela. Gravar item da COR na `develop-pag` é recusado e diz a base certa; o papel que
vale é o do `equipe.json` da equipe ativa.

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
