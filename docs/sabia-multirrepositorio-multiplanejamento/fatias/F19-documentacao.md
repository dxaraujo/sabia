# F19 — Documentação

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | Publicação da **3.0.0** (fecha a versão; depois dela, a integração vai para o `main`) |
| **Branch** | `sabia3/f19-documentacao` (a partir de `sabia3/integracao`) |
| **Depende de** | todas as anteriores, a [F20](F20-verificacao-migracao.md) inclusive |
| **Tamanho** | M |
| **Decisões da demanda** | — |

**Na demanda (seção 10):** **Documentação:** README, guia `sabia`, ajuda do CLI, referências da `sa-setup`

## Escopo e critérios de aceite

- README (as tabelas "O que a setup instala" e "Onde as coisas moram", o diagrama), `skills/sabia/SKILL.md`, ajuda
  do CLI, referências da `sa-setup`; um guia "várias equipes" e um "vários repositórios"; o mapa interativo
  (`gh-pages`), se mudar o fluxo.
- CT-01 Nenhum `docs/adr`, `FT-nnn` sem sigla ou `.sabia/planejamento/` literal na documentação, fora dos exemplos do
  formato antigo na migração.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F19 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f19-documentacao` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
