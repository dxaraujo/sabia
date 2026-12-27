---
{"resumo": "Vê se os requisitos da ficha estão aprovados e avisa o que falta; o plano segue."}
---
## Entrada

A ficha e o `npx sabia requisitos situacao <id>`.

## Faça

1. Cada requisito da ficha está aprovado (o `situacao` mostra), e a ficha tem `aprovado_por`.
2. Falta aprovação → avise ("`<requisito>` ainda sem aprovação: planejo com o texto de hoje"), registre no Em aberto do
   `status.json` (ao especificador; na ficha, a quem conduz o refinamento), sem `bloqueia`, e siga.
   Se o texto mudar depois, a `sa-plano.replanejar` revê os critérios.
