---
{"resumo": "Só com ELM: status.md arquivado com 'Publicação: pendente'."}
---
## Entrada

A seção ELM do `.sabia/sabia.md`. Sem ela, pule.

## Faça

Junte os itens cujo `status.md` arquivado diz `Publicação: pendente` (OpenSpec:
`openspec/changes/archive/*-ft-<nnn>-<slug>/status.md`; Kiro: `.kiro/specs/ft-<nnn>-<slug>/status.md`, que fica no
lugar). `Publicação: publicada <data>` sai da lista. Destino: quem tem `desenvolvedor` ou `especificador`, pela `sa-elm.publicar`. Mostre a idade de cada uma (dias desde o merge) e a
frase pronta: "<id> foi mergeada há <n> dias e <ids> ainda não foram publicados no DOORS: o vigente lá está errado.
Publicar agora?". Acima de `alertas.publicacao_pendente_dias` do `acordos.json` (padrão 3), a linha sobe para o topo do painel, marcada ⚠️.

## Saída

Pendências de publicação → passo `elm-a-fazer`.

## Pare se

Sem condição própria.
