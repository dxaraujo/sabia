# F04 — ADRs em `.sabia/adr/`

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f04-adr-no-sabia` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md) |
| **Tamanho** | P |
| **Decisões da demanda** | Q10 |

**Na demanda (seção 10):** **ADRs em `.sabia/adr/`** com a sigla no nome

## Escopo e critérios de aceite

- Padrão da chave `adr` = `.sabia/adr`; nome `<SIGLA>-NNNN-<titulo>.md`, NNNN = maior da sigla + 1.
- `skills/sa-setup/references/agentes.md:45`, `wizard.md:293`; `fluxo/sa-setup/configurar/passos/glossario.md`
  (parte dos ADRs); `fluxo/sa-desenvolver/codificar/passos/as-built.md:10`; `fluxo/sa-plano/plano/passos/decisoes.md`;
  `skills/sa-setup/assets/steering/sabia.md:53`; `skills/sabia/SKILL.md:157`; o painel (índice de documentos).
- CT-01 Com `COR-0007` e `PAG-0003` na pasta, o próximo ADR da COR é `COR-0008`.
- CT-02 A chave `adr` apontando para `docs/adr` continua funcionando (projeto que não moveu).

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F04 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f04-adr-no-sabia` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
