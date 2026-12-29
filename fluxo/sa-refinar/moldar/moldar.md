---
{"fluxo": "moldar", "dono": "sa-especificador",
 "quando": ["épico a-moldar: pitch.md de uma página (Shape Up) e decisão de investimento de quem tem produto", "moldar o cor-ep-04", "ideia nova grande", "pitch do épico", "investir ou cancelar o cor-ep-04"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "aprovacao-no-documento", "aprovacao-do-cliente", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao", "saidas": {"ideia grande em texto, ainda não registrada: cadastro como épico": "cadastro"}},
   {"id": "pitch", "chama": ["sa-entrevistar.entrevistar", "sa-especificar.prototipo", "sa-elm.baixar"]},
   {"id": "decisao", "saidas": {"cabe em G: nasce a fatia": "cadastro"}},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base", "saidas": {"gravou o épico cadastrado na entrada": "pitch"}},
   {"id": "seguir", "saidas": {"investir: seguir para o PRD": "→ sa-prd.prd", "cabe em G: seguir para o detalhar": "→ sa-refinar.detalhar", "cancelar: moldar o próximo épico a-moldar": "entrada", "sem decisão, ou não": "fim"}},
   {"id": "cadastro", "de": "cadastro", "saidas": {"linha preparada": "commit-na-branch-base"}}
 ]}
---
# Moldar — pitch e decisão de investimento do épico

Shape Up antes do PRD: o épico `a-moldar` já tem a ficha, com o pedido, na pasta `<planejamento>/epicos/ep-nn-<slug>/`. Aqui ganha o
`pitch.md` de uma página (problema, esboço da solução, riscos, fora do escopo) e, na ficha, o limite de investimento; quem tem `produto` decide investir ou cancelar. Investir: `em-especificacao` e o PRD (`sa-prd.prd`). Cancelar: `cancelado`, e a pasta fica.
A decisão de investimento
(investir ou não) também se registra pelo Quadro Kanban (`sabia painel`), com o pitch já escrito e as mesmas regras do
passo `decisao`. Aceita épico em `a-moldar`.

## Entrada: desvios do fluxo

- épico `em-especificacao` → `sa-prd.prd`
- épico `fatiado` → `sa-refinar.ajustar`
- fatia ou bug → `sa-refinar.detalhar`
- sustentação → `sa-atender.atender` (agente `sa-desenvolvedor`)
