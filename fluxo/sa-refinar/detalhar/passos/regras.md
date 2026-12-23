---
{"resumo": "Levanta as regras e os exemplos pela sa-entrevistar: rodada curta no bug e no P, Example Mapping no M e no G; cada regra vale pela decisão de uma pessoa."}
---
## Entrada

A linha e a ficha da fatia ou do bug (Pedido e, na fatia de épico, os artefatos afetados); na fatia de épico, o
`prd.md` do pai.

## Faça

0. **A tarefa começa agora.** Na linha `<id> · especificação` do ciclo, `iniciada_em` = hoje e o Responsável, só se vazios (a linha nasce se falta; sem
   sprint aberta, siga), pelo passo `commit-na-branch-base` (commit `backlog: especificação <id>`), sem perguntar: quem pediu o refinamento já
   disse sim. O quadro passa a mostrar o item em Em especificação.
1. Use a `sa-entrevistar.entrevistar`: até 5 perguntas por rodada, cada uma com a recomendação; os fatos do código
   ela busca pela `sa-pesquisar`.
2. Bug ou P: uma rodada curta, direto nos exemplos que viram cenário; Regras e Decisões só para o que não cabe num cenário. M ou G: Example Mapping (regras, exemplos e perguntas).
3. Cada regra vira uma linha `R<n> · <texto> · fonte: <D-nn | <sigla>-<id>>`. A decisão de uma pessoa vai para a
   tabela Decisões da ficha (`D-nn | Decisão | Por quê | Quem | Quando | Fonte`); sem fonte e sem decisão, a pergunta fica
   para o passo `duvidas`.
4. O que não pode mudar vai para Não muda.
5. Com a seção **No sistema novo** na ficha (item migrado), confira cada linha dela no código de hoje, pela `sa-pesquisar`, e
   corrija a Situação e o Onde. Tudo `já existe` → mostre à pessoa: o item vira só a conferência com o legado, ou sai do
   projeto. O tamanho é o do que falta.
6. **Conferência da atualização de versão** (o item está na coluna Item do `<planejamento>/mapa-migracao.md` que conta cenários): cada linha
   dele vira uma regra com o id na frente, `R<n> · CEN-01 · <o que diz> · fonte: mapa-migracao.md`. A linha sem item, ou item de conferência
   sem linha, volta à pessoa: cenário que ninguém confere segura a virada.

## Saída

Regras, exemplos aceitos, Não muda, Decisões e as perguntas sem resposta → passo `cenarios`.

Pergunta sem resposta segue para o passo `duvidas`.
