# F09 — Steering

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M2 — Multiplanejamento · publicação na **3.0.0** |
| **Branch** | `sabia3/f09-steering-equipes` (a partir de `sabia3/integracao`) |
| **Depende de** | [F01](F01-equipe-sigla-id.md), [F08](F08-fluxos-planejamento.md) |
| **Tamanho** | M |
| **Decisões da demanda** | Q5, Q12 |

**Na demanda (seção 10):** **Steering:** seções Equipes no `sabia.md`; Regras aprendidas por equipe

## Escopo e critérios de aceite

- `skills/sa-setup/assets/steering/sabia.md`: seção Equipes (gerada) e a regra do `npx sabia equipe`; sai a parte
  das Regras aprendidas da equipe.
- `fluxo/sa-planejamento/retrospectiva/*`: grava em `<planejamento>/regras-aprendidas.md`; `sa-revisar`, `sa-plano`
  leem as duas fontes; `template/sa-planejamento/regras-aprendidas.md`.
- `cli/agentes.mjs`: imprime a seção Equipes (o mesmo mecanismo das tabelas de toolkit).
- CT-01 O `sabia.md` gerado com duas equipes tem a tabela com as duas e a regra do comando.
- CT-02 A retrospectiva da PAG grava no arquivo da PAG; o revisor de um item da PAG cita as regras da PAG e as do
  repositório, nunca as da COR.

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F09 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f09-steering-equipes` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
