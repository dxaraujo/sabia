---
{"fluxo": "plano", "dono": "sa-desenvolvedor",
 "quando": ["planejar a fatia nas trilhas rápida e completo: pesquisa (research.md), decisões técnicas, delta com o texto aprovado copiado e design e tasks pela matriz trilha × formato (Kiro ou OpenSpec)", "planeja a ft-031", "gera a spec", "cria as tasks"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pelo-especificador", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "fatia"},
   {"id": "ler", "saidas": {"sem ficha na branch base": "fim"}},
   {"id": "texto-aprovado", "travas": ["aprovacao-no-documento"], "saidas": {"falta a aprovação: Em aberto registrado": "fim"}},
   {"id": "pesquisa", "chama": "sa-pesquisar.pesquisar", "travas": ["um-nivel-de-subagente"], "saidas": {"não achou o ponto de entrada: pistas da pessoa": "pesquisa", "precisa da pessoa (IA autopilot): pistas de onde olhar": "fim"}},
   {"id": "decisoes", "saidas": {"arquitetural ou irreversível sem a decisão da pessoa": "fim"}},
   {"id": "delta", "saidas": {"requisito sem texto aprovado": "texto-aprovado"}},
   {"id": "escrever", "saidas": {"o plano mostra que passa de G: vira épico": "→ sa-refinar.moldar"}},
   {"id": "revisar", "chama": "sa-revisar.revisar", "travas": ["um-nivel-de-subagente"], "saidas": {"completo com parte por escrever": "escrever", "achado corrige ou BLOQUEANTE aberto": "escrever", "BLOQUEANTE que depende do especificador ou do P.O.": "fim", "sem a ferramenta de subagente": "fim"}},
   {"id": "validar", "saidas": {"openspec validate reprovou": "escrever", "validar_spec sem o CLI openspec": "fim"}},
   {"id": "aprovar", "saidas": {"ajuste pedido por quem desenvolve": "escrever", "falta arquivo da matriz, ou sobra um fora dela": "escrever"}},
   {"id": "seguir", "saidas": {"IA supervisionada ou IA autopilot": "→ sa-desenvolver.codificar", "manual: Retomar gravado, sessão encerrada até o 'terminei'": "fim", "sem o sim para seguir": "fim"}},
   {"id": "cadastro", "de": "cadastro"},
   {"id": "gravar", "de": "commit-na-branch-base"}
 ]}
---
# Plano — decidir o como antes de codar

O plano da fatia nas trilhas rápida e completo; o trivial não passa por aqui. Junta os fatos pela `sa-pesquisar.pesquisar`, num subagente, e
grava o `research.md`, toma as decisões técnicas, copia o texto aprovado para o delta (sem reescrever) e escreve
design e tasks pela matriz trilha × formato; no OpenSpec com `validar_spec`, o `openspec validate` confere a spec
antes da aprovação. Quem desenvolve aprova o próprio plano. Modelos: o template `sa-plano/spec.md` (a matriz), o do formato (`sa-plano/spec-kiro.md` ou `sa-plano/spec-openspec.md`) e o template `sa-plano/research.md`.

Deste fluxo: item `em-andamento`, branch `<id>`, pasta da spec com `status.md`, trilha rápida ou completo e Fase `—`.
O manual segue as regras da IA supervisionada: a pessoa está presente. Na IA autopilot, o plano roda na worktree, e
quem aprova é a recomendação, registrada em Desvios.

Os passos `cadastro` e `gravar` são o cadastro comum e o commit direto na branch base: outros passos os incluem e voltam.

## Entrada: desvios do fluxo

- trilha trivial → `sa-desenvolver.codificar`
- sem branch `<id>` ou sem pasta da spec → `sa-desenvolver.iniciar`
- Fase diferente de — (plano já aprovado) → `sa-desenvolver.codificar`
- mudança pedida num plano já aprovado → `sa-plano.replanejar`
