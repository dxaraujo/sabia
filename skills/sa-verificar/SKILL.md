---
name: sa-verificar
description: "Acceptance against the spec in the Sabiá flow. Use when the user says \"verifica a ft-031\", \"testa a fatia\", \"executa os cenários\", \"teste de aceitação\", \"revisão humana da ft-031\". The verificar flow is the verifier: it runs in a fresh-context subagent (a copy of the caller's agent), starts the application only with the project's Executar commands, exercises every CT-nn scenario of the card and the spec like a real user on the test URLs (never production or real data), marks each one accepted, rejected, environment or possible change with evidence, writes only CT.csv in the spec folder and returns the 🔎 block (ACEITO, REJEITADO or AMBIENTE) to the caller, who checks git status, commits and takes the evidence to the MR. Called by sa-desenvolver.codificar before the MR and by sa-verificar.revisao-humana. The revisao-humana flow is the human review, only when the risk asks for it, by anyone, on the open MR branch: the person picks the scenarios, confirms each result and triages them in the MR."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.0.10"
---

# sa-verificar — O comportamento existe de verdade?
