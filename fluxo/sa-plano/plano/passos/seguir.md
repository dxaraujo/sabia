---
{"resumo": "IA supervisionada: oferece seguir para a codificação; IA autopilot: segue sem perguntar; manual: Retomar e sessão encerrada."}
---
## Entrada

O plano aprovado e a autonomia (`status.md`).

## Faça

1. IA supervisionada: ofereça "seguir para `sa-desenvolver.codificar`?" na mesma sessão, em pergunta própria: aprovar
   não implica seguir.
2. IA autopilot: siga para a `sa-desenvolver.codificar`, na mesma worktree, sem perguntar.
3. Manual: grave no Retomar `codificação manual; avise quando terminar`, faça commit e push da branch (com o "sim") e
   encerre a sessão. Na volta ("terminei", nesta ou em outra sessão), a `sa-desenvolver.codificar` segue do que vem
   depois da codificação (validar).

Com ELM e tarefa `DEV` na linha da sprint, com o plano aprovado: "o plano da <id> foi aprovado. Deseja comentar o resumo
dele na DEV <n>?" (`sa-elm.item`, comentar) e "deseja lançar horas na DEV <n> do <id>?" (`sa-elm.horas`): o plano é hora
de desenvolvimento, na mesma tarefa. Na IA autopilot, não ofereça: grave as duas no Em aberto como `ELM a fazer: …`, com commit e push.

## Saída

A saída da definição do fluxo pela autonomia.

## Pare se

- Sem o "sim" para seguir → termine com a frase de retomada ("retoma a ft-nnn").
