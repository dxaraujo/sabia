---
name: sa-setup
description: "Wizard that installs or updates the Sabiá flow in a project, in the default session. Use when the user says \"configurar o Sabiá\", \"resolver as pendências da atualização\", \"adicionar a equipe …\", \"regenerar os agentes\", \"instalar o toolkit …\", \"atualizar os toolkits\", \"customizar o passo …\", \"trocar o template …\", \"o que este projeto mudou?\". configurar: first setup and changes; detects targets (Kiro, opencode), project, commands, git base, GitLab and the database tool; writes .sabia/sabia.md, .sabia/config/agentes.json, the product folder, backlog.md and the MR template, generates the sa-* agents and offers the ELM setup last. atualizar: after npx sabia atualizar, solves with the person what the CLI could not convert. equipe: adds another team (sabia equipes adicionar). toolkits: installs, updates and removes toolkits by running the sabia toolkits CLI. customizar: swaps, inserts or removes a step or swaps a template, shows what changed and undoes it."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
---

# sa-setup — Configurar o Sabiá no projeto
