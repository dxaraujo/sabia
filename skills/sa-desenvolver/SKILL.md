---
name: sa-desenvolver
description: "Sabiá developer cycle for a slice or bug (ft-nnn), from pulling to merge, in the sa-desenvolvedor agent. Use when the user says \"vamos trabalhar na ft-031\", \"próxima\", \"implementa a ft-031\", \"retoma a ft-031\", \"terminei\", \"corrige os achados do MR\", \"abre o MR\", \"mergeia a ft-031\", \"fecha a ft-031\", \"autopilot ft-031\". iniciar: take the task (size P/M/G, track trivial/rápida/complete, coding autonomy AI supervised/AI autopilot/manual, fixed to the end), ownership on the base branch, branch <id> (AI autopilot: a worktree) and spec folder. codificar: TDD with one task per subagent, layered backpressure, agent review (sa-revisar.revisar) and verification (sa-verificar.verificar) in subagents, lessons and MR with evidence; manual resumes on 'terminei'. AI autopilot runs the same flows in the worktree, decides by the recommendation and stops with 'precisa da pessoa', with a circuit breaker. encerrar: merge with green CI, concluida on the base, spec archive, worktree and run summary. Only offers ELM."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.0.10"
---

# sa-desenvolver — Do puxar ao merge
