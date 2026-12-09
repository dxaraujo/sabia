---
{"resumo": "Confere 1 aprovação vigente de um desenvolvedor ≠ autor e a validação verde no último commit (o pipeline, se o projeto declara CI; senão, a suíte local)."}
---
## Entrada

O MR lido e o `equipe.json`.

## Faça

1. Uma aprovação vigente (no último commit) de alguém com `desenvolvedor` no `equipe.json` e `usuario` ≠ autor do
   MR.
2. Validação verde no último commit da branch: com CI declarado no `.sabia/sabia.md`, o pipeline, lido pelo MCP do
   CI; sem CI, a suíte completa verde na Evidência do MR (a saída do validar).
3. Com ELM: todo arquivo de `elm/` da fatia com `status: stable` e `verified`, na branch base, e o delta igual a ele.
   Arquivo em rascunho, desatualizado por decisão nova ou só na branch da fatia → não há merge: diga os ids e quem
   aprova (os especificadores do `equipe.json`).
4. Falta algo → diga o que falta (quem pode aprovar: o dono no `CODEOWNERS` e os desenvolvedores do `equipe.json`).

## Saída

Aprovado e verde → passo `merge`.

## Pare se

- Falta a aprovação ou o CI verde.
- Com ELM, arquivo de `elm/` da fatia sem aprovação ou fora da branch base.
