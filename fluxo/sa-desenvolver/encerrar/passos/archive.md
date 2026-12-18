---
{"resumo": "Rápida e completo: sa-especificar.archive na branch base (archive e oferta de publicação), com a linha Execução do loop no status.md; trivial não tem spec."}
---
## Entrada

O item concluído na branch base e a pasta da spec (`formato_spec` do `agentes.json`).

## Faça

1. Trivial (sem pasta da spec) → nada a arquivar; siga.
2. Rápida e completo: chame a `sa-especificar.archive` na branch base; ela volta para cá. Ela faz:
   - sem ELM: no OpenSpec, `openspec archive <id>-<slug> --yes` funde o delta na especificação vigente; no Kiro, as specs
     em `.kiro/specs/` continuam sendo o vigente;
   - com ELM: no OpenSpec, `openspec archive <id>-<slug> --skip-specs --yes`, e a publicação no DOORS.
     Quem encerra (com `desenvolvedor` ou `especificador`) roda a `sa-elm.publicar` com os arquivos já aprovados: é só
     levar ao DOORS o que o especificador aprovou. Sem o "sim" da escrita, grava `Publicação: pendente` no `status.md`
     arquivado.

3. No mesmo commit do archive, no `status.md`: a linha `| Execução | … |`, com o que `npx sabia loop resumo <id>`
   devolve (sem o loop nesta máquina, a linha fica fora) e, com mais de um repositório, o Estado `mesclado AAAA-MM-DD`
   de cada linha da tabela.

## Saída

Spec arquivada (ou nada a arquivar) → passo `worktree`.

## Pare se

Nunca: o archive avisa e devolve.
