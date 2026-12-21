---
name: sa-revisar
description: "Plan and code review in the Sabiá flow. Use when the user says \"revisa o plano da ft-031\", \"revisa o código da ft-031\", \"code review\", \"revisa o MR da ft-031\", \"aprovar o MR !42\". The revisar flow is the independent reviewer: it runs read-only in a fresh-context subagent (a copy of the caller's agent), judges the files against their source (never the author's explanation) with review criteria L (slice plan) or C (code, on the spec, standards and security axes) plus toolkit rubrics and learned rules, and returns the report to the caller, writing nothing; only a BLOQUEANTE fails it. Called by sa-plano.plano, sa-plano.replanejar, sa-desenvolver.codificar and sa-revisar.mr. The mr flow is the official human review of a code MR: another developer is recommended, but the author may review his own MR. It reads the MR and its CI, gets the C report, triages each finding in the MR (corrige, adia, volta-plano, volta-spec, descarta) and approves or requests changes; the merge stays with the author."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.0.10"
---

# sa-revisar — Revisão de plano e de código
