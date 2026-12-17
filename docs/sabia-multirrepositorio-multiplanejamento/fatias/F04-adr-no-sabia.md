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

## Escopo

- Padrão da chave `adr` = `.sabia/adr`; nome `<SIGLA>-NNNN-<titulo>.md`, NNNN = maior da sigla + 1.
- `skills/sa-setup/references/agentes.md:45`, `wizard.md:293`; `fluxo/sa-setup/configurar/passos/glossario.md`
  (parte dos ADRs); `fluxo/sa-desenvolver/codificar/passos/as-built.md:10`; `fluxo/sa-plano/plano/passos/decisoes.md`;
  `skills/sa-setup/assets/steering/sabia.md:53`; `skills/sabia/SKILL.md:157`; o painel (índice de documentos).
- A chave `adr` apontando para `docs/adr` continua funcionando (projeto que não moveu).

## Mudanças em relação ao plano

- **D1 — Projeto sem sigla.** No Sabiá 2 (sem `equipes`), o ADR mantém o nome `NNNN-<titulo>.md`.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
