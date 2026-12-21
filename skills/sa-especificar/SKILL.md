---
name: sa-especificar
description: "Specifier tools of the Sabiá flow outside the PRD, on the base branch. Use when the user says \"editar o elm/ da ft-031\", \"alterei ft-031\", \"gerar o protótipo do ep-03\", \"o cliente respondeu a v2\", \"tenho a transcrição da reunião\", \"archive da ft-031\". elm: with ELM only, prepares the official text a slice or bug changes, one file per affected artifact (HF, UC, REG, MSG, EL, GL, RF, RNF) in the spec's elm/ folder: downloads the DOORS original via sa-elm, commits it as the base, edits by the card's mode (supervised AI; autopilot AI, only the edit in a subagent; manual in DOORS, synced on \"alterei\") and gets each file approved. prototipo: generates the prototype as plain HTML from the item's document (checked with the Playwright MCP when enabled) or takes one made elsewhere, registers version vN (fictitious data only) and the client's answer as a decision. reuniao: turns a meeting transcript into an approved ATA. archive: after the merge, archives the OpenSpec change and, with ELM, asks to publish to DOORS."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.0.11"
---

# sa-especificar — elm/, protótipo, reunião e archive
