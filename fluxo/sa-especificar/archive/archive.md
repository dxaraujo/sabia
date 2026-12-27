---
{"fluxo": "archive", "dono": "sa-desenvolvedor",
 "quando": ["depois do merge do código: arquiva a spec da fatia ou do bug (OpenSpec) ou a deixa no lugar (Kiro) e, com os requisitos no ELM, pergunta se os sobe ao DOORS; chamado pela sa-desenvolver.encerrar ou direto", "archive da cor-ft-031"],
 "travas_gerais": ["sim-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "nao", "saidas": {"fatia ou bug concluida, com o MR do item mergeado": "arquivar"}},
   {"id": "arquivar", "saidas": {"sem pasta da spec (trilha trivial) ou sem delta": "devolver", "spec já arquivada (OpenSpec), ou com a publicacao no status.json": "publicar", "Kiro: nada se move": "publicar", "o comando openspec archive falhou": "fim", "OpenSpec sem o CLI openspec": "fim"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "publicar", "chama": "sa-elm.publicar"},
   {"id": "devolver"}
 ]}
---
# Archive — a spec depois do merge

Roda depois do merge do código. No OpenSpec, arquiva a spec da fatia; no Kiro, a deixa no lugar. O oficial é
`.sabia/planejamento/requisitos/`, que o `sa-desenvolver.encerrar.concluir` já atualizou, e sem os requisitos no ELM nada mais
acontece com eles. Com eles no ELM, quem encerra sobe ao DOORS os que a fatia implementou, com o "sim" da escrita: o que subiu sai do
projeto, e o texto passa a morar lá. Sem o "sim", ficam no oficial como `falta subir ao ELM`, com `publicacao: pendente` no `status.json`,
e a `sa-status.painel` mostra a pendência. Nunca trava.

## Entrada: desvios do fluxo

- épico ou sustentação → "o archive é da spec de fatia ou bug" ■
- fatia ou bug antes de `concluida` (MR aberto ou sem merge) → `sa-desenvolver.encerrar`
