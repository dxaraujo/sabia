# F06 — Migração no `sabia atualizar`

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f06-migracao-atualizar` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md), [F03](F03-nomes-com-sigla.md), [F04](F04-adr-no-sabia.md) |
| **Tamanho** | M |
| **Decisões da demanda** | P4, E2, E5, seção 7 |

**Na demanda (seção 10):** **Migração no `sabia atualizar`:** sigla obrigatória; `ids_com_sigla: false`; a orientação `.sabia/migracao-v3.md` com tudo que a equipe precisa trocar; aviso no painel

## Escopo e critérios de aceite

**Objetivo.** Quem roda `sabia atualizar` para a 3.0.0 (hoje, só a PAB) sai com a equipe cadastrada, a chave
`ids_com_sigla` em `false` e uma orientação completa para o agente trocar todos os ids. O Sabiá não troca ids, não
reescreve histórico e não faz push: a equipe decide quando e como (demanda, seção 7; decisões E2 e E5).

**Escopo.**
- `cli/` do `atualizar`: projeto sem `equipes` → pede a sigla (validação da fatia 1) e não segue sem ela; com `-y`,
  exige `--sigla <SIGLA>`. Cria `equipes` e `"ids_com_sigla": false`, move os ADRs para `.sabia/adr/` e as Regras
  aprendidas da retrospectiva para `regras-aprendidas.md`, regera agentes e `sabia.md`.
- Gera `.sabia/migracao-v3.md`, um texto para o agente, com o levantamento (sem trocar nada):
  - cada arquivo com id sem sigla e a tabela `id antigo → id novo` (backlog, fichas, épicos, registros, sprints,
    atas, `status.md`, specs, ADRs);
  - arquivos e pastas a renomear;
  - os commits com id sem sigla na mensagem, os cuidados da reescrita (seção 7 da demanda) e o roteiro do push
    (`--force-with-lease`, abrir e fechar a proteção no GitLab, todos clonarem de novo, apagar `.sabia/local/wt/`);
  - as branches remotas abertas com id sem sigla;
  - os títulos de IB e de tarefa no EWM a trocar (`sa-elm`);
  - as marcas `CT-nn` nos testes;
  - o último passo: virar `ids_com_sigla` para `true` (à mão até o M4; com a fatia 20, pela verificação).
- Painel atual: com `ids_com_sigla: false`, um aviso no topo que aponta para `.sabia/migracao-v3.md`.
- CT-01 Sem sigla (ou `-y` sem `--sigla`) → o comando para, explica e não muda nada no disco.
- CT-02 Fixture 2.4.2 com 5 itens, 2 specs, 1 archive, 2 ADRs, 1 ata e 10 commits → `ids_com_sigla: false`, nenhum id
  trocado nos arquivos nem no histórico, e `.sabia/migracao-v3.md` lista todos os arquivos, nomes, commits e branches
  da fixture (nenhum faltando, nenhum a mais).
- CT-03 Depois do CT-02, `sabia status` lê tudo e o próximo cadastro é `PAB-FT-<maior + 1>`.
- CT-04 Rodar `atualizar` de novo não pergunta nada; com a chave ainda `false`, só regenera a orientação.
- CT-05 Com `ids_com_sigla: false`, o painel mostra o aviso; com `true`, não mostra.
- CT-06 Nenhum `git push`, `git filter-repo`, `git filter-branch` ou rebase no código do `atualizar` (checagem na
  `prova.test.mjs`).

**Testes.** Casos novos no teste do `atualizar` e na `prova.test.mjs` (cenário M1).
**Riscos.** A orientação ficar incompleta → o CT-02 compara com a fixture, e a fatia 20 confere o resultado.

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
