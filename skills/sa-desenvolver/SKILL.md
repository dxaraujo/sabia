---
name: sa-desenvolver
description: "Sabiá developer cycle for a slice or bug (FT-nnn), from pulling to merge, in the sa-desenvolvedor agent. Use when the user says \"vamos trabalhar na FT-031\", \"próxima\", \"implementa a FT-031\", \"retoma a FT-031\", \"terminei\", \"corrige os achados do MR\", \"abre o MR\", \"mergeia a FT-031\", \"fecha a FT-031\", \"autopilot FT-031\". iniciar: take the task in one step (size P/M/G, track trivial/rápida/complete, coding autonomy AI supervised/AI autopilot/manual, fixed to the end), ownership on the base branch, branch <id> and spec folder with status.md. codificar: TDD with layered backpressure, agent review (sa-revisor), agent verification (sa-verificador), lessons and MR with evidence and affected artifacts; manual resumes from validation on 'terminei'. autopilot (sa-autopilot agent): runs sa-desenvolvedor in a worktree, one stage at a time, with a circuit breaker. encerrar: merge with green CI and review by another developer, concluida on the base, epic closed on its last slice, spec archive. Only offers ELM (sa-elm)."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "2.1.37"
---

# sa-desenvolver — Do puxar ao merge
