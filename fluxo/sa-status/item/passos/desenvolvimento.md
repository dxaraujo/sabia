---
{"resumo": "Elegível, em andamento, retrabalho, MR em revisão, aprovado ou fechado, revisão humana e trava."}
---
## Entrada

O estado.

## Faça

- `elegivel` sem branch, ou `elegivel` com branch (voltou na virada: a atribuição volta e a branch é reaproveitada) →
  `sa-desenvolver.iniciar`.
- `em-andamento` sem MR → `sa-desenvolver.codificar`, pelo Retomar.
- `em-andamento` sem branch publicada (a sessão parou antes do push) → só o responsável retoma
  (`sa-desenvolver.iniciar`).
- Retrabalho ou autopilot devolvido → `sa-desenvolver.codificar`.
- MR esperando revisão → recomendada a qualquer desenvolvedor ≠ autor (`sa-revisar.mr`). Ao autor, diga que a
  revisão de outro desenvolvedor é recomendada e que ele pode fazer o merge com o CI verde (`sa-desenvolver.encerrar`).
- MR aprovado com CI verde, ou mergeado sem o item `concluida` → o autor (`sa-desenvolver.encerrar`).
- MR fechado sem merge → mostre e aponte `sa-desenvolver.codificar`.
- Aceite humano (revisão humana) pedido → qualquer pessoa (`sa-verificar.revisao-humana`).
- Trava de artefato → mostre quem tem a precedência e pare.

## Saída

Casou → passo `mostrar-e-seguir`. Trava de artefato → o fluxo termina. Não casou → passo `epico`.

## Pare se

Trava de artefato → mostre a precedência e pare.
