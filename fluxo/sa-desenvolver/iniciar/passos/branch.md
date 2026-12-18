---
{"resumo": "Cria a branch <id> a partir da branch base: na sessão (IA supervisionada e manual) ou numa worktree (IA autopilot); na volta da virada, reaproveita a branch e recria a worktree que falta."}
---
## Entrada

A autonomia escolhida, o nome de branch confirmado no passo `assumir` e a `branch_base` da equipe (`npx sabia equipe --id <id>`).

## Faça

**Volta da virada** (branch `<id>` publicada, do mesmo responsável) → `git fetch` e a branch publicada, sem criar outra:
IA supervisionada e manual, `git switch <branch>`; IA autopilot, a worktree. `git worktree list` com
`.sabia/local/wt/<id>` na branch `<id>` e limpa (`git -C .sabia/local/wt/<id> status --porcelain` vazio) → siga; sem
ela (removida no encerrar, ou noutra máquina) → `git worktree add .sabia/local/wt/<id> <branch>`. Siga.

1. Use o nome confirmado no passo `assumir`.
2. IA supervisionada e manual: `git fetch` e `git switch -c <branch> origin/<branch_base>`.
3. IA autopilot: `git worktree add -b <branch> .sabia/local/wt/<id> origin/<branch_base>`; a pessoa continua na branch
   base, e a pasta do projeto nunca troca de branch.
4. Sem remoto, a branch sai da branch base local.
   Branch `<branch>` já existe só local (a sessão parou antes do push) → reaproveite, sem `-c` nem `-b`: `git switch
   <branch>` ou `git worktree add .sabia/local/wt/<id> <branch>`, como na volta da virada.
5. **Com mais de um repositório**, crie a mesma branch em cada um dos confirmados no passo `assumir`, e sempre no principal:
   - supervisionada e manual: `git -C <pasta> fetch` e `git -C <pasta> switch -c <branch> origin/<base da equipe nele>`, com a árvore limpa;
   - IA autopilot: `git -C <pasta> worktree add -b <branch> <raiz>/.sabia/local/wt/<id>/<repositório> origin/<base da equipe nele>`, com `<raiz>` absoluta.
   Repositório que não está na máquina → `npx sabia repos clonar <nome>` (com o "sim"). Na volta da virada, a branch
   publicada de cada um, com a worktree conferida ou recriada como acima.

## Saída

Branch criada (ou a worktree) → passo `pasta`.

## Pare se

- Um repositório com a árvore suja → mostre qual, sem criar a branch nos outros.
- A branch existe no remoto com outro dono → mostre de quem é e pare.
- A worktree está suja ou em outra branch → mostre o `git status` dela e pare: quem resolve é a pessoa.
