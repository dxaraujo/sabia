# F06 — Migração no `sabia atualizar`

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M1 — Base · **3.0.0** |
| **Branch** | `sabia3/f06-migracao-atualizar` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md), [F03](F03-nomes-com-sigla.md), [F04](F04-adr-no-sabia.md) |
| **Tamanho** | G → 6a, 6b |
| **Decisões da demanda** | P4, E2, seção 7 |

**Na demanda (seção 10):** **Migração no `sabia atualizar`:** sigla obrigatória; perguntas de renomear os ids e reescrever o histórico; `sabia equipes migrar` para depois

## Escopo e critérios de aceite

**Objetivo.** Quem roda `sabia atualizar` para a 3.0.0 (hoje, só a PAB) sai com a equipe cadastrada e escolhe se
renomeia os ids e se reescreve o histórico (demanda, seção 7; decisão E2).

**6a — Sigla obrigatória e renomear os ids (M).**
- `cli/` do `atualizar`: projeto sem `equipes` → pede a sigla (validação da fatia 1) e não segue sem ela; com `-y`,
  exige `--sigla <SIGLA>`. Cria `equipes`, move os ADRs para `.sabia/adr/` e as Regras aprendidas da retrospectiva
  para `regras-aprendidas.md`, regera agentes e `sabia.md`.
- Pergunta "renomear todos os ids?" com a prévia do que muda: `backlog.md`, fichas, épicos, registros, sprints, atas,
  `status.md`, specs (pastas e conteúdo), ADRs; grava `id antigo → id novo` no commit. Com `-y`, `--renomear-ids` ou
  `--manter-ids` (um dos dois é obrigatório).
- "Não" → `ids_sem_sigla: true` na equipe; os arquivos ficam como estão; o próximo id continua a numeração da série.
- `sabia equipes migrar <sigla>` faz o mesmo renomear depois (prévia por padrão, `--gravar` para valer).
- CT-01 Sem sigla (ou `-y` sem `--sigla`) → o comando para, explica e não muda nada no disco.
- CT-02 Fixture 2.4.2 com 5 itens, 2 specs, 1 archive, 2 ADRs e 1 ata, "sim" → nenhum id sem sigla nos arquivos (a
  busca pelo regex antigo devolve zero) e a tabela de/para no commit.
- CT-03 Mesma fixture, "não" → os arquivos ficam com os ids antigos, `sabia status` lê tudo e o próximo cadastro é
  `PAB-FT-<maior + 1>`.
- CT-04 Rodar `atualizar` de novo não pergunta nada e não muda nada.
- CT-05 `sabia equipes migrar PAB --gravar` depois do "não" deixa o mesmo resultado do CT-02 e tira `ids_sem_sigla`.

**6b — Histórico e o que fica fora do repositório (M).**
- Só depois do "sim" do 6a: pergunta "reescrever o histórico?". Confere árvore limpa, branch base, em dia com o
  remoto, e pede a confirmação de que nenhum MR está aberto; reescreve as mensagens **localmente** e grava a tabela
  `hash antigo → hash novo`; imprime o roteiro do push (`--force-with-lease`, abrir e fechar a proteção no GitLab, todos
  clonarem de novo). O push nunca é do comando.
- Passos com o "sim" da pessoa: branches remotas abertas (renomear), títulos de IB e tarefa no EWM (`sa-elm`), marcas
  `CT-nn` nos testes (lista os arquivos; a troca é commit normal).
- A ferramenta da reescrita (`git filter-repo` quando houver, senão `git filter-branch --msg-filter`) é escolhida na
  fatia, com teste nas duas.
- CT-06 Uma condição faltando → recusa e diz qual.
- CT-07 Fixture com 10 commits → zero mensagens com id sem sigla, a tabela de hashes gravada e nada enviado ao remoto.
- CT-08 "Não" para o histórico → só os arquivos mudam; a tabela de/para do commit liga ids antigos e novos.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F06 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f06-migracao-atualizar` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
