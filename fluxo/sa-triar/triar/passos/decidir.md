---
{"resumo": "Decide o destino do item: cancelada (duplicado ou recusa), nova com falta, impedida até a data ou aceita; todo ramo grava."}
---
## Entrada

O item do passo `duplicado`, já marcado como duplicado quando for.

## Faça

Proponha o destino e o motivo numa linha; a decisão é da pessoa.

| Destino | Status | Onde fica o motivo |
|---|---|---|
| duplicado | `cancelada` | `motivo`: `duplicada de <id> · desde <hoje>` |
| recusa | `cancelada` | `motivo`: `<texto> · desde <hoje>` |
| falta informação | fica `nova` | `obs`: `falta: <pergunta> · para <quem responde>`; volta à fila quando essa pessoa responde |
| agora não | `impedida` (épico: `impedido`), todo tipo | `motivo`: `<texto> · desde <hoje> · até <AAAA-MM-DD> · de <status de agora>` |
| aceito | definido no passo `classificar` | — |

O "agora não" é um impedimento com data: vencida a data, a entrada comum libera o item, que volta ao status
anterior e à fila.

**Escopo `fechado`** (`npx sabia equipe` diz): antes do "sim" à fatia ou ao bug, mostre o que ele faz com o fim do projeto:
`npx sabia cronograma --efeito <P|M|G> --release <release>`, com o tamanho que você propõe (no item que já está no
backlog, `--efeito <id>`). Dê a linha à pessoa como veio, ex. `+1 item · fim de 26/03/2027 para 02/04/2027 · prazo
02/04/2027: cabe`. Fica para depois do projeto → `cancelada`, com `motivo` `depois do projeto · desde <hoje>`: sai dos
100%, e o texto fica no histórico. Entrou → depois de gravar, ofereça refazer o cronograma (`sa-planejamento.projeto`).
Com o `cobertura.md` na pasta de planejamento, cancelar um item que está nele deixa regra do legado sem dono: antes do
"sim", diga quais (a linha dele no arquivo) e pergunte se vão para outro item ou para o Não vai.

## Saída

Aceito → passo `classificar`. Duplicado, recusa, falta informação ou agora não → passo `registrar`.

Todo ramo grava.
