# F08 — Fluxos com `<planejamento>` e commit na base

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f08-fluxos-planejamento` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md) |
| **Tamanho** | G → 8a, 8b |
| **Decisões da demanda** | Q2, Q2a |

**Na demanda (seção 10):** **Fluxos e templates com `<planejamento>`;** `commit-na-branch-base` com a base da equipe, a trava da pasta e a exceção do merge da integração

## Escopo

**8a — Marcador (M).** Os 63 arquivos de `fluxo/`, `template/` e `skills/` que citam `.sabia/planejamento` passam a
`<planejamento>`, com a linha de cabeçalho do passo. O compilador (`cli/compilar.mjs`) valida: passo que cita
`<planejamento>` tem a linha; nenhum passo cita o caminho literal.

**8b — `commit-na-branch-base` (M).** `fluxo/commit-na-branch-base.md`, `fluxo/travas.json`: a base é a da equipe
ativa; a trava da pasta (commit na base da COR com arquivo de `planejamento/pag/` é recusado); a exceção do merge que vem
de `origin/<integracao>`. Com uma equipe e sem `integracao`, a regra é a de hoje.

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
