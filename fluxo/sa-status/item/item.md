---
{"fluxo": "item", "dono": "sa-desenvolvedor",
 "quando": ["consulta do item: recebe '<id>' (EP, FT, AT…, ib ou tarefa do EWM), mostra o estado e diz a skill.fluxo dona, com 'seguir agora?'", "<id>", "vamos trabalhar na ft-031", "pegar a at-012", "retomar a ft-031"],
 "travas_gerais": ["elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "saidas": {"sem .sabia/sabia.md": "fim"}},
   {"id": "identificar", "saidas": {"texto sem id ou id não registrado": "fim", "número do EWM que não está no Sabiá": "fora-do-sabia"}},
   {"id": "estado"},
   {"id": "terminal", "saidas": {"terminal": "fim"}},
   {"id": "impedida", "saidas": {"impedido": "mostrar-e-seguir"}},
   {"id": "triagem-e-refinamento", "saidas": {"casou": "mostrar-e-seguir"}},
   {"id": "desenvolvimento", "saidas": {"casou": "mostrar-e-seguir", "item rodando na IA autopilot": "fim", "trava de artefato": "fim"}},
   {"id": "epico", "saidas": {"casou": "mostrar-e-seguir"}},
   {"id": "sustentacao"},
   {"id": "mostrar-e-seguir", "saidas": {"seguiu ou terminou": "fim", "sem a booleana": "fim"}},
   {"id": "fora-do-sabia", "saidas": {"depois de mostrar": "fim"}}
 ]}
---
# Item

Recebe `<id>` (FT, EP, AT…, `ib` ou tarefa do EWM): identifica o item, mostra o estado (status, branch, MR, Fase,
trava) e diz a `skill.fluxo` dona pela tabela única de estado → skill (os passos de caso, na ordem), com "seguir
agora?". Não grava nada.
