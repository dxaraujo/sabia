---
{"resumo": "Só com validar_spec (OpenSpec): openspec validate ft-<nnn>-<slug> --strict --no-interactive no plano inteiro; erro ou aviso volta ao escrever."}
---
## Entrada

O plano escrito e revisado (todos os arquivos da matriz) e o `formato_spec` e o `validar_spec` do `agentes.json`.

## Faça

1. Kiro, ou `validar_spec` diferente de `true` → nada a fazer; siga.
2. Na raiz da branch (ou da worktree, no autopilot), rode
   `openspec validate ft-<nnn>-<slug> --type change --strict --no-interactive` e mostre o comando e a saída.
   "Passou" sem a saída não vale.
3. `ERROR` ou `WARNING` (o `--strict` reprova os dois) → corrija no passo `escrever` o que a ferramenta apontou,
   sem mudar o texto aprovado do requisito: título fora do formato, requisito sem `#### Scenario:`, delta sem
   `## ADDED/MODIFIED/REMOVED Requirements`, tarefa sem checkbox. Se o que reprova é o texto aprovado → Em aberto ao
   especificador.
4. `INFO` de merge (por exemplo, o MODIFIED sem o requisito em `openspec/specs/`) não reprova: registre no Em aberto
   do `status.md`, porque o `openspec archive` vai recusar o delta depois do merge.

## Saída

Válido, ou nada a validar → passo `aprovar`. Reprovado → passo `escrever`.

## Pare se

- `validar_spec` ligado e o CLI `openspec` não achado → mostre como instalar
  (`npm install -g @fission-ai/openspec@latest` · `brew install openspec`) e pare; no autopilot, devolva à pessoa.
- Nunca aprove o plano com a validação reprovada.
