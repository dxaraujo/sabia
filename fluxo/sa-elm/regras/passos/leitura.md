---
{"resumo": "Leitura livre do ELM por qualquer skill; escrever e baixar só pela sa-elm."}
---
## Entrada

O fluxo que incluiu as regras.

## Faça

- Qualquer skill lê o ELM para buscar o vigente: `elm_ler_req`, `elm_buscar_req`, `elm_ler_wi` e a pasta local pelas
  tools `elm_*_local`, nunca lendo os arquivos dela. Ordem da busca do vigente: o oficial (`.sabia/planejamento/requisitos/`) →
  specs arquivadas → pasta local, se há uma → ELM ao vivo.
- Pasta local desatualizada = `generated.at` do `sync.md` anterior à última `publicacao: publicada` nos `status.json` ou, em
  tarefa que altera código ou requisito, com mais de 7 dias: mostre a data uma vez na sessão e siga; "baixar o bundle" a atualiza
  (`sa-elm.baixar`). Só avisa, não bloqueia.
- Escrever no ELM e baixar dele (bundle ou original de um requisito) só pela `sa-elm`.
