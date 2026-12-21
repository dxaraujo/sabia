---
{"resumo": "Só rápida e completo: pasta da spec pelo formato_spec, status.md pelo template e o .config.kiro (Kiro) ou o .openspec.yaml (OpenSpec)."}
---
## Entrada

A trilha, a autonomia, o `formato_spec` do `agentes.json`, o tipo da linha (fatia ou bug) e a branch (ou a worktree).

## Faça

Trilha `trivial`, ou volta da virada (a pasta e o `status.md` já estão na branch) → nada a fazer; siga.

1. **Pasta**: `.kiro/specs/<id>-<slug>/` no Kiro; `openspec/changes/<id>-<slug>/` no OpenSpec (o id
   completo, com a sigla, e o `<slug>` da ficha, em minúsculas: `cor-ft-031-exportar-extrato`). Já existe na branch base (o `elm/` nasceu no refinamento) → reaproveite.
2. **`status.md`** pelo template `sa-desenvolver/status.md`: Trilha, Autonomia, Fase `—` (fica assim até o plano ser
   aprovado), MR `—`, sem a linha Publicação, as seções Desvios, Em aberto e Lições aprendidas vazias e o Retomar `Feito:
   item assumido · Próximo: sa-plano.plano`. Com mais de um repositório no projeto, a tabela Repositórios, com uma linha por
   repositório do item (MR e Estado `—`); com um só, tire a seção.
3. **Só no Kiro**: `.config.kiro` pelo template `sa-plano/spec-kiro.md`, com `specId` = um UUID novo, `workflowType`
   `requirements-first` e `specType` `feature` (fatia) ou `bugfix` (bug).
4. **Só no OpenSpec**: `.openspec.yaml` pelo template `sa-plano/spec-openspec.md` (`schema: spec-driven` e a data de hoje), se
   ainda não existe. Sem a pasta `openspec/` na raiz → a setup não criou a estrutura: ofereça a
   `sa-setup.configurar` e pare.

## Saída

Pasta e `status.md` prontos na branch → passo `push`.

## Pare se

- A pasta tem o `status.md` de outra branch (já existe na branch base com ele) → mostre e pare.
- OpenSpec sem a pasta `openspec/` na raiz.
