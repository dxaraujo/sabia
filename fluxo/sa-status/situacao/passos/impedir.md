---
{"resumo": "Status impedida (épico: impedido) e a coluna motivo com o que impede, quem, desde quando, até quando e o status anterior."}
---
## Entrada

O item e o pedido de impedir.

## Faça

1. Pergunte o que falta: o motivo numa linha e quem impede (`externo: <área ou nome>`, um id do Sabiá ou um `usuario`).
   Pode ser mais de um, separados por vírgula, e o id pode ser de outra equipe. Confira cada id (regras comuns, Itens
   que impedem): não achado, concluído ou cancelado → diga e peça de novo; sem acesso ao remoto → avise e siga.
   A data "até" é opcional: use-a quando há previsão ou quando o pedido é adiar.
2. Prévia da linha do `backlog.md`:
   - status `impedida` (épico: `impedido`);
   - `motivo`: `<motivo> · por <quem> · desde <hoje> · até <AAAA-MM-DD> · de <status de agora>` (sem o `até`, a parte
     não entra).
3. Item `em-andamento`: nada é desfeito. Branch, worktree, MR, tarefa do EWM, responsável e a linha da sprint ficam
   como estão, e o WIP segue contando o item. Item com passo aberto no loop (`sa-status.painel.execucao`) → peça
   para parar essa sessão antes.
   Peça ao responsável a nota no Retomar do `status.md` (`impedida: <motivo>`); na sustentação, uma linha na
   Atividade do registro.
4. Peça o "sim".

Com os itens de trabalho no ELM e tarefa na linha da sprint: "<id> ficou impedido (<motivo>). Deseja registrar o impedimento na <DEV|ESP|ATD> <n>?"
(`sa-elm.item`, comentar e transição); na liberação, "<id> foi liberado. Deseja voltar a <DEV|ESP|ATD> <n> para em
andamento?". A resposta não muda a situação gravada.

## Saída

Com o "sim" → passo `gravar`, com a mensagem `<ID> impedir`.

## Pare se

Sem o motivo, sem quem impede ou sem o "sim" → nada é gravado; o fluxo termina.
