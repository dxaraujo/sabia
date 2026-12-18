---
{"resumo": "Na branch base (troca com o sim e fica nela até o devolver), acha ou cria <spec>/<id>-<slug>/elm/ pelo formato_spec e diz, na retomada, onde cada arquivo está."}
---
## Entrada

O `formato_spec` do `agentes.json` e o `<nnn>` e o `<slug>` da ficha, em minúsculas.

## Faça

1. **Branch base.** Fora da branch base → anote a branch atual e pergunte "troco para `<branch_base>`?", como no
   Base do `commit-na-branch-base` (árvore limpa: alteração que não é deste fluxo → avise e pare; nunca `stash`). Com o
   "sim", a sessão fica na base até o passo `devolver`: as gravações deste fluxo não voltam à branch anterior.
2. **Caminho.** `formato_spec` = `kiro` → `.kiro/specs/<id>-<slug>/elm/`; `openspec` →
   `openspec/changes/<id>-<slug>/elm/`. Fatia `concluida` no OpenSpec: a pasta arquivada,
   `openspec/changes/archive/<AAAA-MM-DD>-<id>-<slug>/elm/`.
3. **Criar.** A pasta da spec ainda não existe → ela nasce aqui só com `elm/`; a `sa-desenvolver.iniciar` a
   reaproveita depois.
4. **Retomada.** Para cada linha dos artefatos afetados com inclui, altera ou exclui, diga onde o arquivo está: sem arquivo ou sem
   commit de referência → passo `baixar`; editado sem o `verified` → passo `conferir` antes de aprovar; aprovado →
   nada a fazer.

## Saída

A pasta existente e a situação de cada arquivo → passo `trava`. Todos editados, algum sem aprovação → passo
`conferir`. Todos aprovados → passo `devolver`. Fatia `concluida` com `Publicação: pendente` → passo `conferir`, só
para o artefato que a publicação pulou.

## Pare se

- Sem `formato_spec` no `agentes.json` → "configure o formato da spec pela `sa-setup.configurar`" e pare.
- Fora da branch base sem o "sim" à troca, ou com alteração que não é deste fluxo na árvore → diga o que falta e pare.
