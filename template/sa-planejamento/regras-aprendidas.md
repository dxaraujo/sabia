---
{"resumo": "Formato e critério do <planejamento>/regras-aprendidas.md, as Regras aprendidas da equipe (curadoria da sa-planejamento.retrospectiva)."}
---
```markdown
# Regras aprendidas

- Toda consulta de extrato filtra pelo período antes de paginar · origem cor-ft-031 · 2026-11-20
- Reprocessar arquivo de retorno só depois de conferir o lote no banco · origem cor-at-012 · 2026-11-20
```

- Uma linha por regra: `- <regra> · origem <ft-nnn | at-nnn…> · AAAA-MM-DD` (data da retrospectiva). A origem é o item cuja
  Lição gerou a regra: fatia ou bug (Lições aprendidas do `status.json`) ou Sustentação (Lições aprendidas do registro).
- A regra é curta e imperativa, uma frase. A explicação longa fica na Lição de origem.
- Antes de virar regra, escolha o lugar certo da correção: erro mecânico → checagem determinística (lint, teste, hook,
  CI), não regra; julgamento → este arquivo; conhecimento de domínio → glossário, ADR ou PRD; conhecimento de stack →
  skill do toolkit.
- Nunca culpe pessoas: a regra é sobre o contexto e o processo.

Só no modo `scrum`: no `kanban`, o arquivo não existe, e a lição aceita no fim do item vai para as Regras aprendidas do
`.sabia/sabia.md`.

Grava: só a `sa-planejamento.retrospectiva`, pelo commit direto na branch base. Um arquivo por equipe. Leem:
`sa-plano.plano`, `sa-desenvolver.codificar` e os critérios de revisão da `sa-revisar.revisar`, sempre o da equipe do item.

As regras do repositório, que valem para todas as equipes, ficam na seção Regras aprendidas do `.sabia/sabia.md`, no
mesmo formato de linha. No `scrum`, a retrospectiva não grava lá: passar uma regra da equipe para o repositório é pedido de uma
pessoa, com o "sim".
