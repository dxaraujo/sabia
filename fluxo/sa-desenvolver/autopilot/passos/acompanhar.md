---
{"resumo": "Na volta de cada subagente, lê o arquivo de retorno, o Retomar e a branch: o estado vem dos arquivos e do git."}
---
## Entrada

Os subagentes lançados e o `.sabia/local/loop-<id>.md` de cada item.

## Faça

1. Espere a volta de cada subagente. A ferramenta que não avisa o fim: confira pelos arquivos e pelo git, nunca
   espere sem prazo.
2. Na volta, leia a última linha do retorno, o Retomar do `status.md` da worktree e o último commit da branch.
3. O subagente voltou sem linha de encerramento (`terminou`, `parou` ou `precisa da pessoa`) → acrescente
   `parou · o subagente encerrou sem retorno` e trate como `parou`.

## Saída

Situação de cada item → passo `decidir`.

## Pare se

- Nunca leia o resultado da conversa do subagente no lugar do arquivo: vale o que está gravado.
