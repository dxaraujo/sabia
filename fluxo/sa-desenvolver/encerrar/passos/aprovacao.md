---
{"resumo": "Confere 1 aprovação vigente de um desenvolvedor ≠ autor (no item urgente, só sugerida) e a validação verde no último commit (o pipeline, se o projeto declara CI; senão, a suíte local)."}
---
## Entrada

O MR lido e o `equipe.json`.

## Faça

1. **Item urgente** (prioridade `crítica` no `backlog.md`), em qualquer trilha: a revisão por outro desenvolvedor é
   sugerida, não obrigatória. Sem aprovação no MR → sugira a revisão uma vez ("item urgente: a revisão de outro
   desenvolvedor é recomendada; deseja pedir antes do merge?"); com o "não", siga para o item 2 e anote no MR
   "merge sem revisão: item urgente". A Evidência do MR precisa trazer a revisão e a verificação do agente. Com
   aprovação, registre quem aprovou, como nos outros itens.
   **Demais itens**: uma aprovação vigente (no último commit) de alguém com `desenvolvedor` no
   `equipe.json` e `usuario` ≠ autor do MR. Confira no GitLab: `gitlab_obter_mr(aprovacao=true)` devolve quem aprovou e a `fonte` — `api` é a aprovação do
   GitLab; `reacao` é o 👍 no MR, a convenção onde o GitLab não tem o botão Aprovar (CE 10.x). Diga quem aprovou e a
   fonte. Na `reacao`, 👍 com data anterior ao `atualizado_em` do MR → avise que pode ter entrado commit depois e
   pergunte se a aprovação vale. `aprovado_por` vazio → não há aprovação: peça ao revisor o 👍 no MR. Sem o MCP, ou
   MCP sem o parâmetro, a pessoa confirma quem aprovou.
2. Validação verde no último commit da branch: com CI declarado no `.sabia/sabia.md`, o pipeline, lido pelo MCP do
   CI; sem CI, a suíte completa verde na Evidência do MR (a saída do validar).
3. Com ELM: todo arquivo de `elm/` da fatia com `status: stable` e `verified`, na branch base, e o delta igual a ele.
   Arquivo em rascunho, desatualizado por decisão nova ou só na branch da fatia → não há merge: diga os ids e quem
   aprova (os especificadores do `equipe.json`).
4. Falta algo → diga o que falta (quem pode aprovar: o dono no `CODEOWNERS` e os desenvolvedores do `equipe.json`).

## Saída

Aprovado e verde → passo `merge`.

## Pare se

- Falta o CI verde; em item que não é urgente, falta a aprovação.
- No item urgente sem aprovação, a Evidência do MR não traz a revisão e a verificação do agente.
- Com ELM, arquivo de `elm/` da fatia sem aprovação ou fora da branch base.
