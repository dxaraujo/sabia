---
{"fluxo": "sincronizar", "dono": "sa-especificador",
 "quando": ["comparar docs/requisitos/ com o DOORS e acertar o que a pessoa aprovar, nos dois sentidos", "sincronize com o ELM", "sincroniza os requisitos do empréstimo", "o que está diferente do ELM"],
 "travas_gerais": ["sim-da-pessoa", "elm-pela-sa-elm", "aprovacao-no-documento"],
 "passos": [
   {"id": "inicio", "chama": "sa-elm.regras", "saidas": {"ELM não configurado (sa-elm.regras)": "fim"}},
   {"id": "copia", "chama": "sa-elm.baixar"},
   {"id": "comparar", "saidas": {"tudo igual": "devolver"}},
   {"id": "decidir", "saidas": {"nenhum sim": "devolver"}},
   {"id": "acertar"},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver"}
 ]}
---
# Sincronizar — `docs/requisitos/` e o DOORS, nos dois sentidos

Só a pedido. A verdade é o arquivo do projeto; o DOORS recebe o que falta e devolve o que alguém mudou lá. Nada sobe nem desce sem
o "sim" de quem tem `especificador` ou `produto`. A comparação usa três textos: o do projeto, o do ELM e o último que era igual nos
dois. Só entra o que está em `docs/requisitos/`: o requisito em trabalho sobe depois do merge, pela `sa-elm.publicar`.
