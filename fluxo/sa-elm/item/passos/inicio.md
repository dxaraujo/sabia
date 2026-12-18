---
{"resumo": "Entrada: o sim de quem assume o trabalho, ou pedido direto; inclui as regras."}
---
## Entrada

O "sim" a "deseja incluir <id> no ELM na Sprint <nn>, com a tarefa <DEV|ESP|ATD> no seu nome?" na skill que assume o trabalho: `sa-desenvolver.iniciar` (`DEV`),
`sa-atender.atender` (`ATD`), `sa-refinar.detalhar` ou `sa-prd.prd` ao começar a especificação (`ESP`). O "sim" a criar só o IB (`sa-triar.triar`, `sa-triar.cadastrar`, `sa-refinar.moldar`, `sa-refinar.ajustar`), sem
linha na sprint nem tarefa. Ou um pedido direto. Recebe o id do Sabiá e o trabalho (desenvolvimento · especificação · atendimento).

## Faça

Inclua as regras (`sa-elm.regras`). Sem o trabalho no pedido direto, pergunte qual é; no modo só o IB, não há
trabalho a perguntar.

## Saída

Configurado → passo `ib` (ou o modo pedido). ELM não configurado → fim, e quem ofereceu segue.

## Pare se

- Nunca: o ELM não configurado devolve a quem chamou, que segue.
