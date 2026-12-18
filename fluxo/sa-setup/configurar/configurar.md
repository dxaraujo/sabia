---
{"fluxo": "configurar", "dono": "sa-especificador",
 "quando": ["instalar ou atualizar o Sabiá no projeto: sabia.md, agentes.json, formato da spec e validação dela, \"usa ELM?\", pasta do produto e os 2 agentes", "configurar o Sabiá", "atualizar a configuração do Sabiá", "acrescentar um repositório ao projeto", "regenerar os agentes", "ligar o toolkit", "aplicar os dados da sa-elm.setup"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "saidas": {"dentro de um agente sa-*, sem git e sem o sim para o git init, ou projeto do Sabiá 2 (o npx sabia atualizar vem antes)": "fim"}},
   {"id": "pre-checagem", "saidas": {"falta uma ferramenta obrigatória (git, Node 18+ com npm, uv) e a pessoa não instala, ou as skills do Sabiá num alvo": "fim", "um comando de instalação falhou": "fim"}},
   {"id": "projeto", "saidas": {"o principal é outro repositório": "fim"}},
   {"id": "comandos"},
   {"id": "git", "saidas": {"projeto do zero sem o projeto no GitLab: a pessoa o cria e volta": "fim", "a branch base não aceita push e a pessoa não indica outra": "fim"}},
   {"id": "gitlab"},
   {"id": "banco"},
   {"id": "formato-spec", "saidas": {"OpenSpec escolhido sem o CLI instalado": "formato-spec"}},
   {"id": "pasta-produto"},
   {"id": "elm", "chama": "sa-elm.setup"},
   {"id": "glossario"},
   {"id": "especificacao"},
   {"id": "navegador"},
   {"id": "sustentacao"},
   {"id": "toolkits"},
   {"id": "agentes-papeis"},
   {"id": "agentes-regras"},
   {"id": "verificacao"},
   {"id": "autonomia"},
   {"id": "steering"},
   {"id": "sabia-md"},
   {"id": "ponteiros"},
   {"id": "agentes", "saidas": {"o gerador recusou (override ou caminho inválido)": "toolkits"}},
   {"id": "backlog"},
   {"id": "openspec", "saidas": {"o openspec init falhou": "fim"}},
   {"id": "template-mr"},
   {"id": "codeowners"},
   {"id": "gitignore"},
   {"id": "conferir"},
   {"id": "commit"},
   {"id": "proximo", "saidas": {"sim, seguir para o planejamento": "→ sa-planejamento.inicial", "veio só aplicar os dados de uma sa-elm.setup": "fim"}}
 ]}
---
# Configurar — instalar ou atualizar o Sabiá no projeto

Instalação e atualização numa sequência só, também numa pasta vazia (o **projeto do zero**: a setup entrevista
produto e stack, e o esqueleto do código é o primeiro item do backlog): com `.sabia/config/agentes.json` no projeto, cada passo mostra o que
está gravado e só pergunta o que muda. Pergunta "usa ELM?" e, com sim, chama a `sa-elm.setup` e aplica os dados que
ela devolve. Decide o `formato_spec` (Kiro ou OpenSpec) e, no OpenSpec, se o CLI `openspec` valida a spec
(`validar_spec`), grava o `.sabia/sabia.md` com seções fechadas (Projeto e Comandos por mescla), cria os arquivos de orientação do
agente que faltam (`product.md`, `tech.md` e `structure.md` no Kiro, `AGENTS.md` no opencode) e gera os
2 agentes (`sa-desenvolvedor` e `sa-especificador`, cada um principal e subagente de si mesmo: a pesquisa, a
revisão, a verificação e a tarefa rodam numa cópia dele com a skill do papel) nos formatos do opencode e do Kiro.

Os passos de `projeto` a `autonomia` só montam a configuração e mostram; nada que a ferramenta carrega é gravado
antes do passo `sabia-md`. Os cartões: [wizard.md](~/.sabia/framework/skills/sa-setup/references/wizard.md). O
`agentes.json` e o gerador: [agentes.md](~/.sabia/framework/skills/sa-setup/references/agentes.md). Toolkits:
[toolkits.md](~/.sabia/framework/skills/sa-setup/references/toolkits.md).
