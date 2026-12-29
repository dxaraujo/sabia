---
{"resumo": "Prepara a linha e o corpo do item com a triagem aplicada; o item novo nasce pelo cadastro comum, e tudo vai num commit por item na branch base."}
---
## Entrada

O destino do passo `decidir` e, no aceito, a classificação do passo `classificar`.

## Faça

**Status gravado:**

| Caso | Status |
|---|---|
| fatia ou bug aceito | `aceita` |
| épico aceito | `a-moldar` |
| sustentação aceita, ou qualquer item com `falta:` | `nova` |
| duplicado ou recusa | `cancelada` |
| agora não | `impedida` (épico: `impedido`), com a data no `motivo` |

**Colunas:** id · título · tipo · status · prioridade · tamanho · responsável (vazio) · pai · release (a do épico pai, ou a que quem tem `produto` disser; senão vazia) · depende de (vazia, ou os ids que a pessoa disser) · relator (`usuario` do
`equipe.json` ou `externo: <área ou nome>`) · `ib` (só o número, quando veio do EWM) · `tags` · `motivo` (só no cancelado e no impedido) · `obs` · `entrou_em`
(do cadastro; a triagem não muda) · `concluida_em` (AAAA-MM-DD).

**Corpo:**
- fatia e bug: a ficha curta `<planejamento>/fatias/ft-nnn-<slug>/ft-nnn-<slug>.json`, só com os campos do Pedido do tipo, pelo template `sa-refinar/ficha.md`;
- sustentação: o registro `<planejamento>/sustentacao/<ID>-<slug>.json`, pelo template `sa-atender/registro.md`;
- épico: a ficha `<planejamento>/epicos/<id>-<slug>/<id>-<slug>.json`, com o pedido (o pitch nasce na `sa-refinar.moldar`).

**Item novo** (pedido em texto ou EWM) **ou troca de série**: a linha nasce pelo passo `cadastro`, com a triagem já
aplicada na mesma gravação (status, tamanho, prioridade, pai e, na troca, a linha antiga `cancelada` com `virou <novo
id>`). **Item que já está no `backlog.md`**: só a linha dele muda.

**Quem triou:** em todo destino menos o "falta informação", a `obs` ganha `triagem por <usuario> em <hoje>`, com o
`usuario` do `equipe.json` de quem decidiu (troca a anotação anterior, se houver).

Mensagem do commit: `backlog: triagem <id>`. Não toque no ELM nem no `sprint-<nn>.md`.

## Saída

Item novo ou troca de série → passo `cadastro`. Item que já está no `backlog.md` → passo `commit-na-branch-base`.
