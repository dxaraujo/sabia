---
name: sa-plano
description: "Plans a Sabiá slice or bug (ft-nnn) on the rápida and completo routes (trivial skips it), in the sa-desenvolvedor agent. Use when the user says \"planeja a ft-031\", \"gera a spec\", \"cria as tasks\", \"replaneja\", \"o plano não serve\". Gathers facts through sa-pesquisar.pesquisar in a subagent and writes research.md, takes the technical decisions with the recommended option, copies the approved requirement text into the spec delta without rewriting it (OpenSpec ADDED/MODIFIED/REMOVED or Kiro requirements.md/bugfix.md with the full block of each touched requirement), and writes design and tasks by the track x format matrix: Kiro Quick Spec, Bugfix Spec or requirements -> design -> tasks; OpenSpec proposal + delta (+ design) + tasks. Offers 'quer revisar agora?' with review criteria L (sa-revisar.revisar in a subagent); the developer approves the plan (in AI autopilot, the recommendation approves and is recorded). replanejar changes only what changed when the approved plan no longer fits."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.0.10"
---

# sa-plano — Decidir o como antes de codar
