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
<motivo, do Pedido da ficha, em 1 ou 2 frases>

## What Changes
- <o que muda>
<!-- no bug: Atual · Esperado · Não muda -->

## Capabilities
### New Capabilities
- `<cap>`: <o que ela cobre>
### Modified Capabilities
- `<cap>`: <o que muda nela>

## Impact
- <código (arquivo:linha), APIs e dados afetados>
```

Na rápida, que não tem `design.md`, as Decisões técnicas vão numa seção `## Decisões técnicas` no fim.

## Delta OpenSpec — `specs/<cap>/spec.md`

Com requisito na ficha, quem monta é o `npx sabia requisitos delta <id>`: não o escreva à mão. O modelo abaixo é o formato dele e
serve à fatia que não toca requisito, com um `Requirement` por comportamento.

```markdown
## ADDED Requirements

### Requirement: <sigla>-<id> <título>
<texto completo do requisito>

Cenários: `<planejamento>/fatias/<id>-<slug>/<id>-<slug>.feature`

#### Scenario: CT-nnn <título>
- **GIVEN** <o Dado do cenário, em português>
- **WHEN** <o Quando>
- **THEN** <o Então, com os valores>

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
- `<cap>` em kebab-case: a `funcionalidade` do requisito; sem requisito, o slug do épico pai, ou o da fatia sem pai.
- O cenário é o do `.feature` da fatia, com o mesmo `CT-nnn`: Dado vira **GIVEN**, Quando **WHEN**, Então **THEN** e E ou Mas, **AND**, com o
  texto em português; os Exemplos do Esquema vão como tabela logo abaixo. O `openspec validate --strict` recusa `**Dado**`/`**Quando**`/`**Então**`.

## `design.md` (só no completo)

Na migração com a `migration/`, o Context e as Decisions partem da arquitetura alvo, com a origem (`migration/target_architecture.md §
<componente>`).

```markdown
## Context
<estado atual, com arquivo:linha>

## Goals / Non-Goals
**Goals:** <…> · **Non-Goals:** <…>

## Decisions
- <decisão> — <motivo>; <consequência> (<ADR <sigla>-NNNN | local>)
<!-- contratos e dados; os critérios de pronto (Cenário CT-nnn · Como executar · Onde verificar) também aqui -->

## Risks / Trade-offs
- <risco> → <mitigação>
```

## `tasks.md`

```markdown
## 1. <grupo>
- [ ] 1.1 Teste do CT-001, vermelho, e <implementação> imitando `<análogo>`, verde — pronto: `<comando>`

## 2. Validação
- [ ] 2.1 Suíte completa (compilar, testes, lint, cobertura)
```
