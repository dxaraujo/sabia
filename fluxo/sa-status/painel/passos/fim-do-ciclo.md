---
{"resumo": "No último dia da sprint ou depois: abertos para a virada, review e retrospectiva pendentes."}
---
## Entrada

A sprint aberta.

## Faça

No modo kanban, só a parte do `roadmap.md`. No último dia da sprint, ou depois: `<n> itens em aberto → a virada pergunta no próximo planejamento
(sa-planejamento.sprint)`. Mostre também a `sa-planejamento.review`, se a `## Review` está vazia, e a
`sa-planejamento.retrospectiva`, se a `## Retro` está vazia. Com `roadmap.md`, em qualquer dia: a release em curso
(`npx sabia roadmap --json`: os objetivos, `<x> de <y> itens`, o Fim e a previsão) e cada release ou sub-release
`atrasada` ou `em risco`, com a `sa-planejamento.inicial` para replanejar.
No escopo `fechado` com `cronograma.md`, também os `atrasados` de `npx sabia cronograma --abrir --json`; havendo, ofereça
refazer o cronograma (`sa-planejamento.projeto`).
Na migração (há `cobertura.md` ou `atualizacao.md`): os pontos de `npx sabia reversa sincronia`, cada um com o que fazer, e a aba
Migração do `npx sabia painel` para ver o andamento.
