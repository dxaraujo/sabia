---
{"resumo": "Propõe as linhas de especificação: fatias e bugs aceita a refinar e épicos a moldar ou em especificação."}
---
## Entrada

O `backlog.md` da branch base, na ordem das linhas.

## Faça

No escopo `fechado` com `cronograma.md`, os `aceita` de `npx sabia cronograma --abrir --inicio <início da sprint>` vêm
primeiro.

Proponha as linhas Trabalho = especificação, na ordem das linhas do `backlog.md`:

- fatia ou bug `aceita` que precisa de refinamento → `sa-refinar.detalhar`;
- épico `a-moldar` → `sa-refinar.moldar`;
- épico `em-especificacao` → `sa-prd.prd`.

Quem tem `produto` escolhe. Essas linhas contam na vazão e consomem a sobra (passo `capacidade`), como as de
desenvolvimento. Quando a ficha fica elegível, o item pode ser puxado para desenvolvimento sem segundo encaixe: quem
puxa acrescenta a linha.
