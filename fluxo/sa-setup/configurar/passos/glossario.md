---
{"resumo": "Pergunta onde mora o glossário (GL do DOORS, .sabia/glossario.md ou nenhum) e diz que os ADRs em .sabia/adr/ são opcionais."}
---
## Entrada

O resultado do passo `elm`.

## Faça

1. **Glossário** (chave `glossario` do `agentes.json`), sempre perguntado, com a recomendação:
   - `"doors"` — o GL do DOORS é o oficial; termo novo ou alterado entra nos artefatos afetados (`GL-<id>`) e vai ao
     DOORS. Só com ELM; recomendado com ELM, quando a PA tem GL (o passo `elm` diz).
   - `".sabia/glossario.md"` — o arquivo é o oficial, um só do repositório, com as colunas Termo · Definição · Evitar
     · Fonte (o template `sa-entrevistar/glossario.md`); a entrevista grava nele, e nenhum artefato GL nasce em
     `elm/`. Com ou sem ELM; recomendado sem ELM. Criado quando a pessoa escolhe.
   - `null` — o projeto não usa glossário.
   Glossário que já existe no repositório → ofereça apontar a chave para ele.
2. ADRs em `.sabia/adr/` (chave `adr`, o padrão), `<sigla>-NNNN-<titulo>.md`, com a sigla da equipe que decidiu e NNNN = o maior da sigla + 1 (`pab-0007-banco-de-filas.md`), são opcionais e servem só para decisão que
   atravessa fatias. O projeto que já tem ADRs em outra pasta (ex.: `docs/adr/`) → a chave aponta para ela até a
   migração movê-los. Recusou → `adr: null`.

## Saída

→ passo `especificacao`.

## Pare se

- Sem ELM: nunca ofereça `"doors"`.
