---
{"resumo": "Títulos do IB e das tarefas DEV, ESP e ATD."}
---
## Entrada

Criação de IB ou de tarefa.

## Faça

- Tarefa: `[<DEV|ESP|ATD|REV>] <id> <título do backlog.md>`.
- IB: `[<id>] <título>`, sempre com os Pontos de História: sugeridos pelo tamanho do item e confirmados na prévia
  ([pontos.md](~/.sabia/framework/skills/sa-elm/references/pontos.md)).
- Cada trabalho tem a sua tarefa: desenvolvimento → `DEV`, especificação → `ESP`, atendimento → `ATD` (as seis
  categorias da Sustentação usam `ATD`).
- `REV` é a tarefa de quem revisa, uma por revisor e por item, para a revisão do MR e a revisão humana: o ELM aceita um
  só dono lançando horas por tarefa, e a `DEV` é do autor. Nasce a pedido ou pela oferta da `sa-revisar.mr` e da
  `sa-verificar.revisao-humana`, filha do mesmo IB, com os valores da `DEV` no pa e o
  título `[REV]`; na coluna Tarefas, `REV <n> (<usuario>)`.

## Saída

Segue para o passo `erros`.

## Pare se

- Nunca.
