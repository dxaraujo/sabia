---
{"resumo": "Confere a equipe, o escopo fechado, a meta, o prazo e a vazão inicial; com o cronograma já gravado, o pedido é refazer."}
---
## Entrada

Pedido direto ("planejar o projeto inteiro", "transforma esse documento em projeto") ou o seguir da
`sa-planejamento.inicial` no escopo `fechado`.

## Faça

1. Leia `<planejamento>/acordos.json` da branch base e confirme com a pessoa a `meta` e o `prazo` (se houver).
2. Pergunte quando o trabalho começa (a data da primeira sprint ou semana).
3. Sem 3 sprints ou 4 semanas fechadas, pergunte a `vazao_inicial`: quantos itens a equipe acha que entrega por sprint
   (`scrum`) ou por semana (`kanban`). Recomende 1 por desenvolvedor ativo por semana e diga que é estimativa: o
   medido a substitui. Os `dias_por_tamanho` ficam no padrão (P 1 · M 2 · G 3 dias úteis) se a equipe não disser outros.
   Os dois vão ao `acordos.json`, no mesmo commit do projeto.

## Saída

Tudo confirmado → passo `origem`. O `cronograma.md` já existe → passo `refazer`.

## Pare se

- Quem está na sessão não tem `produto`: o fluxo monta e mostra o plano, mas quem grava é quem tem. Diga os nomes.
