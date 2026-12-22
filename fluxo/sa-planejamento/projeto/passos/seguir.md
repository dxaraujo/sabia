---
{"resumo": "Mostra onde ver o plano e oferece abrir a primeira sprint, que já vem com os itens previstos."}
---
## Entrada

O projeto gravado, ou o cronograma refeito.

## Faça

1. Diga onde ver: `npx sabia painel`, telas Entregas (o burn-up e a precedência dos itens) e Roadmap.
2. Pergunte "seguir para o planejamento da sprint?". No modo `kanban` não há sprint: diga que o próximo é detalhar o
   primeiro item previsto (`npx sabia cronograma --abrir`) pela `sa-refinar.detalhar`, e termine.

## Saída

Sim → `sa-planejamento.sprint`, na mesma sessão. Sem o sim → o fluxo termina.
