---
{"fluxo": "setup", "dono": "sa-especificador",
 "quando": ["o sim à pergunta \"deseja configurar o ELM?\", no fim da sa-setup.configurar", "configure o ELM", "setup do ELM", "atualizar o pa", "ligar os requisitos no ELM", "incluir a equipe no ELM"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa"],
 "passos": [
   {"id": "inicio", "chama": "sa-elm.regras", "saidas": {"dentro de um agente sa-*, ou projeto sem o Sabiá configurado": "fim", "incluir uma equipe num pa que já existe": "equipe"}},
   {"id": "escopo", "saidas": {"nem itens de trabalho nem requisitos": "aplicar"}},
   {"id": "mcp", "saidas": {"falta o MCP ou a credencial": "devolver"}},
   {"id": "montar-pa", "saidas": {"a pessoa não sabe um valor obrigatório": "devolver"}},
   {"id": "et"},
   {"id": "gl"},
   {"id": "pasta-local"},
   {"id": "gravar-pa", "saidas": {"sem o sim": "montar-pa"}},
   {"id": "validar", "saidas": {"erro no elm_status": "montar-pa"}},
   {"id": "aplicar", "apelidos": ["dados"], "saidas": {"sem o sim": "devolver"}},
   {"id": "bundle", "chama": "sa-elm.baixar"},
   {"id": "gravar", "de": "commit-na-branch-base", "saidas": {"gravado": "devolver"}},
   {"id": "equipe", "saidas": {"falta o MCP ou a credencial": "devolver", "o time ou o backlog já é de outra equipe do pa": "equipe", "sem o sim": "devolver", "a equipe entrou no pa": "gravar"}},
   {"id": "devolver"}
 ]}
---
# Setup — configurar o ELM

Opcional e separado da `sa-setup`: roda no fim dela, com o "sim", ou depois, em outra sessão, com "configure o ELM". Sempre na sessão
sem agente `sa-*`, porque os agentes não editam `.sabia/config`. Rodar de novo mostra o que está ligado e muda só o que a pessoa pedir.

São duas partes, cada uma ligada ou não:

| Itens de trabalho | Requisitos | Como o projeto funciona |
|---|---|---|
| sim | sim | tarefas, horas e sprint no EWM; requisitos no DOORS depois de implementados |
| sim | não | tarefas, horas e sprint no EWM; os requisitos ficam no projeto |
| não | sim | requisitos no DOORS; nenhuma oferta de item, tarefa, hora ou sprint |
| não | não | sem ELM |

Grava o `pa`, a chave `elm` do `agentes.json`, a seção ELM do `sabia.md` e, se a pessoa escolher, o glossário no DOORS, e regenera os
agentes. O `pa` é um só para todas as equipes; o time, a categoria e o backlog de cada uma ficam em `ccm.equipes.<sigla>`, e a equipe
nova entra pelo passo `equipe`. Roteiro do `pa`: [pa.md](~/.sabia/framework/skills/sa-elm/references/pa.md).
