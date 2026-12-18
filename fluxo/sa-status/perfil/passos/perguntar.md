---
{"resumo": "Mostra numa tabela numerada o usuário, as equipes, a ativa e a autonomia, com a recomendada e de onde veio; a pessoa confirma ou corrige."}
---
## Entrada

O perfil lido (ou nenhum), as equipes do projeto e o pedido.

## Faça

Mostre de uma vez, numa tabela numerada, os quatro campos com o valor recomendado e de onde ele veio. Com o perfil
gravado, o recomendado é o que está nele.

| # | Campo | Recomendado | De onde |
|---|---|---|---|
| 1 | `usuario` | o `sugestao.usuario` do `npx sabia perfil --json` | o e-mail do git (`user.email` antes do `@`, ou o `user.name`) procurado nos `equipe.json`; o `sugestao.de` diz o que o git deu |
| 2 | `equipes` | o `sugestao.equipes`: as equipes cujo `equipe.json` tem esse `usuario` ativo | os `equipe.json` do projeto |
| 3 | `ativa` | a que o pedido disse; com uma equipe só, ela | o pedido |
| 4 | `autonomia` | `IA supervisionada` | padrão |

Na autonomia, mostre as três opções com o que muda: `IA supervisionada` (o `sa-desenvolvedor` codifica na sua sessão
e pergunta a você), `IA autopilot` (o mesmo fluxo, numa worktree `.sabia/local/wt/<id>`: onde perguntaria, o agente
decide pela recomendação e registra em Desvios) e `manual` (você escreve o código; o resto do fluxo segue igual). Diga que ela é só a recomendada: ao assumir cada tarefa, você confirma ou troca.

Com várias equipes e sem pista no pedido, a `ativa` não tem recomendada: pergunte qual. A pessoa responde `ok` ou
`<n>: <valor>`. O `usuario` fora de todo `equipe.json` → avise que as skills que pedem um papel vão recusar até a
inclusão na equipe (`sa-planejamento.inicial`).

## Saída

Os quatro campos confirmados → passo `gravar`.

## Pare se

Sem resposta → nada é gravado. Chamado por outra skill → diga que ela não segue sem o perfil.
