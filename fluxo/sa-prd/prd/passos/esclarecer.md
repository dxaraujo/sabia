---
{"resumo": "Roda a sa-entrevistar.entrevistar sobre o épico, gravando nas decisões e no Em aberto da ficha do épico; com transcrição de reunião, oferece a sa-especificar.reuniao."}
---
## Entrada

Os fatos do passo `entender` , o `prd.md` e a ficha do épico.

## Faça

1. **Reunião.** Há transcrição do épico em `.sabia/local/reunioes/` sem ATA → ofereça a `sa-especificar.reuniao`
   (opcional) antes da entrevista.
2. **Entrevista.** `sa-entrevistar.entrevistar` sobre o épico, com a ficha do épico como documento: as decisões vão a
   `decisoes`, e o que fica sem resposta, a `em_aberto`.

## Saída

Decisões e Em aberto na ficha → passo `similares`.

## Pare se

Nenhum caso próprio deste passo: o que fica em aberto bloqueia só o que depende dele.
