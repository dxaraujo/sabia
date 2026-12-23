---
name: sa-elm
description: "IBM ELM utility of the Sabiá flow, through the elm MCP: DOORS Next for requirements and EWM for tasks (DEV, ESP, ATD), without ETM. Use when the user says \"criar o item no ELM\", \"finalizar a tarefa no ELM\", \"lançar horas\", \"publicar no DOORS\", \"baixar o bundle\", \"o DOORS mudou?\", \"confere com o EWM\", \"importar do EWM\", \"criar a iteração no EWM\", \"lint do ELM\", \"setup do ELM\", \"visualizar o bundle\". Every ELM write and download goes through this skill; other skills only offer it and go on with any answer. Flows: setup data for sa-setup (pa_<name>.json, the elm key, the ELM section and rules), create the backlog item and the task when work is taken, finish or cancel the task, log hours and hour reports, import EWM defects and backlog items, publish the approved requirements of a slice to DOORS after the merge, create the sprint iteration, compare the sprint with EWM or the requirements with DOORS, lint DOORS against the repository, download the bundle or a requirement original, and the offline bundle view."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
  version: "3.1.0"
---

# sa-elm — utilitário do ELM
