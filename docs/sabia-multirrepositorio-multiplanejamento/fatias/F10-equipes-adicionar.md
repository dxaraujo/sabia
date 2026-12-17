# F10 — `sabia equipes adicionar`

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f10-equipes-adicionar` (a partir de `sabia3/integracao`) |
| **Depende de** | [F07](F07-cli-por-equipe.md), [F08](F08-fluxos-planejamento.md) |
| **Tamanho** | M |
| **Decisões da demanda** | Q2, 5.2, E7 |

**Na demanda (seção 10):** **`sabia equipes adicionar`:** subpastas, segunda equipe, chave `integracao`

## Escopo e critérios de aceite

- Cria a pasta pelo template; na segunda equipe, `git mv` da primeira para `planejamento/<sigla>/`; atualiza
  `equipes`; oferece `integracao`; regera agentes e `sabia.md`. Também `sabia equipes listar`.
- `fluxo/sa-setup/configurar` e `sa-planejamento.inicial`: "mais de uma equipe?" e a pasta da nova.
- CT-01 Uma equipe → `adicionar PAG` → `planejamento/cor/` e `planejamento/pag/`, nenhum arquivo solto, nenhum id
  alterado, `git log --follow` da ficha antiga mostra o histórico.
- CT-02 Mistura de arquivos soltos e subpastas → o CLI recusa com a explicação.
- CT-03 Com `ids_com_sigla: false` → recusa, não muda nada e aponta para `.sabia/migracao-v3.md` (não existe legado
  com várias equipes).

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F10 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f10-equipes-adicionar` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
