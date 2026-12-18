---
{"resumo": "Grava pelo npx sabia perfil, sem commit (o arquivo fica fora do git), e volta ao pedido que trouxe a pessoa."}
---
## Entrada

Os campos confirmados, ou só a mudança da ativa ou da autonomia.

## Faça

1. Rode `npx sabia perfil` só com as opções que mudam:
   `--usuario <usuário> --equipes <sigla>,<sigla> --ativa <sigla> --autonomia "<autonomia>"`. O CLI junta ao que já
   existe; a `--ativa` que não está nas suas equipes entra nelas.
2. Mostre o que ele imprimiu. Com o aviso de que o `.sabia/local/` não está no `.gitignore`, diga que o arquivo iria
   para o git e que a `sa-setup.configurar` acrescenta a linha.
3. Não há commit: o perfil é desta máquina.

## Saída

Chamado por outra skill → volte a ela, no passo em que parou. Direto → o fluxo termina.

## Pare se

O CLI recusou (sigla que não é do projeto, autonomia fora das três, `usuario` com caractere inválido) → mostre o erro e
volte ao passo `perguntar`.
