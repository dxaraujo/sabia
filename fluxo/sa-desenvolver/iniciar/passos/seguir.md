---
{"resumo": "Mostra o resumo do início e encaminha pela autonomia e pela trilha: plano ou codificação, na sessão ou na worktree da IA autopilot, ou a espera do manual."}
---
## Entrada

O item assumido: título, tamanho, trilha, autonomia, branch, pasta e, com ELM, a tarefa criada ou a recusa.

## Faça

1. Mostre `🚦 ft-nnn — <título> · <tamanho> · <trilha> · <autonomia> · <branch> · <pasta | sem pasta>`, com
   ` · ELM: <tarefa | não | pendente>` no fim quando houver a chave `elm`.
2. Pela autonomia:
   - **IA supervisionada**: ofereça "seguir?" na mesma sessão, para a `sa-plano.plano` (rápida e completo) ou a
     `sa-desenvolver.codificar` (trivial).
   - **IA autopilot**: ofereça "seguir na IA autopilot?", com o mesmo destino. Com o "sim", a sessão passa a trabalhar
     na worktree `.sabia/local/wt/<id>`, pelas regras do [ia-autopilot.md](~/.sabia/framework/skills/sa-desenvolver/references/ia-autopilot.md), e vai sozinha até o MR aberto ou até
     um "precisa da pessoa". Diga que a pessoa fica livre na branch base, em outra sessão, e que a frase "autopilot
     <id>" retoma o item parado.
   - **Manual**: na rápida e no completo, ofereça a `sa-plano.plano` como na IA supervisionada; ela encerra a sessão
     depois do plano aprovado. No trivial, diga "codificação manual; avise quando terminar" e encerre a sessão. Na
     volta ("terminei", nesta ou em outra sessão), a `sa-desenvolver.codificar` segue do validar.

## Saída

A saída da definição do fluxo pela autonomia e pela trilha.

## Pare se

- Sem o "sim" para seguir → termine com o resumo e a frase de retomada ("vamos trabalhar na ft-nnn"; na IA autopilot,
  "autopilot ft-nnn").
