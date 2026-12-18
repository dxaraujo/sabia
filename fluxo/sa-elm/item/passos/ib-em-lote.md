---
{"resumo": "Só a pedido: cria o IB das linhas sem ib (todas, ou as da lista de quem chamou), com uma confirmação para o lote."}
---
## Entrada

Pedido direto ("criar o IB dos itens sem IB"), ou a lista de ids de quem chamou (a `sa-refinar.fatiar`, com as
fatias que gravou). Nunca oferecido na triagem.

## Faça

Liste as linhas do `backlog.md` da equipe ativa sem `ib` (com a lista de quem chamou, só as dela), menos as canceladas e as concluídas. Mostre a prévia do lote, com a coluna Descrição (a origem, montada do documento de cada linha como no passo `ib`;
linha sem documento → pergunte) e a coluna Pontos (os Pontos de História sugeridos pelo tamanho de cada
linha, pela tabela do [pontos.md](~/.sabia/framework/skills/sa-elm/references/pontos.md); linha sem tamanho → pergunte) e, com
um "sim", crie os IBs `[<id>] <título>` (iteração `backlog`, `equipe` = a sigla dela). Prepare a coluna `ib` de cada linha para o passo
`gravar`, com a mensagem `elm: IB em lote`.

## Saída

Segue para o passo `gravar`.

## Pare se

- Falha no meio → grave os que nasceram (o próximo lote retoma pelos que ficaram sem `ib`).
