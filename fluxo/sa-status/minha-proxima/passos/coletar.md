---
{"resumo": "Junta o trabalho aberto da pessoa: atribuição, revisões, sprint, Sustentação e aprovações pelas booleanas."}
---
## Entrada

A coleta e a pessoa.

## Faça

- Itens com branch `<id>` da pessoa e trabalho aberto (em andamento, retrabalho, `parado em <fluxo>.<passo>` na IA
  autopilot, MR aprovado para mergear), com o loop lido como no `sa-status.painel.execucao`.
- Com `desenvolvedor`: os MRs de outros esperando revisão (primeiro aqueles em que ela é `@dono` no CODEOWNERS).
- Linhas da sprint aberta com Responsável igual à pessoa e item não terminal (especificação, prototipação,
  desenvolvimento, atendimento).
- Itens sustentação com ela como responsável.
- Com `produto`: épicos esperando a decisão de investimento ou a aprovação do PRD.
- Com `especificador`: requisito sem aprovação e `publicacao: pendente`.
