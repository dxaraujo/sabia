# F07 — CLI pela pasta da equipe

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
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

- **D1 — A equipe do CLI** sai do `equipeDoCli` (`equipes.mjs`): a pedida (`--equipe`), a única, a da sigla do id (a
  página do item), ou a ativa pela branch, pela base e pelo usuário; com várias equipes e sem como decidir, o comando
  para e pede o `--equipe`. Sem agentes.json (projeto ainda não configurado), a pasta padrão.
- **D2 — O painel ganhou `--equipe`** (o seletor na página é da F11): o quadro, as telas, as cerimônias e a gravação
  usam a mesma equipe.
- **D3 — `sabia status --todas`** devolve `{ equipes: [...] }`, um estado por equipe; `sabia metricas --todas`, uma
  entrada por equipe, sem somar a vazão. O `--md` não vale com `--todas`.
- **D4 — A resposta do `status`** ganhou `equipe` ({ sigla, nome, planejamento, branch_base }).

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 17/12 | (este MR) | `equipeDoCli`, `planDe` e `equipesDe` no `equipes.mjs`; `status`, `metricas`, `cerimonia`, `item`, `documentos`, `acoes` e `painel` pela pasta, pela base e pelo `equipe.json` da equipe; `--equipe` e `--todas` no CLI; a prova recusa `.sabia/planejamento` literal fora do `equipes.mjs`; teste com duas equipes. 222 testes passam. |
