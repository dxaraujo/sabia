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

## Escopo

- Cria a pasta pelo template; na segunda equipe, `git mv` da primeira para `planejamento/<sigla>/`; atualiza
  `equipes`; oferece `integracao`; regera agentes e `sabia.md`. Também `sabia equipes listar`.
- `fluxo/sa-setup/configurar` e `sa-planejamento.inicial`: "mais de uma equipe?" e a pasta da nova.
- O `git mv` não altera ids e preserva o histórico (`git log --follow`). Recusa com mistura de arquivos soltos e
  subpastas, e com `ids_com_sigla: false` (aponta para `.sabia/migracao-v3.md`).

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
