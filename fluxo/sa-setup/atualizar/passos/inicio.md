---
{"resumo": "Entrada: confere a sessão e a branch, mostra os impactos, roda o sabia atualizar com o sim e lê as pendências."}
---
## Entrada

"Atualizar o Sabiá", "resolver as pendências da atualização".

## Faça

1. Dentro de um agente `sa-*` → diga que roda na sessão sem agente, porque muda o harness, e pare.
2. Sem `.sabia/config/agentes.json` → o projeto não está configurado: ofereça a `sa-setup.configurar`.
3. Esteja na branch base, em dia com o remoto e com a árvore limpa (`git status --porcelain`). Mudança da pessoa por gravar →
   ela resolve antes.
4. Rode `npx sabia atualizar`. No projeto em outra versão, ele mostra o que muda e para sem o "sim": leve os impactos à pessoa e,
   com o "sim", rode `npx sabia atualizar -y`. Ele faz o commit do que converteu, sem push.
5. Junte a lista que ele deixou no fim com a do `npx sabia planejamento conferir`.

## Saída

A lista das pendências → passo `resolver`. Lista vazia → passo `commit-na-branch-base`, que publica o commit do CLI.

## Pare se

- Sem o "sim" para os impactos, nada muda: pare.
- O CLI recusou → mostre o motivo como veio.
