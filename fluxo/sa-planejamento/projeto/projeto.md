---
{"fluxo": "projeto", "dono": "sa-especificador",
 "quando": ["planejar inteiro o projeto de escopo fechado: de um documento, uma lista, a extração do Reversa ou o backlog que já existe aos itens, releases e sprints até o fim", "planejar o projeto inteiro", "projeto de escopo fechado", "transforma esse documento em projeto", "cronograma do projeto", "fechar o escopo", "refazer o cronograma", "planejar a migração do legado", "projeto a partir do Reversa", "o Reversa mudou", "atualizar a migração com a extração nova"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "saidas": {"sem equipe.json ou acordos.json, ou escopo aberto que vai fechar": "→ sa-planejamento.inicial", "já existe o cronograma.md": "refazer", "sem o sim": "fim"}},
   {"id": "origem", "saidas": {"migração, com a extração do Reversa": "origem-reversa", "inventário confirmado": "itens"}},
   {"id": "origem-reversa", "saidas": {"com a migration/ (o épico é o contexto)": "confronto", "sem a migration/": "molde"}},
   {"id": "molde"},
   {"id": "confronto"},
   {"id": "itens"},
   {"id": "precedencias"},
   {"id": "releases"},
   {"id": "cronograma", "saidas": {"mudar itens ou tamanhos": "itens", "mudar precedências": "precedencias", "mudar releases": "releases", "sem o ok": "fim"}},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "seguir", "saidas": {"equipe no modo kanban": "fim", "sim": "→ sa-planejamento.sprint", "não": "fim"}},
   {"id": "refazer", "saidas": {"com o ok": "commit-na-branch-base", "sem o ok": "fim"}}
 ]}
---
# Projeto de escopo fechado — do documento às sprints

Todos os épicos e fatias nascem aqui, com tamanho, release e quem espera quem, e o `npx sabia projeto` os distribui pelas
sprints ou semanas até o fim. A especificação de cada item (ficha completa, cenários, plano) continua perto de ele
começar: detalhar tudo no início envelhece antes do uso.
