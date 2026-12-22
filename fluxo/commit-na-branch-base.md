---
{"resumo": "Commit direto na branch base de desenvolvimento: troca com o sim, árvore limpa, pull --ff-only, commit pequeno só dos arquivos do fluxo e do planejamento da equipe, push com o sim e volta à branch anterior; commit local sem publicar com o remoto à frente se reconcilia por rebase, nunca por merge; com várias equipes, só o merge que vem da integração é aceito."}
---
## Entrada

Os arquivos que o fluxo grava e a mensagem do commit. Grava direto na branch base: as linhas de estado (`backlog.md` e
`sprint-<nn>.md` ou, no modo kanban, `kanban.md`), o `equipe.json`, o `acordos.json`, o `roadmap.md`, o `cronograma.md`, o `cobertura.md` (e, na migração, o `molde-migracao.md`, o `confronto.md`, o `mapa-migracao.md` e o `extracao.json`; na troca de versão, o `atualizacao.md`), o `historico-de-entregas.md`, o `regras-aprendidas.md` (e, a pedido, as do repositório, no `.sabia/sabia.md`), os
documentos de planejamento (`pitch.md`, `prd.md`, ficha, registro de Sustentação, ATA, protótipos), os arquivos de
`elm/` e de `prototipos/` da pasta da spec da fatia ou do bug, o `status.md` arquivado (Publicação), e o bundle do ELM (`sa-elm.baixar`). Código e o resto da spec (delta, design, tasks,
`research.md`, `status.md`, `CT.csv`) e as `provas/<id>.md` da migração vão na branch `<id>`, com MR. A exceção é o delta da especificação manual: a
`sa-especificar.elm.sincronizar` o grava na branch base, junto com o `elm/`, e a branch `<id>` o recebe no rebase.

A equipe, a pasta e a branch saem do `npx sabia equipe` (com `--id <id>`, se há item), rodado antes de trocar de branch:
`<planejamento>` é a pasta de planejamento dela, `<branch_base>` é a branch base dela, que precisa aceitar push (ex.:
`develop`), e `<integracao>` é a branch de integração, que só existe com duas equipes ou mais. Não resolveu → pergunte
qual equipe; nunca escolha.

**A linha do trabalho.** O `npx sabia equipe` diz também o `modo` da equipe e o arquivo das linhas Item · Trabalho
(`trabalho`). No `scrum`, é o `sprint-<nn>.md` aberto. No `kanban` não há sprint: onde um fluxo lê ou grava "a linha
da sprint", vale a do `<planejamento>/kanban.md` (template `sa-planejamento/kanban.md`), com as mesmas colunas e datas; o
arquivo nasce na primeira linha, e "sem sprint aberta" nunca se aplica.

## Faça

1. **Sem a pessoa.** A sessão na IA autopilot (numa worktree) e o subagente não gravam na branch base: anote em
   Em aberto do `status.md` `cadastrar: <tipo> · <título> · origem <id>` (ou a linha que gravaria) e volte; o resumo
   da IA autopilot devolve isso à pessoa. Ela grava pela skill que pediu ou pela `sa-triar.cadastrar`.
2. **Base.** Fora da branch base → pergunte "troco para `<branch_base>`?". Antes de trocar, `git status --porcelain`:
   alteração que não é deste fluxo → avise e pare. Os arquivos que este fluxo já escreveu (a ATA, o protótipo, a linha
   do documento) vão junto na troca: o `git switch` os leva. A troca recusada ("would be overwritten": o arquivo
   difere entre as duas branches) → pare, mostre os arquivos e não force. Nunca faça `stash`, `reset --hard` nem
   descarte nada.
