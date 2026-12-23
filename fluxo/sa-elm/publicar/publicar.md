---
{"fluxo": "publicar", "dono": "sa-especificador",
 "quando": ["o sim a \"publicar no DOORS?\" na sa-especificar.archive, depois do merge", "publicar no DOORS", "publicar a ft-031", "publicações pendentes", "subir os requisitos da fatia"],
 "travas_gerais": ["sim-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "chama": "sa-elm.regras", "saidas": {"ELM não configurado (sa-elm.regras)": "fim", "sem a booleana desenvolvedor, especificador nem produto": "fim"}},
   {"id": "fonte", "travas": ["aprovacao-no-documento"], "saidas": {"nada a subir e sem ET": "devolver"}},
   {"id": "conferir-versao"},
   {"id": "publicar", "apelidos": ["trocar-ids"], "saidas": {"sem o sim": "devolver"}},
   {"id": "ligar"},
   {"id": "ata"},
   {"id": "marcar"},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver", "chama": "sa-elm.baixar"}
 ]}
---
# Publicar — os requisitos aprovados no DOORS, depois do merge

Depois do merge, sobe ao DOORS os requisitos que a fatia mudou, já em `docs/requisitos/`. Confere a versão de cada um (mudou
no DOORS → avisa e pula), cria os novos, anota o número e a versão no próprio arquivo e grava `| Publicação | publicada <data> |`
no `status.md`. O que já está igual ao DOORS não é reenviado. Ordem, embutidos e chamadas:
[mcp.md](~/.sabia/framework/skills/sa-elm/references/mcp.md).
