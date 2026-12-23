---
{"resumo": "OpenSpec: openspec archive <id>-<slug> --yes (sem ELM) ou --skip-specs --yes (com ELM), na branch base atualizada; Kiro: nada se move."}
---
## Entrada

A fatia ou o bug `concluida`, o `formato_spec` e a chave `elm` do `agentes.json`, e a pasta da spec na branch base.

## Faça

1. **Nada a arquivar.** Sem pasta da spec (trilha trivial) ou sem delta → passo `devolver`.
2. **Já feito.** Spec já em `openspec/changes/archive/`, ou com a linha Publicação no `status.md` → passo `publicar`.
3. **Kiro.** A pasta fica em `.kiro/specs/<id>-<slug>/`, que é o vigente; nada se move → passo `publicar`.
4. **OpenSpec.** Pelo commit direto na branch base (passo `gravar`), com o comando do OpenSpec no lugar da escrita, depois do
   `npx sabia gravar preparar`:
   - sem ELM: `openspec archive <id>-<slug> --yes`, que funde o delta na especificação vigente (`openspec/specs/`);
   - com ELM: `openspec archive <id>-<slug> --skip-specs --yes`, porque a especificação vigente é o DOORS.

   Commit `ft-nnn archive`, com a pasta de antes, a `openspec/changes/archive` e, sem ELM, a `openspec/specs`.

## Saída

OpenSpec arquivado → passo `gravar`. Kiro ou já arquivado → passo `publicar`. Nada a arquivar → passo `devolver`.

## Pare se

- O comando `openspec archive` falhou → mostre a mensagem e pare, sem commit; a branch base fica como estava.
- OpenSpec sem o CLI `openspec` → mostre como instalar (`npm install -g @fission-ai/openspec@latest` ·
  `brew install openspec`) e pare: nunca mova a pasta nem funda o delta à mão.
