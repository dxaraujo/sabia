---
{"resumo": "Mostra o que o CLI mudou e propõe o commit."}
---
## Entrada

A saída do CLI.

## Faça

1. `git status --short` e `git diff --stat`: o cartão T3 com as versões, as ligações (`<skill> → <agente>`) e os
   arquivos mudados (`agentes.json`, `.sabia/toolkits/`, `.agents/skills/`, `.kiro/agents/`, `.opencode/agents/`, `opencode.json`,
   `sabia.md`).
2. Ofereça o commit na branch base, com a mensagem `sabia: toolkits <nome> <versão>[, …]`; push só com o "sim".
   A cópia (`.sabia/toolkits/` e `.agents/skills/`) entra no commit: é ela que leva as skills a quem clona.

## Saída

→ fim.

## Pare se

- Commit e push só com o "sim" da pessoa.
