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

**Origem Reversa**, também:

- Ponha no topo `**Extração:** <pasta>`: com ela, o `npx sabia projeto` recusa o rascunho enquanto houver regra 🟢 fora
  dos itens, do "já existe" e do "não vai", ou lacuna 🔴 sem dono. Com o confronto fora da raiz da extração, ponha também
  `**Confronto:** <arquivo>`.
- Um épico por unit; as fatias, das regras e dos critérios de aceite dela. Na **Fonte**, os ids: `BIB-EMP-01..07`,
  `emprestimo/RF-02` (vale pelas regras da Origem do requisito), `emprestimo/R3` (a regra sem id próprio). Só a fatia e o bug
  cobrem regra; o épico, não.
- O que não é unit também é item: a fundação (acesso, integrações), a carga dos dados e a virada. A ordem padrão é
  fundação → dados → regras → telas → virada.
- As tabelas Perguntas, Já existe e Não vai do template: o que já existe leva o lugar no sistema novo, e cada pergunta com o dono e as fatias que ela segura.
- A fatia que cita regra já sai com a Conferência com o legado na ficha: não crie item só de "testar paridade", salvo a
  rodada geral antes da virada.

- O que o sistema novo já faz de cada regra sai sozinho na ficha (seção No sistema novo). Não o ponha no título, nas tags
  nem na obs: o backlog e o quadro não mostram isso.

## Saída

Os itens com o ok → passo `precedencias`.
