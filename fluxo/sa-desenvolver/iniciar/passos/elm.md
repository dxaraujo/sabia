---
{"resumo": "Só com ELM: depois da branch criada, pergunta na sessão da pessoa se inclui o item no ELM na sprint (IB e tarefa DEV); a resposta não muda o fluxo."}
---
## Entrada

A chave `elm` do `agentes.json`, o item com a branch já criada e a sprint aberta (no modo kanban, a linha do `kanban.md`).

## Faça

A pergunta é feita à pessoa, também na IA autopilot: o iniciar é com ela, e depois dele a IA autopilot não usa o ELM.

1. Sem ELM (`elm` = `false`) → não pergunte; siga.
2. Com ELM, depois da branch criada: "deseja incluir <id> no ELM na Sprint <nn>, com a tarefa DEV no seu nome e em
   andamento?" (cria o IB se falta, a tarefa `DEV` na iteração da sprint, atribui e assume). Com `id_no_commit` =
   `true` no `acordos.json`, lembre o acordo na mesma linha, sem insistir.
   No modo kanban, a pergunta não cita a sprint: a tarefa vai para a iteração de acompanhamento da equipe.
3. Sim → chame a `sa-elm.item` (tarefa `DEV`), que volta para cá. Não → siga.
   O tamanho foi corrigido no passo `assumir` e o item já tem IB → ofereça também "deseja atualizar os Pontos de
   História do IB <n> de <x> para <y>?", pela tabela do [pontos.md](~/.sabia/framework/skills/sa-elm/references/pontos.md).
4. O ELM fora do ar não dispensa a pergunta: com o sim e sem resposta do ELM, avise que ficou a fazer e siga.

## Saída

Com ou sem o item no ELM → passo `seguir`.

O ELM não trava o fluxo.
