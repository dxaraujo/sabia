---
{"fluxo": "atualizar", "dono": "sa-especificador",
 "quando": ["levar os arquivos do projeto ao formato da versão instalada do Sabiá: o CLI converte o que é mecânico, e o agente resolve com a pessoa o que ele deixou", "atualizar o Sabiá", "resolver as pendências da atualização", "o sabia atualizar deixou pendências"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa"],
 "passos": [
   {"id": "inicio", "saidas": {"dentro de um agente sa-* ou sem o sim para os impactos": "fim", "sem .sabia/config/agentes.json": "→ sa-setup.configurar", "nenhuma pendência": "commit-na-branch-base"}},
   {"id": "resolver"},
   {"id": "rodar-de-novo", "saidas": {"ainda há pendência que a pessoa quer resolver agora": "resolver", "nada mudou nos arquivos": "fim"}},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"}
 ]}
---
# Atualizar — o projeto no formato da versão instalada

O Sabiá só lê o formato da própria versão. O `npx sabia atualizar` converte o que é mecânico e lista o que pede decisão. Este fluxo
resolve a lista com a pessoa. Não importa de que versão o projeto veio: compare o que está no arquivo com o formato de hoje.
Pode rodar quantas vezes for preciso, até a lista esvaziar.
