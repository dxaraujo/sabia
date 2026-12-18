---
{"resumo": "Põe .sabia/local/ e o explorar.html do bundle fora do git e o merge=union dos créditos no .gitattributes."}
---
## Entrada

O `.gitignore` e o `.gitattributes`.

## Faça

Acrescente as linhas que faltam:

1. `.gitignore`: `.sabia/local/` e, com ELM, `<bundle>/explorar.html`. Com `repositorios`, o caminho de cada um que fica dentro desta
   pasta (`/repos/frontend/`): cada um tem o seu git.
2. `.gitattributes`: `.sabia/creditos/*.csv merge=union`, para o CSV de créditos não dar conflito.

Grave com o "ok" do cartão W8. Com `repositorios`, rode depois `npx sabia repos clonar`, que traz os que faltam nesta máquina, e
mostre os avisos. Quem já tem um deles noutra pasta diz qual em `.sabia/local/repositorios.json` antes do clone.

## Saída

→ passo `conferir`.

## Pare se

- O clone de um repositório falhou → mostre o motivo; os outros seguem, e a configuração fica gravada.
