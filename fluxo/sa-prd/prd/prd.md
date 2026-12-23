---
{"fluxo": "prd", "dono": "sa-especificador",
 "quando": ["o PRD do épico depois da decisão de investir no pitch.md: prd.md na pasta do épico, direto na branch base, proporcional ao tamanho, com a aprovação do P.O. gravada no topo; chamado pela sa-refinar.moldar ao investir ou direto", "escrever o PRD do ep-03", "aprovar o PRD do ep-03", "retomar o PRD do ep-03"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao", "saidas": {"pedido de aprovação ('aprovar o PRD do ep-nn') do PRD nunca aprovado (só a v1 em Mudanças)": "aprovar"}},
   {"id": "assumir", "chama": "sa-elm.item", "saidas": {"linha de outra pessoa sem o \"sim\"": "fim"}},
   {"id": "abrir", "saidas": {"pitch.md sem Decisão: investir": "fim"}},
   {"id": "entender", "chama": "sa-pesquisar.pesquisar", "travas": ["um-nivel-de-subagente"]},
   {"id": "esclarecer", "chama": ["sa-entrevistar.entrevistar", "sa-especificar.reuniao"]},
   {"id": "similares"},
   {"id": "escrever", "chama": "sa-especificar.prototipo"},
   {"id": "validar", "saidas": {"achado que é decisão de negócio": "esclarecer"}},
   {"id": "aprovar", "travas": ["aprovacao-no-documento"], "saidas": {"ajuste pedido": "escrever", "sem a booleana produto": "fim"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "concluir", "chama": "sa-elm.finalizar", "saidas": {"seguir para o fatiamento": "→ sa-refinar.fatiar"}}
 ]}
---
# PRD — o quê e por quê do épico

Depois da decisão de investir no `pitch.md`, o `prd.md` nasce em `<planejamento>/epicos/ep-nn-<slug>/`, ao lado do pitch, direto
na branch base. Entender (fatos pela `sa-pesquisar.pesquisar`) → esclarecer (`sa-entrevistar.entrevistar`) → similares →
escrever → validar (o checklist) → aprovação do P.O. gravada no topo do `prd.md` → "seguir para o fatiamento?"
(`sa-refinar.fatiar`). Sem MR. Os requisitos são escritos em `requisitos/`, na pasta do épico; com o PRD aprovado, vão logo ao
oficial, `.sabia/planejamento/requisitos/<funcionalidade>/`, como aprovados que falta implementar. Ao DOORS, só depois de
implementados (`sa-especificar.archive`). Assumir a especificação do épico e a aprovação do P.O. também se registram pelo Quadro
Kanban (`sabia painel`), com as mesmas regras dos passos `assumir` e `aprovar`.

## Entrada: desvios do fluxo

- fatia ou bug → `sa-refinar.detalhar` ("PRD é só do épico")
- épico `a-moldar` (sem decisão de investir) → `sa-refinar.moldar`
- épico `fatiado`, ou `em-especificacao` com o `prd.md` aprovado → `sa-prd.mudanca` ou `sa-refinar.fatiar` (pergunte qual)
- `prd.md` em mudança (Aprovado `—` e v2 ou maior em Mudanças), também no "aprovar o PRD do ep-nn" → `sa-prd.mudanca`
- sustentação → "PRD é só do épico" ■

## Regras

- O PRD não tem caminho de arquivo, classe nem SQL: o como técnico é do `design.md` da fatia.
- Escreva no idioma do projeto; nomes de sistemas, tabelas e campos na forma original.
