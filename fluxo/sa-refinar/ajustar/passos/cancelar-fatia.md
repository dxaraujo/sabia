---
{"resumo": "Cancela a fatia ou o bug, tira da branch base a pasta da spec e o que não é a ficha na pasta da fatia, e fecha o épico quando era a última fatia aberta."}
---
## Entrada

A fatia ou o bug e o motivo aprovados no passo `previa`.

## Faça

1. Status `cancelada`, coluna `motivo` `<texto> · desde <hoje>`.
2. No mesmo commit: `npx sabia requisitos soltar <id>`, que apaga a cópia dela e libera os requisitos, e `git rm` da pasta da spec, se
   existe na branch base, e do que não é a ficha na pasta da fatia (`<planejamento>/fatias/<id>-<slug>/`): a ficha fica. Os aprovados que ninguém implementou e que a prévia disse que saem → `npx sabia requisitos desfazer
   <requisitos>`, sem perguntar de novo.
3. Era a última fatia aberta do épico (aberta = não `concluida` nem `cancelada`)?
   - Com alguma `concluida`: o épico fica `concluido`, com `concluida_em` = hoje.
   - Sem nenhuma `concluida`: o épico fica `cancelado`, `motivo` `fatias canceladas · desde <hoje>`.

## Saída

O cancelamento → passo `gravar`.
