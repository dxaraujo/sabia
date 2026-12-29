---
{"resumo": "Com ct_no_teste: true: CT-nnn do CT.csv que não aparece nos testes alterados pela branch."}
---
## Entrada

O `acordos.json`. Só com `ct_no_teste: true`.

## Faça

Linha do `CT.csv` da fatia aberta cujo `CT-nnn` não aparece (`git grep`) nos testes alterados pela branch (o teste marcado com o `CT-nn` de antes, de dois dígitos, vale pelo mesmo `CT-0nn`)
(`git diff --name-only origin/<branch_base>...origin/<id>`) → `sa-desenvolver.codificar`.
