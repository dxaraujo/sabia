---
{"resumo": "Roda o CLI com -y: instalar, atualizar, remover ou trazer para o projeto."}
---
## Entrada

Os toolkits escolhidos no passo `listar`, ou "trazer os toolkits para o projeto".

## Faça

Na raiz do projeto, um comando por vez, mostrando a saída:

| Pedido | Comando |
|---|---|
| instalar | `npx sabia toolkits instalar <nome>[@versão] … -y` |
| atualizar | `npx sabia toolkits atualizar [<nome> …] -y` |
| remover | `npx sabia toolkits remover <nome> … -y` |
| trazer para o projeto | `npx sabia toolkits instalar -y` (sem nome: copia para o projeto, na mesma versão, o toolkit que ainda aponta para a pasta do usuário ou cuja cópia sumiu; os demais já estão nele) |

O CLI baixa para o cache, `~/.sabia/toolkits/<nome>/<versão>/` (com as skills da receita, quando a fonte é outra), e
copia para o projeto: o manifesto em `.sabia/toolkits/<nome>/` e cada skill em `.agents/skills/<skill>/` (a skill que
o projeto já tem ali, de toolkit nenhum, faz o CLI recusar). Liga cada skill aos agentes pelos papéis, preenche `toolkits` e `passos` do `agentes.json` e regenera os agentes e as seções do
`sabia.md`. Avisos do CLI vão para o cartão T3.

## Saída

Feito → passo `resultado`. O CLI recusou (manifesto inválido, `requer` acima do Sabiá instalado, detecção que não casa
num toolkit pedido pelo nome) → mostre a mensagem e volte ao passo `listar`.

## Pare se

- Nunca edite à mão o `agentes.json`, os agentes nem as seções geradas do `sabia.md`: quem escreve é o CLI.
