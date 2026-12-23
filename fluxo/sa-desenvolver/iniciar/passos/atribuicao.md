---
{"resumo": "Atribuição na branch base (em-andamento, responsável, tamanho, linha da sprint), branch <id> na sessão ou numa worktree da IA autopilot, pasta da spec com o status.md e o push da branch, que mostra a atribuição ao time."}
---
## Entrada

As escolhas do passo `assumir`, o `usuario` da sessão e a `branch_base` da equipe (`npx sabia equipe --id <id>`).

## Faça

O loop do item começa neste passo: o `npx sabia loop iniciar` dele leva `--autonomia "<autonomia>"`.

**Volta da virada** (branch `<id>` publicada, do mesmo responsável): o `loop iniciar` leva também `--retomar`; só os
itens 1 e 2 valem, com a branch publicada, sem criar outra: `git fetch` e `git switch <branch>` ou, na IA autopilot, a
worktree dela: limpa → siga; sem ela → `git worktree add .sabia/local/wt/<id> <branch>`.

1. **Atribuição.** Pelo passo `gravar`, commit `<FT> iniciar`: no `backlog.md`, status `em-andamento`, responsável =
   `usuario` e o tamanho corrigido; na linha Item · `desenvolvimento` da sprint, o Responsável e `iniciada_em` = hoje (a
   data que já está fica; sem a linha, no item urgente, acrescente-a). No mesmo commit, `npx sabia requisitos reservar <id>`, depois do
   `gravar preparar`: copia do oficial para `fatias/<id>/requisitos/` os que a ficha muda e os reserva. Já `em-andamento` com você → não regrave.
2. **Branch**, com o nome confirmado no `assumir`, a partir de `origin/<branch_base>` (sem remoto, da base local):
   - supervisionada e manual: `git fetch` e `git switch -c <branch> origin/<branch_base>`;
   - IA autopilot: `git worktree add -b <branch> .sabia/local/wt/<id> origin/<branch_base>`; a pasta do projeto nunca
     troca de branch;
   - já existe só local (a sessão parou antes do push) → reaproveite, sem `-c` nem `-b`;
   - com mais de um repositório, a mesma branch em cada um dos confirmados, e sempre no principal, pela base da equipe
     nele: `git -C <pasta> switch -c …` ou `git -C <pasta> worktree add -b <branch> <raiz>/.sabia/local/wt/<id>/<repositório> …`,
     com `<raiz>` absoluta. O que não está na máquina → `npx sabia repos clonar <nome>` (com o "sim").
3. **Pasta da spec**, só na rápida e no completo: `.kiro/specs/<id>-<slug>/` ou `openspec/changes/<id>-<slug>/`, com o id
   completo e o slug da ficha em minúsculas (já existe por causa do protótipo → reaproveite), com:
   - o `status.md`, pelo template `sa-desenvolver/status.md`: Trilha, Autonomia, Fase `—`, MR `—`, sem a linha
     Publicação, seções vazias e o Retomar `Feito: item assumido · Próximo: sa-plano.plano`. Com mais de um repositório
     no projeto, a tabela Repositórios, uma linha por repositório do item; com um só, sem a seção;
   - no Kiro, o `.config.kiro` do template `sa-plano/spec-kiro.md` (`specId` = um UUID novo, `workflowType`
     `requirements-first`, `specType` `feature` na fatia e `bugfix` no bug);
   - no OpenSpec, o `.openspec.yaml` do template `sa-plano/spec-openspec.md`, se ainda não existe.
4. **Push.** Commit desses arquivos (`<FT> iniciar`; no trivial, nenhum) e pergunte "publico a branch?", listando todos
   os repositórios. Sim → `git push -u origin <branch>` em cada um (na IA autopilot, com `git -C` na worktree). Não → fica
   só local: avise que ninguém vê a atribuição e siga.

## Pare se

- Outra pessoa pegou o item: depois do `gravar preparar`, a linha já está com outro responsável → mostre quem.
- O `reservar` recusou → mostre a mensagem inteira e não grave nada.
- A gravação na branch base parou.
- Um repositório com a árvore suja → mostre qual, sem criar a branch nos outros.
- A branch existe no remoto com outro dono → mostre de quem é.
- A worktree está suja ou em outra branch → mostre o `git status` dela: quem resolve é a pessoa.
- A pasta já tem o `status.md` de outra branch → mostre.
- OpenSpec sem a pasta `openspec/` na raiz → ofereça a `sa-setup.configurar`.
- O push falhou (permissão ou rede) → mostre o erro e o comando pronto, e siga com a branch local.
