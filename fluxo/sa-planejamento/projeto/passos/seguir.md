---
{"resumo": "Mostra onde ver o plano e oferece abrir a primeira sprint, que já vem com os itens previstos."}
---
## Entrada

O projeto gravado, ou o cronograma refeito.

## Faça

1. Diga onde ver: `npx sabia painel`, tela Roadmap (o burn-up, o que mudou no escopo e a precedência dos itens).
2. Pergunte "seguir para o planejamento da sprint?". No modo `kanban` não há sprint: diga que o próximo é detalhar o
   primeiro item previsto (`npx sabia cronograma --abrir`) pela `sa-refinar.detalhar`, e termine.

## Saída

Sim → `sa-planejamento.sprint`, na mesma sessão. Sem o sim → o fluxo termina.
