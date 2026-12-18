---
{"resumo": "Commit do status.md e do .config.kiro ou do .openspec.yaml e push da branch: o push mostra a atribuição ao time."}
---
## Entrada

A branch `<id>` com a pasta da spec (rápida e completo) ou sem commit novo (trivial).

## Faça

Volta da virada (a branch já está publicada) → nada a fazer; siga.

1. Rápida e completo: commit do `status.md` e do `.config.kiro` (Kiro) ou do `.openspec.yaml` (OpenSpec) (`<FT> iniciar`).
2. Mostre o comando e pergunte "publico a branch?". Sim → `git push -u origin <branch>` (na IA autopilot, pela
   worktree: `git -C .sabia/local/wt/<id> push -u origin <branch>`). No trivial, a branch vai sem commit novo.
   Com mais de um repositório, a pergunta lista todos, e o push é em cada um; o do principal é o que mostra a atribuição.
3. Não → a branch fica só local: avise que ninguém vê a atribuição (nem a `sa-status`) e siga.

## Saída

Branch publicada (ou só local, com o aviso) → passo `elm`.

## Pare se

- O push falhou (permissão ou rede): segue com a branch local → mostre o erro e o comando pronto, e siga.
