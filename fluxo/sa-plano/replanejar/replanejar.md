---
{"fluxo": "replanejar", "dono": "sa-desenvolvedor",
 "quando": ["o plano aprovado não serve: divergência arquitetural, achado volta-plano ou texto novo aprovado pelo especificador; muda só o que mudou e devolve à codificação", "replaneja", "o plano não serve"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pelo-especificador"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "fatia"},
   {"id": "atualizar", "saidas": {"arquitetural ou irreversível sem a decisão da pessoa": "fim"}},
   {"id": "revisar", "chama": "sa-revisar.revisar", "travas": ["um-nivel-de-subagente"], "saidas": {"achado corrige: ajusta de novo": "atualizar", "sem a ferramenta de subagente": "fim"}},
   {"id": "validar", "saidas": {"openspec validate reprovou": "atualizar", "validar_spec sem o CLI openspec": "fim"}},
   {"id": "aprovar", "saidas": {"aprovado: volta à tarefa": "→ sa-desenvolver.codificar.tarefa", "quem desenvolve não aprova": "atualizar"}}
 ]}
---
# Replanejar — o plano não serve

Chamada pela `sa-desenvolver.codificar` com o plano já aprovado, quando há divergência arquitetural, achado
`volta-plano` ou texto novo aprovado pelo especificador. Muda só o que mudou, sem desmarcar o que foi feito, e
devolve à codificação. Na IA autopilot, roda na worktree, e quem aprova é a recomendação, registrada em Desvios.

Deste fluxo: trilha rápida ou completo, Fase diferente de `—`, e o motivo de quem chamou (esperado × encontrado, o
achado ou o texto novo).

## Entrada: desvios do fluxo

- trilha trivial → `sa-desenvolver.codificar`
- Fase — (plano não aprovado) → `sa-plano.plano`
