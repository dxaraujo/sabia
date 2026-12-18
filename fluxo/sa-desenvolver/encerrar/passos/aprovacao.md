---
{"resumo": "Confere a aprovação vigente, recomendada de um desenvolvedor ≠ autor e nunca obrigatória, e a validação verde no último commit (o pipeline, se o projeto declara CI; senão, a suíte local)."}
---
## Entrada

O MR lido e o `equipe.json`.

## Faça

1. **Aprovação**, em todo item e em qualquer trilha: o recomendado é uma aprovação vigente (no último commit) de
   alguém com `desenvolvedor` no `equipe.json` e `usuario` ≠ autor do MR; ela não é obrigatória. Confira no GitLab: `gitlab_obter_mr(aprovacao=true)` devolve quem aprovou e a `fonte` — `api` é a aprovação do
   GitLab; `reacao` é o 👍 no MR, a convenção onde o GitLab não tem o botão Aprovar (CE 10.x). Diga quem aprovou e a
   fonte. Na `reacao`, 👍 com data anterior ao `atualizado_em` do MR → avise que pode ter entrado commit depois e
   pergunte se a aprovação vale. Sem o MCP, ou MCP sem o parâmetro, a pessoa confirma quem aprovou.
   Sem aprovação de outro desenvolvedor (`aprovado_por` vazio, ou só o autor) → recomende uma vez: "a revisão de
   outro desenvolvedor é recomendada (<dono no CODEOWNERS ou desenvolvedores do `equipe.json`>); deseja pedir antes
   do merge?". Com o "sim", diga quem pode revisar (`sa-revisar.mr`) e pare. Com o "não", o autor segue: a Evidência
   do MR precisa trazer a revisão e a verificação do agente, e anote no MR "merge sem revisão de outro desenvolvedor"
   (com o motivo, se a pessoa disser; no item urgente, "item urgente").
2. Validação verde no último commit da branch: com CI declarado no `.sabia/sabia.md`, o pipeline, lido pelo MCP do
   CI; sem CI, a suíte completa verde na Evidência do MR (a saída do validar).
3. Com ELM: todo arquivo de `elm/` da fatia com `status: stable` e `verified`, na branch base, e o delta igual a ele.
   Arquivo em rascunho, desatualizado por decisão nova ou só na branch da fatia → não há merge: diga os ids e quem
   aprova (os especificadores do `equipe.json`).
   Com mais de um repositório, os itens 1 e 2 são de cada MR, e o item 3 vale antes do merge de qualquer um.
4. Falta algo → diga o que falta (quem pode revisar: o dono no `CODEOWNERS` e os desenvolvedores do `equipe.json`).

## Saída

Aprovado e verde → passo `merge`.

## Pare se

- Falta o CI verde.
- Sem aprovação de outro desenvolvedor, a Evidência do MR não traz a revisão e a verificação do agente.
- A pessoa preferiu pedir a revisão antes do merge.
- Com ELM, arquivo de `elm/` da fatia sem aprovação ou fora da branch base.
