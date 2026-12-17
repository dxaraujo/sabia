---
{"fluxo": "autopilot", "dono": "sa-autopilot",
 "quando": ["coordenar o autopilot: criar ou conferir a worktree, lançar quem desenvolve uma etapa por vez (plano, codificação), em sequência ou em paralelo, ler o arquivo de retorno, contar o disjuntor, relançar ou devolver à pessoa", "autopilot ft-031", "toca a ft-031 e a ft-032 no autopilot", "relança o autopilot da ft-031"],
 "travas_gerais": ["sim-da-pessoa", "pr-lido-por-pessoa"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "nao"},
   {"id": "escolher", "saidas": {"nenhum item para o autopilot": "fim"}},
   {"id": "worktree", "saidas": {"worktree suja ou em outra branch": "devolver"}},
   {"id": "lancar", "saidas": {"a ferramenta não lança subagente": "fim"}},
   {"id": "acompanhar"},
   {"id": "decidir", "saidas": {"terminou o plano: a codificação": "lancar", "parou abaixo do teto: relança a etapa": "lancar", "ainda há item na fila": "worktree", "todos encerrados ou devolvidos": "devolver"}},
   {"id": "devolver"}
 ]}
---
# Autopilot — coordenar quem desenvolve sem a pessoa

O coordenador não programa. Para cada item com a autonomia IA autopilot, ele confere a worktree, lança o
`sa-desenvolvedor` como subagente uma etapa por vez (o plano, depois a codificação), com o pedido do template
`sa-desenvolver/briefing-autopilot.md`, lê o arquivo de retorno `.sabia/local/loop-<id>.md`, conta o disjuntor e
relança ou devolve à pessoa. Vários itens correm em sequência ou em paralelo. Quem desenvolve segue os fluxos de
sempre: o pedido só diz onde trabalhar, o que registrar e o que fazer quando o passo pediria a pessoa.

O estado fica nos arquivos e no git (o retorno, o `status.md`, os commits da branch), nunca na memória da conversa:
o coordenador pode ser retomado em outra sessão.

Deste fluxo: fatia ou bug `em-andamento`, com a Autonomia `IA autopilot` no `status.md`, a branch `<id>` publicada e
sem MR aberto; ou um item devolvido pelo autopilot que a pessoa manda relançar.

## Entrada: desvios do fluxo

- sem branch `<id>` → `sa-desenvolver.iniciar` (agente `sa-desenvolvedor`)
- `elegivel` com branch `<id>` (voltou na virada) → `sa-desenvolver.iniciar` (agente `sa-desenvolvedor`)
- autonomia IA supervisionada ou manual → `sa-desenvolver.codificar` (agente `sa-desenvolvedor`)
- MR aberto, aprovado ou mergeado → `sa-desenvolver.encerrar` (agente `sa-desenvolvedor`)
