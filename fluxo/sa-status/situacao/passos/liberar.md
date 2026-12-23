---
{"resumo": "O item impedido volta ao status anterior; o motivo sai da coluna e o período fica na obs."}
---
## Entrada

O item `impedida` ou `impedido` e a coluna `motivo`.

## Faça

1. Mostre o `motivo`, com a situação de cada item que impede (regras comuns), e pergunte "o que impedia foi resolvido?".
2. Prévia da linha do `backlog.md`:
   - status = o `de <status>` do `motivo` (sem o `de`, pergunte qual);
   - `motivo` vazia;
   - `obs` ganha `impedida <desde> a <hoje>: <motivo>`, separado por ` · ` do que já havia.
3. Peça o "sim". Depois de gravar, diga a `skill.fluxo` dona do status que voltou (`sa-status.item`).

Com os itens de trabalho no ELM e tarefa na linha da sprint: "<id> foi liberado. Deseja voltar a <DEV|ESP|ATD> <n> para em andamento?" (`sa-elm.item`,
transição). A resposta não muda a situação gravada.

## Saída

Com o "sim" → passo `gravar`, com a mensagem `<ID> liberar`.

## Pare se

Sem o "sim" → nada é gravado; o fluxo termina.
