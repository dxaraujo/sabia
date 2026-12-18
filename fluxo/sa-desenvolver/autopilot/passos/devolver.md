---
{"resumo": "Resume à pessoa, por item: o MR aberto ou o motivo da devolução, os Desvios e os Em aberto, com o que ela precisa gravar."}
---
## Entrada

Os itens encerrados ou devolvidos, com o `status.md` (Desvios, Em aberto, Retomar) e o `.sabia/local/loop-<id>.md`.

## Faça

1. Uma linha por item: `✅ <id> — MR !<iid> <url>` (com mais de um repositório, um MR por repositório) ou `⏸️ <id> — devolvido: <motivo>`.
2. Embaixo de cada um: os Desvios registrados no autopilot e os Em aberto, inclusive os `cadastrar: …` que a pessoa
   grava (`sa-triar`, no agente `sa-especificador`, ou o cadastro comum na sessão dela).
3. MR aberto → a revisão e o merge são da pessoa: `sa-revisar.mr` e `sa-desenvolver.encerrar`, no agente
   `sa-desenvolvedor`. As perguntas do ELM (comentar o MR na tarefa, lançar horas) ficam para o encerrar.
4. Devolvido → a pessoa resolve na worktree `.sabia/local/wt/<id>` e relança ("relança o autopilot da <id>"), ou
   segue supervisionada.

## Saída

Resumo mostrado → o fluxo termina.

## Pare se

- Nunca faça o merge, nem grave na branch base no lugar da pessoa.
