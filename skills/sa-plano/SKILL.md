---
name: sa-plano
description: "Plans a Sabiá slice or bug (ft-nnn) on the rápida and completo routes (trivial skips it), in the sa-desenvolvedor agent. Use when the user says \"planeja a cor-ft-031\", \"gera a spec\", \"cria as tasks\", \"replaneja\", \"o plano não serve\". Gathers facts through sa-pesquisar.pesquisar in a subagent, takes the technical decisions with the recommended option, cites in the spec each touched requirement and what changes in it, never copying the text (Kiro requirements.md/bugfix.md; in OpenSpec a command builds the ADDED/MODIFIED/REMOVED delta), and writes design and tasks by the track x format matrix: Kiro Quick Spec, Bugfix Spec or requirements -> design -> tasks; OpenSpec proposal + delta (+ design) + tasks. Offers one review of the whole plan with criteria L (sa-revisar.revisar in a subagent); the developer approves the plan (in AI autopilot, the recommendation approves and is recorded). replanejar changes only what changed when the approved plan no longer fits."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
---

# sa-plano — Decidir o como antes de codar
