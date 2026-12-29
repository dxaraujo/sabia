---
{"resumo": "Commit direto na branch base de desenvolvimento, pelo npx sabia gravar: troca com o sim, base em dia, commit pequeno só dos arquivos do fluxo e do planejamento da equipe, push e volta à branch anterior, tudo com um sim só; commit local sem publicar com o remoto à frente se reconcilia por rebase, nunca por merge; com várias equipes, só o merge que vem da integração é aceito."}
---
## Entrada

Os arquivos que o fluxo grava e a mensagem do commit. Vai direto na branch base:

- tudo de `<planejamento>/` (linhas de estado, documentos, fichas, requisitos, registros, ATAs, protótipos, arquivos da migração), menos as `provas/<id>.md` e, da pasta da fatia, o `status.json`, o `research.md` e o `CT.csv`;
- o oficial dos requisitos, `.sabia/planejamento/requisitos/`, só pelo `npx sabia requisitos`;
- o `status.json` da pasta da fatia, só depois do merge (a `execucao` e a `publicacao`), e o archive da spec;
- as Regras aprendidas do `.sabia/sabia.md`, a pedido, e a pasta local do ELM (`sa-elm.baixar`).

A spec, os três arquivos da pasta da fatia, as `provas/<id>.md` e o código vão na branch `<id>`, com MR.

**A linha do trabalho** (Item · Trabalho) é a do arquivo que o `npx sabia equipe` diz em `trabalho`: no `scrum`, o
`sprint-<nn>.md` aberto; no `kanban`, o `<planejamento>/kanban.md`, onde "sem sprint aberta" nunca se aplica. Ele nasce na
primeira linha, pelo template `sa-planejamento/kanban.md`.

## Faça

Na IA autopilot (numa worktree) e no subagente, não grave: anote em Em aberto do `status.json` `cadastrar: <tipo> ·
<título> · <pedido> · origem <id>` (ou a linha que gravaria) e volte; o resumo devolve isso à pessoa.

O comando faz o git e diz o que perguntar. `pergunte:` → faça a pergunta e, com o "sim", rode a linha `com o sim`;
`parou:` → mostre e pare. Nunca contorne com git à mão. Com item, acrescente `--id <id>`.

**Um "sim" só.** A pessoa acabou de confirmar no fluxo o que vai ser gravado (assumir, aprovar, concluir, cadastrar)? Esse "sim" vale para
a troca, o commit e o push: publique no fim, sem perguntar de novo. Ninguém confirmou ainda → uma
pergunta, `gravo e publico na <branch base>?`, com os arquivos.

1. `npx sabia gravar preparar <arquivos que o fluxo já escreveu>`.
2. **Escreva** só as linhas e os arquivos do fluxo que ainda faltam, sobre o `backlog.md` já em dia. Id novo: o que o
   comando imprimiu. Id ou versão que o fluxo calculou antes
   (`ata-nn`, `D-nn`, `v<N>`), já usado → renumere o arquivo e as referências, sem mudar o conteúdo aprovado.
3. `npx sabia gravar commit "<mensagem do fluxo>" <arquivos>`. O id da tarefa do EWM entra na mensagem só com a chave
   `id_no_commit` do `acordos.json`. `fora de sincronia` (migração): mostre e ofereça acertar.
   `o planejamento não segue as regras`: corrija as linhas que ele cita e rode de novo; o que só a pessoa sabe (quem pediu, o motivo), pergunte.
4. `npx sabia gravar publicar`, e mostre o commit. A pessoa pediu para não publicar → `npx sabia gravar voltar`, e o commit
   fica local. Os dois voltam à branch anterior. A `sa-especificar.elm` usa `--ficar` no commit e no publicar, e só
   volta na `sa-especificar.elm.devolver` ou numa parada.

## Saída

O commit publicado (ou local, se a pessoa pediu) → o passo que incluiu a gravação segue.

## Pare se

- O comando parou, ou a pessoa disse não à gravação → mostre o que gravaria e pare.
