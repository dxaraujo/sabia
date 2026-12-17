# F13 — Impedimento entre equipes

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f13-impedimento-entre-equipes` (a partir de `sabia3/integracao`) |
| **Depende de** | [F07](F07-cli-por-equipe.md), [F11](F11-painel-equipes.md) |
| **Tamanho** | M |
| **Decisões da demanda** | P5, I1–I3 |

**Na demanda (seção 10):** **Impedimento entre equipes:** `por` em lista, revalidação no remoto, os avisos na equipe impedida e na que impede, no painel, na `sabia status` e na `sa-status`

## Escopo

- `skills/sa-triar/references/backlog.md` (`por` em lista); `cli/acoes.mjs` (`impedir` aceita lista e confere ids de
  outras equipes no remoto); `cli/status.mjs` (revalidação e os avisos); `cli/item.mjs` e telas (os avisos na equipe
  impedida e na que impede); `fluxo/sa-status/*` (painel, pendências, situação).
- Avisos (o item continua impedido; a pessoa libera): todos do `por` concluídos → "resolvido: pode liberar"; parte
  → o que falta; cancelado → "reveja o impedimento"; id inexistente → atenção; sem remoto → "não deu para conferir".
- Na equipe que impede, o card mostra "citada como impedimento de …". Id da própria equipe é conferido no backlog
  local.

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
