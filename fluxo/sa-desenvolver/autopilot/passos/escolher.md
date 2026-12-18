---
{"resumo": "Monta a fila do autopilot: os itens pedidos, ou os do usuário com IA autopilot, e o que corre em sequência ou em paralelo."}
---
## Entrada

Os ids pedidos, cada um já pela entrada, ou nenhum. A chave `disjuntor` do `acordos.json`.

## Faça

1. Sem id: os itens `em-andamento` do usuário com Autonomia `IA autopilot` no `status.md`, branch `<id>` publicada,
   sem MR aberto e sem a linha `Devolvido:` no `.sabia/local/loop-<id>.md`.
2. Item com a linha `Devolvido:` só entra se a pessoa pediu o relançamento dele: troque `Devolvido:` por
   `Resolvido:` na mesma linha (a única mudança no arquivo que não é acréscimo). As reprovações seguidas recomeçam do
   zero; as tentativas continuam contando.
3. A ordem: a do `sprint-<nn>.md`. Dois itens que dependem um do outro, ou que tocam os mesmos arquivos (os do
   `design.md` ou do `tasks.md` de cada um), correm em sequência. O resto corre em paralelo, até o `paralelo` do
   `disjuntor` (ausente = 1).
4. Mostre a fila `🤖 Autopilot — <id> (<etapa>) · … · em paralelo: <n>` e siga sem perguntar.

## Saída

Fila montada → passo `worktree`, item a item.

## Pare se

- Nenhum item para o autopilot → diga por quê (sem branch publicada, outra autonomia, MR aberto, devolvido sem o
  pedido de relançar) e pare.
