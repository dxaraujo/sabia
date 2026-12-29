---
{"fluxo": "importar-backlog", "dono": "sa-especificador",
 "quando": ["só a pedido, uso raro", "importar do EWM", "trazer os defeitos do time", "importar os itens de backlog do EWM"],
 "travas_gerais": ["sim-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "chama": "sa-elm.regras", "saidas": {"ELM não configurado (sa-elm.regras)": "fim"}},
   {"id": "filtro", "saidas": {"nada listado": "fim"}},
   {"id": "so-os-novos", "saidas": {"nenhum novo": "fim"}},
   {"id": "mapear", "saidas": {"sem o sim": "fim"}},
   {"id": "cadastro", "de": "cadastro"},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "seguir", "saidas": {"sim: seguir para a triagem": "→ sa-triar.triar"}}
 ]}
---
# Importar backlog — Defeitos e Itens de Backlog do EWM

Uso raro, só a pedido. Traz do EWM os Defeitos e os Itens de Backlog que ainda não estão no `backlog.md` e grava
cada um como linha `nova` (épico: `a-moldar`) pelo cadastro comum. A triagem vem depois.
