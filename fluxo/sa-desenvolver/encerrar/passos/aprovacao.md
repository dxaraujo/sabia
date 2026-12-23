---
{"resumo": "Confere a aprovação vigente, recomendada de um desenvolvedor ≠ autor e nunca obrigatória, e a validação verde no último commit (o pipeline, se o projeto declara CI; senão, a suíte local)."}
---
## Entrada

O MR lido e o `equipe.json`.

## Faça

1. **Aprovação**, em todo item: a recomendada, não obrigatória, é a vigente (no último commit) de alguém com
   `desenvolvedor` que não é o autor. `gitlab_obter_mr(aprovacao=true)` devolve quem aprovou e a `fonte`: `api` (o botão
   Aprovar) ou `reacao` (o 👍 no MR, onde não há o botão). Diga os dois. 👍 anterior ao `atualizado_em` do MR → avise que
   pode ter entrado commit depois e pergunte se vale. Sem o MCP, a pessoa confirma quem aprovou.
   Sem ela (`aprovado_por` vazio, ou só o autor) → a Evidência do MR precisa trazer a revisão e a verificação do agente. A pessoa já
   escolheu seguir sem a revisão no `sa-desenvolver.codificar.avisar` → não recomende de novo. Senão, a recomendação vai na pergunta do
   passo `merge`, com quem pode revisar (o dono no CODEOWNERS ou os desenvolvedores do `equipe.json`). Com o merge, anote no MR
   "merge sem revisão de outro desenvolvedor" (com o motivo, se a pessoa disser; no item urgente, "item urgente").
2. Validação verde no último commit da branch: com CI declarado no `.sabia/sabia.md`, o pipeline, lido pelo MCP do
   CI; sem CI, a suíte completa verde na Evidência do MR (a saída do validar).
3. **Requisitos**, por `npx sabia requisitos situacao <id>`, na branch base. Falta aprovar, ou uma decisão nova o desatualizou → é aviso: vai
   na pergunta do passo `merge`, com os ids e quem aprova. A pessoa da sessão tem `especificador` ou `produto` → ofereça aprovar ali. Com
   o merge assim mesmo, ele fica pendente com a fatia e vai ao oficial quando for aprovado (`sa-especificar.elm`).
   Com mais de um repositório, os itens 1 e 2 são de cada MR.
4. **Migração e atualização de versão.** O item é o da linha `**Virada:**` do `<planejamento>/cobertura.md` (na atualização de versão, do
   `mapa-migracao.md`) → rode `npx sabia reversa batimento` e mostre: a virada só fecha com toda regra, ou todo cenário, com prova, fora do
   projeto ou com exceção. A exceção é linha da tabela Exceções do mesmo arquivo, aceita por quem tem `produto`, com o motivo; ofereça
   registrá-la, nunca a decida.

## Pare se

- Falta a validação verde (o CI verde).
- Sem outro revisor, e a Evidência do MR sem a revisão e a verificação do agente.
- A pessoa pede a revisão antes do merge → diga quem pode (`sa-revisar.mr`).
- O item é a virada da migração, e o `npx sabia reversa batimento` aponta regra ou cenário sem prova.
