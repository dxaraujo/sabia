---
{"resumo": "Só com os itens de trabalho no ELM: depois da branch criada, inclui o item no ELM (IB e tarefa DEV), com a resposta dada ao assumir; ela não muda o fluxo."}
---
## Entrada

A chave `elm` do `agentes.json`, o item com a branch já criada e a sprint aberta (no modo kanban, a linha do `kanban.md`).

## Faça

1. Sem os itens de trabalho no ELM (`elm` ou `elm.itens` = `false`) → não pergunte; siga.
2. Com eles lá, vale a resposta do passo `assumir`; sem ela, pergunte: "deseja incluir <id> no ELM na Sprint <nn>, com a tarefa DEV no seu nome e em
   andamento?" (cria o IB se falta, a tarefa `DEV` na iteração da sprint, atribui e assume). Com `id_no_commit` =
   `true` no `acordos.json`, lembre o acordo na mesma linha, sem insistir.
   No modo kanban, a pergunta não cita a sprint: a tarefa vai para a iteração de acompanhamento da equipe.
3. Sim → chame a `sa-elm.item` (tarefa `DEV`), que volta para cá. Não → siga.
   O tamanho foi corrigido no passo `assumir` e o item já tem IB → ofereça também "deseja atualizar os Pontos de
   História do IB <n> de <x> para <y>?", pela tabela do [pontos.md](~/.sabia/framework/skills/sa-elm/references/pontos.md).
4. ELM fora do ar não dispensa a pergunta: com o sim, avise que ficou a fazer e siga.

## Saída

Com ou sem o item no ELM → passo `seguir`.
