---
{"resumo": "Pela chave glossario: doors cita o GL e leva a mudança aos artefatos afetados; o arquivo grava o termo nele; null não registra termo."}
---
## Entrada

Os termos de negócio que apareceram na entrevista e a chave `glossario` do `agentes.json`.

## Faça

- **`glossario: "doors"`** → cite o GL do DOORS. Mudar ou criar um GL entra nos artefatos afetados da ficha
  (`GL-<id> · altera` ou `inclui`) e vai ao texto oficial pela `sa-especificar.elm`.
- **`glossario` = o arquivo** (ex.: `.sabia/glossario.md`), com ou sem ELM → grave o termo nele, pelo template
  `sa-entrevistar/glossario.md`: `Termo | Definição | Evitar | Fonte`. Um termo por conceito; sinônimos vão a Evitar.
  Nunca crie GL em `elm/` nem nos artefatos afetados.
- **`glossario: null`** → o projeto não usa glossário: não registre termo.
- Termo novo não é exigido.

## Saída

Chamada por outra skill → passo `devolver`. Chamada direta → passo `gravar`, com o documento e o glossário.

## Pare se

Nenhum caso próprio deste passo.
