---
{"fluxo": "prd", "dono": "sa-especificador",
 "quando": ["o PRD do épico depois da decisão de investir: prd.md na pasta do épico, direto na branch base, proporcional ao tamanho, com os requisitos e a aprovação do P.O. na ficha do épico; chamado pela sa-refinar.moldar ao investir ou direto", "escrever o PRD do cor-ep-03", "aprovar o PRD do cor-ep-03", "retomar o PRD do cor-ep-03"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao", "saidas": {"pedido de aprovação ('aprovar o PRD do ep-nn') do PRD nunca aprovado (só a versão 1 em mudancas)": "aprovar"}},
   {"id": "assumir", "chama": "sa-elm.item", "saidas": {"linha de outra pessoa sem o \"sim\"": "fim"}},
   {"id": "abrir", "saidas": {"ficha do épico sem a decisão de investir": "fim"}},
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

Depois da decisão de investir, o `prd.md` nasce em `<planejamento>/epicos/ep-nn-<slug>/`, ao lado do pitch, direto
na branch base. Entender (fatos pela `sa-pesquisar.pesquisar`) → esclarecer (`sa-entrevistar.entrevistar`) → similares →
escrever → validar (o checklist) → aprovação do P.O. gravada na ficha do épico → "seguir para o fatiamento?"
(`sa-refinar.fatiar`). Sem MR. Os requisitos são escritos em `requisitos/`, na pasta do épico; com o PRD aprovado, vão logo ao
oficial, `.sabia/planejamento/requisitos/<funcionalidade>/`, como aprovados que falta implementar. Ao DOORS, só depois de
implementados (`sa-especificar.archive`). Assumir a especificação do épico e a aprovação do P.O. também se registram pelo Quadro
Kanban (`sabia painel`), com as mesmas regras dos passos `assumir` e `aprovar`.

## Entrada: desvios do fluxo

- fatia ou bug → `sa-refinar.detalhar` ("PRD é só do épico")
- épico `a-moldar` (sem decisão de investir) → `sa-refinar.moldar`
- épico `fatiado`, ou `em-especificacao` com o `prd.md` aprovado → `sa-prd.mudanca` ou `sa-refinar.fatiar` (pergunte qual)
- PRD em mudança (ficha do épico sem `prd` e com a versão 2 ou maior em `mudancas`), também no "aprovar o PRD do ep-nn" → `sa-prd.mudanca`
- sustentação → "PRD é só do épico" ■

## Regras

- O `prd.md` é texto para quem lê e aprova. A aprovação, os requisitos, as decisões, as perguntas e as mudanças ficam na ficha do épico (template
  `sa-refinar/epico.md`), e não se repetem nele.
- O PRD não tem caminho de arquivo, classe nem SQL: o como técnico é do `design.md` da fatia.
- Escreva no idioma do projeto; nomes de sistemas, tabelas e campos na forma original.
