---
{"fluxo": "plano", "dono": "sa-desenvolvedor",
 "quando": ["planejar a fatia nas trilhas rápida e completo: pesquisa, decisões técnicas, delta que cita os requisitos e design e tasks pela matriz trilha × formato (Kiro ou OpenSpec)", "planeja a cor-ft-031", "gera a spec", "cria as tasks"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pelo-especificador", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "fatia"},
   {"id": "ler"},
   {"id": "texto-aprovado", "travas": ["aprovacao-no-documento"]},
   {"id": "pesquisa", "chama": "sa-pesquisar.pesquisar", "travas": ["um-nivel-de-subagente"], "saidas": {"não achou o ponto de entrada: pistas da pessoa": "pesquisa", "precisa da pessoa (IA autopilot): pistas de onde olhar": "fim"}},
   {"id": "decisoes", "saidas": {"arquitetural ou irreversível sem a decisão da pessoa": "fim"}},
   {"id": "delta"},
   {"id": "escrever", "saidas": {"o plano mostra que passa de G: vira épico": "→ sa-refinar.moldar"}},
   {"id": "revisar", "chama": "sa-revisar.revisar", "travas": ["um-nivel-de-subagente"], "saidas": {"achado corrige ou BLOQUEANTE aberto": "escrever", "BLOQUEANTE que depende do especificador ou do P.O.": "fim"}},
   {"id": "aprovar", "saidas": {"openspec validate reprovou": "escrever", "validar_spec sem o CLI openspec": "fim", "ajuste pedido por quem desenvolve": "escrever", "falta arquivo da matriz, ou sobra um fora dela": "escrever"}},
   {"id": "seguir", "saidas": {"IA supervisionada ou IA autopilot": "→ sa-desenvolver.codificar", "manual: Retomar gravado, sessão encerrada até o 'terminei'": "fim", "a pessoa pede para parar aqui": "fim"}},
   {"id": "cadastro", "de": "cadastro"},
   {"id": "gravar", "de": "commit-na-branch-base"}
 ]}
---
# Plano — decidir o como antes de codar

O plano da fatia nas trilhas rápida e completo; o trivial não passa por aqui. Junta os fatos pela `sa-pesquisar.pesquisar`, num subagente (no completo, o
que pesa numa decisão fica no `research.md`, na pasta da fatia), toma as decisões técnicas, cita no delta os requisitos que a fatia muda e escreve
design e tasks pela matriz trilha × formato; no OpenSpec com `validar_spec`, o `openspec validate` confere a spec
antes da aprovação. Quem desenvolve aprova o próprio plano. Modelos: o template `sa-plano/spec.md` (a matriz), o do formato (`sa-plano/spec-kiro.md` ou `sa-plano/spec-openspec.md`) e, no completo, o template `sa-plano/research.md`.

Deste fluxo: item `em-andamento`, branch `<id>`, `status.json` na pasta da fatia, pasta da spec, trilha rápida ou completo e Fase `—`.
O manual segue as regras da IA supervisionada: a pessoa está presente. Na IA autopilot, o plano roda na worktree, e
quem aprova é a recomendação, registrada em Desvios.

Outros passos incluem o `cadastro` e o `gravar`, e voltam.

## Entrada: desvios do fluxo

- trilha trivial → `sa-desenvolver.codificar`
- sem branch `<id>`, sem `status.json` ou sem pasta da spec → `sa-desenvolver.iniciar`
- Fase diferente de — (plano já aprovado) → `sa-desenvolver.codificar`
- mudança pedida num plano já aprovado → `sa-plano.replanejar`
