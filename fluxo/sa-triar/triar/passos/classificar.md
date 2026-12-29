---
{"resumo": "Classifica o item aceito: tipo, tamanho P/M/G, prioridade crítica ou vazia, pai e os campos mínimos do corpo."}
---
## Entrada

O item aceito no passo `decidir`.

## Faça

1. **Tipo** ∈ `épico` · `fatia` · `bug` · `sustentação`. Sustentação é trabalho sem mudança no repositório, numa
   categoria da seção Sustentação do `sabia.md` (`AT` · `IM` · `BD` · `IN` · `OP` · `EX`), confirmada aqui: o id sai
   dela e não existe recategorizar. O que muda código ou configuração é fatia ou bug. O que não cabe em G é épico.
2. **Tamanho** ∈ `P` · `M` · `G` (chave `tamanhos` do `acordos.json`), só em fatia e bug.
3. **Prioridade** ∈ `crítica` · vazio. `crítica` = urgente pela política do `acordos.json`; vazio = vale a ordem das
   linhas. A `obs` com `pedido como urgente por <usuario>: <porquê>` (o cadastro de quem não tem `produto`) é decidida
   aqui e só com o sim de quem tem `produto`: confirmado, a prioridade fica `crítica` e a marca vira
   `urgente: <porquê>`; recusado, a prioridade fica vazia e a marca sai.
4. **Pai** = `ep-nn` aberto ou vazio, só em fatia e bug.
5. **Campos mínimos do corpo**, perguntados numa rodada, cada um com a recomendação:

   | Tipo | Campos |
   |---|---|
   | bug | passos · atual · esperado · reproduzido (`sim` · `não` · `detalhe insuficiente`); reproduza só quando é barato · requisito (se souber) |
   | fatia | pedido · quem pediu · requisito (se souber) |
   | sustentação | pedido · pedido por · prazo |
   | épico | pedido · quem pediu |

   `requisito (se souber)` vai ao `requisito_citado` da ficha; sem ele, o campo não aparece.

6. **Troca de série.** O tipo novo tem série diferente da do id que o item já tem (fatia ou bug ↔ épico ou
   sustentação, ou outra categoria): nascem a linha da série certa, com `veio de <id>` na `obs`, e o corpo dela, com o pedido do item, e a antiga fica
   `cancelada` com `virou <novo id>`. O id nunca muda. Entre fatia e bug, só a coluna tipo muda.

## Saída

Tipo, tamanho, prioridade, pai, os campos do corpo e, se houver, a troca de série → passo `registrar`.

## Pare se

- Categoria da sustentação sem a confirmação da pessoa → não grave: pergunte de novo.
