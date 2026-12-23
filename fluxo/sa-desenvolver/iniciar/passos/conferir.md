---
{"resumo": "Confere sprint ou urgente, ficha aprovada, WIP, se os requisitos estão livres e o registro publicado na branch base antes de assumir."}
---
## Entrada

O item da entrada comum (fatia ou bug, sem branch `<id>` publicada ou com a branch que voltou na virada), a linha dele no `backlog.md` da branch base, o
`sprint-<nn>.md` aberto (o de maior chave), o `acordos.json` e a ficha `<planejamento>/fatias/ft-nnn-<slug>.md`.

## Faça

1. **Sprint ou urgente.** O item tem linha no `sprint-<nn>.md` aberto com Trabalho `desenvolvimento` → segue. Fora
   da sprint com prioridade `crítica` → é urgente, pela `classes_de_servico` do `acordos.json`, sem aprovação do P.O.; a
   linha da sprint nasce no passo `atribuicao`. Fora da sprint sem `crítica` → "não está na sprint; o reabastecimento é do
   P.O. (`sa-planejamento.sprint`)" e pare. No modo kanban não há sprint: todo item pode ser puxado; se há `elegivel` acima dele
   no `backlog.md`, mostre quais e siga com o "sim". A linha no `kanban.md` nasce no passo `atribuicao`.
2. **Ficha.** Status `elegivel` → segue. Status `aceita` (a ficha ainda não foi aprovada) → diga o que falta nela e
   ofereça a `sa-refinar.detalhar`. Só siga com o "sim" de quem puxa.
   **Precedência.** A coluna `depende de` do item tem alguém que ainda não terminou → "<id> espera <ids>": mostre o status de
   cada um e só siga com o "sim".
3. **WIP.** Conte pela chave `wip` do `acordos.json` (`em-andamento`, com o impedido que veio dele; `em-revisao` vem do MR aberto) e os
   MRs parados. Acima do limite → mostre e recomende destravar antes (revisar um MR). Não trava; o item urgente pode passar o WIP em 1.
4. **Requisito com outra fatia.** O `npx sabia requisitos situacao <id>` mostra um que esta muda em desenvolvimento em outra → ela não
   começa: diga com quem está e ofereça outro item. O só citado não segura nada.
5. **Registro publicado.** `git fetch` e confira que a linha do item e a ficha estão em `origin/<branch_base>`. Só no local →
   peça antes o push pelo passo `gravar`. Sem remoto, vale a branch base local.

## Pare se

- Fora da sprint sem prioridade `crítica` (só no `scrum`).
- `aceita` sem o "sim" de quem puxa.
- Requisito a mudar com outra fatia: libera com o MR dela mesclado, ou se ela for cancelada ou voltar ao backlog.
- Registro só local sem o push.
