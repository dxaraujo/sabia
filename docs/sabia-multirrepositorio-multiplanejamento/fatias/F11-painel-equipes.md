# F11 — Painel

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f11-painel-equipes` (a partir de `sabia3/integracao`) |
| **Depende de** | [F07](F07-cli-por-equipe.md) |
| **Tamanho** | G → 11a, 11b |
| **Decisões da demanda** | Q16, Q18 |

**Na demanda (seção 10):** **Painel:** seletor de equipe, roadmap de todas as equipes, comandos com id completo, gravação pela base da equipe

## Escopo e critérios de aceite

**11a — Por equipe (M).** Seletor no topo, rota `/<sigla>/…`, abre na equipe ativa; o quadro e as abas leem a pasta
da equipe; comandos copiados com o id completo.
- CT-01 `/<sigla>/` de cada equipe mostra só os cards dela.
- CT-02 Todo comando copiável da página do item contém o id com a sigla.

**11b — Roadmap de todas (M).** Aba só leitura com as releases de todas as equipes numa linha do tempo, lidas do
`roadmap.md` de cada uma (da base de cada equipe no remoto, como no impedimento).
- CT-03 Duas equipes com releases sobrepostas → as duas linhas aparecem, com o avanço de cada release.
- CT-04 Sem acesso ao remoto de uma equipe → a linha dela aparece marcada "não atualizada", sem quebrar a página.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F11 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f11-painel-equipes` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
