---
{"resumo": "Confere o MCP elm e a credencial; o que falta vira instrução, sem travar."}
---
## Entrada

A sessão sem agente.

## Faça

1. MCP `elm`: o `npx sabia instalar` o grava no projeto, para o Kiro e o opencode. Faltou → `npx sabia atualizar`.
2. Credencial: variáveis `ELM_SERVER`, `ELM_USER` e `ELM_PASSWORD` no `env` do MCP. O agente não as lê:
   rode `elm_status(projeto)`; erro `credencial` → diga o que preencher.
3. Não suponha rede: o ELM pode responder sem VPN quando o GitLab não responde. Diga o que respondeu.

## Saída

Tudo certo → passo `montar-pa`. Faltou algum → passo `devolver`: nada muda na configuração.

Diga o que falta e que "configure o ELM" retoma daqui.
