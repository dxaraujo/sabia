---
{"resumo": "Monta o rascunho com todos os épicos e fatias verticais, com tamanho e fonte; nenhuma linha do inventário fica de fora sem a pessoa dizer."}
---
## Entrada

O inventário confirmado.

## Faça

1. Escreva `.sabia/local/projeto.md` pelo template `sa-planejamento/projeto.md`. A pasta não vai ao git.
2. **Épicos** `E1`, `E2`…: um por resultado que o cliente reconhece. **Fatias** `F1`, `F2`…: verticais, verificáveis
   sozinhas, com o título do comportamento. O tamanho é P, M ou G; maior que G se divide. A primeira fatia do projeto é a
   mais fina que prova o caminho inteiro.
3. O item que já está no `backlog.md` entra com o id dele, e a célula vazia não apaga o que ele tem.
4. **Fonte** em toda fatia: o trecho do inventário. Confira a volta: cada linha do inventário está em pelo menos uma
   fatia. As que ficaram de fora vão à pessoa: "entra em qual fatia, ou não vai?".
5. Mostre a tabela inteira e deixe a pessoa ajustar em lote (juntar, dividir, tirar, mudar tamanho).

## Saída

Os itens com o ok → passo `precedencias`.
