---
{"resumo": "Fecha a funcionalidade, a fonte e o que já está escrito; nunca o sistema inteiro de uma vez."}
---
## Entrada

O pedido: "documente a funcionalidade <nome>" ou "organize os documentos antigos".

## Faça

1. **Uma funcionalidade.** Pedido do sistema inteiro → liste as funcionalidades que o código, a extração ou as pastas mostram e
   pergunte por qual começar. O nome curto dela é a pasta em `docs/requisitos/`.
2. **O que já está escrito:** `npx sabia requisitos situacao <funcionalidade>` e, com ELM, `elm_buscar_req_local`. O que existe só no ELM
   entra por `npx sabia requisitos abrir <requisito> --funcionalidade <nome>`, com o id dele.
3. **A fonte**, nesta ordem de preferência, somando as que houver:
   - a extração do Reversa, com a linha Documentação do legado no `.sabia/sabia.md` ([reversa.md](~/.sabia/framework/skills/sabia/references/reversa.md));
   - os documentos antigos que `npx sabia requisitos antigos` lista;
   - o código.
4. Aprova quem tem `especificador` ou `produto`. Ninguém com o papel na sessão → ofereça deixar o rascunho em análise.
