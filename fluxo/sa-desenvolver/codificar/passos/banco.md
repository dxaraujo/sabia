---
{"resumo": "Banco só em leitura; DDL necessária vira item BD pelo cadastro (na IA autopilot, a linha cadastrar no Em aberto) e bloqueia só as tarefas que dependem dela."}
---
## Entrada

A tarefa que precisa de DDL (tabela, coluna, índice, carga).

## Faça

1. O banco é só leitura, pelo MCP de consulta. A DDL nunca é aplicada pela fatia.
2. Pelo passo `cadastro`: tipo sustentação, série `bd-nnn`, título com a DDL e `obs` `origem ft-nnn`.
3. Em aberto do `status.json`: `bd-nnn` com `bloqueia` `tarefa N.M` só nas tarefas que dependem da DDL. O Risco do MR
   leva `DDL: bd-nnn`.
4. **IA autopilot**: sem cadastro. O Em aberto ganha `cadastrar: sustentação BD · <a DDL> · origem ft-nnn`, com
   `bloqueia` `tarefa N.M`, e o Risco do MR leva `DDL: a cadastrar`. Siga as tarefas que não dependem dela.

## Saída

Item BD cadastrado (ou a linha `cadastrar`) → a próxima tarefa que não depende da DDL.

## Pare se

- Só restam tarefas que dependem da DDL → grave o Retomar e pare (na IA autopilot, com `precisa da pessoa: DDL`).
