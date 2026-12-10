---
{"resumo": "Lista os toolkits dos índices pelo CLI, com a detecção no projeto, e propõe o que fazer."}
---
## Entrada

Os índices cadastrados e o pedido.

## Faça

1. `npx sabia toolkits listar --json` na raiz do projeto. Cada linha traz `nome`, `autor`, `indice` (a versão mais
   nova nos índices), `instalado` (as baixadas), `projeto` (a que o projeto usa), `descricao`, `customiza`,
   `tipos_de_projeto` e `detectado` (`true` se a detecção do toolkit casa com o projeto; `null` se não há como saber).
2. Monte o cartão T2 conforme o pedido:
   - **instalar:** o toolkit pedido ou, sem nome, os que não estão no projeto, com os `detectado: true` e os de tipo
     igual ao do projeto pré-marcados; um toolkit e a cópia dele (`customiza`) nunca juntos;
   - **atualizar:** os do projeto com `indice` mais nova que `projeto`;
   - **remover:** os do projeto;
   - **quais existem?:** todos, só para ver, e encerre.
3. O "sim" da pessoa diz quais e, numa versão anterior, `nome@versão`.

## Saída

Com o "sim" → passo `aplicar`. Nada a instalar, atualizar ou remover, ou só a lista → fim.

## Pare se

- Toolkit nunca é instalado, atualizado ou removido sem o "sim" da pessoa.
