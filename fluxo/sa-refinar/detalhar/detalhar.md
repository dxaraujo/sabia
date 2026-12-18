---
{"fluxo": "detalhar", "dono": "sa-especificador",
 "quando": ["fatia ou bug aceita ou elegível: refinamento conjunto, ficha com regras, cenários CT-nn e artefatos afetados e, com ELM, a pasta elm/, até elegível", "refinar a ft-031", "detalhar a ft-031", "refinamento conjunto", "ficha da ft-031", "alterei ft-031"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "aprovacao-no-documento", "aprovacao-do-cliente", "artefato-exclusivo", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao", "saidas": {"volta da especificação manual ('alterei ft-nnn')": "elm"}},
   {"id": "regras", "chama": "sa-entrevistar.entrevistar"},
   {"id": "cenarios"},
   {"id": "artefatos", "chama": "sa-elm.baixar"},
   {"id": "elm", "chama": "sa-especificar.elm"},
   {"id": "duvidas", "chama": ["sa-pesquisar.pesquisar", "sa-especificar.prototipo", "sa-especificar.reuniao"], "travas": ["um-nivel-de-subagente"], "saidas": {"resposta que muda regras ou cenários": "regras", "muitas regras ou mais que G, com corte possível: dividir": "→ sa-refinar.ajustar", "mais que G sem corte: vira épico": "cadastro"}},
   {"id": "ficha"},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "seguir", "saidas": {"virou épico: seguir no moldar": "→ sa-refinar.moldar", "refinar o próximo": "entrada", "não": "fim"}},
   {"id": "cadastro", "de": "cadastro", "saidas": {"linha do épico preparada, com a fatia cancelada": "commit-na-branch-base"}}
 ]}
---
# Detalhar — refinamento conjunto na fatia e no bug

Pouco antes de alguém puxar, o especificador (ou o P.O.) com o Dev, e QA ou UX se houver, transforma regras e
exemplos na ficha: regras, cenários `CT-nn`, os artefatos afetados (requisitos tocados, com a versão de referência) e, com ELM, a pasta
`elm/` dos artefatos tocados, na autonomia da especificação escolhida. Com a DoR completa e a ficha aprovada por qualquer pessoa
do `equipe.json`, a linha vai para `elegivel`. Curto no bug e no P: o bug sem requisito tocado é do Dev sozinho, com a
ficha curta (passos · atual · esperado · reproduzido). A aprovação da ficha também se registra pelo
Quadro Kanban (`sabia painel`), com o resto da DoR já marcado, e por ele se tira (a linha volta a `aceita`). Aceita
fatia ou bug em `aceita` ou `elegivel`.

## Entrada: desvios do fluxo

- fatia ou bug `nova` → `sa-triar.triar`
- fatia ou bug `em-andamento` → `sa-desenvolver.codificar` (agente `sa-desenvolvedor`)
- épico `a-moldar` → `sa-refinar.moldar`
- épico `em-especificacao` → `sa-prd.prd`
- épico `fatiado` → `sa-refinar.ajustar`
- sustentação → `sa-atender.atender` (agente `sa-desenvolvedor`)
