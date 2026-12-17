---
{"resumo": "Oferece o glossario.md (só sem GL do DOORS) e diz que os ADRs em .sabia/adr/ são opcionais."}
---
## Entrada

O resultado do passo `elm`.

## Faça

1. Sem GL do DOORS (sem ELM, ou a `sa-elm.setup` avisou que não usa GL) → ofereça o `.sabia/glossario.md` (chave
   `glossario` do `agentes.json`), criado só se a pessoa pedir, com as colunas Termo · Definição · Evitar (o template
   `sa-entrevistar/glossario.md`). Recusou → `glossario: null`.
2. ADRs em `.sabia/adr/` (chave `adr`, o padrão), `<sigla>-NNNN-<titulo>.md`, com a sigla da equipe que decidiu e NNNN = o maior da sigla + 1 (`pab-0007-banco-de-filas.md`), são opcionais e servem só para decisão que
   atravessa fatias. O projeto que já tem ADRs em outra pasta (ex.: `docs/adr/`) → a chave aponta para ela até a
   migração movê-los. Recusou → `adr: null`.

## Saída

→ passo `especificacao`.

## Pare se

- Com GL no DOORS: não ofereça o `glossario.md`.
