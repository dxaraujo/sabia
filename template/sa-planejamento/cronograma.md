---
{"resumo": "Formato do <planejamento>/cronograma.md (só no escopo fechado): em que sprint ou semana cada item aberto entra, e a linha de base; quem escreve é o sabia cronograma."}
---
```markdown
# Cronograma

**Linha de base:** 2026-08-24 · 38 itens · fim 2027-03-26

| Período | Início | Fim | Itens |
|---|---|---|---|
| 2027/Sprint 01 | 2027-01-04 | 2027-01-15 | cor-ft-032, cor-ft-033, cor-ft-034 |
| 2027/Sprint 02 | 2027-01-18 | 2027-01-29 | cor-ft-035, cor-ft-036 |

## Linha de base

| Período | Fim | Itens previstos até aqui |
|---|---|---|
| 2026/Sprint 01 | 2026-09-04 | 3 |
| 2026/Sprint 02 | 2026-09-18 | 6 |
```

- Um arquivo só, igual nos dois modos: no `kanban`, o período é a semana (`Semana de 04/01/2027`).
- **Quem escreve é o `npx sabia cronograma`**: o `npx sabia projeto` o cria com os itens; no backlog que já
  existe, `--propor` faz o primeiro. `--refazer` redistribui o que ainda não começou e
  mostra o que muda. Sem `--gravar`, só mostram. Nunca edite à mão.
- A ordem respeita a coluna `depende de` do `backlog.md`, a ordem das releases e a vazão: a medida com 3 sprints ou 4
  semanas fechadas; antes, a `vazao_inicial` e os `dias_por_tamanho` do `acordos.json`. O item sem tamanho conta como M.
- As sprints futuras não viram `sprint-<nn>.md`: a sprint nasce no planejamento dela.
- **Linha de base**: o plano aprovado no início. Não muda ao refazer; só com `--nova-base`, por quem tem `produto`. É o
  "planejado no início" do burn-up.
