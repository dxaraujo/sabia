---
{"resumo": "Entrada: instalar, atualizar, remover ou baixar os toolkits do projeto, ou ver os que existem."}
---
## Entrada

Um pedido: "instalar o toolkit X", "atualizar os toolkits", "remover o toolkit X", "baixar os toolkits do projeto"
(quem clonou, ou o alerta "toolkit fora desta máquina" do painel), "quais toolkits existem?" ou "cadastrar o índice".

## Faça

1. Dentro de um agente `sa-*` → diga que roda na sessão sem agente, porque os agentes e o `agentes.json` são harness, e
   pare.
2. Sem `.sabia/config/agentes.json` → o projeto não está configurado: ofereça a `sa-setup.configurar`, que propõe os
   toolkits no passo `sa-setup.configurar.toolkits`.
3. Anote o pedido e o nome do toolkit, se veio.

## Saída

"Baixar os toolkits do projeto" → passo `aplicar`. Os demais → passo `indice`. Dentro de um agente ou sem
`agentes.json` → fim.

## Pare se

- Dentro de um agente `sa-*`: diga e pare.
