---
{"fluxo": "archive", "dono": "sa-desenvolvedor",
 "quando": ["depois do merge do código: arquiva a spec da fatia ou do bug (OpenSpec) ou a deixa no lugar (Kiro) e, com ELM, pergunta se publica no DOORS; chamado pela sa-desenvolver.encerrar ou direto", "archive da ft-031"],
 "travas_gerais": ["sim-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "nao", "saidas": {"fatia ou bug concluida, com o MR do item mergeado": "arquivar"}},
   {"id": "arquivar", "saidas": {"sem pasta da spec (trilha trivial) ou sem delta": "devolver", "spec já arquivada (OpenSpec), ou com a linha Publicação no status.md": "publicar", "Kiro: nada se move": "publicar", "o comando openspec archive falhou": "fim", "OpenSpec sem o CLI openspec": "fim"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "publicar", "chama": "sa-elm.publicar"},
   {"id": "devolver"}
 ]}
---
# Archive — a spec depois do merge

Roda depois do merge do código. No OpenSpec, arquiva a spec da fatia; no Kiro, a deixa no lugar. O vigente é
`docs/requisitos/`, que o `sa-desenvolver.encerrar.concluir` já atualizou. Com ELM, quem encerra publica no DOORS os requisitos já aprovados, com o "sim" da escrita; sem o sim, grava
`Publicação: pendente` no `status.md`, e a `sa-status.painel` mostra a pendência. Nunca trava.

## Entrada: desvios do fluxo

- épico ou sustentação → "o archive é da spec de fatia ou bug" ■
- fatia ou bug antes de `concluida` (MR aberto ou sem merge) → `sa-desenvolver.encerrar`
