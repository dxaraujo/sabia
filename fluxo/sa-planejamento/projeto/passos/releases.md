---
{"resumo": "Propõe as releases, cada uma com um objetivo que se possa mostrar, e a release de cada item, pela decisão de quem tem produto."}
---
## Entrada

O rascunho com os itens e as precedências.

## Faça

1. Proponha de 2 a 5 releases, na ordem, cada uma com um objetivo que o cliente percebe pronto; na migração, sem esse limite: quantas os contextos e a troca pedirem. Numa troca de sistema, a
   última é sempre a virada, com o desligamento do antigo; o `migration/cutover_plan.md` do Reversa, se há, diz os passos.
   Na migração, o objetivo é a frase "o operador consegue X de ponta a ponta", e cada release é um marco: o `sabia projeto` escreve no
   `roadmap.md` a Prova, os Pré-requisitos, o Portão e a Fonte (os da última vêm do `cutover_plan.md` e dos riscos abertos e em
   mitigação do `risk_register.md`); ajuste o texto lá depois, mantendo o sentido.
   Na migração, a ordem das releases sai das transições das telas (`npx sabia reversa migracao`, Telas: a tela que leva a outra vem
   antes), depois da ordem de construção do `handoff.md` e das dependências de dados do `target_domain_model.md`; sem nenhuma dessas
   fontes, proponha a ordem e pergunte a quem tem `produto`, dizendo que não a achou na extração.
   Quantas releases a troca leva sai da estratégia (`npx sabia reversa migracao`, Estratégia; a do `migration_strategy.md`): Strangler
   Fig, várias, uma por parte que passa ao novo; Big Bang, uma, com a janela da virada; Parallel Run, uma com a prova longa, os dois
   sistemas lado a lado. A estratégia só recomendada vai como proposta, a confirmar com quem tem `produto`. Os Contras dela dizem
   qual release só fecha com o fluxo inteiro (a parte que não se prova sozinha): diga isso no objetivo dela.
2. Dê a release de cada épico; a fatia só leva a coluna quando sai em outra. Quem o item espera não pode estar numa
   release depois da dele.
3. Release grande demais para acompanhar se divide em sub-releases (`Dentro de`): o item vai na sub-release.
4. Todo item sai daqui com release: o que o `sabia projeto` avisar sem release, coloque numa delas antes de gravar.
5. Sem Início, Fim nem Depende de: no escopo `fechado`, as datas saem do cronograma dos itens, e a ordem entre as releases,
   das precedências deles. O `sabia projeto` monta o `roadmap.md` com isso.

A decisão é de quem tem `produto`.

## Saída

As releases com o ok → passo `cronograma`.
