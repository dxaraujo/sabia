---
{"resumo": "Lê o perfil desta máquina e as equipes do projeto pelo npx sabia perfil --json."}
---
## Entrada

O pedido da pessoa, ou a chamada de outra skill que não achou o `.sabia/local/perfil.json`.

## Faça

1. Rode `npx sabia perfil --json`. Ele devolve `existe`, os campos do perfil (com `existe: true`), as
   `equipes_do_projeto` e, sem o perfil, a `sugestao` tirada do e-mail do git (`usuario`, `equipes` e `de`). Rode também `npx sabia equipes`, para mostrar o nome de cada sigla.
2. Perfil gravado e o pedido muda só a equipe ativa ("trabalhar na equipe pag") ou só a autonomia → leve a mudança
   direto ao passo `gravar`.

## Saída

Só a ativa ou só a autonomia, com o perfil gravado → passo `gravar`. Senão → passo `perguntar`.

## Pare se

O CLI respondeu com erro (projeto sem `.sabia/config/agentes.json` ou por atualizar) → mostre o erro e pare.
