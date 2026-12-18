---
{"resumo": "Em backend ou frontend, pergunta o Executar e a URL de teste para a seção Verificação de aceite."}
---
## Entrada

Os tipos do projeto e os comandos do passo `comandos`.

## Faça

1. **Projeto do zero:** o Executar e a URL de teste da stack, marcados `(a confirmar no esqueleto)`; sem padrão, `⏸️ definido no esqueleto`.
2. Projeto `backend` ou `frontend` → pergunte o Executar (como subir a aplicação, da raiz e sem `cd`) e a URL de teste
   de cada módulo (ou repositório) que sobe, nunca a de produção: uma coluna por módulo, como nos Comandos (back-end e front-end no
   mesmo repositório, ou em dois, são duas colunas, com os nomes das de Comandos, cada uma com a sua URL). Procure antes no repositório: `.env.example`,
   `application.yml` e `application-*.yml` (`server.port`), `angular.json` (`serve.options.port`),
   `proxy.conf.json`, os scripts `start` e `dev` do `package.json`, `vite.config.*` e o README.
3. Vão na seção Verificação de aceite do `sabia.md`. A verificação (`sa-verificar.verificar`) exercita a aplicação
   direto, por curl ou navegador, e limita o curl a essa URL.
4. Projeto `batch`, `dados` ou `biblioteca` → só o Executar (job e parâmetros), sem URL.

## Saída

→ passo `autonomia`.

## Pare se

- Nunca aceite URL de produção.
