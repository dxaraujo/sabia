---
{"resumo": "MRs esperando revisão ou merge, Em aberto que bloqueia e documentos sem Aprovado."}
---
## Entrada

MRs, `status.md`, pitch, PRD, fichas e `elm/`.

## Faça

- MR esperando revisão → recomendada a qualquer desenvolvedor ≠ autor, com o dono por área pelo CODEOWNERS
  (`sa-revisar.mr`). O MR com CI verde não fica preso à revisão: sugira-a e diga que o autor pode fazer o merge
  (`sa-desenvolver.encerrar`).
- MR aprovado com CI verde → o autor faz o merge (`sa-desenvolver.encerrar`).
- Em aberto do `status.md` que bloqueia → quem tem `produto` responde, nas Decisões da ficha.
- Documento sem `Aprovado: <usuário> · <data>` no topo: `pitch.md` esperando decisão de investimento (`sa-refinar.moldar`), `prd.md`
  (`sa-prd.prd`) → quem tem `produto`; ficha (`sa-refinar.detalhar`) → qualquer pessoa da equipe, normalmente quem
  conduz o refinamento.
- Arquivo de `elm/` sem aprovação → quem tem `especificador` (`sa-refinar.detalhar`).

## Saída

Esperando pessoa → passo `retrabalho`.

## Pare se

Sem condição própria.
