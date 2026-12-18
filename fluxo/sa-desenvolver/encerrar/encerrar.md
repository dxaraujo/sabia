---
{"fluxo": "encerrar", "dono": "sa-desenvolvedor",
 "quando": ["MR com CI verde, aprovado por outro desenvolvedor (o recomendado) ou pelo próprio autor: merge, concluida na branch base, épico concluido na última fatia, archive da spec e worktree", "mergeia a ft-031", "o MR da ft-031 foi aprovado", "MR mergeado", "fecha a ft-031"],
 "travas_gerais": ["sim-da-pessoa", "sem-force", "elm-pela-sa-elm", "elm-aprovado-no-merge"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "nao", "saidas": {"concluida com a spec por arquivar": "archive", "concluida com a spec já arquivada, ou trivial": "seguir", "MR já mergeado (auto-merge ou UI), todos eles no item em mais de um repositório": "conferir"}},
   {"id": "ler-mr", "saidas": {"conflito com a branch base: retrabalho": "→ sa-desenvolver.codificar", "fechado sem merge": "fim"}},
   {"id": "aprovacao", "travas": ["revisao-independente", "pr-lido-por-pessoa"], "saidas": {"falta aprovação ou CI verde": "fim"}},
   {"id": "merge", "saidas": {"sem o sim ao merge": "fim", "a branch está atrás da base num projeto fast-forward ou semi-linear: rebase no retrabalho": "→ sa-desenvolver.codificar"}},
   {"id": "conferir", "saidas": {"não mergeado": "fim"}},
   {"id": "concluir"},
   {"id": "finalizar", "chama": "sa-elm.finalizar"},
   {"id": "archive", "chama": "sa-especificar.archive"},
   {"id": "worktree"},
   {"id": "seguir", "saidas": {"seguir para a próxima": "→ sa-desenvolver.iniciar", "sem o sim": "fim"}},
   {"id": "gravar", "de": "commit-na-branch-base"}
 ]}
---
# Encerrar — merge e fechamento

O autor mergeia o MR aprovado por um desenvolvedor que não é ele, com o CI verde. Depois: `concluida` na branch base (e
`concluido` no épico, na última fatia), a oferta de finalizar a tarefa no ELM, o archive da spec e a limpeza da
worktree do autopilot. Não há consolidação depois: o fechamento é o status final, o archive e a publicação. Com o
MR já mergeado, um desenvolvedor pode registrar só a conclusão pelo Quadro Kanban (`sabia painel`), com a regra do
passo `concluir`; o archive, a publicação e a worktree continuam aqui (o item fica em Aguardando encerramento até
fecharem).

Deste fluxo: MR da branch `<id>` aberto, com aprovação vigente e CI verde; MR já mergeado (auto-merge ou UI) com o
item ainda não `concluida`; item `concluida` com a spec por arquivar. O merge é do autor do MR: outra pessoa segue a
regra de dono da entrada comum.

**Com mais de um repositório**, o item tem um MR em cada um. Os passos `ler-mr`, `aprovacao` e `merge` valem para cada MR aberto, e a pessoa
escolhe a ordem. Do `concluir` em diante, só com todos mesclados. Parou no meio → a próxima entrada segue dos que faltam.

O passo `gravar` é o commit direto na branch base: outros passos o incluem e voltam.

## Entrada: desvios do fluxo

- sem MR da branch `<id>` → `sa-desenvolver.codificar`
- MR aberto sem aprovação de outro desenvolvedor → recomende a `sa-revisar.mr`; com o "não" do autor, o fluxo segue (passo `aprovacao`)
- MR com CI vermelho ou thread aberta → `sa-desenvolver.codificar`
