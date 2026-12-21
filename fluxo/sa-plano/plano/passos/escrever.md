---
{"resumo": "Escreve pela matriz trilha × formato: Quick Spec, Bugfix Spec ou spec completa no Kiro; proposal, delta, design e tasks no OpenSpec."}
---
## Entrada

O delta, o `research.md`, as decisões, a trilha (`status.md`), o tipo (fatia ou bug) e o `formato_spec`.

## Faça

1. Escreva pela matriz do template `sa-plano/spec.md`, com os modelos só do formato do projeto: o template `sa-plano/spec-kiro.md` ou o template `sa-plano/spec-openspec.md`:

   | Trilha | Kiro | OpenSpec |
   |---|---|---|
   | rápida fatia | Quick Spec: `requirements.md`, `design.md` e `tasks.md` numa passada, sem portões | `proposal.md` + delta + `tasks.md` |
   | rápida bug | Bugfix Spec: `bugfix.md`, `design.md`, `tasks.md` | `proposal.md` + delta MODIFIED + `tasks.md` |
   | completo | `requirements.md` → `design.md` → `tasks.md` | `proposal.md` + delta + `design.md` + `tasks.md` |

   Não existe arquivo `plano.md`: o plano é a spec da matriz, com o `research.md` e o `status.md`.
2. Completo: uma parte por vez, com o passo `revisar` entre elas.
3. `design.md`: os títulos fixos do formato, Decisões técnicas e os critérios de pronto (Cenário `CT-nn` · Como
   executar · Esperado · Onde verificar).
4. `tasks.md`: uma tarefa por comportamento, teste primeiro, comando de pronto e o `CT-nn`; no Kiro com
   `_Requirements: N.M_`, no OpenSpec com `- [ ] 1.1`. Refatoração preparatória entra como tarefa. A última tarefa é
   a suíte completa.
   Com mais de um repositório, cada tarefa é de um só: cite os arquivos com o caminho dele (`repos/frontend/src/…`) e o comando da coluna dele. O
   contrato entre eles (a API que um expõe e o outro chama) vai no `design.md`, e a tarefa de quem expõe vem antes.
5. Aplique as Regras aprendidas, as da equipe e as do repositório, lidas no passo `ler`.
6. O plano mostra que a fatia passa de G → pare e ofereça "vira épico", como no `sa-desenvolver.iniciar.assumir`:
   pelo passo `gravar`, a linha `ep-nn` (`a-moldar`, `obs` `veio de ft-nnn`) e a FT `cancelada` com `virou ep-nn`.

## Saída

Parte escrita (ou o plano inteiro, na rápida) → passo `revisar`.

## Pare se

- Passa de G: vira épico (a saída passa ao pitch).
