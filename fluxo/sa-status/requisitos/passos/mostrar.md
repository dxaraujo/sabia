---
{"resumo": "Roda o npx sabia requisitos situacao com o alvo do pedido e mostra a tabela com o que falta."}
---
## Entrada

O pedido: o projeto inteiro, uma funcionalidade, um item ou um requisito.

## Faça

1. `npx sabia requisitos situacao [<funcionalidade> | <id do item> | <requisito>]`. Projeto com muitos requisitos e pedido sem alvo
   → mostre a contagem por situação e por funcionalidade (`--json`) e pergunte qual abrir.
2. Mostre a tabela como veio, com os avisos dela: texto que mudou depois da aprovação, fatia terminada com requisito ainda na
   pasta dela, fatia que espera outra para começar, arquivo sem os dados no começo.
3. Nada invente: requisito que o comando não lista não existe para o projeto. Pedido sobre um que só está no ELM → diga isso
   e ofereça a `sa-elm.baixar`.

## Saída

A tabela mostrada → passo `oferecer`.
