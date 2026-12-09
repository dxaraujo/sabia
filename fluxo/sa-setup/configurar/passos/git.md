---
{"resumo": "Detecta a branch base, confere que ela aceita push e mostra o padrão de commit."}
---
## Entrada

O repositório.

## Faça

1. **Base:** `git symbolic-ref refs/remotes/origin/HEAD`, as remotas `develop`, `desenvolvimento`, `dev`, `main`,
   `master` e o destino dos últimos merges (`git log --merges -30 --format=%s`). Sinais divergentes → pergunte, com
   os candidatos.
2. **Push na branch base:** o estado e os documentos de planejamento vão direto nela (`fluxo/commit-na-branch-base.md`). Base
   protegida contra o push de quem trabalha → avise e peça outra branch base.
3. **Prefixo da branch**, um por tipo do item (`prefixo_branch` do `agentes.json`:
   `{"fatia": …, "bug": …, "urgente": …}`): leia o que as branches remotas já usam e pergunte os três, mostrando o que
   achou. Sem padrão no repositório, sugira `feature/` para fatia, `bugfix/` para bug e `hotfix/` para a correção
   urgente (o bug de prioridade `crítica`); a pessoa confirma ou troca (`""` = sem prefixo). A branch de trabalho é
   `<prefixo do tipo><id>-<slug>`. O prefixo nunca é fixo no Sabiá: vale o que ficou gravado aqui.
4. **Padrão de commit:** o que aparece no `git log`. O id do WI só entra no commit se o `acordos.json` pedir
   (`id_no_commit: true`).

## Saída

Base, prefixo e padrão com o "ok" → passo `gitlab`.

## Pare se

- A branch base não aceita push e a pessoa não indica outra.
