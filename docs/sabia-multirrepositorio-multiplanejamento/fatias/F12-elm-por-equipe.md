# F12 — ELM por equipe

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f12-elm-por-equipe` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md) |
| **Tamanho** | M |
| **Decisões da demanda** | Q7 |

**Na demanda (seção 10):** **ELM por equipe:** time, categoria, linha do tempo, backlog, importar, conferir, horas

## Escopo

- `ccm.equipes.<sigla>` do `pa` (time, categoria, backlog e iterações) preenchido pela `sa-elm.setup` por equipe; `sa-elm.item`,
  `iteracao`, `importar-backlog`, `conferir`, `horas` usam os da equipe ativa; `skills/sa-elm/references/pa.md`.

## Mudanças em relação ao plano

- **D1 — Os dados da equipe ficam no `pa`, e não em `equipes[].elm`** (decidido em 18/12). O `mcp-elm` só lê e grava o
  `pa` e precisa dos ids do servidor. A chave `elm` em `equipes[]` é recusada, com o lugar certo na mensagem.
- **D2 — Um formato só:** `ccm.equipes.<sigla>` com uma ou com várias equipes. `tipos`, `links`, `horas` e `rm` são de
  todas. O `pa` continua um arquivo só (P3).
- **D3 — A linha do tempo não é um campo:** o MCP a tira do backlog da equipe.
- **D4 — O `mcp-elm` muda junto (4.2.0):** parâmetro `equipe` em criar, atualizar, listar, iteração, backlog e horas da
  iteração. Com várias equipes, sem ele a tool recusa, e a sprint é procurada só na linha de base da equipe, porque a
  outra pode ter uma de mesmo nome. O formato anterior continua lido, para não quebrar quem está no Sabiá 2.
- **D5 — A migração entra aqui:** o `sabia atualizar` converte o `pa` do Sabiá 2 e a `migracao-v3.md` lista o que falta
  nele; a F20 usa a mesma conferência (`conferirPas`).
- **D6 — Equipe nova:** a `sa-setup.equipe` oferece a `sa-elm.setup` antes do commit, e só o time, a categoria e o backlog
  dela são perguntados.
- **Conferido no ELM real, só com leitura:** um `pa` de projeto convertido dá os mesmos valores e as mesmas listas do
  backlog e das sprints que o original, também com as regras de várias equipes ligadas. Falta a escrita (criar item e
  sprint), coberta só pelo servidor simulado do `mcp-elm`.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | `ccm.equipes` no `pa`, a sigla em toda chamada da `sa-elm`, a equipe nova pela `sa-elm.setup`, e a conversão e a conferência do `pa` no `sabia atualizar`. 243 testes passam. No `mcp-elm` (4.2.0, branch `pa-por-equipe`), 106 testes passam; um `pa` convertido aqui abre lá. |
