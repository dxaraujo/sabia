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

## Escopo

- Chave `glossario`: `"doors"` · `".sabia/glossario.md"` · `null` (demanda 6.3).
- `fluxo/sa-setup/configurar/passos/glossario.md` (pergunta sempre; com ELM, as duas opções);
  `fluxo/sa-elm/setup/passos/gl.md` (só informa se a PA tem GL); `fluxo/sa-entrevistar/entrevistar/passos/linguagem.md`
  (decide pela chave); `fluxo/sa-prd/prd/passos/entender.md` e `escrever.md`, `sa-especificar.elm` (GL só com
  `"doors"`); `fluxo/sa-elm/publicar/passos/fonte.md`, `sa-elm.lint`; validação em `cli/agentes.mjs`; leitor do
  glossário no painel.
- Sem ELM, `"doors"` é erro de validação; com `"doors"`, o comportamento é o de hoje; com o arquivo, a entrevista
  grava o termo nele e não cria `GL` em `elm/`.

## Mudanças em relação ao plano

Nenhuma até agora.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
