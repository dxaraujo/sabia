---
{"resumo": "Formato do <planejamento>/kanban.md, só no modo kanban: a tabela Itens, uma linha por item e trabalho, com início e fim."}
---
```markdown
# Kanban

## Itens

| Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em |
|---|---|---|---|---|---|
| cor-ft-031 | especificação | bia.lima | ESP 4520 | 2026-11-09 | 2026-11-10 |
| cor-ft-031 | desenvolvimento | ana.souza | DEV 4512 | 2026-11-10 | |
| cor-at-012 | atendimento | caio.reis | | 2026-11-11 | 2026-11-11 |
```

- Só na equipe com `"modo": "kanban"` no `acordos.json`. Um arquivo só, sem sprint, meta, capacidade, review nem retro. Nasce
  na primeira linha gravada.
- Uma linha por item e trabalho, com as colunas, os valores de Trabalho, as Tarefas e as datas do template
  `sa-planejamento/sprint.md`; quem grava cada data é o mesmo.
- A linha nasce quando o trabalho começa e nunca sai: a concluída fica, porque é dela que saem o cycle time, o
  envelhecimento e as outras métricas de fluxo.
- Não há coluna de situação: o status e a prioridade (a ordem das linhas) são do `backlog.md`.

Escrevem: quem inicia ou conclui uma tarefa · `sa-elm.item` (Tarefas) · o Quadro Kanban (`sabia painel`). Toda escrita vai
direto na branch base.
