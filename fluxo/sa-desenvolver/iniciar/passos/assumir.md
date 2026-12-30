---
{"resumo": "Assumir a tarefa num passo só: quem pega confirma o tamanho, a trilha, a autonomia, o nome da branch e, com os itens no ELM, se cria o item."}
---
## Entrada

O item conferido e os avisos do passo `conferir`, a ficha (Regras, artefatos afetados) e o `.feature` (os cenários `CT-nnn`), o código do trecho tocado e as chaves
`prefixo_branch` e `elm` do `agentes.json`.

## Faça

**Volta da virada** (branch `<id>` publicada): tamanho, trilha e autonomia são os já escolhidos (Trilha e Autonomia do
`status.json`; no trivial, a do loop do item, `npx sabia loop mostrar <id> --json`, e sem ele nesta máquina, confirme
só a autonomia): mostre e siga.

Senão, leia o código do trecho tocado e mostre, de uma vez, os avisos do `conferir` e as escolhas abaixo com a recomendação; quem pega confirma ou
corrige:

1. **Tamanho**: o triado (`P` em horas, `M` e `G` em dias: a chave `tamanhos` do `acordos.json`). O corrigido
   vai à linha do `backlog.md` no commit da atribuição.
   - **Maior que G** → vira épico, sem branch: pelo passo `gravar`, nascem a linha `ep-nn` (tipo `épico`, status
     `a-moldar`, `obs` `veio de ft-nnn`) e a ficha dele, pela regra "Item que vira épico" do passo `cadastro`, e a FT fica `cancelada` com `obs` `virou ep-nn`, num commit só. Com os itens no ELM,
     ofereça cancelar a tarefa (`sa-elm.finalizar`). Ofereça "seguir para o pitch?" e termine.
2. **Trilha**:
   - `trivial` — mudança pequena, nunca com artefatos afetados: nenhum arquivo de spec, tudo no MR;
   - `rapida` — mudança pequena com artefatos afetados, ou que pede um plano curto;
   - `completo` — desenho novo ou risco.
   **Trilha e tamanho andam juntos**: `trivial` e `rapida` são sempre `P`; `completo` é `M` ou `G`. Par que não fecha →
   mostre a regra e peça para corrigir. Na migração com a `migration/` (a ficha tem `tipo_fatia`), a P vai na `rapida`, nunca
   `trivial`: ela sempre altera um requisito.
3. **Autonomia** (quem codifica), gravada com o mesmo nome. A recomendada é a `autonomia` do
   `.sabia/local/perfil.json` (`npx sabia perfil --json`); quem pega confirma ou troca:
   - `IA supervisionada` — o `sa-desenvolvedor` na sessão da pessoa;
   - `IA autopilot` — a sessão segue sozinha na worktree `.sabia/local/wt/<id>` até o MR aberto, pela recomendação de
     cada passo, e para com "precisa da pessoa" no que não pode decidir; a pessoa fica livre na branch base;
   - `manual` — só a geração do código-fonte é da pessoa; `status.json`, branch e plano seguem como sempre.
4. **Branch**: o nome sugerido, `<prefixo><id>-<slug>`, com o id completo (com a sigla) em minúsculas e o prefixo
   do tipo do item no `prefixo_branch` do `agentes.json`: `fatia`, `bug` ou, no bug de prioridade `crítica`,
   `urgente` (ex.: `feature/cor-ft-031-…`, `bugfix/cor-ft-032-…` e `hotfix/cor-ft-033-…`). A urgente
   também sai da branch base. Quem pega pode trocar o slug; o prefixo e o id são os do projeto.
5. **Repositórios** (só com a seção Repositórios no `sabia.md`): os que o item toca, propostos pela ficha (Regras, Cenários, artefatos afetados)
   e pelo código lido. Mais de um → a trilha não é `trivial`. O plano ainda pode acrescentar ou tirar um.
6. **ELM**, só com os itens de trabalho nele: "incluo <id> no ELM, com a tarefa DEV no seu nome?".
7. **Publicar**: "publico a branch e a atribuição?" (recomendado: sim).

O "ok" cobre tudo o que a lista disse, os avisos inclusive: a atribuição, a branch, os push, o rebase na branch base e o MR dela até o fim, e seguir para o
próximo passo. Nada disso se pergunta de novo; o merge, sim.

## Pare se

- Maior que G: vira épico.
- `aceita`, e quem pega prefere refinar antes → `sa-refinar.detalhar`.
- Escolhas sem a confirmação de quem pega → pare sem gravar nada.
