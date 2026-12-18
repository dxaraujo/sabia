---
{"resumo": "Itens impedidos, do mais antigo ao mais novo, com o motivo, quem impede e o aviso acima do limite dos acordos."}
---
## Entrada

O backlog, o `acordos.json` e, com várias equipes, o backlog das outras no remoto.

## Faça

Itens `impedida` ou `impedido`, do impedimento mais antigo (`desde` do `motivo`) ao mais novo: o motivo, quem
impede, há quantos dias, o `até` e o status anterior. Acima de `alertas.impedimento_dias` do `acordos.json` (padrão 7)
→ marque como crítico. Com o `até` vencido → "pode ser liberado" (`sa-status.situacao`). Com id no `por`,
confira os itens que impedem (regras comuns) e mostre o aviso na linha: resolvido → "pode liberar"
(`sa-status.situacao`).

Com várias equipes, mostre também os itens abertos desta que estão no `por` de um impedido de outra: "`<id>` foi
citado como impedimento de `<id>` (<equipe>)".

## Saída

Impedidos → passo `fila-de-triagem`.

## Pare se

Sem condição própria.
