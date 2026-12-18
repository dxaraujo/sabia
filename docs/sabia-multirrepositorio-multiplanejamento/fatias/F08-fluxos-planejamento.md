# F08 — Fluxos com `<planejamento>` e commit na base

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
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

- **D1 — A linha do marcador é do compilador.** Em vez de repetida à mão em cada fonte, o `compilar.mjs` a põe
  (`LINHA_MARCADOR`) em todo arquivo compilado que cita `<planejamento>`: passo, `SKILL.md`, template e referência. O que
  ele valida na fonte é o caminho literal, que não compila, também no front-matter.
- **D2 — O caminho literal fica só na setup que cria a pasta** (cinco arquivos, na lista `CRIAM_A_PASTA`): antes do
  `agentes.json` não há equipe ativa. Nos `assets/` (o steering e os agentes) e nos schemas, o texto diz "a pasta de
  planejamento da equipe", sem o marcador; a seção Equipes do `sabia.md` é da F09.
- **D3 — O merge da integração ainda não publicado nunca é rebaseado.** O `git rebase --rebase-merges` recria os commits
  da integração quando ela nasce do mesmo ponto que a base. Sem nada novo no remoto, o merge segue como está; com o
  remoto à frente, o passo e a gravação do painel param e a pessoa refaz o merge (Q2a). Para isso, o `atualizarBase`
  do `acoes.mjs` também mudou.
- **D4 — A trava da pasta** está no passo `commit-na-branch-base` (Commit e Pare se), que vale em todo fluxo que grava na
  base; no `travas.json`, só a exceção do merge, na `sem-force`. O `npx sabia equipe` passou a devolver a `integracao`.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | 8a: 57 arquivos de `fluxo/`, `template/` e `skills/` com `<planejamento>`, a linha do marcador e a validação no compilador. 8b: `commit-na-branch-base` pela equipe ativa, com a trava da pasta e a exceção do merge da integração; `atualizarBase` com a mesma regra. 225 testes passam. |
