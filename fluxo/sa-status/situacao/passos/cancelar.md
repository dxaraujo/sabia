---
{"resumo": "Cancela um item em andamento: status e motivo no backlog, pasta da spec fora da branch base, épico pai fechado quando era a última fatia, e o que a pessoa precisa desfazer."}
---
## Entrada

A fatia, o bug ou a sustentação `em-andamento` (ou impedida que veio de `em-andamento`) e o motivo.

## Faça

1. Pergunte o motivo numa linha, se falta.
2. Prévia:
   - linha do `backlog.md`: status `cancelada`, `motivo` `<motivo> · desde <hoje>`, e a `obs` ganha
     `cancelamento por <usuario> em <hoje>`;
   - fatia ou bug, no mesmo commit: `npx sabia requisitos soltar <id>` (a cópia dela sai, e os requisitos ficam livres) e
     `git rm` da pasta da spec, se existe na branch base. Os que continuam aprovados e ninguém
     implementou saem com ela (`npx sabia requisitos desfazer <requisitos>`): liste-os na prévia, para a pessoa tirar os que outra
     fatia vai fazer;
   - era a última fatia aberta do épico (aberta = não `concluida` nem `cancelada`)? Com alguma `concluida`: o épico
     fica `concluido`, com `concluida_em` = hoje. Sem nenhuma: `cancelado`, `motivo` `fatias canceladas · desde <hoje>`;
   - sustentação: a Resposta do registro diz "cancelado: <motivo>".
3. A linha da sprint fica, sem `concluida_em`: é o registro do trabalho que parou.
4. Diga o que a pessoa desfaz, porque o fluxo não fecha nada sozinho: fechar o MR aberto, apagar a branch remota
   `<id>` (sem `--force`), remover a worktree e apagar o loop (`npx sabia loop apagar <id>`). Item com passo aberto
   no loop (`sa-status.painel.execucao`) → peça para parar essa sessão antes.
5. Peça o "sim", um só para tudo o que a prévia disse.

## Saída

Com o "sim" → passo `gravar`, com a mensagem `<ID> cancelar`.

## Pare se

Sem o motivo ou sem o "sim" → nada é gravado; o fluxo termina.
