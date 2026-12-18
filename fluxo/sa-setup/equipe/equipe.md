---
{"fluxo": "equipe", "dono": "sa-especificador",
 "quando": ["acrescentar outra equipe ao projeto, com a pasta de planejamento, a branch base e a sigla dela: o agente comanda e o CLI executa", "adicionar a equipe …", "segunda equipe no projeto", "mais de uma equipe neste repositório"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa"],
 "passos": [
   {"id": "inicio", "saidas": {"dentro de um agente sa-*, migração do Sabiá 2 pendente ou a equipe já existe": "fim", "sem .sabia/config/agentes.json": "→ sa-setup.configurar"}},
   {"id": "dados"},
   {"id": "adicionar", "saidas": {"o CLI recusou": "dados", "alteração sem commit ou arquivos soltos": "fim"}},
   {"id": "elm", "chama": "sa-elm.setup"},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "base-da-equipe", "saidas": {"sim, montar o planejamento da equipe nova": "→ sa-planejamento.inicial"}}
 ]}
---
# Equipe — acrescentar outra equipe ao projeto

A configuração começa sempre com uma equipe. Cada equipe nova entra por aqui: o agente pergunta a sigla, o nome e as
branches e roda o `npx sabia equipes adicionar`, que cria a pasta de planejamento dela e, na segunda equipe, leva o
planejamento da primeira para a subpasta com a sigla (`git mv`: nenhum id muda). O CLI deixa tudo no índice do git; o
commit e o push na branch base são com o "sim".
