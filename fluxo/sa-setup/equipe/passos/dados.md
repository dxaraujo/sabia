---
{"resumo": "Pergunta a sigla, o nome, a branch base e, na segunda equipe, a branch de integração."}
---
## Entrada

As equipes que já existem, ou o motivo da recusa do CLI.

## Faça

Uma pergunta por mensagem, só do que falta:

1. **Sigla:** de 3 a 10 letras e números, sempre em minúsculas e sem acento (`pag`), fora das séries do Sabiá (`ep`, `ft`, `at`, `ata`, `adr`…). É para
   sempre: entra em todo id, na branch e no commit.
2. **Nome** da equipe.
3. **Branch base:** onde a equipe grava o planejamento e para onde vão os MRs dela. Proponha `develop-<sigla>`.
4. **Branch de integração**, se o projeto ainda não tem: a que junta o trabalho das equipes. É opcional; a ida para ela
   e a volta para a base ficam fora do fluxo do Sabiá.
5. **Com `repositorios`:** o nome da branch base dela em cada um dos outros, se não for o mesmo.

## Saída

A sigla, o nome e as branches → passo `adicionar`.

## Pare se

- Nunca escolha a sigla nem a branch pela pessoa.
