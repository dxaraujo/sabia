---
{"resumo": "Atualiza o delta, o design.md e o tasks.md só no que mudou; acrescenta tarefas e registra o motivo em Desvios."}
---
## Entrada

O plano aprovado e o motivo de quem chamou.

## Faça

1. Atualize o delta, o `design.md` e o `tasks.md` (ou os arquivos da rápida) só no que mudou, pelo template
   `sa-plano/spec.md` e o do formato (`sa-plano/spec-kiro.md` ou `sa-plano/spec-openspec.md`).
2. Texto aprovado novo → reveja os critérios; no OpenSpec, rode de novo `npx sabia requisitos delta <id>`.
3. Acrescente tarefas; nunca desmarque as feitas.
4. Registre o motivo em Desvios do `status.json` (Tipo `plano`).
   Repositório a mais ou a menos muda também os `repositorios` do `status.json`, como na `sa-plano.plano.aprovar`.
5. Regra sem decisão → Em aberto ao P.O. e para só o que depende dela.

## Pare se

- Mudança arquitetural ou irreversível sem a decisão da pessoa.
