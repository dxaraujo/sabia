---
{"resumo": "Mostra os cenários CT-nnn da spec e o 🔎 da Evidência do MR; a pessoa escolhe os do risco, sobe os módulos (dois ou mais), a sa-verificar.verificar os roda num subagente de contexto novo e a pessoa exercita e confirma cada resultado."}
---
## Entrada

A branch `<branch>` atualizada, com a pasta de trabalho (passo `branch`).

## Faça

1. Mostre os cenários CT-nnn da spec (na trivial, os do `.feature`) e o 🔎 da Evidência do MR.
2. A pessoa escolhe os cenários do risco; o padrão são todos os que o Risco do MR cita. Na fatia com `verificacao: reforçada`
   na ficha, o padrão são todos os da fatia (na de paridade, o lote inteiro).
3. Com mais de um módulo na Verificação de aceite do `sabia.md` (ex.: API e front-end), suba você, antes de lançar:
   a linha Dependências de cada módulo, se a pasta não tem as dependências, e cada Executar em segundo plano, com a
   saída em `.sabia/local/logs/<id>/<módulo>.log`; espere cada URL de teste responder. Com um módulo só, o verificador
   sobe. No fim, derrube o que subiu.
4. Anote o `git status`. Lance a `sa-verificar.verificar` num subagente de contexto novo, cópia deste agente, com a
   skill `sa-verificar`, com os cenários escolhidos, dizendo que quem chama é a revisão humana (o `CT.csv` não é
   reescrito). Na volta, confira o `git status`: nada muda. Arquivo mudado → diga qual e não use o 🔎.
5. Sem a ferramenta de subagente, rode os cenários nesta sessão e diga isso à pessoa.
6. Mostre o 🔎, cenário por cenário. A pessoa exercita a tela ou a chamada e confirma cada resultado (✅ · ❌ · ⚠️ ·
   🔁); o que ela confirma vale sobre o do subagente.

## Saída

O 🔎 da revisão humana, com o resultado confirmado pela pessoa em cada cenário → passo `decisao`.
