---
{"resumo": "Assumir a tarefa num passo só: quem pega confirma o tamanho, a trilha, a autonomia, o nome da branch e, com ELM, se cria o item."}
---
## Entrada

O item conferido, a ficha (Regras, Cenários `CT-nn`, artefatos afetados), o código do trecho tocado e as chaves
`prefixo_branch` e `elm` do `agentes.json`.

## Faça

**Volta da virada** (branch `<id>` publicada): tamanho, trilha e autonomia são os já escolhidos (Trilha e Autonomia do
`status.md`; no trivial, a do loop do item, `npx sabia loop mostrar <id> --json`, e sem ele nesta máquina, confirme
só a autonomia): mostre e siga.

Senão, leia o código do trecho tocado e mostre, de uma vez, as escolhas abaixo com a recomendação; quem pega confirma ou
corrige. Vale para qualquer autonomia: a IA autopilot só começa depois do passo `seguir`, e até lá as perguntas seguem com a pessoa.
Em cada escolha, mostre a recomendada e as outras opções, com o que muda em cada uma:

1. **Tamanho**: o triado (`P` = horas · `M` ≈ 1 dia · `G` = 2–3 dias, chave `tamanhos` do `acordos.json`). O corrigido
   vai à linha do `backlog.md` no commit da atribuição.
   - **Maior que G** → vira épico, sem branch: pelo passo `gravar`, nasce a linha `ep-nn` (tipo `épico`, status
     `a-moldar`, `obs` `veio de ft-nnn`) e a FT fica `cancelada` com `obs` `virou ep-nn`, num commit só. Com ELM,
     ofereça cancelar a tarefa (`sa-elm.finalizar`). Ofereça "seguir para o pitch?" e termine.
2. **Trilha**:
   - `trivial` — mudança pequena sem artefatos afetados: nenhum arquivo de spec, tudo no MR;
   - `rapida` — mudança pequena com artefatos afetados, ou que pede um plano curto;
   - `completo` — desenho novo ou risco.
   Com artefatos afetados a trilha nunca é `trivial`: o delta é obrigatório.
   **Trilha e tamanho andam juntos**: `trivial` e `rapida` são sempre `P`; `completo` é `M` ou `G`. Recomende a
   trilha pelo tamanho (`P` → `trivial` ou `rapida`; `M` e `G` → `completo`). A pessoa escolheu um par que não fecha
   → mostre a regra e peça para corrigir o tamanho ou a trilha antes de seguir.
3. **Autonomia** (quem codifica), gravada com o mesmo nome. A recomendada é a `autonomia` do
   `.sabia/local/perfil.json` (`npx sabia perfil --json`); quem pega confirma ou troca:
   - `IA supervisionada` — o `sa-desenvolvedor` na sessão da pessoa;
   - `IA autopilot` — a sessão segue sozinha na worktree `.sabia/local/wt/<id>` até o MR aberto, pela recomendação de
     cada passo, e para com "precisa da pessoa" no que não pode decidir; a pessoa fica livre na branch base;
   - `manual` — só a geração do código-fonte é da pessoa; `status.md`, branch e plano seguem como sempre.
   A autonomia vale até o fim da tarefa: não troca no meio.
4. **Branch**: o nome sugerido, `<prefixo><id>-<slug>`, com o id completo (com a sigla) em minúsculas e o prefixo
   do tipo do item no `prefixo_branch` do `agentes.json`: `fatia`, `bug` ou, no bug de prioridade `crítica`,
   `urgente` (ex.: `feature/cor-ft-031-…`, `bugfix/cor-ft-032-…` e `hotfix/cor-ft-033-…`). A branch da correção
   urgente também sai da branch base. Quem pega pode trocar o slug; o prefixo e o id são os do projeto.
5. **ELM** (só com a chave `elm`): a pergunta é do passo `elm`, depois da branch criada.
6. **Repositórios** (só com a seção Repositórios no `sabia.md`): os que o item toca, propostos pela ficha (Regras, Cenários, artefatos afetados)
   e pelo código lido. Mais de um → a trilha não é `trivial`. O plano ainda pode acrescentar ou tirar um.

## Saída

Todas as escolhas confirmadas → passo `atribuicao`.

## Pare se

- Maior que G: vira épico, sem branch (a saída passa ao pitch).
- Escolhas sem a confirmação de quem pega → pare sem gravar nada.
