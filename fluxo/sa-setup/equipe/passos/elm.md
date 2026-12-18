---
{"resumo": "Com ELM, oferece incluir a equipe no pa antes do commit: o time, a categoria e o backlog dela."}
---
## Entrada

A equipe nova no índice do git.

## Faça

1. `elm: false` no `.sabia/config/agentes.json` → siga, sem perguntar.
2. Com ELM, pergunte "incluir a equipe no ELM agora?". Com o "sim", chame a `sa-elm.setup` para incluir a equipe no `pa`
   (`ccm.equipes.<sigla>`) e ponha o `pa` no índice (`git add .sabia/config/elm`): vai no mesmo commit.
3. Com "não", ou sem o MCP → diga que os itens dela ficam sem ELM até a `sa-elm.setup` incluí-la.

## Saída

→ passo `commit-na-branch-base`.

## Pare se

- Nunca copie o time nem o backlog de outra equipe.
