---
{"resumo": "Lê o MR pelo gitlabpr: aberto, sem Draft e sem conflito."}
---
## Entrada

O link do MR no `status.md` (no trivial, a branch `<id>`).

## Faça

1. `gitlab_obter_mr` pelo link (no trivial, `gitlab_listar_mrs` pela branch). Sem o MCP, a pessoa confere na UI e
   diz o estado.
   Com mais de um repositório, o de cada linha da tabela Repositórios do `status.md`, e mostre a lista: `<repositório> · !<iid> · aberto |
   mesclado | fechado`. Quem diz se entrou é o GitLab, não o Estado gravado.
2. Precisa estar aberto, sem Draft e sem conflito.
3. Conflito → passe à `sa-desenvolver.codificar` (retrabalho), que lê o conflito no MR. Não grave o `status.md`: ele
   está na branch `<id>`, e este fluxo roda na branch base.

## Saída

MR aberto e limpo → passo `aprovacao`.

## Pare se

- Conflito com a branch base → o retrabalho (a saída passa à `sa-desenvolver.codificar`).
- Com mais de um repositório, uma linha da tabela sem MR → diga qual e volte à `sa-desenvolver.codificar`.
- Fechado sem merge → avise e pare.
- Draft: o autor ainda não pediu revisão → diga isso e pare.
