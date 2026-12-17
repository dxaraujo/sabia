---
{"resumo": "Monta, sem gravar, os dados que a sa-setup aplica: chave elm, bundle, seção ELM e regras."}
---
## Entrada

O `pa` válido e as respostas dos passos `et` e `gl`.

## Faça

Monte, sem gravar:

1. Chave `elm` do `agentes.json`: `{"pa": "<nome>", "bundle": "<caminho>"}`. As tools do ELM não ganham regra no
   agente: a escrita passa pela prévia e pelo "sim" da `sa-elm.regras`, e `elm_setup_descobrir` e `elm_backlog`
   só rodam nesta sessão sem agente.
2. O `bundle` da chave `elm`: o `rm.download` do `pa` (ex.: `docs/elm/<pa>/`).
3. Seção ELM do `sabia.md`: `pa: <nome>` · `ET as-built: sim | não` ·
   `Tarefas: [DEV] <id> <título> · [ESP] <id> <título> · [ATD] <id> <título>` · `Manual no DOORS Next: <texto |
   nada>` (o roteiro do que o MCP não grava: [mcp.md](~/.sabia/framework/skills/sa-elm/references/mcp.md)).

## Saída

Os dados → passo `bundle`.

## Pare se

- Nunca grave o `agentes.json` nem o `sabia.md`: quem aplica é a `sa-setup`.
