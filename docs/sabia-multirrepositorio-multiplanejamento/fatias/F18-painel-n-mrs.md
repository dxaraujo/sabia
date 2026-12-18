# F18 — Painel com N MRs

[← Plano](../plano.md) · [Demanda](../demanda.md)

| | |
|---|---|
| **Status** | concluída |
| **Marco** | M3 — Multirrepositório · publicação na **3.0.0** |
| **Branch** | `sabia3/f18-painel-n-mrs` (a partir de `sabia3/integracao`) |
| **Depende de** | [F11](F11-painel-equipes.md), [F17](F17-item-em-n-repositorios.md) |
| **Tamanho** | M |
| **Decisões da demanda** | R4 |

**Na demanda (seção 10):** **Painel com N MRs** por item

## Escopo

- O card e a página do item mostram um MR por repositório, com o estado de cada um; "mesclado" só com todos; o card
  mostra o avanço (ex.: 1/2).

## Mudanças em relação ao plano

- **D1 — Os dados (`mrs` por item) e o aviso do que falta vieram na F17.** Aqui ficaram as telas.
- **D2 — Com um MR só, o card e a página ficam como eram.**
- **D3 — O autor do MR sai do repositório em que ele está aberto:** é quem a página aponta para encerrar e para não ser o revisor preferido.

## Registro de execução

| Data | Commit | O que foi feito |
|---|---|---|
| 18/12 | (este MR) | O card com o avanço (`MRs 1/2`) e um link por repositório, a página do item com uma linha por MR e o estado, e o texto do concluir. 264 testes passam. |
