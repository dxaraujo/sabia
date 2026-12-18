---
{"resumo": "Disjuntor: terminou segue para a próxima etapa ou item; parou relança abaixo do teto; precisa da pessoa ou teto devolve."}
---
## Entrada

A situação de cada item, o `.sabia/local/loop-<id>.md` e a chave `disjuntor` do `acordos.json`.

## Faça

1. `terminou` no plano → a codificação do mesmo item (passo `lancar`). `terminou` na codificação → o item está com o
   MR aberto: pronto para a devolução.
2. `parou` → conte as tentativas (as linhas `parou` do arquivo) e o tempo (da primeira linha até agora). Abaixo do
   teto de `tentativas` e de `horas` (e de `creditos`, quando a ferramenta mostra o custo) → relance a mesma etapa:
   o subagente novo começa com contexto limpo e segue do Retomar.
3. `precisa da pessoa`, ou o teto atingido → grave a linha `Devolvido: <motivo> · AAAA-MM-DD HH:MM` e o item vai à
   devolução.
4. Ainda há item na fila esperando vaga → o próximo (passo `worktree`).

## Saída

A saída da definição do fluxo pela situação: relançar, próximo item ou devolver.

## Pare se

- Nunca relance um item com a linha `Devolvido:` sem o pedido da pessoa.
