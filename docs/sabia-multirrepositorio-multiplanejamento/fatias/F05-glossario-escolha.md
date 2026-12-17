# F05 — Glossário como escolha do projeto

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | não iniciada |
| **Marco** | M1 — Base · publicação na **3.0.0** |
| **Branch** | `sabia3/f05-glossario-escolha` (a partir de `sabia3/integracao`) |
| **Depende de** | — |
| **Tamanho** | M |
| **Decisões da demanda** | Q13 |

**Na demanda (seção 10):** **Glossário como escolha do projeto** na setup, com ou sem ELM

## Escopo e critérios de aceite

- Chave `glossario`: `"doors"` · `".sabia/glossario.md"` · `null` (demanda 6.3).
- `fluxo/sa-setup/configurar/passos/glossario.md` (pergunta sempre; com ELM, as duas opções);
  `fluxo/sa-elm/setup/passos/gl.md` (só informa se a PA tem GL); `fluxo/sa-entrevistar/entrevistar/passos/linguagem.md`
  (decide pela chave); `fluxo/sa-prd/prd/passos/entender.md` e `escrever.md`, `sa-especificar.elm` (GL só com
  `"doors"`); `fluxo/sa-elm/publicar/passos/fonte.md`, `sa-elm.lint`; validação em `cli/agentes.mjs`; leitor do
  glossário no painel.
- CT-01 Com ELM e `glossario: ".sabia/glossario.md"`, a entrevista grava o termo no arquivo e não cria `GL` em `elm/`.
- CT-02 Sem ELM, `"doors"` → erro de validação.
- CT-03 Com `"doors"`, o comportamento é o de hoje (o teste de hoje continua verde).

## Como fechar

- [ ] Todos os CTs desta ficha como testes, com a marca `F05 CT-nn`, vermelhos antes e verdes depois.
- [ ] `node --test` em `cli/` verde; `compilar.test.mjs` e `sabia rota` verdes se a fatia tocou fluxo.
- [ ] Ajuda do CLI e referência da skill tocada atualizadas (regra 6 do plano).
- [ ] Este arquivo com status, registro e desvios atualizados, no mesmo MR.
- [ ] MR de `sabia3/f05-glossario-escolha` para `sabia3/integracao` aprovado e mesclado.

## Desvios do plano

Nenhum até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
