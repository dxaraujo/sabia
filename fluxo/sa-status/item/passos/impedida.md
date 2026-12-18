---
{"resumo": "Item impedido: mostra o motivo, quem impede, desde quando e até quando; a liberação é da sa-status.situacao."}
---
## Entrada

O estado.

## Faça

`impedida` ou `impedido` → mostre a coluna `motivo` (o que impede, quem, desde quando, até quando e o status
anterior) e há quantos dias. Com id no `por`, mostre o status de cada item que impede e o aviso das regras comuns
(resolvido, parte, cancelado, não achado ou sem conferir). A dona é a `sa-status.situacao` (liberar), para quem tem `produto` ou é o responsável da
tarefa em curso.

Com várias equipes, em qualquer status não terminal: se o item está no `por` de um impedido de outra equipe, diga
"`<id>` foi citado como impedimento de `<id>` (<equipe>)".

## Saída

Impedido → passo `mostrar-e-seguir`. Senão → passo `triagem-e-refinamento`.

## Pare se

Sem condição própria.
