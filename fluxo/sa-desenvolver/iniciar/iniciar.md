---
{"fluxo": "iniciar", "dono": "sa-desenvolvedor",
 "quando": ["assumir uma fatia ou um bug para desenvolvimento: tamanho, trilha, autonomia, atribuição, branch e pasta da spec", "vamos trabalhar na ft-031", "pegar a ft-031", "próxima", "corrigir o defeito 4567", "puxar o topo da sprint"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "nao", "saidas": {"pedido em texto ou defeito sem id": "cadastro"}},
   {"id": "conferir", "saidas": {"aceita sem o sim de quem puxa: refinar antes": "→ sa-refinar.detalhar", "fora da sprint sem prioridade crítica": "fim", "requisito a mudar está com outra fatia": "fim", "registro só local sem o push": "fim"}},
   {"id": "assumir", "saidas": {"maior que G: vira épico, sem branch": "→ sa-refinar.moldar", "escolhas sem a confirmação de quem pega": "fim"}},
   {"id": "atribuicao", "apelidos": ["branch", "pasta", "push"], "saidas": {"outra pessoa pegou o item": "fim", "um requisito está com outra fatia": "fim", "a gravação na branch base parou": "fim", "um repositório com a árvore suja": "fim", "a branch existe no remoto com outro dono": "fim", "a worktree está suja ou em outra branch": "fim", "a pasta tem o status.md de outra branch": "fim", "OpenSpec sem a pasta openspec/": "fim", "o push falhou: segue com a branch local": "elm"}},
   {"id": "elm", "chama": "sa-elm.item"},
   {"id": "seguir", "saidas": {"trilha rápida ou completo": "→ sa-plano.plano", "IA supervisionada ou IA autopilot, trilha trivial": "→ sa-desenvolver.codificar", "manual, trilha trivial: sessão encerrada até o 'terminei'": "fim", "sem o sim para seguir": "fim"}},
   {"id": "cadastro", "de": "cadastro", "saidas": {"cadastrado: a triagem vem antes do desenvolvimento": "→ sa-triar.triar"}},
   {"id": "gravar", "de": "commit-na-branch-base"}
 ]}
---
# Iniciar — assumir a tarefa

Quem tem a booleana `desenvolvedor` pega uma fatia ou um bug (`ft-nnn`) e assume: confirma o tamanho, escolhe a trilha
e a autonomia, grava a atribuição na branch base e cria a branch `<id>` e a pasta da spec. O fluxo roda sempre com a
pessoa, em qualquer autonomia.

Deste fluxo: fatia ou bug `elegivel` (ou `aceita`, com o sim de quem puxa) sem branch `<id>` publicada; ou
`em-andamento` sem branch publicada, retomado pelo responsável (a sessão parou antes do push); ou `elegivel` com branch
`<id>` publicada, que voltou ao backlog na virada. "Próxima" sem id: o
primeiro item do `sprint-<nn>.md` aberto com Trabalho `desenvolvimento`, status `elegivel` e sem Responsável; nenhum →
"o topo está vazio; o reabastecimento é do P.O. (`sa-planejamento.sprint`)" e pare. No modo kanban, o primeiro
`elegivel` do `backlog.md`, na ordem das linhas; nenhum → "nada pronto para puxar: refine o topo do backlog
(`sa-refinar.detalhar`)" e pare.

Outros passos incluem o `cadastro` e o `gravar`, e voltam.

## Entrada: desvios do fluxo

- tipo sustentação → `sa-atender.atender`
- tipo épico → épico não se puxa para desenvolvimento: `sa-status <id>` mostra a fase e o dono ■
- status nova → `sa-triar.triar` (agente `sa-especificador`)
- status em-andamento com branch `<id>` publicada → `sa-desenvolver.codificar`
