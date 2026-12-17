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

## Escopo

**Objetivo.** Tudo o que nasce de um id nasce com a sigla (demanda 4.2).

**3a — Cadastro e triagem (M).**
- `cli/acoes.mjs` (`criar`): o próximo id da série na pasta da equipe, com `<SIGLA>-`; o slug e os nomes de ficha,
  registro e épico com a sigla.
- `fluxo/cadastro.md`, `fluxo/sa-triar/*`, `skills/sa-triar/references/backlog.md`, `skills/sabia/SKILL.md:50-52`.
- O próximo número conta só os ids da sigla (`FT-029` antigo não entra); a ficha nasce
  `fatias/COR-FT-031-<slug>.md`, com o título `# COR-FT-031 · …`.

**3b — Branch, spec, archive, worktree (M).**
- `cli/status.mjs` (`pastasDaSpec`, `fechamentoDe`, MR mesclado), `cli/item.mjs`; `fluxo/sa-desenvolver/iniciar/passos/branch.md`,
  `pasta.md`; `fluxo/sa-especificar/archive*`; `fluxo/sa-plano/*` (nome da pasta da spec); templates de `status.md`.
- A busca da spec e do MR casa a sigla: `COR-FT-031` não acha `pag-ft-031-x/` nem `ft-031-x/`, e o MR de
  `feature/PAG-FT-031` não conta para a `COR-FT-031`.

**3c — Commit, teste, `elm/`, ata, EWM (M).**
- Padrão de commit na setup; marca `<id> CT-nn` (`acordos.ct_no_teste`); nomes de `elm/` provisórios
  (`fluxo/tipos.json`, `sa-especificar.elm`); série das atas (`cli/documentos.mjs:176-182`, `sa-especificar.reuniao`);
  títulos do IB e da tarefa (`fluxo/sa-elm/item/passos/ib.md`, `tarefa.md`).
- Ata nova pela maior da sigla (`COR-ATA-08` depois de `COR-ATA-07`, mesmo com `ATA-09` antiga); id provisório de
  artefato `HF-COR-FT-01`, arquivo `COR-FT031-01-HF-<slug>.md`.

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
