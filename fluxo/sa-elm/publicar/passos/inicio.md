---
{"resumo": "Entrada: depois do merge, do archive ou de pedido direto; publica quem tem desenvolvedor, especificador ou produto: o texto já foi aprovado."}
---
## Entrada

A chamada da `sa-especificar.archive`, sempre depois do merge, ou um pedido direto. A pergunta é uma só, a da prévia (passo `publicar`). No
pedido direto, liste as fatias com `publicacao: pendente` no `status.json` (o arquivado, no OpenSpec; o de
`.kiro/specs/`, no Kiro) e pergunte qual.

## Faça

1. Inclua as regras (`sa-elm.regras`). Sem ELM, não há o que publicar: devolva.
2. Publica quem tem `desenvolvedor`, `especificador` ou `produto` no `equipe.json`: a aprovação do texto é do especificador e já
   está no `verified` de cada arquivo, e o MR foi aprovado por outra pessoa; publicar é só levar ao DOORS o que foi
   aprovado. Quem publica não muda o texto: artefato que mudou no DOORS desde a referência é pulado e volta ao
   especificador. Sem nenhuma delas → diga quem tem e devolva (o archive grava `pendente` na volta).

## Saída

Desenvolvedor, especificador ou produto, com ELM → passo `fonte`. Sem ELM ou sem a booleana → fim.
