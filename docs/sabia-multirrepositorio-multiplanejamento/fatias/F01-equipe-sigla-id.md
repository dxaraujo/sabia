# F01 — Equipe, sigla e id

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f01-equipe-sigla-id` (a partir de `sabia3/integracao`) |
| **Depende de** | — |
| **Tamanho** | M |
| **Decisões da demanda** | Q1, Q11, Q14, Q16 |

**Na demanda (seção 10):** **Equipe, sigla e id:** chave `equipes` (uma equipe já), validação do `agentes.json`, regex único, `npx sabia equipe`, leitura do formato antigo

## Escopo e critérios de aceite

**Objetivo.** O Sabiá conhece equipes e siglas e resolve a equipe ativa, sem mudar o comportamento de quem tem uma
equipe.

**Escopo.**
- `cli/equipes.mjs` (novo): leitura e validação da chave `equipes`; `ID_ITEM` e `partesDoId(id)` (sigla, série,
  número); `equipeAtiva({ raiz, exec, equipe, id })` pela ordem da demanda 4.4; `planejamentoDe(equipe)`; leitura do
  formato antigo (sem `equipes` → uma equipe implícita, sem sigla, `planejamento = produto`); a chave
  `ids_com_sigla` do projeto (demanda 4.2 e 4.5): `true` obrigatório em projeto novo; com `false`, o regex aceita
  também o id sem sigla, lido como da única equipe.
- `cli/agentes.mjs`: `CHAVES` e `validarCfg` aceitam `equipes`, `integracao` e `ids_com_sigla`; `produto` e `branch_base` na raiz só no
  formato antigo.
- `cli/sabia.mjs`: comando `sabia equipe [--equipe X] [--id X] [--json] [--projeto P]`.
- Os 5 regex de id (`cli/acoes.mjs:228`, `cli/item.mjs:16,27`, `cli/telas.mjs:207`, `cli/documentos.mjs:15`) passam
  a usar a constante.
- `skills/sa-setup/references/agentes.md`: o esquema novo.

**Critérios de aceite.**
- CT-01 Sigla com 2 ou 6 letras, minúscula, repetida ou igual a uma série reservada (`EP`, `FT`, `AT`, `IM`, `BD`,
  `IN`, `OP`, `EX`, `ATA`, `CT`, `ADR`, `GL`, `HF`, `UC`, `REG`, `MSG`, `EL`, `RF`, `RNF`, `ET`, `DEV`, `ESP`, `ATD`,
  `REV`) → erro de validação que cita a regra.
- CT-02 `integracao` com uma equipe só → erro; com duas → aceita.
- CT-03 Duas equipes com a mesma pasta de planejamento, ou uma dentro da outra → erro.
- CT-04 `ID_ITEM` aceita `COR-FT-031`, `CADAS-EP-04`, `FT-031`; recusa `CO-FT-031`, `COR-FT-`, `cor-ft-031` fora da
  leitura de pasta.
- CT-05 `sabia equipe` resolve: `--equipe` > id com sigla > branch de trabalho > branch base > usuário do git em um
  `equipe.json` só > equipe única > "pergunte" (com as candidatas); cada caso com o `por` no `--json`.
- CT-06 Projeto com `equipes` e sem `ids_com_sigla` → erro de validação. Com `false` (uma equipe): `FT-031` e
  `PAB-FT-031` resolvem para ela. Com `true`: `FT-031` é recusado e a mensagem cita a sigla esperada.
- CT-08 `ids_com_sigla: false` com duas equipes → erro de validação (não existe legado com várias equipes).
- CT-07 Projeto 2.4.2 sem a chave `equipes`: `sabia equipe` devolve a equipe implícita e todos os 200 testes de hoje
  continuam verdes.

**Testes.** `cli/equipes.test.mjs` (novo); casos novos em `agentes.test.mjs` (validação).
**Riscos.** A ordem de resolução surpreender alguém → o `--json` diz sempre por onde resolveu.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F01 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f01-equipe-sigla-id` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
