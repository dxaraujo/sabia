---
{"resumo": "Arquivo de retorno do autopilot em .sabia/local/loop-<id>.md: uma linha por etapa, de quem desenvolve, e a linha Devolvido, do coordenador."}
---
```markdown
# Autopilot ft-<nnn> — teto: tentativas <n> · tempo <n> h · custo <n> créditos

| Quando | Etapa | Situação | Detalhe |
|---|---|---|---|
| AAAA-MM-DD HH:MM | <plano \| codificar> | <andando \| reprovado \| terminou \| parou \| precisa da pessoa> | <o que aconteceu, com o motivo> |

Devolvido: <motivo> · AAAA-MM-DD HH:MM
```

Só acréscimo. Quem desenvolve grava uma linha ao fim de cada tarefa (`andando`), a cada reprovação do revisor ou do
verificador (`reprovado`) e ao encerrar a etapa (`terminou`, `parou` ou `precisa da pessoa`). O coordenador
(`sa-desenvolver.autopilot`) lê o arquivo, conta o disjuntor e grava a linha `Devolvido` quando devolve à pessoa. O
teto vem da chave `disjuntor` do `acordos.json`. Fica fora do git (`.sabia/local/`) e é apagado pela
`sa-desenvolver.encerrar.worktree`.
