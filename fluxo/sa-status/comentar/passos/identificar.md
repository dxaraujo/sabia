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
   | fatia · bug | a ficha, `.sabia/planejamento/fatias/FT-nnn-<slug>.md` |
   | sustentação | o registro, `.sabia/planejamento/sustentacao/<ID>-<slug>.md` |
   | épico | o pitch, `.sabia/planejamento/epicos/EP-nn-<slug>/pitch.md` |

   O comentário nunca vai para a pasta da spec, o `status.md`, o PRD nem a linha da sprint.
3. **Só ler** ("quais os comentários da `<id>`?") → mostre a seção `## Comentários` do documento, do mais novo para o
   mais antigo (`<data> <hora> · <nome> — <texto>`), ou "sem comentários", e pare.
4. **Quem pode comentar.** O usuário da sessão está no `equipe.json` (a regra do `sa-status.painel.identidade`).
   Qualquer status do item vale.

## Saída

O item, o documento e o texto conferidos → passo `escrever`.

## Pare se

- Id fora do `backlog.md` → diga que o item não está registrado e pare.
- Documento que não existe (o épico antes do `sa-refinar.moldar`, o item sem ficha ou sem registro) → diga qual
  documento falta e a skill que o cria, e pare. Não crie o documento para comentar.
- Usuário fora do `equipe.json` → "comentar é de quem está na equipe" e pare.
