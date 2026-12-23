---
{"resumo": "Rápida e completo: sa-especificar.archive na branch base (archive e oferta de publicação); trivial não tem spec."}
---
## Entrada

O item concluído na branch base e a pasta da spec (`formato_spec` do `agentes.json`).

## Faça

1. Trivial (sem pasta da spec) → nada a arquivar; siga.
2. Rápida e completo: chame a `sa-especificar.archive` na branch base; ela volta para cá. Ela faz:
   - no OpenSpec, `openspec archive <id>-<slug> --skip-specs --yes`: o vigente é `docs/requisitos/`; no Kiro, nada se move;
   - com ELM, a publicação no DOORS. Quem encerra (com `desenvolvedor` ou `especificador`) roda a `sa-elm.publicar` com os
     requisitos já aprovados: é só levar ao DOORS o que o especificador aprovou. Sem o "sim" da escrita, grava
     `Publicação: pendente` no `status.md` arquivado.

A linha Execução do `status.md` já foi gravada no passo `concluir`, antes do archive.

## Saída

Spec arquivada (ou nada a arquivar) → passo `worktree`.

O archive avisa e devolve.
