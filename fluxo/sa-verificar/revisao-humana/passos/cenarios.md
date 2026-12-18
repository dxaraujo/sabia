---
{"resumo": "Mostra os cenários CT-nn da spec e o 🔎 da Evidência do MR; a pessoa escolhe os do risco, a sa-verificar.verificar os roda num subagente de contexto novo e a pessoa exercita e confirma cada resultado."}
---
## Entrada

A branch `<id>` atualizada (passo `branch`).

## Faça

1. Mostre os cenários CT-nn da spec (na trivial, os da ficha) e o 🔎 da Evidência do MR.
2. A pessoa escolhe os cenários do risco; o padrão são todos os que o Risco do MR cita.
3. Anote o `git status`. Lance a `sa-verificar.verificar` num subagente de contexto novo, cópia deste agente, com a
   skill `sa-verificar`, com os cenários escolhidos, dizendo que quem chama é a revisão humana (o `CT.csv` não é
   reescrito). Na volta, confira o `git status`: nada muda. Arquivo mudado → diga qual e não use o 🔎.
4. Sem a ferramenta de subagente, a verificação do agente não roda nesta sessão: diga isso, e a pessoa exercita cada
   cenário pelo roteiro.
5. Mostre o 🔎, cenário por cenário. A pessoa exercita a tela ou a chamada e confirma cada resultado (✅ · ❌ · ⚠️ ·
   🔁); o que ela confirma vale sobre o do subagente.

## Saída

O 🔎 da revisão humana, com o resultado confirmado pela pessoa em cada cenário → passo `decisao`.

## Pare se

—
