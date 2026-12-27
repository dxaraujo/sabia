---
{"resumo": "Entrada: confere a sessão sem agente, o projeto configurado e as equipes que já existem."}
---
## Entrada

"Adicionar a equipe X", "temos outra equipe neste repositório".

## Faça

1. Dentro de um agente `sa-*` → diga que roda na sessão sem agente, porque muda o harness, e pare.
2. Sem `.sabia/config/agentes.json` → o projeto não está configurado: ofereça a `sa-setup.configurar`, que cadastra a
   primeira equipe.
3. Rode `npx sabia equipes` e mostre as equipes que existem.

## Pare se

- Dentro de um agente `sa-*` ou com a equipe pedida já na lista: diga e pare.
