---
{"resumo": "Rápida e completo: sa-especificar.archive na branch base (archive e oferta de publicação); trivial não tem spec."}
---
## Entrada

O item concluído na branch base e a pasta da spec (`formato_spec` do `agentes.json`).

## Faça

1. Trivial (sem pasta da spec) → nada a arquivar; siga.
2. Rápida e completo: chame a `sa-especificar.archive` na branch base; ela volta para cá. Ela faz:
   - no OpenSpec, `openspec archive <id>-<slug> --skip-specs --yes`; no Kiro, nada se move;
   - com os requisitos no ELM, a `sa-elm.publicar` com os que a fatia implementou: o que sobe sai do projeto; sem o
     "sim", fica no oficial como `falta subir ao ELM`.

## Saída

Spec arquivada (ou nada a arquivar) → passo `worktree`.
