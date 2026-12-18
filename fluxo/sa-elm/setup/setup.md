---
{"fluxo": "setup", "dono": "sa-especificador",
 "quando": ["a sa-setup.configurar perguntou \"usa ELM?\" e a resposta foi sim", "setup do ELM", "atualizar o pa", "configurar o ELM", "incluir a equipe no ELM"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa"],
 "passos": [
   {"id": "inicio", "chama": "sa-elm.regras", "saidas": {"dentro de um agente sa-*": "fim", "incluir uma equipe num pa que já existe": "equipe"}},
   {"id": "mcp", "saidas": {"falta o MCP ou a credencial": "devolver"}},
   {"id": "montar-pa", "saidas": {"a pessoa não sabe um valor obrigatório": "devolver"}},
   {"id": "et"},
   {"id": "gl"},
   {"id": "gravar-pa", "saidas": {"sem o sim": "montar-pa"}},
   {"id": "validar", "saidas": {"erro no elm_status": "montar-pa"}},
   {"id": "dados"},
   {"id": "bundle", "chama": "sa-elm.baixar", "saidas": {"seguir": "devolver"}},
   {"id": "equipe", "saidas": {"falta o MCP ou a credencial": "devolver", "o time ou o backlog já é de outra equipe do pa": "equipe", "sem o sim": "devolver"}},
   {"id": "devolver", "saidas": {"chamada direta, com o sim a seguir para a sa-setup": "→ sa-setup.configurar"}}
 ]}
---
# Setup — o ELM como dados para a sa-setup

Roda na sessão sem agente `sa-*`: os agentes não editam `.sabia/config`. Só produz dados: grava o
`pa` e devolve à `sa-setup.configurar` a chave `elm` do `agentes.json` (com o `bundle`) e o texto da seção ELM do
`sabia.md`. Quem aplica e regenera os agentes é a `sa-setup`. O `pa` é um só para todas as equipes; o time, a
categoria e o backlog de cada uma ficam em `ccm.equipes.<sigla>`, e a equipe nova entra pelo passo `equipe`. Roteiro do `pa`: [pa.md](~/.sabia/framework/skills/sa-elm/references/pa.md).
