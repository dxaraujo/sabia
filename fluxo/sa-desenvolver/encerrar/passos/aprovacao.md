---
{"resumo": "Confere a aprovação vigente, recomendada de um desenvolvedor ≠ autor e nunca obrigatória, e a validação verde no último commit (o pipeline, se o projeto declara CI; senão, a suíte local)."}
---
## Entrada

O MR lido, o `equipe.json` e, na fatia, a ficha `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json` (a `verificacao`).

## Faça

1. **Aprovação**, em todo item: a recomendada, não obrigatória, é a vigente (no último commit) de alguém com
   `desenvolvedor` que não é o autor. `gitlab_obter_mr(aprovacao=true)` devolve quem aprovou e a `fonte`: `api` (o botão
   Aprovar) ou `reacao` (o 👍 no MR, onde não há o botão). Diga os dois. 👍 anterior ao `atualizado_em` do MR → avise que
   pode ter entrado commit depois e pergunte se vale. Sem o MCP, a pessoa confirma quem aprovou.
   Sem ela (`aprovado_por` vazio, ou só o autor) → vale a revisão e a verificação do agente na Evidência do MR; sem elas também, 🔴
   "ninguém revisou este MR, nem o agente" (item 5). A pessoa já
   escolheu seguir sem a revisão no `sa-desenvolver.codificar.avisar` → não recomende de novo. Senão, a recomendação vai na pergunta do
   passo `merge`, com quem pode revisar (o dono no CODEOWNERS ou os desenvolvedores do `equipe.json`). Com o merge, anote no MR
   "merge sem revisão de outro desenvolvedor" (com o motivo, se a pessoa disser; no item urgente, "item urgente").
   Fatia com `verificacao: reforçada` na ficha: a revisão é dupla, a do MR (`sa-revisar.mr`) e a revisão humana (a homologação, o 🔎
   da revisão humana no MR). Sem aprovação vigente (`aprovado_por` vazio) → 🔴 "sem a revisão do MR": a do agente não vale no lugar
   dela; sem o 🔎 da revisão humana → 🔴 "sem a segunda revisão, a homologação", salvo na fatia de paridade, em que o lote de paridade
   próprio (os cenários da fatia na Verificação do agente) vale no lugar dela. A escolha no `avisar` não tira esses 🔴.
2. Validação verde no último commit da branch: com CI declarado no `.sabia/sabia.md`, o pipeline, lido pelo MCP do
   CI; sem CI, a suíte completa verde na Evidência do MR (a saída do validar). Vermelha, correndo ou sem resultado → 🔴 (item 5), com o que
   falhou: o job ou os testes, e se já falhava na branch base.
3. **Requisitos**, por `npx sabia requisitos situacao <id>`, na branch base. Falta aprovar, ou uma decisão nova o desatualizou → é aviso: vai
   na pergunta do passo `merge`, com os ids e quem aprova. A pessoa da sessão tem `especificador` ou `produto` → ofereça aprovar ali. Com
   o merge assim mesmo, ele fica pendente com a fatia e vai ao oficial quando for aprovado (`sa-especificar.elm`).
   Com mais de um repositório, os itens 1 e 2 são de cada MR.
4. **Migração e atualização de versão.** O item é o da linha `**Virada:**` do `<planejamento>/cobertura.md` (na atualização de versão, do
   `cenarios.md`) → rode `npx sabia reversa batimento` e mostre o farol e a lista inteira, do mais grave para o menos. 🟢 → siga. 🟡 ou 🔴 → nada
   impede a virada: na pergunta do passo `merge`, diga o que a pessoa aceita ("Aceito virar com 21 regras sem garantia") e pergunte o motivo,
   que é opcional. Nunca aceite por ela. Com o "sim", o passo `concluir` registra o desvio.
5. **O que falta não impede o merge.** Junte os 🔴 dos itens 1 e 2, do mais grave para o menos, e leve ao passo `merge` com o que resolveria
   (esperar o CI, corrigir, pedir a revisão). Quem decide é a pessoa; nunca aceite por ela.

## Pare se

- A pessoa pede a revisão antes do merge → diga quem pode (`sa-revisar.mr`).
