---
{"resumo": "Modelos do plano no Kiro: .config.kiro, requirements.md (fatia), bugfix.md (bug na rápida), design.md e tasks.md."}
---
# Spec da fatia — Kiro

Pasta `.kiro/specs/<id>-<slug>/`. A matriz e as regras comuns do design e das tarefas: o template `sa-plano/spec.md`.
Os títulos que o Kiro lê ficam exatamente como abaixo, em inglês.

## `.config.kiro` (Kiro)

Uma linha de JSON, criada pela `sa-desenvolver.iniciar.atribuicao`:

```json
{"specId": "<uuid v4>", "workflowType": "requirements-first", "specType": "feature"}
```

`specType`: `feature` (fatia) ou `bugfix` (bug). `specId`: um UUID novo (`uuidgen`, em minúsculas).

## `requirements.md` (Kiro, fatia)

```markdown
# Requirements Document

## Introduction
ft-<nnn> — <título>. <o comportamento que a fatia entrega, em 2–3 frases.> Ficha: `<caminho da ficha>`.

## Glossary
- **<Sistema_X>**: <o componente que responde pelos critérios>
<!-- só os termos usados aqui; nenhum → a seção não aparece. -->

## Requirements

### Requirement 1: <id> <título>
**Ação:** <inclui | altera | exclui> · **Texto:** `<caminho do arquivo do requisito>`
**O que muda:** <uma frase>
**Cenários:** `<planejamento>/fatias/<id>-<slug>/<id>-<slug>.feature`
<!-- o texto do requisito não é copiado. Comportamento sem requisito: só o título. -->

#### Acceptance Criteria
1. QUANDO <gatilho>, ENTÃO o <Sistema_X> DEVE <resultado> (CT-001)
2. ENQUANTO <estado>, o <Sistema_X> DEVE <resultado> (CT-002)
3. SE <condição indesejada>, ENTÃO o <Sistema_X> DEVE <resultado> (CT-003)
```

Padrões EARS: `QUANDO … ENTÃO … DEVE` · `ENQUANTO … DEVE` · `SE … ENTÃO … DEVE` · `ONDE … DEVE`. Critérios
numerados `N.M`, cada um com o `CT-nnn` que o evidencia; o `tasks.md` cita `N.M`.

## `bugfix.md` (Kiro, bug na rápida)

```markdown
# Bugfix Requirements Document

## Introduction
ft-<nnn> — <título>. Ficha: `<caminho da ficha>`. Fonte do comportamento correto: <sigla>-<id> | D-nn | regra óbvia.

## Bug Analysis

### Current Behavior (Defect)
1.1 QUANDO <condição>, ENTÃO o sistema <faz o errado> — evidência: <log, consulta, passo a passo> (CT-001)

### Expected Behavior (Correct)
2.1 QUANDO <condição>, ENTÃO o sistema DEVE <o certo> (CT-001)

### Unchanged Behavior (Regression Prevention)
3.1 QUANDO <condição vizinha>, ENTÃO o sistema DEVE CONTINUAR A <comportamento de hoje> (CT-002)

### Bug Condition
    FUNÇÃO condicaoDoDefeito(entrada)
      RETORNA <predicado que separa as entradas afetadas>
    FIM

### Fix Property
Para toda entrada com `condicaoDoDefeito`, o resultado é o de 2.x.

### Preservation Property
Para toda entrada sem `condicaoDoDefeito`, o resultado é igual ao de antes da correção.

## Requisitos tocados

- <id> <título> · <altera | exclui> · `<caminho do arquivo do requisito>` · <o que muda, em uma frase>
```

Current, Expected e Unchanged vêm do Pedido e de Não muda da ficha. `## Requisitos tocados` só quando os artefatos afetados têm
requisito. As primeiras tarefas do bug são sempre o teste que reproduz o defeito e os testes de preservação.

## `design.md` (completo e Quick Spec)

Na rápida, só Overview, Architecture e Testing Strategy, e as outras quando têm o que dizer; no completo, as que a fatia usa.
Na fatia P da migração com a `migration/` (a ficha tem `tipo_fatia`), a Quick Spec não tem `design.md`: as Decisões técnicas vão nas
Notes do `tasks.md`. No completo da migração, Architecture e Components and Interfaces partem da
arquitetura alvo, com a origem (`migration/target_architecture.md § <componente>`).

```markdown
# Design Document: ft-<nnn> <título>

## Overview
<abordagem em 3–6 linhas; no bug, a causa raiz com arquivo:linha>

## Architecture
<padrões a seguir (análogos, com arquivo:linha) · árvore de arquivos (criar | alterar) · árvore de chamadas do caminho principal>

## Components and Interfaces
<assinaturas e contratos>

## Data Models
<tabelas e colunas reais, contratos de API ou arquivo; DDL necessária → item BD>

## Correctness Properties
### Property 1: <título>
*Para qualquer* <entrada válida>, <o que deve valer>.
**Validates: Requirements 1.1, 1.3**

## Error Handling
<o que é rejeitado, registrado, desfeito; transação; como repetir não duplica>

## Testing Strategy
- Pontos de teste: <o mais alto possível, pela interface pública>
- Critérios de pronto:

| Cenário | Como executar | Onde verificar |
|---|---|---|
| CT-001 | <chamada, tela ou job> | <resposta · banco · log> |

## Decisões técnicas
- <decisão> — <motivo>; <consequência: o que fica mais fácil ou mais difícil> (<ADR <sigla>-NNNN | local>)

## Riscos
<concorrência, volume, dependências, DDL pendente>
```

## `tasks.md`

````markdown
# Implementation Plan: ft-<nnn> <título>

## Overview
<1–2 linhas: ordem e estratégia (teste primeiro, do núcleo para a borda)>

## Tasks

- [ ] 1. <comportamento> (CT-001)
  - [ ] 1.1 Teste em `<Teste>` (vermelho) e implementar `<unidade>` imitando `<análogo>` (verde)
  - Pronto quando: `<comando de teste único>` verde
  - _Requirements: 1.1_
- [ ]* 2. <tarefa opcional>
  - Pronto quando: `<comando>` verde
  - _Requirements: 1.2_
- [ ] 3. Suíte completa (compilar, testes, lint, cobertura)

## Task Dependency Graph

```json
{"waves": [{"id": 0, "tasks": ["1.1"]}, {"id": 1, "tasks": ["2"]}]}
```

## Notes
- <por que uma tarefa depende da outra, se não for óbvio>
````
