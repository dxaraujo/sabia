---
{"fluxo": "retrospectiva", "dono": "sa-especificador",
 "quando": ["fim do ciclo, independente da review: dados, pontos positivos · negativos · de melhoria · ações propostas, a curadoria das Lições aprendidas em Regras aprendidas, números da sprint e a reserva de capacidade revista", "retrospectiva", "fechar a sprint"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "saidas": {"equipe no modo kanban": "fim", "nenhum sprint-<nn>.md": "fim"}},
   {"id": "dados", "chama": ["sa-status.painel", "sa-status.pendencias"]},
   {"id": "retro"},
   {"id": "regras-aprendidas", "chama": "sa-status.licoes-aprendidas"},
   {"id": "fechar"},
   {"id": "reserva-capacidade"},
   {"id": "gravar", "saidas": {"sem o ok": "fim"}},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "seguir", "saidas": {"sim": "→ sa-planejamento.sprint"}}
 ]}
---
# Retrospectiva

Independente da review: dados da `sa-status` → página da Retrospectiva do `sabia painel`, em etapas que o apresentador libera (pontos · agrupamento · votação · ações · lições aprendidas com Sim ou Não) → Regras aprendidas (curadoria das Lições aprendidas) → números da sprint → reserva de capacidade revista → grava →
"seguir para o planejamento da próxima?". O que ficou em aberto é perguntado na virada do próximo planejamento.
