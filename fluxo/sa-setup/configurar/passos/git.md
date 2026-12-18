---
{"resumo": "Detecta a branch base, confere que ela aceita push e mostra o padrão de commit."}
---
## Entrada

O repositório.

## Faça

1. **Projeto do zero, ou repositório sem commit nem remota:** pergunte a URL do projeto no GitLab (vazio, sem
   README, criado pela pessoa) e, com o sim, `git remote add origin <url>`. Sem o projeto no GitLab → o cartão de
   bloqueio: o fluxo depende de push na branch base e de MR, então a pessoa cria o projeto e volta, e nada é
   gravado. A base é perguntada, com `main` como padrão (ou `develop`, se o time usa); o passo `commit` cria o
   primeiro commit nela (`git branch -m <base>` se o `git init` deu outro nome à branch ainda sem commit). O
   primeiro push é o `git push -u origin <base>`.
2. **Base:** `git symbolic-ref refs/remotes/origin/HEAD`, as remotas `develop`, `desenvolvimento`, `dev`, `main`,
   `master` e o destino dos últimos merges (`git log --merges -30 --format=%s`). Sinais divergentes → pergunte, com
   os candidatos.
3. **Push na branch base:** o estado e os documentos de planejamento vão direto nela (o commit direto na branch base). Base
   protegida contra o push de quem trabalha → avise e peça outra branch base.
4. **Prefixo da branch**, um por tipo do item (`prefixo_branch` do `agentes.json`:
   `{"fatia": …, "bug": …, "urgente": …}`): leia o que as branches remotas já usam e pergunte os três, mostrando o que
   achou. Sem padrão no repositório, sugira `feature/` para fatia, `bugfix/` para bug e `hotfix/` para a correção
   urgente (o bug de prioridade `crítica`); a pessoa confirma ou troca (`""` = sem prefixo). A branch de trabalho é
   `<prefixo do tipo><id>-<slug>`. O prefixo nunca é fixo no Sabiá: vale o que ficou gravado aqui.
5. **Padrão de commit:** o que aparece no `git log`; sem histórico, pergunte (sugestão: Conventional Commits). O id
   do item entra completo, com a sigla da equipe (`feat(cor-ft-031): …`). O id do WI só entra no commit se o
   `acordos.json` pedir (`id_no_commit: true`).
6. **Repositórios:** o produto está só neste repositório? Com outros (backend e frontend separados, por exemplo), pergunte
   de cada um o nome curto, a url do git (a mesma que o time usa, sem usuário nem senha) e o caminho a partir desta raiz
   (sugira `repos/<nome>`). Este é o principal, o que guarda o `.sabia/` e as specs, a não ser que a pessoa diga outro: nesse caso, pare
   e configure o Sabiá naquele. Pergunte também a branch base em cada um; igual à daqui, não se grava nada, e diferente vai em
   `branches_base`. Um repositório só → a chave `repositorios` não entra.

## Saída

Base, prefixo e padrão com o "ok" → passo `gitlab`.

## Pare se

- Projeto do zero sem o projeto no GitLab: diga como criar (vazio, sem README) e pare, sem gravar.
- O principal é outro repositório → o Sabiá se configura nele.
- A branch base não aceita push e a pessoa não indica outra.
