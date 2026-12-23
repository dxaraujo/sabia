---
{"resumo": "ELM configurado: chave elm do agentes.json, o pa com a equipe e o MCP elm na sessão; a sigla da equipe vai em toda chamada."}
---
## Entrada

O fluxo que incluiu as regras.

## Faça

1. Na `sa-elm.setup`, pule este passo: é ela que configura.
2. Leia a chave `elm` do `.sabia/config/agentes.json`. `elm: false`, sem o
   `.sabia/config/elm/pa_<nome>.json` do `elm.pa` ou sem o MCP `elm` nesta sessão → o resultado é "ELM não
   configurado": diga isso em uma linha.
   **As duas partes.** `"itens": false` → os itens de trabalho não estão no ELM: criar, finalizar, horas, iteração, importar e conferir
   com o EWM não valem. `"requisitos": false` → publicar, baixar, sincronizar, lint e visualizar não valem. O fluxo pedido é da
   parte desligada → o resultado é "ELM não configurado", e diga que "configure o ELM" a liga.
3. O MCP respondeu erro `config` → mostre o campo que falta e ofereça a `sa-elm.setup` (na sessão sem agente). O
   resultado também é "ELM não configurado".
4. **Equipe.** O time, a categoria, o backlog e as iterações são de cada equipe, em `ccm.equipes.<sigla>` do `pa`. A
   equipe é a do item (a sigla do id) ou, sem item, a ativa: `npx sabia equipe`, com `--id <id>` se há item. Passe a
   sigla em `equipe` em toda chamada de `elm_criar_wi`, `elm_atualizar_wi`, `elm_listar_wi`, `elm_iteracao` e
   `elm_horas`. A sigla não está em `ccm.equipes` → ofereça a `sa-elm.setup`, que a inclui; o resultado é "ELM não
   configurado".

## Pare se

- Nunca use o time, o backlog ou a iteração de outra equipe, nem troque a sigla para uma chamada passar.
- Nunca pare por aqui: sem ELM, quem ofereceu segue sem ele.
