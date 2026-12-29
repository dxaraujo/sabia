---
{"resumo": "Cancela um item em andamento: status e motivo no backlog, a pasta da spec e o que não é a ficha na pasta da fatia fora da branch base, a confirmação quando ele parece já mergeado, épico pai fechado quando era a última fatia, e o que a pessoa precisa desfazer."}
---
## Entrada

A fatia, o bug ou a sustentação `em-andamento` (ou impedida que veio de `em-andamento`) e o motivo.

## Faça

1. Pergunte o motivo numa linha, se falta.
2. Prévia:
   - linha do `backlog.md`: status `cancelada`, `motivo` `<motivo> · desde <hoje>`, e a `obs` ganha
     `cancelamento por <usuario> em <hoje>`;
   - fatia ou bug, no mesmo commit: `npx sabia requisitos soltar <id>` (a cópia dela sai, e os requisitos ficam livres) e
     `git rm` da pasta da spec, se existe na branch base, e do que não é a ficha na pasta da fatia (`<planejamento>/fatias/<id>-<slug>/`):
     a ficha fica. Os que continuam aprovados e ninguém
     implementou saem com ela (`npx sabia requisitos desfazer <requisitos>`): liste-os na prévia, para a pessoa tirar os que outra
     fatia vai fazer;
   - era a última fatia aberta do épico (aberta = não `concluida` nem `cancelada`)? Com alguma `concluida`: o épico
     fica `concluido`, com `concluida_em` = hoje. Sem nenhuma: `cancelado`, `motivo` `fatias canceladas · desde <hoje>`;
   - sustentação: a Resposta do registro diz "cancelado: <motivo>";
   - fatia ou bug que parece já mergeado (a pasta da spec está na branch base, ou a branch `<id>` já está contida nela): diga isso,
     que o código fica na base e o planejamento passa a dizer que nada foi entregue, e que o normal é concluir pela
     `sa-desenvolver.encerrar`. Com o "sim" a cancelar assim mesmo, a `obs` ganha `cancelada depois do merge (<o sinal>): confirmado por
     <usuario> em <hoje>`.
3. A linha da sprint fica, sem `concluida_em`: é o registro do trabalho que parou.
4. Diga o que acontece fora do backlog. Item com passo aberto no loop (`sa-status.painel.execucao`) → peça para parar essa
   sessão antes. Com o "sim":
   - o MR aberto da branch `<id>` fecha sem merge pelo `gitlabpr` (`gitlab_fechar_mr`, com o motivo no `comentario`); sem o
     MCP, a pessoa o fecha na UI;
   - a worktree do autopilot (`.sabia/local/wt/<id>`), que o agente criou, sai com `git worktree remove` (sem `--force`; com
     alteração dentro, pare e mostre);
   - a branch e o loop ficam com a pessoa: passe os comandos, para ela rodar na sessão dela: `git branch -D <branch>`,
     `git push origin --delete <branch>` e `npx sabia loop apagar <id>`.
5. Peça o "sim", um só para tudo o que a prévia disse.

## Saída

Com o "sim" → passo `gravar`, com a mensagem `<ID> cancelar`.

## Pare se

Sem o motivo ou sem o "sim" → nada é gravado; o fluxo termina.
