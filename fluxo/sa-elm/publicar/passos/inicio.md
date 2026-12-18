---
{"resumo": "Entrada: depois do merge, do archive ou de pedido direto; publica quem tem desenvolvedor, especificador ou produto: o texto já foi aprovado."}
---
## Entrada

O "sim" a "publicar no DOORS?" na `sa-especificar.archive`, sempre depois do merge, ou um pedido direto. No
pedido direto, liste as fatias com `Publicação: pendente` no `status.md` (o arquivado, no OpenSpec; o de
`.kiro/specs/`, no Kiro) e pergunte qual.

## Faça

1. Inclua as regras (`sa-elm.regras`). Sem ELM, não há o que publicar: devolva.
2. Publica quem tem `desenvolvedor`, `especificador` ou `produto` no `equipe.json`: a aprovação do texto é do especificador e já
   está no `verified` de cada arquivo, e o MR foi aprovado por outra pessoa; publicar é só levar ao DOORS o que foi
   aprovado. Quem publica não muda o texto: artefato que mudou no DOORS desde a referência é pulado e volta ao
   especificador. Sem nenhuma delas → diga quem tem e devolva (o archive grava `pendente` na volta).

## Saída

Desenvolvedor, especificador ou produto, com ELM → passo `fonte`. Sem ELM ou sem a booleana → fim.

## Pare se

- Nunca: o ELM não configurado devolve a quem chamou, que segue.
