---
{"resumo": "Títulos do IB e das tarefas DEV, ESP e ATD."}
---
## Entrada

Criação de IB ou de tarefa.

## Faça

- Tarefa: `[<DEV|ESP|ATD|REV>] <id> <título do backlog.md>`.
- IB: `[<id>] <título>`.
- Cada trabalho tem a sua tarefa: desenvolvimento → `DEV`, especificação → `ESP`, atendimento → `ATD` (as seis
  categorias da Sustentação usam `ATD`).
- `REV` é a tarefa da revisão humana, de quem revisa: o ELM aceita um só dono lançando horas por tarefa, e a `DEV` é do
  autor. Nasce só a pedido da `sa-verificar.revisao-humana`, filha do mesmo IB, com os valores da `DEV` no pa e o
  título `[REV]`; na coluna Tarefas, `REV <n> (<usuario>)`.

## Saída

Segue para o passo `erros`.

## Pare se

- Nunca.
