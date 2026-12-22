---
{"fluxo": "inicial", "dono": "sa-especificador",
 "quando": ["começo do projeto, ou rever a equipe e os acordos: equipe, acordos, roadmap opcional", "monta o planejamento", "acordos do time", "rever a equipe", "roadmap"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "saidas": {"equipe e acordos existem e nada mudou": "roadmap", "equipe que não está no projeto": "fim", "sem <planejamento>/ na branch base": "fim"}},
   {"id": "equipe"},
   {"id": "acordos", "saidas": {"sem o ok": "fim"}},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base", "saidas": {"pedido de rever a equipe e os acordos": "seguir", "gravou o roadmap": "seguir"}},
   {"id": "roadmap", "saidas": {"escopo fechado e ainda sem cronograma.md": "→ sa-planejamento.projeto", "roadmap com o ok": "commit-na-branch-base"}},
   {"id": "seguir", "saidas": {"equipe no modo kanban": "fim", "sim": "→ sa-planejamento.sprint"}}
 ]}
---
# Equipe, acordos e roadmap

Começo do projeto, ou rever a equipe e os acordos: equipe → acordos → gravação → roadmap (opcional) → "seguir para o
planejamento da sprint?". No escopo `fechado`, depois da gravação, o projeto é planejado inteiro pela
`sa-planejamento.projeto`.
