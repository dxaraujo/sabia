---
{"resumo": "Roda o CLI com -y: instalar, atualizar, remover ou baixar os do projeto."}
---
## Entrada

Os toolkits escolhidos no passo `listar`, ou "baixar os toolkits do projeto".

## Faça

Na raiz do projeto, um comando por vez, mostrando a saída:

| Pedido | Comando |
|---|---|
| instalar | `npx sabia toolkits instalar <nome>[@versão] … -y` |
| atualizar | `npx sabia toolkits atualizar [<nome> …] -y` |
| remover | `npx sabia toolkits remover <nome> … -y` |
| baixar os do projeto | `npx sabia toolkits instalar -y` (sem nome: baixa as versões que o `agentes.json` usa, sem mudar nada nele) |

O CLI baixa para `~/.sabia/toolkits/<nome>/<versão>/` (com as skills da receita, quando a fonte é outra), liga cada
skill aos agentes pelos papéis, preenche `toolkits` e `passos` do `agentes.json` e regenera os agentes e as seções do
`sabia.md`. Avisos do CLI vão para o cartão T3.

## Saída

Feito → passo `resultado`. O CLI recusou (manifesto inválido, `requer` acima do Sabiá instalado, detecção que não casa
num toolkit pedido pelo nome) → mostre a mensagem e volte ao passo `listar`.

## Pare se

- Nunca edite à mão o `agentes.json`, os agentes nem as seções geradas do `sabia.md`: quem escreve é o CLI.
