---
{"resumo": "Confere a aprovação do texto: cada arquivo de elm/ com ELM, a ficha sem ELM; sem ela, Em aberto e para."}
---
## Entrada

A ficha e, com ELM, os arquivos de `elm/` dos artefatos afetados.

## Faça

1. Com ELM: cada artefato afetado tem o arquivo inteiro em `elm/` com `status: stable` e o `verified` no
   frontmatter (aprovado por quem tem `especificador`).
2. Sem ELM: a ficha tem `Aprovado: <usuario> · <data>` no topo (de qualquer pessoa do `equipe.json`).
3. Falta aprovação → registre Em aberto no `status.md` (ao especificador, com ELM; na ficha, a quem conduz o refinamento), com
   `Bloqueia: MR`, e pare: o texto é do refinamento (`sa-refinar.detalhar`). No autopilot, devolve à pessoa.

## Saída

Texto aprovado → passo `pesquisa`.

## Pare se

- Falta a aprovação.
