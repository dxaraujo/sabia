---
{"resumo": "Prepara as linhas aceita das fatias logo abaixo do épico, na ordem do P.O., as fichas com Pedido, artefatos afetados e cenários do PRD, e o épico em fatiado, num commit."}
---
## Entrada

A tabela aprovada e ordenada no passo `perguntar`.

## Faça

1. **Linhas**, logo abaixo da do épico, na ordem do P.O.: id `ft-nnn` (maior da série + 1, lido depois do pull, na
   ordem da tabela) · tipo `fatia` · status `aceita` · tamanho · pai `ep-nn` · release a do épico (vazia, se ele não tem) · `depende de` os ids do Depende de da tabela aprovada · relator do
   épico · `ib` vazia · `tags` as do épico, que a tabela do passo `perguntar` mostrou e a pessoa não tirou (senão vazia) · `obs` `cadastro por <usuario> em <hoje> · triagem por <usuario> em <hoje>`, com o `usuario` de
   quem conduz o fatiamento (a fatia já nasce triada). Troque os F1, F2… do Depende de pelos ids reais.
   Depois de gravar, rode `npx sabia cronograma --validar`: com erro, corrija antes do commit.
   Se o item dividido está no `cobertura.md`, passe os ids da linha dele para as fatias novas e rode
   `npx sabia reversa cobertura`; a `Fonte:` do pedido de cada ficha cita os ids que ficaram com ela.
2. **Ficha** de cada fatia, pelo template `sa-refinar/ficha.md`: `tipo` `fatia`, `pai` `ep-nn`, `pedido` (o que a fatia entrega e para quê), artefatos afetados (sem versão de referência, que entra no detalhar), e o `.feature` da pasta dela, pelo template `sa-refinar/feature.md`, com os cenários do PRD que ela cobre (cada um com o `@CT-nnn` em série, a tag `@HF-<id>:<h.n>` e os passos da história), sem
   `aprovado_por`: a ficha se aprova no detalhar, que leva a fatia a `elegivel`.
   Os requisitos já estão no oficial desde a aprovação do PRD: a ficha os cita, e a cópia só nasce quando a fatia começa.
3. **Épico** → status `fatiado`; na linha `ep-nn · especificação` da sprint aberta, `concluida_em` = hoje (a tarefa de
   especificação do épico termina aqui; sem a linha, nada a gravar).
4. Tudo num commit: `backlog: fatiamento ep-nn`.

## Saída

Linhas, fichas e a linha do épico prontas para gravar → passo `commit-na-branch-base`.
