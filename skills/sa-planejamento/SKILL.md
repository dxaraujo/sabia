---
name: sa-planejamento
description: "Cycle rituals of the Sabiá flow with written policies (Kanban with WIP, forecast by throughput, no story points). Use when the user says \"monta o planejamento\", \"acordos do time\", \"rever a equipe\", \"roadmap\", \"planejar a sprint\", \"reabastecer a sprint\", \"virada de sprint\", \"review da sprint\", \"retrospectiva\", \"fechar a sprint\". Sets up the team (equipe.json: GitLab user, developer/specifier/product permissions, hours, absences), the team agreements (acordos.json: timebox, WIP per status, SLE, DoD, urgente class, support slack, sizes, IA autopilot circuit breaker, task id in commit, scenario mark in tests) and an optional roadmap. Plans the sprint (rollover of open items, capacity from throughput minus slack, specification, development and support lines, goal) or refills it mid-cycle; runs the review (delivered items with MR evidence, feedback, new requests through capture) and the data-driven retrospective (with the curation of learned rules). State goes straight to the base branch; ELM is only offered."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.0.11"
---

# sa-planejamento — Os ritos do ciclo
