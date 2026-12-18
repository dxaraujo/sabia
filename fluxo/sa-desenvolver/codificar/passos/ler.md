---
{"resumo": "Lê o plano, o delta, o research.md, a ficha, os Comandos do sabia.md e as Regras aprendidas; não lê o ELM."}
---
## Entrada

A branch `<id>`, o `status.md` (Trilha, Autonomia, Fase, Retomar) e a pasta da spec.

## Faça

1. Rápida e completo: leia o `tasks.md` (no Kiro, o da Quick Spec, da Bugfix Spec ou da spec completa), o
   `design.md` onde existe, o delta com o texto completo dos requisitos tocados (OpenSpec: `specs/<cap>/spec.md`;
   Kiro: `requirements.md` ou `bugfix.md`), o `proposal.md` (OpenSpec) e o `research.md`.
2. Sempre: a ficha (Cenários `CT-nn`, artefatos afetados), os Comandos de build e teste do `.sabia/sabia.md` e as
   Regras aprendidas: as da equipe do item (`<planejamento>/regras-aprendidas.md`, se existe) e as do repositório (no `sabia.md`). No trivial: o pedido e a ficha, se houver.
3. Não leia o ELM: o delta já traz o texto.
4. Retomada: siga do passo que o Retomar indica (na IA autopilot, pela regra Retomada da skill).

## Saída

Contexto lido → passo `preparar`; volta da codificação manual → passo `validar`.

## Pare se

- Rápida ou completo sem o plano (os arquivos da matriz do template `sa-plano/spec.md`, ou o `research.md`) → "o plano é
  da `sa-plano.plano`" e pare.
