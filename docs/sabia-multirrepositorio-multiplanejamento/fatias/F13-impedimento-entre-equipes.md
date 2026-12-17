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

## Escopo e critérios de aceite

- `skills/sa-triar/references/backlog.md` (`por` em lista); `cli/acoes.mjs` (`impedir` aceita lista e confere ids de
  outras equipes no remoto); `cli/status.mjs` (revalidação e os avisos); `cli/item.mjs` e telas (os avisos na equipe
  impedida e na que impede); `fluxo/sa-status/*` (painel, pendências, situação).
- CT-01 `por PAG-FT-012` com a PAG-FT-012 `concluida` na `origin/develop-pag` → aviso "resolvido: pode liberar"; o
  item continua impedido.
- CT-02 `por PAG-FT-012, PAG-EP-03` com só um concluído → aviso parcial com o que falta.
- CT-03 Item do `por` cancelado → "reveja o impedimento".
- CT-04 Id inexistente → aviso de atenção; sem remoto → "não deu para conferir", sem erro.
- CT-05 No quadro da PAG, o card da PAG-FT-012 mostra "citada como impedimento de COR-FT-031".
- CT-06 `por COR-FT-010` da própria equipe é revalidado pelo backlog local.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F13 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f13-impedimento-entre-equipes` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
