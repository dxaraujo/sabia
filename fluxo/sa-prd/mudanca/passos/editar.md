---
{"resumo": "Segue o similares, o escrever e o validar da sa-prd.prd só sobre o que muda, com os ids estáveis."}
---
## Entrada

O `prd.md` com a versão nova em Mudanças.

## Faça

Siga os passos `sa-prd.prd.similares`, `sa-prd.prd.escrever` e `sa-prd.prd.validar` só sobre o que muda. O achado de
negócio do validar, que lá vai ao `esclarecer`, aqui vai à `sa-entrevistar.entrevistar` ou à `sa-especificar.reuniao`;
o protótipo, à `sa-especificar.prototipo`.

- Os ids ficam estáveis; requisito novo ganha o próximo id provisório do `prd.md`.
- Requisito que sai fica com `**Ação:** exclui`, e o id nunca é reaproveitado.
- Grave a cada rodada pelo commit direto na branch base (passo `gravar`, commit `ep-nn prd v<N>: <o quê>`), e volte aqui.

## Saída

O que muda escrito e validado → passo `aprovar`.

## Pare se

Nenhum caso próprio deste passo.
