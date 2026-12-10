---
{"resumo": "Confere quem revisa pelo equipe.json: booleana desenvolvedor; o autor do MR pode revisar, com a recomendação de que seja outro desenvolvedor."}
---
## Entrada

O item com o MR aberto (passo `entrada`) e o usuário da sessão, que é o usuário do GitLab.

## Faça

1. Procure a pessoa no `equipe.json` pelo `usuario`. Para revisar, ela precisa de `desenvolvedor = true`. Sem a
   booleana → diga quem pode: o `@dono` da área no `CODEOWNERS` (pelos arquivos do diff) e os desenvolvedores ativos
   do `equipe.json`.
2. A pessoa é o autor do MR (o autor sai do MR pelo `gitlab_obter_mr`; sem o MCP, a pessoa informa) → recomende uma
   vez: "o recomendado é a revisão de outro desenvolvedor (<dono no `CODEOWNERS` ou desenvolvedores do `equipe.json`,
   menos você>); deseja revisar o seu próprio MR mesmo assim?". Com o "sim", siga e marque a revisão como
   autorrevisão: a entrega diz no MR "revisado pelo próprio autor". Com o "não", diga quem pode e pare.

## Saída

A pessoa pode revisar → passo `ler`.

## Pare se

- A pessoa não tem a booleana `desenvolvedor` → a frase de quem pode e pare.
- A pessoa é o autor e prefere pedir a revisão a outro desenvolvedor.
