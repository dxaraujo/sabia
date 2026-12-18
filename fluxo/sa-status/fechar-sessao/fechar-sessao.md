---
{"fluxo": "fechar-sessao", "dono": "sa-desenvolvedor",
 "quando": ["ao encerrar uma sessão num item: Retomar, tasks.md, horas (sa-elm), commit com ok e a frase de retomada", "fechar a sessão", "encerrar por hoje"],
 "travas_gerais": ["sim-da-pessoa", "sem-force", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "saidas": {"sem item e sem resposta": "fim"}},
   {"id": "retomar"},
   {"id": "tasks"},
   {"id": "horas", "chama": "sa-elm.horas"},
   {"id": "commit", "saidas": {"na branch <id>, ou sem o ok": "retomada"}},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "retomada"}
 ]}
---
# Fechar a sessão

Ao encerrar uma sessão num item: Retomar no `status.md` (ou Atividade no registro) → `tasks.md` → "lançar horas?"
(`sa-elm.horas`) → commit com o "ok" → "seguir para a próxima?" ou a frase de retomada. Grava só com o "ok", como a
`sa-status.perfil`, a `sa-status.situacao` e a `sa-status.comentar` (regras da skill).
