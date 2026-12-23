---
{"resumo": "Vê se o texto está aprovado (elm/ com ELM; a ficha sem ELM) e avisa o que falta; o plano segue."}
---
## Entrada

A ficha e, com ELM, os arquivos de `elm/` dos artefatos afetados.

## Faça

1. Com ELM: cada artefato afetado tem o arquivo inteiro em `elm/` com `status: stable` e o `verified` no frontmatter.
   Sem ELM: a ficha tem `Aprovado: <usuario> · <data>` no topo.
2. Falta aprovação → avise ("`<id>` ainda sem aprovação: planejo com o texto de hoje"), registre no Em aberto do `status.md`
   (ao especificador, com ELM; na ficha, a quem conduz o refinamento), com `Bloqueia: merge`, e siga com o texto que há. Se
   ele mudar depois, a `sa-plano.replanejar` recopia.
