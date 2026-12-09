---
{"resumo": "Pede pistas, chama sa-pesquisar.pesquisar no sa-pesquisador e grava os fatos no research.md."}
---
## Entrada

A ficha, os artefatos afetados, o `elm/` e a trilha.

## Faça

1. Fora do autopilot, antes pergunte à pessoa se tem pistas de onde olhar (módulo, classe, tela, tabela,
   requisito ou caso de uso relacionado), sem repetir o que a ficha já responde.
2. Chame a `sa-pesquisar.pesquisar` no subagente `sa-pesquisador`; sem a ferramenta de subagente (como no autopilot), rode a
   `sa-pesquisar.pesquisar` você mesmo, só em leitura, e registre em Desvios. Leve o escopo (ficha, artefatos afetados, `elm/`), as pistas e
   3 a 7 perguntas: pesquisa curta na rápida, factual na completo.
   Com a extração do Reversa, peça também o que a `traceability/spec-impact-matrix.md` liga ao trecho tocado e os
   `adrs/` da área ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md)).
3. Grave os fatos no `research.md` pelo template `sa-plano/research.md`, como vieram, e faça commit.
4. Divergência entre documento e código: fora dos artefatos afetados → passo `cadastro` (`obs` `origem FT-nnn`); dentro dos artefatos afetados →
   Em aberto ao especificador, porque o texto aprovado pode precisar mudar. Requisito ou caso de uso afetado que não
   está nos artefatos afetados também vai ao Em aberto do especificador.

## Saída

`research.md` gravado → passo `decisoes`.

## Pare se

- A pesquisa não achou o ponto de entrada do comportamento → mostre o Não encontrado e pergunte à pessoa; no
  autopilot, devolve.
