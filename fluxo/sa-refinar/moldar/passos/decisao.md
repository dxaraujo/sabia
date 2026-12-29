---
{"resumo": "Registra a decisão de investimento de quem tem produto na ficha e na linha do épico; o que cabe em G vira fatia aceita."}
---
## Entrada

O `pitch.md` e a ficha do épico, do passo `pitch`.

## Faça

A decisão de investimento é de quem tem `produto` no `equipe.json`. Sem essa pessoa na sessão: mostre os nomes com `produto`; o
épico fica `a-moldar`, e só o pitch e a ficha gravam (`ep-nn pitch`).

| Decisão | Linha do épico | `investimento`, na ficha | Commit |
|---|---|---|---|
| investir | status `em-especificacao`; na sprint aberta, a linha `ep-nn · especificação` com `iniciada_em` = hoje (se vazia; a linha nasce se falta) | `decisao`: `investir`, com `por` e `em` | `ep-nn investir` |
| cancelar | status `cancelado`, coluna `motivo` `não investir: <motivo> · desde <hoje>` | `decisao`: `cancelar`, com `por`, `em` e `motivo`; a pasta fica | `ep-nn cancelar` |
| cabe em G (não é épico) | status `cancelado`, coluna `motivo` `virou ft-nnn · desde <hoje>` | `decisao`: `cancelar`, com `por`, `em` e o `motivo` `cabe em G, virou ft-nnn` | `ep-nn cancelar` |

**Cabe em G**: a fatia nasce pelo passo `cadastro`, já `aceita` (com o tamanho), com `veio de ep-nn` na
`obs` e a ficha curta com o `pedido` do épico (o épico antigo, sem ele: o Problema do pitch). A linha do épico, a da fatia, o `pitch.md` e a ficha do épico vão no mesmo commit.

## Saída

Investir, cancelar ou sem quem tem `produto` → passo `commit-na-branch-base`, com o `pitch.md`, a ficha e a linha do épico. Cabe em G → passo
`cadastro`.

Sem a decisão, o pitch e a ficha gravam e o fluxo segue para o fim.
