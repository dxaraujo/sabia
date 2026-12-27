---
{"resumo": "Como na aprovação do PRD: só quem tem produto; o sim devolve a aprovação à ficha do épico, com o commit da versão."}
---
## Entrada

O `prd.md` mudado, a ficha do épico e o `equipe.json`. Na retomada (o P.O. não estava na sessão), este passo é a entrada: pergunte se a
edição terminou; não → passo `editar`.

## Faça

Igual ao `sa-prd.prd.aprovar`: só quem tem `produto` aprova. Sim → `prd` na ficha do épico, com `aprovado_por` e `aprovado_em`, e os
requisitos da pasta do épico vão ao oficial com os mesmos comandos; o commit é o do passo `gravar` (`ep-nn aprovar PRD v<N>`). Ajuste → passo `editar`.

**Tarefa de especificação.** No mesmo commit, abra a tarefa pela regra do template `sa-planejamento/sprint.md`: na linha
`ep-nn · especificação` da sprint aberta, `iniciada_em` = hoje, só se está vazia. A linha nasce se falta; sem sprint
aberta, siga.

## Saída

Aprovado → passo `gravar`. Ajuste, ou a edição da retomada ainda por terminar → passo `editar`.

## Pare se

- Sem a booleana `produto` → mostre quem tem `produto` no `equipe.json` e pare; o PRD fica sem aprovação, e a
  `sa-refinar.fatiar` não grava fatias novas até ela.
