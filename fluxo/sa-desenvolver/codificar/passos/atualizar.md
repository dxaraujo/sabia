---
{"resumo": "Reconcilia a branch com a branch base por rebase (git rebase origin/<branch_base>) e a publica com --force-with-lease; não reconcilia quando a base só mudou o planejamento."}
---
## Entrada

Todas as tarefas marcadas.

## Faça

1. `git fetch`. A branch está em dia com `origin/<branch_base>` → siga.
2. **Só planejamento:** `git diff --name-only <merge-base>..origin/<branch_base>` mostra só arquivos de
   `<planejamento>/` → não reconcilie: esses commits não tocam o código da fatia, e o MR compara contra o ponto
   de partida. Siga.
3. **Rebase:** `git rebase origin/<branch_base>`, com o "sim". Nunca
   rebase interativo, nunca merge da base na branch.
4. **Conflito:** resolva commit a commit, `git add` dos arquivos resolvidos e `git rebase --continue`; no fim, rode o
   backpressure do trecho tocado. O mesmo conflito volta em vários commits ou não fecha → `git rebase --abort`, avise
   e pare: é da pessoa.
5. **Publicar:** a branch já estava no remoto → `git push --force-with-lease origin <branch>`, só a própria branch, com o
   "sim". Recusado (alguém publicou nela no meio-tempo) → pare e avise: nunca `--force`.

6. **Com mais de um repositório**, faça os itens 1 a 5 em cada um: estar em dia num não diz nada do outro. O item 2 só vale no principal.

## Saída

Branch em dia com a branch base → passo `validar`.

## Pare se

- Rebase sem o "sim": segue com o aviso → siga avisando que o MR pode ter conflito.
- Conflito que não fecha → `git rebase --abort` e pare.
- Push recusado (alguém publicou na branch) → avise e pare: nunca `--force`.
