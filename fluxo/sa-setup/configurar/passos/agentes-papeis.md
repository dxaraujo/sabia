---
{"resumo": "Mostra o cartão dos 2 agentes fixos e os papéis que rodam em subagente; a pessoa só marca os extras por agente."}
---
## Entrada

O inventário do passo `toolkits` e a tool de banco do passo `banco`.

## Faça

Um cartão por agente (W6), nesta ordem, com o que vem do `catalogo.json`:

| Agente | Modo | Capacidade | Skills |
|---|---|---|---|
| `sa-desenvolvedor` | principal e subagente de si mesmo (`mode: all`) | escrita | `sa-desenvolver`, `sa-plano`, `sa-pesquisar`, `sa-revisar`, `sa-verificar`, `sa-atender` e a `sa-especificar.archive` que a `sa-desenvolver.encerrar` chama |
| `sa-especificador` | principal e subagente de si mesmo (`mode: all`) | escrita | `sa-refinar`, `sa-prd`, `sa-especificar`, `sa-entrevistar`, `sa-pesquisar`, `sa-planejamento` (inclui as funções de produto) |

Nos dois: `sa-triar`, `sa-status`, `sabia` e as ofertas da `sa-elm`. A `sa-setup` e a `sa-elm.setup` ficam na sessão
sem agente.

Os papéis rodam num subagente de contexto novo, cópia do agente da sessão com a skill do papel: a pesquisa
(`sa-pesquisar.pesquisar`), a revisão (`sa-revisar.revisar`), a verificação (`sa-verificar.verificar`), a tarefa de
código (`sa-desenvolver.codificar.tarefa`) e, na IA autopilot da especificação, a edição de `elm/`
(`sa-especificar.elm.editar`). Só a sessão principal lança subagente (trava `um-nivel-de-subagente`). A skill do
toolkit que desvia um passo vai ao subagente que roda o passo; o toolkit não traz agente.

A pessoa só marca os extras por agente: skills de toolkit, a tool de banco e os agentes do projeto (como subagentes),
que vêm desmarcados e com o "para quê". O modelo é o padrão da ferramenta; a pessoa troca se quiser.

## Saída

Os 2 cartões com o "ok" → passo `agentes-regras`.

## Pare se

- Nunca tire uma skill fixa do agente: ela é do catálogo, não do projeto.
