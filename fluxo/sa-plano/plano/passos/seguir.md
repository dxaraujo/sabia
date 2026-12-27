---
{"resumo": "IA supervisionada e IA autopilot: segue para a codificação, sem perguntar de novo; manual: Retomar e sessão encerrada."}
---
## Entrada

O plano aprovado e a autonomia (`status.json`).

## Faça

1. IA supervisionada: siga para a `sa-desenvolver.codificar` na mesma sessão; com "só aprovo", pare aqui.
2. IA autopilot: siga para a `sa-desenvolver.codificar`, na mesma worktree, sem perguntar.
3. Manual: grave no Retomar `codificação manual; avise quando terminar`, faça commit e push da branch e
   encerre a sessão. Na volta ("terminei", nesta ou em outra sessão), a `sa-desenvolver.codificar` segue do que vem
   depois da codificação (validar).

## Saída

A saída da definição do fluxo pela autonomia.

## Pare se

- A pessoa pede para parar aqui → termine com a frase de retomada ("retoma a ft-nnn").
