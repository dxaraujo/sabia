---
{"resumo": "Leva os saltos ao backlog: pelo planejamento do projeto inteiro no escopo fechado, pelo cadastro dos épicos no aberto."}
---
## Entrada

O `atualizacao.md` gravado e o `escopo` do `acordos.json`.

## Faça

1. Pergunte "levo os saltos ao backlog agora?".
2. No escopo `fechado`, a seção Saltos é a lista de onde o `sa-planejamento.projeto` parte: um épico por salto, as fatias dele e quem
   espera quem. O rascunho leva a linha `**Virada:**` com a última conferência, e o `sabia projeto` cria o `cenarios.md` com ela.
3. No `aberto`, cadastre um épico por salto, na ordem, com o salto como pedido. O primeiro já pode ser moldado; os outros esperam.
4. Os cenários ainda não têm id: eles nascem na fatia que retrata o antes. Ao detalhar cada fatia de conferência, as Regras da ficha citam os
   ids do `cenarios.md` que são dela (`CEN-01`), e é por eles que a verificação grava as provas em `<planejamento>/provas/<id>.md`.

## Saída

Sim → o fluxo que cria os itens, na mesma sessão. "Agora não" → o fluxo termina.
