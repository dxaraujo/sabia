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

## Escopo e critérios de aceite

**8a — Marcador (M).** Os 63 arquivos de `fluxo/`, `template/` e `skills/` que citam `.sabia/planejamento` passam a
`<planejamento>`, com a linha de cabeçalho do passo. O compilador (`cli/compilar.mjs`) valida: passo que cita
`<planejamento>` tem a linha; nenhum passo cita o caminho literal.
- CT-01 `compilar.test.mjs`: um passo com `.sabia/planejamento/` literal → erro de compilação.
- CT-02 `sabia rota` de um passo mostra o marcador e a frase.

**8b — `commit-na-branch-base` (M).** `fluxo/commit-na-branch-base.md`, `fluxo/travas.json`: a base é a da equipe
ativa; a trava da pasta; a exceção do merge que vem de `origin/<integracao>`.
- CT-03 Commit na `develop-cor` com arquivo de `planejamento/pag/` → recusa.
- CT-04 Histórico da `develop-cor` com um merge cujo segundo pai é de `origin/develop` (integração) → aceito; com
  outro merge → o aviso de hoje.
- CT-05 Com uma equipe e sem `integracao`, a regra é a de hoje.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F08 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f08-fluxos-planejamento` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
