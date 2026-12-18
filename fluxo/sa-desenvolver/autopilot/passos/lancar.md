---
{"resumo": "Lança o sa-desenvolvedor como subagente na etapa do item (plano ou codificação), com o pedido do template briefing-autopilot."}
---
## Entrada

O item com a worktree pronta, o `status.md` dele (Trilha, Fase, Retomar) e a chave `disjuntor` do `acordos.json`.

## Faça

1. A etapa pelo `status.md`: trilha rápida ou completo com Fase `—` → `sa-plano.plano`; Fase `implementando` ou
   `retrabalho`, ou a trilha trivial → `sa-desenvolver.codificar`. O Retomar diz de onde a etapa continua.
2. Primeiro lançamento do item → crie o `.sabia/local/loop-<id>.md` pelo template `sa-desenvolver/loop.md`, com o
   teto do `disjuntor` no título.
3. Lance o `sa-desenvolvedor` como subagente com o pedido do template `sa-desenvolver/briefing-autopilot.md`
   preenchido: a etapa, o id, a pasta de trabalho `.sabia/local/wt/<id>` (caminho absoluto), o arquivo de retorno e
   as 2 reprovações seguidas do disjuntor. Itens em paralelo: um subagente por item, até o `paralelo` da fila.
   Com mais de um repositório, a pasta de trabalho é a worktree do principal, e o pedido lista as dos outros.
4. Diga à pessoa que ela está livre na branch base e pode puxar outro item.

## Saída

Subagentes lançados → passo `acompanhar`.

## Pare se

- A ferramenta não lança subagente, ou não lança o `sa-desenvolvedor` como subagente → diga que esta ferramenta não
  roda o autopilot e que o item segue com a IA supervisionada no agente `sa-desenvolvedor` (o `status.md` fica como
  está), e pare.
