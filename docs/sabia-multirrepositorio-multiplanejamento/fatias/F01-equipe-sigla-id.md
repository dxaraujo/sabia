# F01 — Equipe, sigla e id

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | em revisão |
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

- [x] Todos os CTs desta ficha como testes, com a marca `F01 CT-nn` (`cli/equipes.test.mjs`), verdes.
- [x] `node --test` em `cli/` verde: 211 testes (os 200 de antes e 11 novos). A fatia não tocou fluxo.
- [x] Ajuda do CLI (`sabia equipe -h`) e `skills/sa-setup/references/agentes.md` atualizadas (regra 6 do plano).
- [x] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f01-equipe-sigla-id` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Revistos um a um e aceitos em 2026-12-17 (D1 a D7, na ordem abaixo: teste primeiro fora da conta).

- **Teste primeiro (regra 3):** os CTs foram escritos logo depois do módulo, e não antes; nenhum entrou vermelho.
- **Mais regex do que os 5 da ficha:** além de `acoes.mjs`, `item.mjs` (2), `telas.mjs` e `documentos.mjs` (2),
  passaram à constante o id no nome da ficha (`status.mjs`, comentários), o id cadastrado no fim da ideia da review
  (`cerimonia.mjs`) e a `origem FT-…` do atendimento (`acoes.mjs`). O padrão `<sigla>-<id>` dos Artefatos afetados
  (`item.mjs`, `artefatosAfetados`) é de requisito, não de item, e fica.
- **O cliente do painel** (`telasCliente`, que roda no navegador) não importa módulo: a página define a constante
  global `ID_FONTE` antes do script, a partir do `equipes.mjs`.
- **A branch base lida no CLI** (`acoes`, `cerimonia`, `item`, `status`, `documentos`) passa por `branchBaseDe` /
  `baseDoCfg`: a da raiz (Sabiá 2) ou a da única equipe; com várias equipes, nula até a F07 ligar a equipe ativa.
- **O gerador** lê as bases e as pastas pelo `lerEquipes`: `{{BASE}}` e `{{PRODUTO}}` levam as de todas as equipes
  (com uma, igual a hoje).
- **A prova** ganhou a checagem da regra 2 (nenhum regex de id de item fora do `equipes.mjs`). A da regra 1
  (`".sabia/planejamento` literal) fica para a F07, que tira os literais.
- **`sabia equipe`** sai com código 2 quando não resolve (pergunte), para o agente distinguir de erro (código 1).
- **`equipes.mjs`** entrou em `files` do `cli/package.json`; sem isso, o pacote do npm ficaria sem o módulo.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 2026-12-17 | F01 | `cli/equipes.mjs` (esquema, `ID_ITEM`, `partesDoId`, `equipeAtiva`, `planejamentoDe`, formato antigo), validação no `agentes.mjs`, `sabia equipe`, regex de id unificados, referência da `sa-setup`; 211 testes verdes |
