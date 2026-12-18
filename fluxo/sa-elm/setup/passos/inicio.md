---
{"resumo": "Entrada do setup: chamado pela sa-setup ou direto, sempre na sessão sem agente."}
---
## Entrada

A `sa-setup.configurar`, com o "sim" a "usa ELM?", ou um pedido direto ("setup do ELM", "atualizar o pa").

## Faça

1. Inclua as regras (`sa-elm.regras`); a pré-condição delas não vale aqui.
2. Dentro de um agente `sa-*` → diga que o setup roda na sessão sem agente (os agentes não editam `.sabia/config`) e pare.
3. Já existe `.sabia/config/elm/pa_<nome>.json` → modo atualização: leia o `pa` e mostre só o que muda em cada
   bloco.
4. O `pa` já existe e uma equipe do `npx sabia equipes` não está em `ccm.equipes` → diga qual e pergunte se é para
   incluí-la.
5. O `pa` está no formato do Sabiá 2 (`time` direto em `ccm`) → `npx sabia atualizar` o converte, sem mudar valor; com
   várias equipes, a pessoa diz de qual é o `time` de hoje, e você o passa, com o "sim", para `ccm.equipes.<sigla>`.

## Saída

Sessão sem agente → passo `mcp`. Incluir uma equipe → passo `equipe`. Dentro de um agente → fim.

## Pare se

- Dentro de um agente `sa-*` → diga e pare.
