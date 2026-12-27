---
{"resumo": "Segue o similares, o escrever e o validar da sa-prd.prd só sobre o que muda, com os ids estáveis."}
---
## Entrada

O `prd.md` e a ficha do épico, com a versão nova em `mudancas`.

## Faça

Siga os passos `sa-prd.prd.similares`, `sa-prd.prd.escrever` e `sa-prd.prd.validar` só sobre o que muda. O achado de
negócio do validar, que lá vai ao `esclarecer`, aqui vai à `sa-entrevistar.entrevistar` ou à `sa-especificar.reuniao`;
o protótipo, à `sa-especificar.prototipo`.

- Os ids ficam estáveis; requisito novo ganha o id do `npx sabia requisitos novo`. O que já foi ao oficial muda numa cópia nova
  (`npx sabia requisitos abrir <requisito> --item <ep-nn>`).
- Requisito que sai do PRD: ainda não implementado → `npx sabia requisitos desfazer <requisito>`, com o "sim" (o novo sai do
  projeto, o alterado volta ao texto anterior); já implementado → ação `exclui` na ficha, para uma fatia o tirar. O id nunca é
  reaproveitado.
- Grave a cada rodada pelo commit direto na branch base (passo `gravar`, commit `ep-nn prd v<N>: <o quê>`), e volte aqui.
