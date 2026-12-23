---
{"resumo": "Modelos do plano no OpenSpec: .openspec.yaml, proposal.md, o delta specs/<cap>/spec.md, design.md (só no completo) e tasks.md."}
---
# Spec da fatia — OpenSpec

Pasta `openspec/changes/<id>-<slug>/`. A matriz e as regras comuns do design e das tarefas: o template
`sa-plano/spec.md`. Os títulos que o `openspec validate` confere ficam exatamente como abaixo, em inglês.

## `.openspec.yaml` (OpenSpec)

Os metadados da change, criados pela `sa-desenvolver.iniciar.atribuicao` (o mesmo que o `openspec new change` grava):

```yaml
schema: spec-driven
created: <AAAA-MM-DD>
```

Com `validar_spec` no `agentes.json`, o plano só é aprovado com
`openspec validate <id>-<slug> --type change --strict --no-interactive` sem erro nem aviso: os títulos em inglês
abaixo, todo requisito com `#### Scenario:` e toda tarefa com checkbox.

## `proposal.md` (OpenSpec)

```markdown
**Fatia:** [ft-<nnn>](<caminho da ficha>) · **Trilha:** <rapida | completo>

## Why
<motivo, a partir da Entrada e do Objetivo da ficha>

## What Changes
- <o que muda>
<!-- no bug: Atual · Esperado · Não muda -->

## Capabilities
### New Capabilities
- `<cap>`: <o que ela cobre>
### Modified Capabilities
- `<cap>`: <o que muda nela>

## Impact
- <código, APIs e dados afetados>
```

Na rápida, que não tem `design.md`, as Decisões técnicas vão numa seção `## Decisões técnicas` no fim.

## Delta OpenSpec — `specs/<cap>/spec.md`

```markdown
## ADDED Requirements

### Requirement: <sigla>-<id> <título>
<texto completo do requisito, copiado do aprovado>
<!-- versão de referência: <data-hora ISO do DOORS | —> -->

#### Scenario: CT-nn <título>
- **WHEN** <gatilho>
- **THEN** <resultado visível>

## MODIFIED Requirements

### Requirement: <sigla>-<id> <título>
<o texto inteiro novo, não só o trecho que muda>

## REMOVED Requirements

### Requirement: <sigla>-<id> <título>
**Reason**: <por que sai>
**Migration**: <o que fazer com o que dependia dele>
```

- Operação pela ação dos artefatos afetados: `ADDED` = inclui · `MODIFIED` = altera · `REMOVED` = exclui. `RENAMED` não se usa:
  renomear é altera.
- `<sigla>` ∈ HF · UC · REG · MSG · EL · GL · RF · RNF; `<id>` = id do ELM, ou o provisório `<ep|ft>nn-nn` no requisito novo (sem ELM, o
  provisório é o definitivo).
- `<cap>` em kebab-case; um requisito vive numa só. Requisito existente na especificação vigente mantém a `<cap>` de lá; o novo
  usa o slug do épico pai, ou o da fatia sem pai.
- O texto é copiado, sem reescrever, do arquivo aprovado de `elm/` (com ELM) ou da especificação vigente com as regras
  aprovadas da ficha (sem ELM).

## `design.md` (só no completo)

```markdown
## Context
<estado atual, com arquivo:linha do research.md>

## Goals / Non-Goals
**Goals:** <…> · **Non-Goals:** <…>

## Decisions
- <decisão> — <motivo>; <consequência> (<ADR <sigla>-NNNN | local>)
<!-- contratos e dados; os critérios de pronto (Cenário CT-nn · Como executar · Esperado · Onde verificar) também aqui -->

## Risks / Trade-offs
- <risco> → <mitigação>
```

## `tasks.md`

```markdown
## 1. <grupo>
- [ ] 1.1 Teste: <cenário> (CT-01), vermelho, e <implementação>, verde — pronto: `<comando>`

## 2. Validação
- [ ] 2.1 Suíte completa (compilar, testes, lint, cobertura)
```
