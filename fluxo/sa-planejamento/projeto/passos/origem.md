---
{"resumo": "Lê a fonte inteira (documento, lista ou backlog) e mostra o inventário: o que o projeto entrega, trecho a trecho, e o que o texto não diz."}
---
## Entrada

Um documento ou PRD, uma lista ou planilha, os requisitos já escritos em `.sabia/planejamento/requisitos/`, ou os itens abertos do `backlog.md` (de aberto para fechado).

**Troca de um sistema antigo que tem a extração do Reversa** (a linha Documentação do legado do `.sabia/sabia.md`, ou a
pasta que a pessoa disser) → passo `origem-reversa`. Um documento do projeto novo, se há, complementa a extração: leia-o
por aqui antes.

**Atualização de versão** (veio da `sa-planejamento.atualizacao`): a fonte é a seção Saltos do `<planejamento>/atualizacao.md`, já
aprovada. Não refaça o inventário: cada salto é um épico, com as fatias dele, e siga ao passo `itens`. Decisão que ainda espera
confirmação vira linha da tabela Perguntas do rascunho, com o dono e as fatias que ela segura.

## Faça

1. Leia a fonte **inteira**. Grande demais para uma leitura: por partes, sem pular.
2. Mostre o inventário, uma linha por entrega ou requisito, com o lugar de onde saiu:

   ```
   | # | O que o texto pede | Fonte |
   |---|---|---|
   | 1 | o fornecedor se cadastra pelo CNPJ | seção 2.1 |
   ```

3. Separe o que o texto deixa em aberto ou se contradiz: cada ponto é uma pergunta com recomendação, numa rodada só. O
   que ninguém sabe responder agora fica anotado, com o dono, e não vira item inventado.
4. Com os requisitos já escritos, o inventário é um requisito por linha, com o id na Fonte. Cada um acaba num item, e o item
   numa release: o `sabia projeto` avisa o que ficou de fora.
5. Numa lista ou planilha, cada linha é um item, e a coluna de dependência, se há, vira o Depende de.

## Saída

O inventário confirmado pela pessoa → passo `itens`. Migração pela extração → passo `origem-reversa`.
