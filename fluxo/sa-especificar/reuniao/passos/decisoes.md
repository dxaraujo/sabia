---
{"resumo": "Copia cada decisão da ATA para a tabela Decisões do documento do item, com Fonte ATA-nn [mm:ss], e o que ficou sem decisão para o Em aberto."}
---
## Entrada

A ATA aprovada e o documento do item: `pitch.md` antes da decisão de investir, `prd.md` depois, ou a ficha.

## Faça

1. **Decisões.** Cada linha da ATA vira uma linha `D-nn | Decisão | Por quê | Quem | Quando | Fonte` na tabela Decisões
   do documento do item da linha (a coluna Item), com o mesmo D-nn e Fonte `ATA-<nn> [mm:ss]`. Documento do item: o
   `pitch.md` antes de investir, o `prd.md`, ou a ficha.
   - `prd.md` aprovado → não escreva nele: a decisão segue pela `sa-prd.mudanca` (passo `devolver`).
   - Ficha aprovada: a decisão que muda Objetivo, Regras, Cenários ou Não muda volta o Aprovado a `—`, como diz o
     template; com a fatia `elegivel`, ela volta a `aceita` no mesmo commit. Decisão que só confirma o que a ficha já
     diz não tira o Aprovado.
   - Fatia `em-andamento` ou depois: a ficha não se edita; a decisão vai ao Em aberto do `status.md` da branch pela
     pessoa que desenvolve, e aqui fica só na ATA.
2. **Em aberto.** O que ficou sem decisão vai ao Em aberto do documento (`Pergunta | Para quem | Bloqueia`, com o
   Bloqueia da ATA).
3. **Gravar.** Um commit leva a ATA e o documento: o do passo `gravar` (`<id> registrar ATA-<nn>`).

**Tarefa de especificação.** No commit do passo `gravar`, abra a tarefa pela regra do template `sa-planejamento/sprint.md`: na linha
`<id> · especificação` da sprint aberta, `iniciada_em` = hoje, só se está vazia. A linha nasce se falta; sem sprint
aberta, siga.

## Saída

As decisões no documento → passo `gravar`.

## Pare se

Nenhum caso próprio deste passo.
