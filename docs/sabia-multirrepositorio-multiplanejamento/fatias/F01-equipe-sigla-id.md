# F01 — Equipe, sigla e id

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f01-equipe-sigla-id` (a partir de `sabia3/integracao`) |
| **Depende de** | — |
| **Tamanho** | M |
| **Decisões da demanda** | Q1, Q11, Q14, Q16 |

**Na demanda (seção 10):** **Equipe, sigla e id:** chave `equipes` (uma equipe já), validação do `agentes.json`, regex único, `npx sabia equipe`, leitura do formato antigo

## Escopo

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
- Validação: sigla de 3 a 5 maiúsculas, única e fora das séries reservadas (`EP`, `FT`, `ATA`, `CT`, `ADR`…);
  `integracao` só com duas equipes ou mais; pastas de planejamento distintas e sem uma dentro da outra;
  `ids_com_sigla` obrigatório com `equipes`, e `false` só com uma equipe.
- Ordem de resolução da equipe: `--equipe` > id com sigla > branch de trabalho > branch base > usuário do git num
  `equipe.json` só > equipe única > pergunte (com as candidatas); o `--json` diz por onde resolveu.
- `skills/sa-setup/references/agentes.md`: o esquema novo.

**Testes.** `cli/equipes.test.mjs` (novo); casos novos em `agentes.test.mjs` (validação).
**Riscos.** A ordem de resolução surpreender alguém → o `--json` diz sempre por onde resolveu.

## Mudanças em relação ao plano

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
| 2026-12-17 | `11b6686` | Mesclada em `sabia3/integracao` (F01: equipe, sigla e id (#1)) |
