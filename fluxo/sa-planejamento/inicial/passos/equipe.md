---
{"resumo": "Propõe o equipe.json: membros com usuario do GitLab, booleanas, horas, ausências e ativo; valida contra o schema."}
---
## Entrada

O `equipe.json` atual, se existe, e o que a pessoa disse que mudou.

## Faça

Proponha `<planejamento>/equipe.json` (exemplo no template `sa-planejamento/equipe.md`) com
`membros[]` = `{nome, usuario, elm_login, desenvolvedor, especificador, produto, horas_semana, ausencias, ativo}`:

- `usuario` = o usuário do GitLab: o autor do MR e o `@dono` no CODEOWNERS.
- `elm_login` só se o `.sabia/sabia.md` tem a seção ELM (opcional; só a `sa-elm` lê).
- `desenvolvedor`: puxa item para desenvolvimento e revisa MR (de preferência de outro autor). `especificador`: aprova os
  requisitos; publicar no ELM o aprovado cabe a ele ou ao desenvolvedor que encerra. `produto`: decisão de investimento, ordena o backlog e aprova pitch e PRD. A ficha, qualquer pessoa da equipe aprova.
- `horas_semana` no time; `ausencias` = `[{"inicio": "AAAA-MM-DD", "fim": "AAAA-MM-DD"}]` (vazio: `[]`).
- `revisoes_semana` (opcional, só de quem revisa): quantas fatias por semana revisa; só gera aviso, não muda o cronograma.
- Quem sai do time fica `ativo: false` e nunca é apagado.

Valide contra o [equipe.schema.json](~/.sabia/framework/schemas/equipe.schema.json). Avise se
nenhum membro ativo tem `produto` (ninguém aprovaria a decisão de investimento e o PRD) ou se só um tem `desenvolvedor` (a revisão do MR
por outro desenvolvedor, a recomendada, não terá quem faça). O aviso não trava.

Com os itens de trabalho no ELM e membro novo ou `elm_login` alterado: mostre o `elm_login` de <nomes> e peça que a pessoa confira que é o
usuário do ELM, para a atribuição das tarefas não falhar depois. A resposta não muda o fluxo.

## Saída

A equipe proposta → passo `acordos`. A gravação vem junto com os acordos.

Nada é gravado aqui.
