---
{"resumo": "Pergunta se a equipe quer uma pasta local com os requisitos do ELM e, com sim, qual a pasta de destino."}
---
## Entrada

As partes ligadas. Sem os requisitos no ELM → siga, sem perguntar.

## Faça

1. **"Quer uma pasta local com os requisitos do ELM?"** Ela serve para buscar mais rápido e sem rede; é só leitura e precisa ser
   atualizada de vez em quando. Sem ela, a busca vai direto ao ELM.
2. Com sim: **"Qual a pasta de destino?"** Já há no repositório uma pasta com `index.md` de `okf_version` → sugira essa. É uma só, e é o
   `rm.download` do `pa` e o `bundle` da chave `elm`.
3. Com não: o `pa` fica sem `rm.download`, e a chave `elm`, sem `bundle`. Na atualização, a pasta que existia só sai com o "sim".
