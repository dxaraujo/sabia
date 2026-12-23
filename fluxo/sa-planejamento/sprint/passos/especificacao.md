---
{"resumo": "Propõe as linhas de especificação (fatias e bugs aceita a refinar, épicos a moldar ou em especificação) e as de prototipação dos itens com tela."}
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

**Prototipação**, só com Telas = `sim` no `sabia.md`: para o item dessa lista com tela nova ou que muda, e sem protótipo aprovado, proponha
também a linha Trabalho = prototipação, que pode ser de outra pessoa. Tela pequena não precisa. O item da linha é a fatia, o bug ou o épico.

Quem tem `produto` escolhe. Essas linhas contam na vazão e consomem a sobra (passo `capacidade`), como as de
desenvolvimento. Quando a ficha fica elegível, o item pode ser puxado para desenvolvimento sem segundo encaixe: quem
puxa acrescenta a linha.
