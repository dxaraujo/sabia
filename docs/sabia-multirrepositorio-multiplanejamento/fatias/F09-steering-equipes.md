# F09 — Steering

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f09-steering-equipes` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md), [F08](F08-fluxos-planejamento.md) |
| **Tamanho** | M |
| **Decisões da demanda** | Q5, Q12 |

**Na demanda (seção 10):** **Steering:** seções Equipes no `sabia.md`; Regras aprendidas por equipe

## Escopo

- `skills/sa-setup/assets/steering/sabia.md`: seção Equipes (gerada) e a regra do `npx sabia equipe`; sai a parte
  das Regras aprendidas da equipe.
- `fluxo/sa-planejamento/retrospectiva/*`: grava em `<planejamento>/regras-aprendidas.md`; `sa-revisar`, `sa-plano`
  leem as duas fontes; `template/sa-planejamento/regras-aprendidas.md`.
- `cli/agentes.mjs`: imprime a seção Equipes (o mesmo mecanismo das tabelas de toolkit).
- O revisor de um item cita as regras aprendidas da equipe dele e as do repositório, nunca as de outra equipe.

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