3. **Atualizar.** `git fetch` e `git rev-list --left-right --count origin/<branch_base>...HEAD` (atrás · à frente):
   - só atrás → `git pull --ff-only`; falhou → avise e pare;
   - só à frente (commit de gravação ainda não publicado) → mostre o commit e peça o "sim" do push antes de seguir; com
     merge entre eles, confira antes a exceção do Reconciliar;
   - atrás e à frente (há commit local sem publicar e alguém publicou na branch base) → Reconciliar, abaixo, e depois
     o "sim" do push desses commits antes de seguir.

   **Reconciliar.** A branch base nunca ganha commit de merge: nunca `git merge origin/<branch_base>` nela, nem
   `git pull` sem `--ff-only`. A exceção, só com `<integracao>`: o merge que trouxe `origin/<integracao>` para a base,
   feito fora deste fluxo, é aceito. É dela quando o segundo pai (`git rev-parse <merge>^2`) está em
   `origin/<integracao>` (`git merge-base --is-ancestor <segundo pai> origin/<integracao>`); não está → avise e pare.
   Os outros commits locais ainda não foram publicados, então vão para cima do remoto por rebase, e o push segue sem
   `--force`:
   1. Com `<integracao>`, procure merge nos commits locais: `git rev-list --merges origin/<branch_base>..HEAD`. Há algum →
      avise e pare: o rebase o desfaria e copiaria os commits das outras equipes. A pessoa refaz o merge da
      `<integracao>` sobre o remoto, fora deste fluxo, e publica.
   2. Mostre os commits locais (`git log --oneline origin/<branch_base>..HEAD`) e, com o "sim", `git rebase
      origin/<branch_base>`. Recusado porque há arquivo alterado na árvore → avise e pare.
   3. Conflito só de linhas que as duas pontas acrescentaram no mesmo lugar (duas linhas novas no fim do `backlog.md`,
      duas decisões novas na mesma tabela) → fique com as duas, a do remoto primeiro, `git add` e `git rebase
      --continue`. As duas pontas mudaram a mesma linha ou o mesmo trecho → `git rebase --abort` (a branch base local
      volta como estava), mostre os commits e os arquivos e pare: a pessoa decide.
   4. Confira os ids dos commits locais como no Escrever; o que precisou renumerar vai num commit pequeno a mais.
4. **Escrever.** Leia o `backlog.md` já atualizado (o próximo id se calcula aqui) e escreva só as linhas e os
   arquivos do fluxo que ainda faltam. O id que o fluxo calculou antes (o `ata-nn`, o `D-nn`, a versão `v<N>`) se
   confere aqui, depois do pull: já usado por outro commit → renumere o arquivo e as referências a ele. Renumerar não é
   mudar o conteúdo aprovado.
5. **Commit.** `git add` só desses caminhos e confira `git diff --cached --name-only`: nenhum pode estar na pasta de
   planejamento de outra equipe (as outras `equipes[].planejamento` do `agentes.json`). Há algum → tire-o com
   `git restore --staged <caminho>`, não faça o commit, mostre o arquivo e pare: o que é de outra equipe se grava na
   base dela, por um pedido próprio. A exceção é o commit da equipe nova (`sa-setup.equipe`), com os caminhos que o
   `npx sabia equipes adicionar` pôs no índice. Nenhum → um commit pequeno com a mensagem do fluxo (ex.: `backlog: triagem
   ft-031`, `backlog: refinamento ft-031`, `ep-04 investir`). O id da tarefa do EWM entra na mensagem só se o `acordos.json`
   pedir (chave `id_no_commit`).
6. **Push.** Mostre `git show --stat` e pergunte "publico na `<branch_base>`?". Sim: `git push` (nunca `--force`). Push
   recusado porque a branch base andou: `git fetch` e o Reconciliar do Atualizar (o commit fica, nada sai do disco;
   nunca merge), e pergunte de novo; na segunda recusa, avise e pare. Sem o "sim": o commit fica
   local, e a próxima gravação na branch base oferece o push primeiro.
7. **Voltar.** Volte à branch anterior (`git switch -`) sempre que trocou, inclusive depois de uma parada. A exceção é a
   `sa-especificar.elm`: ela troca para a base na `sa-especificar.elm.pasta` e só volta na `sa-especificar.elm.devolver`
   (ou numa parada), para o
   `elm/` não sair da árvore entre as gravações.

## Saída

O commit publicado na branch base (ou local, sem o "sim" do push) e a sessão de volta à branch anterior → o passo que
incluiu a gravação segue.

## Pare se

- Equipe sem resolver, ou arquivo do planejamento de outra equipe → pare sem gravar e diga qual é a pasta e a branch base da equipe ativa.
- Num projeto com `<integracao>`: merge local que não veio dela, ou merge dela ainda não publicado com o remoto à frente → pare; a pessoa decide.
- Fora da branch base sem o "sim" à troca → pare sem gravar e mostre o que gravaria.
- Alteração que não é deste fluxo, troca recusada, `pull --ff-only` falhou, o Reconciliar parou ou push recusado duas vezes → avise e pare (de volta à branch anterior).
