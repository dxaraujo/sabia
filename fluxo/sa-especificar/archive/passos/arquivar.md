---
{"resumo": "OpenSpec: openspec archive <id>-<slug> --skip-specs --yes, na branch base atualizada; Kiro: nada se move."}
---
## Entrada

A fatia ou o bug `concluida`, o `formato_spec` e a chave `elm` do `agentes.json`, e a pasta da spec na branch base.

## Faça

1. **Nada a arquivar.** Sem pasta da spec (trilha trivial) ou sem delta → passo `devolver`.
2. **Já feito.** Spec já em `openspec/changes/archive/`, ou com a `publicacao` no `status.json` → passo `publicar`.
3. **Kiro.** A pasta fica em `.kiro/specs/<id>-<slug>/`; nada se move → passo `publicar`.
4. **OpenSpec.** Pelo commit direto na branch base (passo `gravar`), com o comando do OpenSpec no lugar da escrita, depois do
   `npx sabia gravar preparar`: `openspec archive <id>-<slug> --skip-specs --yes`, porque o oficial é
   `.sabia/planejamento/requisitos/`. Commit `ft-nnn archive`, com a pasta de antes e a `openspec/changes/archive`.
5. **A validação do `openspec archive` reprovou** → a fatia já está pronta, e o archive não espera por texto: rode de novo com
   `--no-validate`, e diga na sessão o que ele apontou.

## Saída

OpenSpec arquivado → passo `gravar`. Kiro ou já arquivado → passo `publicar`. Nada a arquivar → passo `devolver`.

## Pare se

- O `openspec archive` falhou por outro motivo (não a validação) → mostre a mensagem e pare, sem commit; a branch base fica como estava.
- OpenSpec sem o CLI `openspec` → mostre como instalar (`npm install -g @fission-ai/openspec@latest` ·
  `brew install openspec`) e pare: nunca mova a pasta nem funda o delta à mão.
