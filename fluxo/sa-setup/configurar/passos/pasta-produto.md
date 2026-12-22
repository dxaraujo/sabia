---
{"resumo": "Pede a sigla da equipe (só na configuração inicial) e monta a pasta do produto .sabia/planejamento e as subpastas."}
---
## Entrada

A raiz e o `.sabia/config/agentes.json`, se existe.

## Faça

1. **Equipe.** A configuração começa sempre com uma equipe; as outras entram depois, pela
   `sa-setup.equipe` (o `npx sabia equipes adicionar`).
   Configuração inicial → pergunte a sigla da equipe: de 3 a 10 letras e números, sempre em minúsculas e sem acento (`pab`), fora das séries do
   Sabiá (`ep`, `ft`, `at`, `ata`, `adr`…), e para sempre, porque entra em todo id (`pab-ft-031`), na branch, no
   commit e no EWM. Atualização → mostre a equipe (ou as equipes) do `agentes.json`, sem perguntar.
2. **Pasta do produto** `.sabia/planejamento`, sem subpasta com uma equipe, com `backlog.md`, `epicos/`, `fatias/`,
   `sprints/`, `sustentacao/`, `atas/` e `prototipos/`. Mostre o que existe e o que será criado (só o que falta). A
   `sprints/` só com o modo `scrumban` já gravado: na equipe nova, quem a cria é o primeiro planejamento. O
   `equipe.json` e o `acordos.json` não: são da `sa-planejamento.inicial`.

## Pare se

- Nunca recrie o que existe.
- Nunca troque a sigla de uma equipe que já está no `agentes.json`.
