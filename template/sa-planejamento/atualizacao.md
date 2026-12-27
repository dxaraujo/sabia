---
{"resumo": "Plano da atualização de versão no mesmo sistema: o diagnóstico, as decisões, os saltos e o mapa dos cenários que provam que ele continua fazendo o mesmo."}
---
# Atualização de versão — `<planejamento>/atualizacao.md`

```markdown
# Atualização de versão

**De:** Java 17, Spring Boot 3.2 · **Para:** Java 21, Spring Boot 3.5

## Diagnóstico

| Achado | Onde | Situação |
|---|---|---|
| `new URL(…)` obsoleto | 4 arquivos em `cliente/` | automático |
| biblioteca de relatório sem versão nova | `pom.xml` | impasse |

## Decisões

| Pergunta | Resposta | Dono | Até |
|---|---|---|---|
| Trocar ou esperar a biblioteca de relatório? | trocar pela que o projeto já usa em outro módulo | bia.lima | 2026-11-20 |

## Saltos

| Salto | Termina com | Fatias |
|---|---|---|
| 1. Java 21 | o sistema no ar em Java 21, com o framework de hoje | retratar o antes · aplicar e ajustar · conferir |
| 2. Spring Boot 3.5 | o sistema no ar no framework novo | aplicar e ajustar · conferir |
```

## O mapa dos cenários — `<planejamento>/cenarios.md`

No escopo `fechado`, o `sabia projeto` o cria vazio, com a virada; no `aberto`, ele nasce na fatia que retrata o antes. É ela que o preenche, um
cenário por linha, com os itens já com id. É dele que saem o gráfico da conferência, em Entregas, e a trava da
virada.

```markdown
# Cenários da atualização

**Conta:** cenários
**Virada:** bib-ft-019

| Regra | O que diz | No legado | Decisão | Grupo e categoria | Item | No sistema novo | Prova | Estado |
|---|---|---|---|---|---|---|---|---|
| CEN-01 | emprestar com multa aberta é recusado, com a mensagem de hoje | `provas/antes/CEN-01.json` | migra | Java 21 | bib-ft-014 | | | planejada |
```

- **Item**: a fatia de conferência do salto que prova o cenário. O cenário que se confere em dois saltos tem uma linha em cada um, com
  id próprio (`CEN-01`, `CEN-01B`). Sem item, o cenário não é conferido por ninguém e aparece no farol da virada.
- **No legado**: onde está a resposta guardada do antes. Sem dado pessoal nem segredo.
- As provas vão a `<planejamento>/provas/<id>.md`, no template `sa-verificar/provas.md`. O estado que vale é o calculado delas; a
  coluna Estado só marca o começo.
