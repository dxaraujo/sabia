# F03 — Nomes com a sigla

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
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

- **D1 — O id de fluxo no texto.** Os fluxos continuam com `FT-nnn`, `EP-nn` e `<id>`: a `sabia/SKILL.md` diz uma vez
  que eles são o id completo, com a sigla. Só mudou o texto onde o nome derivado tem formato próprio: a pasta da spec
  (`ft-<nnn>-<slug>` → `<id>-<slug>`, em minúsculas, em 25 arquivos), a branch, o commit, a marca `<id> CT-nn`, a ata,
  o `elm/` provisório e a ficha do cadastro.
- **D2 — A branch só ganha a sigla: `<prefixo><id>-<slug>`, em minúsculas** (`feature/cor-ft-031-exportar-extrato`),
  como era (`feature/ft-031-…`). Decidido com a pessoa em 17/12; muda a demanda (4.2 e 5.1, que mostram
  `feature/COR-FT-031`). O CLI acha o MR e o `status.md` pela branch com prefixo e slug (`branchDoId`: o último trecho é
  `<id>` ou `<id>-<slug>`); antes só achava a branch igual ao id.
- **D3 — Id provisório do `elm/` com a sigla:** `HF-COR-FT031-01` (a demanda diz `HF-COR-FT-01`, sem o número da
  fatia; seguimos o formato de hoje, `REG-FT031-01`, com a sigla na frente). O arquivo é `COR-FT031-01-HF-<slug>.md`,
  como na demanda.
- **D4 — A arquivada do OpenSpec** (`<data>-<id>-<slug>`) passa a casar pelo começo depois da data
  (`arquivadaDoId`): o `includes` de antes achava `2026-12-01-cor-ft-031-x` para o `FT-031`.
- **D6 — Todo id do Sabiá em minúsculas** (decidido com a pessoa em 17/12; muda a demanda 4.1 e 4.2, que pediam a
  sigla em maiúsculas): `pab-ft-031`, `pab-ep-03`, `pab-at-004`, `pab-ata-07`, no backlog, nos títulos, nos nomes, na
  branch (`feature/pab-ft-031-<slug>`), no commit (`feat(pab-ft-031): …`), na marca `pab-ft-031 CT-01` e no EWM. O
  id provisório do `elm/` leva o item em minúsculas e o tipo em maiúsculas (`HF-pab-ft031-01`, arquivo
  `pab-ft031-01-HF-<slug>.md`); `CT-nn`, `D-nn` e os ids do DOORS (`REG-2101`) não mudam. A sigla no `agentes.json`
  vale em qualquer caixa e é lida em minúsculas. A leitura aceita as maiúsculas do Sabiá 2 (`FT-031`), e o CLI casa
  o id sem contar maiúscula (`mesmoId`): o id digitado vira o do backlog. Os textos de fluxo, skills, templates e o
  README passaram a minúsculas.
- **D5 — Com várias equipes, o CLI ainda não dá sigla ao id** (sem equipe ativa no CLI): é a F07. Com uma equipe, a
  sigla dela; sem `equipes`, sem sigla.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 17/12 | `c898005` | `equipes.mjs`: `proximoId`, `siglaDoCfg`/`siglaDe`, `nomeDoId`, `arquivadaDoId`, `branchDoId`, `ATA_NO_NOME`. `acoes.mjs` (cadastro com a sigla), `status.mjs`, `item.mjs`, `documentos.mjs` e `cerimonia.mjs` pelas funções; `idDoArquivoElm` e `artefatosAfetados` com a sigla. Textos: `cadastro.md`, `sabia/SKILL.md` (Sigla no id), `backlog.md`, pasta da spec, branch (`assumir`), commit (`git.md`, wizard), marca `<id> CT-nn`, atas (`reuniao.aprovar`, `template-ata`, `tipos.json`), `elm/` provisório, README. 212 testes passam. |
| 17/12 | `e024241` | Correção: a branch volta a ter o slug, só com a sigla (D2). |
| 17/12 | (este MR) | Ids em minúsculas (D6): `equipes.mjs` (regex nas duas caixas, `partesDoId`, `proximoId`, `idDoNome`, sigla e `mesmoId`), `acoes.mjs`, `item.mjs`, `documentos.mjs`, `status.mjs`, campos do quadro; textos em 162 arquivos. Fichas da F06 e da F10 com as decisões de 17/12. 212 testes passam. |
