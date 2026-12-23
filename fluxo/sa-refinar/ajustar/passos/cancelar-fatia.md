---
{"resumo": "Cancela a fatia ou o bug, tira a pasta da spec da branch base e fecha o épico quando era a última fatia aberta."}
---
## Entrada

A fatia ou o bug e o motivo aprovados no passo `previa`.

## Faça

1. Status `cancelada`, coluna `motivo` `<texto> · desde <hoje>`.
2. No mesmo commit: `npx sabia requisitos soltar <id>`, que tira a fatia dos requisitos (a cópia que ninguém mais usa sai do
   planejamento), e `git rm` da pasta da spec, se existe na branch base.
3. Era a última fatia aberta do épico (aberta = não `concluida` nem `cancelada`)?
   - Com alguma `concluida`: o épico fica `concluido`, com `concluida_em` = hoje.
   - Sem nenhuma `concluida`: o épico fica `cancelado`, `motivo` `fatias canceladas · desde <hoje>`.

## Saída

O cancelamento → passo `gravar`.
