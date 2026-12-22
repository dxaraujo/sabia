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
4. **Migração.** O item é o da linha `**Virada:**` do `<planejamento>/cobertura.md` → rode `npx sabia reversa batimento` e mostre: a
   virada só fecha com toda regra provada, fora do projeto ou com exceção. A exceção é linha da tabela Exceções do
   `cobertura.md`, aceita por quem tem `produto`, com o motivo; ofereça registrá-la, nunca a decida. Na atualização de versão, a linha
   e a tabela ficam no `mapa-migracao.md`, e o que falta aparece em Entregas, no `npx sabia painel`.
5. Falta algo → diga o que falta (quem pode revisar: o dono no `CODEOWNERS` e os desenvolvedores do `equipe.json`).

## Pare se

- Falta a validação verde (o CI verde).
- Sem outro revisor, e a Evidência do MR sem a revisão e a verificação do agente.
- A pessoa pede a revisão antes do merge.
- O item é a virada da migração, e o `npx sabia reversa batimento` aponta regra sem prova.
- Com ELM, arquivo de `elm/` da fatia sem aprovação ou fora da branch base.
