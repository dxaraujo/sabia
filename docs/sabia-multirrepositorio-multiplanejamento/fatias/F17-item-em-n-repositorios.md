# F17 — Item em N repositórios

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f17-item-em-n-repositorios` (a partir de `sabia3/integracao`) |
| **Depende de** | [F14](F14-repositorios.md), [F15](F15-mcp-gitlabpr.md), [F16](F16-comandos-por-repositorio.md) |
| **Tamanho** | G → 17a, 17b, 17c |
| **Decisões da demanda** | R3, R4, R7 |

**Na demanda (seção 10):** **Item em N repositórios:** iniciar com uma branch por repositório, `status.md` com a lista, worktrees, um MR por repositório, spec no principal, encerrar com todos mesclados

## Escopo

**17a — Iniciar e `status.md` (M).** Branch em cada repositório tocado; `status.md` com a tabela Repositório · Branch
· MR · Estado; worktree por repositório no autopilot.

**17b — Codificar e MR (M).** Backpressure por repositório; um MR por repositório, com os links cruzados e o link da
spec; a spec no principal (branch só de spec quando o principal não tem código tocado).

**17c — Encerrar (M).** Acompanha todos os MRs; `concluida` e archive só com todos mesclados; o merge de cada MR
continua com o "sim" da pessoa e na ordem que ela escolher. Com algum aberto, o aviso diz qual falta.

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
