---
{"resumo": "Revisão do agente: sa-revisar.revisar num subagente com a skill do papel (critérios de revisão C: spec · padrões · segurança) e triagem dos achados."}
---
## Entrada

A branch com a suíte verde e o diff contra `origin/<branch_base>`.

## Faça

1. Grave Fase `revisando`.
2. Lance a `sa-revisar.revisar` num subagente, com os critérios de revisão C (spec · padrões · segurança), os critérios
   de revisão do toolkit, a pasta de trabalho e o diff. É revisão do agente, sem valor de revisão oficial.
   Com mais de um repositório, uma chamada só, com a pasta e a branch base de cada um: o revisor lê os diffs juntos.
3. Cada achado tem severidade BLOQUEANTE, IMPORTANTE ou SUGESTÃO. Triagem:
   - `corrige` → tarefa `[R<n>]` no `tasks.md` e volta ao passo `tarefa`;
   - `adia` → passo `cadastro` (`obs` `origem ft-nnn`);
   - `volta-plano` → `sa-plano.replanejar`;
   - `volta-spec` → Em aberto ao especificador;
   - `descarta` → o motivo vai no MR.
4. A pessoa tria, com a recomendação do revisor (na IA autopilot, vale a recomendação, registrada em Desvios).
5. Guarde o resumo e o fecho `VEREDITO: …` para a Evidência do MR.

## Saída

Sem BLOQUEANTE aberto → passo `verificar`.

## Pare se

- `VEREDITO: AMBIENTE` sem o "sim" de seguir → a pessoa decide se segue.
- Sem a ferramenta de subagente → `precisa da pessoa: sem subagente para revisar`.
