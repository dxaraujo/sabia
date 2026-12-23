---
{"resumo": "Pesquisa num subagente, só leitura: telas, validações, cálculos, mensagens e testes daquela funcionalidade, com arquivo:linha."}
---
## Entrada

A funcionalidade, as fontes e o que já está escrito.

## Faça

Lance a `sa-pesquisar.pesquisar` num subagente, com o escopo e estas perguntas:

1. Quem usa e por onde entra (tela, rota, rotina)?
2. Quais os passos de cada caminho, até o dado gravado?
3. Que validações, cálculos, permissões e prazos há, com o valor exato e o que acontece quando não passa?
4. Que mensagens aparecem, palavra por palavra?
5. O que os testes já afirmam?
6. O que o código deixa em dúvida (dois lugares que divergem, trecho sem uso, valor sem explicação)?

- **Com o Reversa:** `npx sabia reversa inventario --unit <nome>` dá as regras e a confiança de cada uma. 🟢 é fato, com a origem que a
  extração traz; se o código do trecho mudou depois dela, confira. 🟡 confira no código. 🔴 vai às dúvidas.
- **Com documento antigo:** leia-o inteiro e confira cada afirmação no código. Divergência é dúvida: nem o papel nem o código vence sozinho.

## Saída

Os fatos, cada um com `arquivo:linha`, e as dúvidas → passo `escrever`.
