---
{"resumo": "Pergunta se o projeto usa glossário (.sabia/glossario.md) e diz que os ADRs em .sabia/adr/ são opcionais."}
---
## Entrada

A pasta do produto e, na atualização, as chaves `glossario` e `adr` gravadas.

## Faça

1. **Glossário** (chave `glossario` do `agentes.json`), sempre perguntado:
   - `".sabia/glossario.md"` ⭐ — o arquivo é o oficial, um só do repositório, com as colunas Termo · Definição · Evitar
     · Fonte (o template `sa-entrevistar/glossario.md`); a entrevista grava nele. Criado quando a pessoa escolhe.
   - `null` — o projeto não usa glossário.
   Glossário que já existe no repositório → ofereça apontar a chave para ele. O que está em `"doors"` fica: quem o muda é a
   `sa-elm.setup`.
2. ADRs em `.sabia/adr/` (chave `adr`, o padrão), `<sigla>-NNNN-<titulo>.md`, com a sigla da equipe que decidiu e NNNN = o maior da sigla + 1 (`pab-0007-banco-de-filas.md`), são opcionais e servem só para decisão que
   atravessa fatias. O projeto que já tem ADRs em outra pasta (ex.: `docs/adr/`) → a chave aponta para ela até a
   migração movê-los. Recusou → `adr: null`.
