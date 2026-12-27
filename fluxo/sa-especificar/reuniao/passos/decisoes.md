---
{"resumo": "Copia cada decisão da ATA para as decisões da ficha do item, com a fonte ata-nn [mm:ss], e o que ficou sem decisão para o Em aberto."}
---
## Entrada

A ATA aprovada e a ficha do item: a do épico, a da fatia ou a do bug.

## Faça

1. **Decisões.** Cada linha da ATA vira uma decisão em `decisoes`, na ficha do item da linha (a coluna Item), com o mesmo número do
   D-nn e a `fonte` `ata-<nn> [mm:ss]`.
   - Épico com o PRD aprovado e a decisão muda o PRD → não a escreva: a decisão segue pela `sa-prd.mudanca` (passo `devolver`).
   - Ficha aprovada: a decisão que muda Pedido, Regras, Cenários ou Não muda tira o `aprovado_por` e o `aprovado_em`, como diz o
     template; com a fatia `elegivel`, ela volta a `aceita` no mesmo commit. Decisão que só confirma o que a ficha já
     diz não tira a aprovação.
   - Fatia `em-andamento` ou depois: a ficha não se edita; a decisão vai ao Em aberto do `status.json` da branch pela
     pessoa que desenvolve, e aqui fica só na ATA.
2. **Em aberto.** O que ficou sem decisão vai ao `em_aberto` da ficha do item, com o
   `bloqueia` da ATA.
3. **Gravar.** Um commit leva a ATA e a ficha: o do passo `gravar` (`<id> registrar ata-<nn>`).

**Tarefa de especificação.** No commit do passo `gravar`, abra a tarefa pela regra do template `sa-planejamento/sprint.md`: na linha
`<id> · especificação` da sprint aberta, `iniciada_em` = hoje, só se está vazia. A linha nasce se falta; sem sprint
aberta, siga.
