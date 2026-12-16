---
{"resumo": "A 'quer revisar agora?', aplica o checklist do template prd.md e a Validação formal do template de cada tipo."}
---
## Entrada

O `prd.md` escrito.

## Faça

1. **Checklist.** A "quer revisar agora?", aplique o Checklist do template `sa-prd/prd.md`: seções preenchidas, todo
   requisito com id e ação, nenhuma regra sem fonte e todo em aberto com Bloqueia. Cada bloco de HF, UC e REG passa
   também pela Validação formal do template do tipo (fluxos, numeração e referências), item por item, com o
   resultado mostrado na sessão.
2. **Achado.** Forma → corrija no `prd.md`. Decisão de negócio → passo `esclarecer`.

## Saída

Sem achado de negócio → passo `aprovar`. Achado de negócio → passo `esclarecer`.

## Pare se

Nenhum caso próprio deste passo: o achado de forma se corrige, e o de negócio vai ao passo `esclarecer`.
