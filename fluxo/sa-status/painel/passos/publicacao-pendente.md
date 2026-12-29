---
{"resumo": "Só com os requisitos no ELM: o status.json da pasta da fatia com 'publicacao: pendente'."}
---
## Entrada

A seção ELM do `.sabia/sabia.md`. Sem ela, pule.

## Faça

Junte os itens cujo `status.json` da pasta da fatia (`<planejamento>/fatias/<id>-<slug>/status.json`, na branch base,
depois do merge) diz `publicacao: pendente`. `publicacao: publicada <data>` sai da lista. Destino: quem tem `desenvolvedor` ou `especificador`, pela `sa-elm.publicar`. Mostre a idade de cada uma (dias desde o merge) e a
frase pronta: "<id> foi mergeada há <n> dias e <ids> ainda não foram publicados no DOORS: o vigente lá está errado.
Publicar agora?". Acima de `alertas.publicacao_pendente_dias` do `acordos.json` (padrão 3), a linha sobe para o topo do painel, marcada ⚠️.
