---
{"fluxo": "comentar", "dono": "sa-desenvolvedor",
 "quando": ["comentar um item (fatia, bug, épico ou sustentação): o comentário fica no documento do item, com a data, a hora e quem comentou", "comentar na ft-031: falta o layout do arquivo", "anota um comentário no ep-04", "deixa um comentário no at-012", "quais os comentários da ft-031?"],
 "travas_gerais": ["sim-da-pessoa"],
 "passos": [
   {"id": "identificar", "saidas": {"não registrado, sem documento ou fora da equipe": "fim", "só ler os comentários": "fim", "comentar": "escrever"}},
   {"id": "escrever", "saidas": {"sem o texto ou sem o sim": "fim"}},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"}
 ]}
---
# Comentar — o comentário de um item

O comentário é do item, não da tarefa: a ft-014 pode ter tarefa de especificação, de desenvolvimento e de revisão, e
os comentários de todas ficam num lugar só, a seção `## Comentários` do documento dela. Fatia e bug comentam na ficha
(`<planejamento>/fatias/ft-nnn-<slug>.md`), a sustentação no registro
(`<planejamento>/sustentacao/<ID>-<slug>.md`) e o épico no `pitch.md`. Cada comentário leva a data, a hora e o
`usuario` de quem comentou, e vai num commit direto na branch base. O Quadro Kanban (`sabia painel`) faz o mesmo pela
aba Comentários da página do item, com a mesma regra.

Quem pode: qualquer pessoa da equipe, em qualquer status do item, até no concluído ou cancelado. É uma das exceções ao
"só leitura" da skill.

Comentário não é decisão nem pendência: o que decide uma regra vai para Decisões, e a pergunta que bloqueia vai para
Em aberto, pelos fluxos donos do documento (`sa-refinar`, `sa-prd`, `sa-atender`). O comentário não muda o status, o
Aprovado nem a DoR, e não vai para o EWM (o comentário do work item é da `sa-elm.item`).
