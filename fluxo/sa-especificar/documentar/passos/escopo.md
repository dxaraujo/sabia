---
{"resumo": "Fecha a funcionalidade, a fonte e o que já está escrito; nunca o sistema inteiro de uma vez."}
---
## Entrada

O pedido: "documente a funcionalidade <nome>" ou "organize os documentos antigos".

## Faça

1. **Uma funcionalidade.** Pedido do sistema inteiro → liste as funcionalidades que o código, a extração ou as pastas mostram e
   pergunte por qual começar. O nome curto dela é a pasta em `.sabia/planejamento/requisitos/`.
2. **O que já está escrito:** `npx sabia requisitos situacao <funcionalidade>` e, com os requisitos no ELM, a busca nele
   (`elm_buscar_req_local`, se há pasta local). O que já está no ELM fica lá: aqui só se liga o código dele.
3. **A fonte**, nesta ordem de preferência, somando as que houver:
   - a extração do Reversa, com a linha Documentação do legado no `.sabia/sabia.md` ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md));
   - os documentos antigos que `npx sabia requisitos antigos` lista;
   - o código.
4. Aprova quem tem `especificador` ou `produto`. Ninguém com o papel na sessão → ofereça deixar o rascunho em análise.
