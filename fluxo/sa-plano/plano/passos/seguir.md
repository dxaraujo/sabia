---
{"resumo": "IA supervisionada: oferece seguir para a codificação; IA autopilot: segue sem perguntar; manual: Retomar e sessão encerrada."}
---
## Entrada

O plano aprovado e a autonomia (`status.md`).

## Faça

1. IA supervisionada: ofereça "seguir para `sa-desenvolver.codificar`?" na mesma sessão: aprovar não implica seguir.
2. IA autopilot: siga para a `sa-desenvolver.codificar`, na mesma worktree, sem perguntar.
3. Manual: grave no Retomar `codificação manual; avise quando terminar`, faça commit e push da branch (com o "sim") e
   encerre a sessão. Na volta ("terminei", nesta ou em outra sessão), a `sa-desenvolver.codificar` segue do que vem
   depois da codificação (validar).

## Saída

A saída da definição do fluxo pela autonomia.

## Pare se

- Sem o "sim" para seguir → termine com a frase de retomada ("retoma a ft-nnn").
