---
{"fluxo": "encerrar", "dono": "sa-desenvolvedor",
 "quando": ["MR com CI verde, aprovado por outro desenvolvedor (o recomendado) ou pelo próprio autor: merge, concluida na branch base, épico concluido na última fatia, archive da spec, worktree e o resumo do loop do item", "mergeia a ft-031", "o MR da ft-031 foi aprovado", "MR mergeado", "fecha a ft-031"],
 "travas_gerais": ["sim-da-pessoa", "sem-force", "elm-pela-sa-elm", "elm-aprovado-no-merge"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "nao", "saidas": {"concluida com a spec por arquivar": "archive", "concluida com a spec já arquivada, ou trivial": "worktree", "MR já mergeado (auto-merge ou UI), todos eles no item em mais de um repositório": "conferir"}},
   {"id": "ler-mr", "saidas": {"conflito com a branch base: retrabalho": "→ sa-desenvolver.codificar", "uma linha da tabela sem MR": "→ sa-desenvolver.codificar", "fechado sem merge": "fim", "Draft: o autor ainda não pediu revisão": "fim"}},
   {"id": "aprovacao", "travas": ["revisao-independente", "pr-lido-por-pessoa"], "saidas": {"falta a validação verde": "fim", "sem outro revisor e sem a revisão e a verificação do agente na Evidência": "fim", "a pessoa pede a revisão antes do merge": "fim", "arquivo de elm/ sem aprovação ou fora da branch base": "fim", "a virada da migração com regra sem prova": "fim"}},
   {"id": "merge", "saidas": {"sem o sim ao merge": "fim", "a branch está atrás da base num projeto fast-forward ou semi-linear: rebase no retrabalho": "→ sa-desenvolver.codificar"}},
   {"id": "conferir", "saidas": {"não mergeado": "fim", "falta o MR de outro repositório": "fim"}},
   {"id": "concluir", "saidas": {"a gravação na branch base parou": "fim"}},
   {"id": "finalizar", "chama": "sa-elm.finalizar"},
   {"id": "archive", "chama": "sa-especificar.archive"},
   {"id": "worktree"},
   {"id": "seguir", "saidas": {"seguir para a próxima": "→ sa-desenvolver.iniciar", "sem o sim": "fim"}},
   {"id": "gravar", "de": "commit-na-branch-base"}
 ]}
---
# Encerrar — merge e fechamento

O autor mergeia o MR aprovado por um desenvolvedor que não é ele, com o CI verde. Depois: `concluida` na branch base (e
`concluido` no épico, na última fatia), a oferta de finalizar a tarefa no ELM, o archive da spec, a linha Execução do
loop do item e a limpeza da worktree da IA autopilot. Não há consolidação depois: o fechamento é o status final, o
archive e a publicação. Com o MR já mergeado, um desenvolvedor pode registrar só a conclusão pelo Quadro Kanban
(`sabia painel`), com a regra do passo `concluir`; o archive, a publicação e a worktree continuam aqui (o item fica em
Aguardando encerramento até fecharem).

Deste fluxo: MR da branch `<id>` aberto, com aprovação vigente e CI verde; MR já mergeado (auto-merge ou UI) com o
item ainda não `concluida`; item `concluida` com a spec por arquivar. O merge é do autor do MR: outra pessoa segue a
regra de dono da entrada comum. Em toda autonomia, o fluxo é da pessoa (fora do disjuntor do loop): na IA autopilot, ele roda na raiz do projeto,
na branch base, nunca na worktree, e as linhas `ELM a fazer: …` do Em aberto viram as ofertas do ELM daqui.

**Com mais de um repositório**, o item tem um MR em cada um. Os passos `ler-mr`, `aprovacao` e `merge` valem para cada MR aberto, e a pessoa
escolhe a ordem. Do `concluir` em diante, só com todos mesclados. Parou no meio → a próxima entrada segue dos que faltam.

O passo `gravar` é o commit direto na branch base: outros passos o incluem e voltam.

## Entrada: desvios do fluxo

- sem MR da branch `<id>` → `sa-desenvolver.codificar`
- MR aberto sem aprovação de outro desenvolvedor → recomende a `sa-revisar.mr`; com o "não" do autor, o fluxo segue (passo `aprovacao`)
- MR com CI vermelho ou thread aberta → `sa-desenvolver.codificar`
