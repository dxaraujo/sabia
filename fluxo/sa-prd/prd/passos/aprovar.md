---
{"resumo": "Quem tem produto vê o prd.md e aprova; o sim grava a aprovação na ficha do épico e leva os requisitos ao oficial."}
---
## Entrada

O `prd.md`, a ficha do épico e o `equipe.json`. Pelo pedido "aprovar o PRD do ep-nn", este passo é a entrada do P.O.

## Faça

1. **Papel.** Só quem tem `produto` no `equipe.json` aprova.
2. **Mostrar.** O `prd.md`, os requisitos e o Em aberto da ficha, com o que cada um bloqueia, e pergunte "aprova o PRD? (sim | ajuste: <o
   quê>)". Em aberto não impede a aprovação: bloqueia só o que depende dele.
3. **Sim.** `prd` na ficha do épico, com `aprovado_por` e `aprovado_em`. Com o mesmo sim, havendo requisito na pasta do épico, `npx sabia
   requisitos aprovar <ep-nn>` e `npx sabia requisitos levar <ep-nn>`: eles passam ao oficial como aprovados que falta implementar,
   sem esperar as fatias. O que está com uma fatia em desenvolvimento fica na pasta do épico e segue sozinho no fim dela: diga
   qual. Tudo no commit do passo `gravar` (`ep-nn aprovar PRD`).
4. **Ajuste** → passo `escrever`.

Na migração com a `migration/` do Reversa, o épico já nasce com o PRD aprovado: o "ok" do cronograma (`sa-planejamento.projeto`)
aprova o pitch e o PRD de todos os épicos, e o `npx sabia projeto --gravar` grava o `prd` na ficha com quem deu o ok. Os requisitos não vão junto com esse ok:
nascem no oficial a aprovar, e quem os aprova é quem tem `especificador` ou `produto` (`npx sabia requisitos aprovar`).

## Pare se

- Sem a booleana `produto` → mostre quem tem `produto` no `equipe.json` ("o P.O. aprova com 'aprovar o PRD do
  ep-nn'") e pare.
