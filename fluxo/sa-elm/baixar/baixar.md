---
{"fluxo": "baixar", "dono": "sa-especificador",
 "quando": ["baixar o bundle", "atualiza o bundle", "baixa os requisitos", "o bundle está desatualizado", "a sa-especificar.elm pede o original de um requisito (modo artefato)"],
 "travas_gerais": ["elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "chama": "sa-elm.regras", "saidas": {"ELM não configurado (sa-elm.regras)": "fim"}},
   {"id": "pre-condicao", "saidas": {"modo artefato": "artefato", "sem os requisitos no ELM, sem pasta local ou pa incompleto": "fim"}},
   {"id": "plano"},
   {"id": "baixar-bundle", "saidas": {"bundle no .gitignore": "indexar"}},
   {"id": "commit", "de": "commit-na-branch-base"},
   {"id": "indexar", "chama": "sa-elm.visualizar", "saidas": {"modo bundle": "saida"}},
   {"id": "artefato"},
   {"id": "saida"}
 ]}
---
# Baixar — DOORS → repositório: o bundle ou o original de um requisito

O bundle é a pasta local dos requisitos do ELM, uma só e opcional: a que a equipe escolheu na `sa-elm.setup` (`rm.download` do `pa`,
`elm.bundle` do `agentes.json`). Só leitura.

Só no sentido DOORS → repositório, em dois modos. Bundle: baixa a cópia local, grava a data no `sync.md`, faz o
commit e oferece indexar. Artefato: lê o original de um requisito para a cópia da fatia; quem grava o
arquivo e o commit de referência é a `sa-especificar.elm`. Não envia nada e não tem conflito.
