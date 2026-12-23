---
{"resumo": "Diz qual fatia espera outra, porque as duas mudam o mesmo requisito."}
---
## Entrada

Os artefatos afetados das fichas, na branch base.

## Faça

Um requisito fica com uma fatia por vez. Uma está em andamento com ele → a outra espera o MR dela. Nenhuma começou → a primeira que
começar fica com ele. O `npx sabia status` já traz o aviso (`mesmo-requisito`) em cada item.
