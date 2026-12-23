---
{"resumo": "Abre a linha (item · especificação) no sprint aberto, sem perguntar, e oferece a tarefa ESP no ELM; segue com qualquer resposta."}
---
## Entrada

A fatia ou o bug, o `sprint-<nn>.md` aberto (se houver) e a chave `elm` do `agentes.json`.

## Faça

A resposta do ELM já dada no bloco da especificação (`sa-refinar.detalhar.elm`) → execute, sem perguntar de novo.

1. **Sprint.** Abra a tarefa de especificação pela regra do template `sa-planejamento/sprint.md`: na linha
   `<id> · especificação` do `sprint-<nn>.md` aberto, `iniciada_em` = hoje, só se está vazia. A linha nasce se falta
   (Responsável = o `usuario` da pessoa, Tarefas vazio). Com algo a gravar, grave pelo commit direto na branch base
   (passo `gravar`, commit `backlog: especificação <id>`) e volte aqui. Sem sprint aberta: siga.
2. **ELM**, com os itens de trabalho nele. Pergunte "deseja incluir <id> no ELM na Sprint <nn>, com a tarefa <DEV|ESP|ATD> no seu nome?". Sim → `sa-elm.item` com a tarefa `ESP`. A resposta não muda o
   fluxo. O ELM fora do ar não dispensa a pergunta: com o sim, avise que ficou pendente e siga.

## Pare se

Nenhum caso próprio deste passo: a sprint e o ELM nunca param o fluxo.
