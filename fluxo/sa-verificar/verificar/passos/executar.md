---
{"resumo": "Roda cenário por cenário como usuário real, pelo tipo de projeto, e marca cada um ✅ aceito · ❌ rejeitado · ⚠️ ambiente · 🔁 possível alteração, com esperado × obtido e a evidência."}
---
## Entrada

A aplicação no ar e os dados prontos (passo `ambiente`).

## Faça

1. Rode cenário por cenário como um usuário real. O modo vem da camada que o Então do cenário descreve, não só do tipo
   do projeto: tela (o que o usuário vê) → navegador, na URL do front-end; resposta da API → `curl`, na URL do back-end.
   Com back-end e front-end no mesmo repositório, o cenário de tela vai pelo navegador e, se o Então também fala do
   dado gravado, confira-o pela API ou pelo banco, em leitura.

| Tipo de projeto | Como |
|---|---|
| backend | chamada HTTP com `curl` na URL de teste e o estado no banco, em leitura |
| batch | o job, o status da execução e as contagens |
| frontend | navegador pelo MCP `playwright`, se o projeto o ligou na setup (abrir a URL de teste, agir como o usuário, conferir o resultado e capturar a tela do cenário); sem ele, o roteiro que quem chamou passou, com ⚠️ ambiente no que não deu para exercitar |
| dados | a carga e as consultas |
| mobile | emulador; sem ele, ⚠️ ambiente, para a pessoa exercitar na revisão humana |
| biblioteca | testes de contrato públicos |
| infra | `plan`, `lint` ou `dry-run`, nunca `apply` |

   **Com protótipo**, compare a tela no ar com a captura da mesma tela, na mesma largura: campo, texto ou caminho que falta é ❌ do cenário
   dela; diferença só de aparência vai no resultado, para a pessoa ver.
2. Resultado por cenário: ✅ aceito · ❌ rejeitado · ⚠️ ambiente (falha do ambiente, não do código; diga o que
   faltou) · 🔁 possível alteração (a spec parece errada, não o código). Sempre com esperado × obtido e a evidência
   (comando com a saída, contagem ou captura de tela).
3. Evidência com dado real fica na máquina; no resultado vai só um resumo, sem identificar pessoas.
