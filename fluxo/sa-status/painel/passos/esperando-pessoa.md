---
{"resumo": "MRs esperando revisão ou merge, Em aberto que bloqueia e documentos sem aprovação."}
---
## Entrada

MRs, `status.json`, as fichas (do épico, da fatia e do bug) e requisitos.

## Faça

- MR esperando revisão → recomendada a qualquer desenvolvedor ≠ autor, com o dono por área pelo CODEOWNERS
  (`sa-revisar.mr`). O MR com CI verde não fica preso à revisão: sugira-a e diga que o autor pode fazer o merge
  (`sa-desenvolver.encerrar`).
- MR aprovado com CI verde → o autor faz o merge (`sa-desenvolver.encerrar`).
- Em aberto do `status.json` que bloqueia → quem tem `produto` responde, nas Decisões da ficha.
- Documento sem aprovação: pitch sem `investimento` na ficha do épico (`sa-refinar.moldar`), PRD sem `prd` nela
  (`sa-prd.prd`) → quem tem `produto`; ficha (`sa-refinar.detalhar`) → qualquer pessoa da equipe, normalmente quem
  conduz o refinamento.
- Requisito sem aprovação → quem tem `especificador` (`sa-refinar.detalhar`).
