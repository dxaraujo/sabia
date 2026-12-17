# F06 — Migração no `sabia atualizar`

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f06-migracao-atualizar` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md), [F03](F03-nomes-com-sigla.md), [F04](F04-adr-no-sabia.md) |
| **Tamanho** | M |
| **Decisões da demanda** | P4, E2, E5, seção 7 |

**Na demanda (seção 10):** **Migração no `sabia atualizar`:** sigla obrigatória; `ids_com_sigla: false`; a orientação `.sabia/migracao-v3.md` com tudo que a equipe precisa trocar; aviso no painel

## Escopo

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
- Sem sigla, o comando para e não muda nada no disco. Rodar de novo não pergunta nada; com a chave ainda `false`, só
  regenera a orientação.
- Nenhum `git push`, `filter-repo`, `filter-branch` ou rebase no código do `atualizar` (checagem na `prova.test.mjs`).

**Testes.** Casos novos no teste do `atualizar` e na `prova.test.mjs` (cenário M1).
**Riscos.** A orientação ficar incompleta → o teste compara a orientação com uma fixture 2.4.2 completa, e a fatia 20 confere o resultado.

## Mudanças em relação ao plano

- **D1 — Sem a chave `equipes`, o CLI recusa** (decidido com a pessoa em 17/12): todo comando que lê o projeto para com
  "o projeto é do Sabiá 2: rode `npx sabia atualizar`", e o `atualizar` grava a chave. Sai o caminho "sem sigla" do
  `equipes.mjs` (a equipe implícita do Sabiá 2) e dos testes. A transição do PAB é feita com a pessoa. Os comandos
  do projeto (`equipe`, `status`, `metricas`, `painel`, `agentes`, `skills`, `rota`, `toolkits instalar/atualizar/
  remover`) recusam; `instalar`, `atualizar` e `desinstalar` rodam. A `sa-setup` para no passo `inicio` e manda rodar
  o `atualizar`.
- **D2 — Ids novos em minúsculas** (F03, D6): a tabela da orientação é `FT-031 → pab-ft-031`, `ATA-07 → pab-ata-07`,
  e o ADR `0007-x.md → pab-0007-x.md`.
- **D3 — As Regras aprendidas não mudam de lugar aqui:** o arquivo `regras-aprendidas.md` por equipe e a leitura
  dele pelas skills são da F09 (Q5, Q12).
- **D4 — Os agentes não são regerados pelo `atualizar`:** o fim do comando continua pedindo "atualizar os agentes do
  Sabiá" na sessão, como hoje.
- **D5 — A setup pede a sigla** (F10, D1, adiantado aqui): sem isso, o projeto novo sairia sem `equipes` e o CLI o
  recusaria. O passo `pasta-produto` pergunta a sigla na configuração inicial, e o passo `agentes` grava `equipes` e
  `ids_com_sigla: true`.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 17/12 | (este MR) | `cli/migracao.mjs` (`cfgComEquipe`, `levantamento`, `orientacao`, `moverAdrs`); `sabia atualizar` com `--sigla`, a pergunta, a gravação e o refazer da orientação; a guarda do Sabiá 2 nos comandos; o aviso no painel; `equipes.mjs` sem a equipe implícita; fixtures dos testes com `equipes`; `migracao.test.mjs` e o cenário M1 na `prova.test.mjs`; `sa-setup` (`inicio`, `pasta-produto`, `agentes`, wizard) e README. 219 testes passam. |
