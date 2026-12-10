---
{"fluxo": "toolkits", "dono": "sa-especificador",
 "quando": ["instalar, atualizar ou remover um toolkit no projeto, ou baixar os que ele usa, pela conversa: o agente comanda e o CLI executa", "instalar o toolkit …", "atualizar os toolkits", "remover o toolkit …", "baixar os toolkits do projeto", "quais toolkits existem?", "cadastrar o índice de toolkits"],
 "travas_gerais": ["sim-da-pessoa"],
 "passos": [
   {"id": "inicio", "saidas": {"dentro de um agente sa-*": "fim", "sem .sabia/config/agentes.json": "→ sa-setup.configurar", "baixar os toolkits do projeto": "aplicar"}},
   {"id": "indice"},
   {"id": "listar", "saidas": {"nada a fazer": "fim"}},
   {"id": "aplicar", "saidas": {"o CLI recusou": "listar"}},
   {"id": "resultado"}
 ]}
---
# Toolkits — pela conversa

A pessoa pede ao agente e o agente roda o CLI `sabia toolkits` com `-y`: ele baixa, valida, liga as skills aos agentes
pelos papéis e regenera os agentes e o `sabia.md`. O menu do `sabia toolkits` no terminal é a segunda forma de fazer
o mesmo. Cartões T1 a T3 do [wizard.md](~/.sabia/framework/skills/sa-setup/references/wizard.md); o formato dos
toolkits, no [toolkits.md](~/.sabia/framework/skills/sa-setup/references/toolkits.md).
