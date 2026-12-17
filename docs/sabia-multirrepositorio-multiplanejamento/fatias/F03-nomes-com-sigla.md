# F03 — Nomes com a sigla

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f03-nomes-com-sigla` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md) |
| **Tamanho** | G → 3a, 3b, 3c |
| **Decisões da demanda** | Q1, 4.2 |

**Na demanda (seção 10):** **Nomes com a sigla:** cadastro e triagem (CLI e `fluxo/cadastro.md`), branch, spec, archive, `elm/` provisório, commit, marca de teste, worktree, ata, títulos no EWM

## Escopo e critérios de aceite

**Objetivo.** Tudo o que nasce de um id nasce com a sigla (demanda 4.2).

**3a — Cadastro e triagem (M).**
- `cli/acoes.mjs` (`criar`): o próximo id da série na pasta da equipe, com `<SIGLA>-`; o slug e os nomes de ficha,
  registro e épico com a sigla.
- `fluxo/cadastro.md`, `fluxo/sa-triar/*`, `skills/sa-triar/references/backlog.md`, `skills/sabia/SKILL.md:50-52`.
- CT-01 Backlog com `COR-FT-030` e `FT-029` (antigo) → o próximo é `COR-FT-031`.
- CT-02 A ficha nasce em `fatias/COR-FT-031-<slug>.md`, com o título `# COR-FT-031 · …`.

**3b — Branch, spec, archive, worktree (M).**
- `cli/status.mjs` (`pastasDaSpec`, `fechamentoDe`, MR mesclado), `cli/item.mjs`; `fluxo/sa-desenvolver/iniciar/passos/branch.md`,
  `pasta.md`; `fluxo/sa-especificar/archive*`; `fluxo/sa-plano/*` (nome da pasta da spec); templates de `status.md`.
- CT-03 `pastasDaSpec("COR-FT-031")` acha `.kiro/specs/cor-ft-031-x/` e não acha `pag-ft-031-x/` nem `ft-031-x/`.
- CT-04 O MR da branch `feature/PAG-FT-031` não marca `COR-FT-031` como mesclado.

**3c — Commit, teste, `elm/`, ata, EWM (M).**
- Padrão de commit na setup; marca `<id> CT-nn` (`acordos.ct_no_teste`); nomes de `elm/` provisórios
  (`fluxo/tipos.json`, `sa-especificar.elm`); série das atas (`cli/documentos.mjs:176-182`, `sa-especificar.reuniao`);
  títulos do IB e da tarefa (`fluxo/sa-elm/item/passos/ib.md`, `tarefa.md`).
- CT-05 A ata nova é `COR-ATA-08-…` quando a maior da sigla é `COR-ATA-07`, mesmo com `ATA-09` antiga na pasta.
- CT-06 O id provisório de artefato é `HF-COR-FT-01` e o arquivo `COR-FT031-01-HF-<slug>.md`.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F03 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f03-nomes-com-sigla` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
