---
{"resumo": "Acha o item e o documento que guarda os comentários dele, confere que quem pede é da equipe e separa ler de comentar."}
---
## Entrada

Um id do Sabiá e, para comentar, o texto do comentário.

## Faça

1. Leia a linha do item no `backlog.md` da branch base (depois do `git fetch`).
2. **O documento do item**, pelo tipo:

   | Tipo | Documento |
   |---|---|
   | fatia · bug | a ficha, `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json` |
   | sustentação | o registro, `<planejamento>/sustentacao/<ID>-<slug>.json` |
   | épico | a ficha dele, `<planejamento>/epicos/ep-nn-<slug>/ep-nn-<slug>.json` |

   O comentário nunca vai para a pasta da spec, o `status.json`, o pitch, o PRD nem a linha da sprint.
3. **Só ler** ("quais os comentários da `<id>`?") → mostre os `comentarios` do documento, do mais novo para o
   mais antigo (`<data> <hora> · <nome> — <texto>`), ou "sem comentários", e pare.
4. **Quem pode comentar.** O usuário da sessão está no `equipe.json` (a regra do `sa-status.painel.identidade`).
   Qualquer status do item vale.

## Saída

O item, o documento e o texto conferidos → passo `escrever`.

## Pare se

- Id fora do `backlog.md` → diga que o item não está registrado e pare.
- Documento que não existe (o épico antigo, ainda sem ficha: ela nasce no `sa-refinar.moldar`, o item sem ficha ou sem registro) → diga qual
  documento falta e a skill que o cria, e pare. Não crie o documento para comentar.
- Usuário fora do `equipe.json` → "comentar é de quem está na equipe" e pare.
