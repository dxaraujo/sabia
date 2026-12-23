---
name: sa-setup
description: "Wizard that installs or updates the Sabiá flow in a project, in the default session. Use when the user says \"configurar o Sabiá\", \"adicionar a equipe …\", \"regenerar os agentes\", \"instalar o toolkit …\", \"atualizar os toolkits\", \"trazer os toolkits para o projeto\", \"customizar o passo …\", \"trocar o template …\", \"o que este projeto mudou?\". configurar: one sequence for first setup and updates; detects targets (Kiro, opencode), project, build and test commands, git base, GitLab and the database tool; decides formato_spec and validar_spec; writes .sabia/sabia.md, .sabia/config/agentes.json, the product folder, backlog.md and the MR template, generates the sa-* agents and offers the ELM setup last. equipe: adds another team (sabia equipes adicionar). toolkits: installs, updates and removes toolkits by running the sabia toolkits CLI (cache in ~/.sabia/toolkits, copy in the project: .sabia/toolkits and .agents/skills). customizar: swaps, inserts or removes a step or swaps a template, shows what changed and undoes it."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.1.0"
---

# sa-setup — Configurar o Sabiá no projeto
