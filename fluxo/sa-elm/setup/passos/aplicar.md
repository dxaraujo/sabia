---
{"resumo": "Mostra o que muda e, com o sim, grava a chave elm e o glossário no agentes.json, a seção ELM no sabia.md e regenera os agentes."}
---
## Entrada

O `pa` válido e as respostas dos passos `escopo`, `et`, `gl` e `pasta-local`.

## Faça

Mostre o diff do que muda e, com um "sim", grave:

1. **`agentes.json`**, chave `elm`: `{"pa": "<nome>", "itens": true | false, "requisitos": true | false}` e, com pasta local, `"bundle": "<o
   rm.download do pa>"`; nenhuma parte ligada → `false`. Com a resposta do passo `gl`, a chave `glossario`. As outras chaves não mudam.
2. **`sabia.md`**, seção ELM: `Itens de trabalho: sim | não` · `Requisitos: sim | não` · `pa: <nome>` · `ET as-built: sim | não` ·
   `Tarefas: [DEV] <id> <título> · [ESP] <id> <título> · [ATD] <id> <título>` · `Manual no DOORS Next: <texto | nada>` (o roteiro do que
   o MCP não grava: [mcp.md](~/.sabia/framework/skills/sa-elm/references/mcp.md)). Só as linhas da parte ligada; sem ELM, a seção sai.
3. **`.gitignore`**, com pasta local: `<pasta>/explorar.html`.
4. **Os agentes:** `npx sabia agentes gerar --projeto <raiz> --gravar`, que lhes dá o MCP `elm`.

## Saída

Gravado → passo `bundle`.

## Pare se

- Sem o "sim" → nada disso é gravado; o `pa` fica, e "configure o ELM" retoma.
