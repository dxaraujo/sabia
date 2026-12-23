---
{"resumo": "Mostra a linha gravada e o próximo passo do item, só como sugestão de sessão nova, e pergunta se há mais item para triar."}
---
## Entrada

A linha gravada no passo `commit-na-branch-base`, ou o id existente do passo `duplicado`.

## Faça

Mostre a linha (`<id> · <título> · <tipo> · <status>`) e o próximo passo, como sugestão de sessão nova (é outra
tarefa):

| Item | Próximo |
|---|---|
| fatia ou bug `aceita` | `sa-refinar.detalhar` |
| épico `a-moldar` | `sa-refinar.moldar` |
| sustentação `nova` | `sa-atender.atender` |
| prioridade `crítica` | avise que é urgente e diga quem puxa pela política do `acordos.json` |
| falta, impedida ou cancelada | nada a seguir |

Pergunte "mais algum item para triar?".

Com os itens de trabalho no ELM, depois de gravado: item aceito sem `ib` → "<id> foi aceito. Deseja criar o item de backlog dele no ELM?"
(`sa-elm.item`, só o IB); item cancelado ou duplicado que veio de um WI → "a demanda do WI <n> foi cancelada (<motivo>).
Deseja comentar isso no WI <n>?" (`sa-elm.item`, comentar). A resposta não muda o encaminhamento.

## Saída

"sim" → passo `ler`, na mesma sessão (na fila, o próximo da ordem). "não" → fim (a gravação já voltou à branch
anterior).

## Pare se

Não invoque a skill sugerida: é sugestão de sessão nova.
