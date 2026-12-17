# F14 — Repositórios

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f14-repositorios` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md) |
| **Tamanho** | M |
| **Decisões da demanda** | R1, R2 |

**Na demanda (seção 10):** **Repositórios:** chave `repositorios`, seção Repositórios no `sabia.md`, `sabia repos clonar · atualizar`, caminho por máquina em `.sabia/local/`

## Escopo e critérios de aceite

- Chave `repositorios`; `principal`; validação; `.sabia/local/repositorios.json` (caminho por máquina);
  `sabia repos clonar · atualizar · listar`; seção Repositórios no `sabia.md` (gerada); `npx sabia equipe` passa a
  mostrar a base da equipe em cada repositório.
- CT-01 Dois repositórios, um principal → validação ok; dois principais ou nenhum → erro.
- CT-02 `sabia repos clonar` com remoto local (fixture `git init --bare`) cria a pasta no caminho do `sabia.md`.
- CT-03 `.sabia/local/repositorios.json` muda o caminho só naquela máquina.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F14 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f14-repositorios` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
