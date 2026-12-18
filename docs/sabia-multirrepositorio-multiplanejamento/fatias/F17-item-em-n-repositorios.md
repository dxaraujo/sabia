# F17 — Item em N repositórios

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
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

- **D1 — Num MR só, e não em 17a, 17b e 17c.** A regra comum fica numa seção do `regras.md` da `sa-desenvolver`, e cada passo só diz o que muda nele.
- **D2 — Quem diz se o MR entrou é o GitLab, não o Estado do `status.md`.** Gravar o Estado a cada merge faria commit na branch do principal e
  derrubaria a aprovação e o CI dele. O Estado vira `mesclado <data>` no archive. Sem o GitLab, o CLI usa o Estado gravado.
- **D3 — A ordem dos merges é da pessoa; a recomendada deixa o principal por último**, porque a branch dele guarda a lista.
- **D4 — A trilha trivial é de um repositório só.** Se ele não é o principal, a branch do principal sai sem commit, só como atribuição, e sem MR.
- **D5 — O plano acerta a lista:** repositório que aparece no plano ou na codificação ganha branch e linha; o que sobrou sem commit sai.
- **D6 — O "só com todos mesclados" vale também no CLI:** o quadro não oferece concluir antes, o card avisa qual MR falta (`mr-parcial`) e o
  `sabia status --json` traz `mrs` por item. A tela com um MR por repositório é da F18.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | Tabela Repositórios no `status.md`, uma branch, uma worktree e um MR por repositório nos fluxos de iniciar, planejar, codificar, revisar e encerrar, e a conclusão só com todos mesclados, no fluxo e no CLI. 264 testes passam. |
