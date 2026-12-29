---
{"resumo": "Lê status.json, ficha, requisitos, prd.md e ficha do épico pai, Projeto do sabia.md, Regras aprendidas da equipe e do repositório e o steering de tecnologia e estrutura."}
---
## Entrada

A branch `<id>`, a pasta da fatia com o `status.json` e a pasta da spec.

## Faça

Leia:

1. o `status.json` (Trilha, Autonomia);
2. a ficha `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json` da branch base (`git show origin/<branch_base>:<caminho>`): Regras,
   os cenários `CT-nnn` (no `.feature` que o campo `cenarios` diz), artefatos afetados com a versão de referência, aprovação, Não muda, Decisões;
3. os requisitos da ficha, no caminho que o `npx sabia requisitos situacao <id>` mostra, e os que eles citam;
4. o `prd.md` e a ficha do épico pai (decisões), na fatia de épico; e, na fatia com tela, **o protótipo**, o HTML e as capturas: a maior `v<N>/` de
   `prototipos/` da pasta da fatia ou, sem ela, a do épico (`<planejamento>/prototipos/<ep>-<slug>/`). Dele saem as telas, os campos, os
   textos e o caminho entre elas. Ainda sem o aval do cliente → diga isso e planeje com ele;
5. as Regras aprendidas da equipe do item, da branch base (`git show origin/<branch_base>:<planejamento>/regras-aprendidas.md`;
   sem o arquivo, não há), nunca as de outra equipe;
6. o Projeto e as Regras aprendidas do repositório, no `.sabia/sabia.md`, e o steering de tecnologia e estrutura.

Sem ficha, ou sem cenário nela → não pare: monte os `CT-nnn` pelo pedido (a linha do `backlog.md`, o `prd.md` do épico) e pelo que a pesquisa
achar, mostre-os na aprovação do plano e registre no Em aberto do `status.json` `ficha a completar`, sem `bloqueia`.
