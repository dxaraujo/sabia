# F10 — `sabia equipes adicionar`

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f10-equipes-adicionar` (a partir de `sabia3/integracao`) |
| **Depende de** | [F07](F07-cli-por-equipe.md), [F08](F08-fluxos-planejamento.md) |
| **Tamanho** | M |
| **Decisões da demanda** | Q2, 5.2, E7 |

**Na demanda (seção 10):** **`sabia equipes adicionar`:** subpastas, segunda equipe, chave `integracao`

## Escopo

- Cria a pasta pelo template; na segunda equipe, `git mv` da primeira para `planejamento/<sigla>/`; atualiza
  `equipes`; oferece `integracao`; regera agentes e `sabia.md`. Também `sabia equipes listar`.
- `fluxo/sa-setup/configurar` e `sa-planejamento.inicial`: "mais de uma equipe?" e a pasta da nova.
- O `git mv` não altera ids e preserva o histórico (`git log --follow`). Recusa com mistura de arquivos soltos e
  subpastas, e com `ids_com_sigla: false` (aponta para `.sabia/migracao-v3.md`).

## Mudanças em relação ao plano

Decididas com a pessoa em 17/12:

- **D1 — A setup começa sempre com uma equipe.** Sai a pergunta "mais de uma equipe?" da `sa-setup.configurar`: ela
  pede só a sigla da primeira equipe e cria o planejamento em `.sabia/planejamento/`, sem subpasta. Toda equipe nova
  entra pelo `sabia equipes adicionar`. A pergunta da sigla já entrou na F06 (D5), no passo `pasta-produto`.
- **D2 — O CLI move e cria, mas não faz commit.** `npx sabia equipes adicionar <sigla>`, com a sigla da nova equipe:
  na segunda equipe, `git mv` do planejamento da primeira para `.sabia/planejamento/<sigla da primeira>/`; cria
  `.sabia/planejamento/<sigla nova>/` pelo template; atualiza `equipes` no `agentes.json`, a seção Equipes do
  `sabia.md` e os agentes. Deixa tudo no índice do git e mostra o commit pronto, sem rodar.
- **D3 — Na sessão, o agente chama o mesmo CLI** e, depois, pede o "sim" para o commit na branch base (pelo commit
  direto na branch base, com push). Pelo terminal, quem rodou o CLI faz o commit.

Na execução (18/12):

- **D4 — Um fluxo próprio na sessão, `sa-setup.equipe`** (sem agente), em vez de um passo da `sa-setup.configurar`:
  pergunta sigla, nome e branches, chama o CLI, passa pelo `commit-na-branch-base` e, com o "sim", cria no remoto a branch
  base da equipe nova a partir do commit. A `sa-planejamento.inicial` aponta para ele quando a equipe não existe.
- **D5 — A trava da pasta (F08, D4) tem uma exceção:** o commit da equipe nova, que mexe na pasta de duas equipes.
- **D6 — O CLI recusa, sem mudar nada,** também com alteração sem commit no que ele toca, com mudança no índice do git e
  quando o gerador de agentes não aceita o `agentes.json` novo (ele roda antes, sem gravar). Falha no meio se desfaz.
- **D7 — O que aponta para o lugar antigo é avisado, não trocado:** arquivos que citam `.sabia/planejamento/` e
  links relativos do planejamento que saem dele.
- **D8 — As subpastas vazias não vão para o git:** da pasta nova, o commit leva só o `backlog.md`, como na setup.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | `cli/nova-equipe.mjs`, `sabia equipes` e `sabia equipes adicionar`, fluxo `sa-setup.equipe` e testes com git de verdade; conferido à mão com o CLI e o gerador reais, do `instalar` à segunda equipe. 232 testes passam. |
