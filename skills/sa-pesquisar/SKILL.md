---
name: sa-pesquisar
description: "Neutral, read-only research of the Sabiá flow, run in a fresh-context subagent that is a copy of the caller's agent with this skill: receives scope, questions and hints from the caller (sa-plano, sa-prd, sa-refinar, sa-entrevistar, sa-atender) or from the main session on a direct request, builds 3 to 7 questions when none come, investigates structure, current flow, analogous features, reuse, data (read-only, counts only), tests and documentation (the slice's spec folder, repository specs, the ELM bundle, live ELM in read mode), and returns only facts with file:line in the research.md sections, up to about 150 lines. Use when the user says \"pesquisa o código da ft-031\", \"onde isso está implementado\", \"research\", \"entender o código antes de planejar\". Writes nothing and never launches another subagent: the caller keeps the result (research.md belongs to sa-plano) and checks git status before and after. Never invents a file, class, column or route; what it did not find goes to Não encontrado."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.0.11"
---

# sa-pesquisar — Fatos antes de decidir
