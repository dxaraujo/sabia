---
{"resumo": "Decisão que atravessa fatias vira ADR no próprio MR; o design.md fica as-built onde o projeto mantém ET."}
---
## Entrada

O `design.md` (Decisões técnicas) e o código da branch.

## Faça

1. Decisão que atravessa fatias (banco, framework, padrão de integração) → ADR na pasta da chave `adr` do
   `agentes.json` (padrão `.sabia/adr/`), `<sigla>-NNNN-<titulo>.md`, com a sigla da equipe que decidiu e NNNN = o maior da sigla + 1 (`pab-0007-banco-de-filas.md`), no formato Nygard: Status · Context · Decision ·
   Consequences · Origem `ft-nnn`. As outras decisões ficam no `design.md`.
2. Onde o projeto mantém ET (seção ELM do `sabia.md`: `ET as-built: sim`), ajuste no `design.md` as seções
   Components and Interfaces, Data Models e Decisões técnicas ao que foi feito, pelo template
   `requisitos/template-et.md` (OpenSpec: Decisions; na rápida, que não tem `design.md`, crie-o só com Decisions). Tipo `ET` com
   skill de toolkit no seu prompt (sem agente: a seção Tipos com skill de toolkit do `.sabia/sabia.md`) → a ET sai
   pela skill, com o fluxo e o template do tipo, nessas seções. A publicação é do archive, depois do merge.
3. Commit na branch.

## Saída

ADRs e as-built no MR → passo `mr`.

## Pare se

Nunca.
