---
{"resumo": "Confere sprint ou urgente, DoR, WIP, trava de artefato e o registro publicado na branch base antes de assumir."}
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
2. **DoR.** Status `elegivel` → segue. Status `aceita` (ainda não refinado) → mostre o que falta no checklist DoR da
   ficha e ofereça a `sa-refinar.detalhar`. Só siga com o "sim" de quem puxa.
   **Precedência.** A coluna `depende de` do item tem alguém que ainda não terminou → "<id> espera <ids>": mostre o status de
   cada um e só siga com o "sim" de quem puxa.
3. **WIP.** Conte o WIP pela chave `wip` do `acordos.json` com os valores de status (`em-andamento`, contando o impedido que veio
   de `em-andamento`; `em-revisao` é derivado do MR aberto) e os MRs parados. Acima do limite → mostre e recomende destravar antes (revisar um MR). Não trava; o item urgente pode passar o WIP em 1.
4. **Trava de artefato.** Só com ELM. Um `<sigla>-<id>` com `altera` ou `exclui` nos artefatos afetados da ficha está no `elm/` de
   outra fatia que não está `cancelada` nem com `Publicação: publicada` (a que gravou o `elm/` primeiro tem a
   precedência) → "FT-<x> tem o mesmo `<sigla>-<id>`; espere ela ser publicada ou cancelada" e pare.
5. **Registro publicado.** `git fetch` e confira que a linha do item e a ficha estão em `origin/<branch_base>`. Só no local →
   peça antes o push pelo passo `gravar`. Sem remoto, vale a branch base local.

## Pare se

- Fora da sprint sem prioridade `crítica` (só no `scrum`).
- `aceita` sem o "sim" de quem puxa: refinar antes (a saída leva ao refinamento).
- Trava de artefato.
- Registro só local sem o push.
