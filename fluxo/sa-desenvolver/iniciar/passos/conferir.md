---
{"resumo": "Junta os avisos (sprint, ficha, precedência, WIP) para a lista do assumir, sem perguntar, e confere se os requisitos estão livres."}
---
## Entrada

O item da entrada comum (fatia ou bug, sem branch `<id>` publicada ou com a branch que voltou na virada), a linha dele no `backlog.md` da branch base, o
`sprint-<nn>.md` aberto (o de maior chave), o `acordos.json` e a ficha `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json`.

## Faça

Sprint, ficha e WIP só avisam: os avisos abrem a lista do passo `assumir`, e o "ok" de lá cobre todos. Aqui nada se pergunta.

1. **Sprint ou urgente.** O item tem linha no `sprint-<nn>.md` aberto com Trabalho `desenvolvimento` → segue. Fora
   da sprint com prioridade `crítica` → é urgente, pela `classes_de_servico` do `acordos.json`, sem aprovação do P.O.; a
   linha da sprint nasce no passo `atribuicao`. Fora da sprint sem `crítica` → aviso "não
   está na sprint"; a linha também nasce lá. No modo kanban não há sprint: todo item pode ser puxado; se há `elegivel` acima dele
   no `backlog.md`, diga quais no aviso. A linha no `kanban.md` nasce no passo `atribuicao`.
2. **Ficha.** Status `elegivel` → segue. Status `aceita` (a ficha ainda não foi aprovada) → aviso com o que falta nela,
   recomendando a `sa-refinar.detalhar` antes.
   **Precedência.** A coluna `depende de` do item tem alguém que ainda não terminou → aviso "<id> espera <ids>", com o status de
   cada um.
3. **WIP.** Conte pela chave `wip` do `acordos.json` (`em-andamento`, com o impedido que veio dele; `em-revisao` vem do MR aberto) e os
   MRs parados. Acima do limite → aviso, recomendando destravar antes (revisar um MR); o item urgente pode passar o WIP em 1.
4. **Requisito com outra fatia.** O `npx sabia requisitos situacao <id>` mostra um que esta muda em desenvolvimento em outra → ela não
   começa: diga com quem está e ofereça outro item. O só citado não segura nada.
5. **Registro publicado.** `git fetch` e confira que a linha do item e a ficha estão em `origin/<branch_base>`. Só no local →
   diga que ele vai junto com o push da atribuição. Sem remoto, vale a branch base local.

## Pare se

- Requisito a mudar com outra fatia: libera com o MR dela mesclado, ou se ela for cancelada ou voltar ao backlog.
