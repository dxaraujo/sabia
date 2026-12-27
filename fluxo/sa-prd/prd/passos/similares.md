---
{"resumo": "Para cada requisito proposto, o vigente da busca define a ação (inclui, altera, exclui) e o id; registra o impacto de cada altera e exclui."}
---
## Entrada

Os requisitos que o PRD vai propor (das decisões e do pitch) e o vigente do passo `entender`.

## Faça

Para cada requisito proposto (tipo, título provisório, palavras-chave), procure o vigente parecido e mostre à pessoa
a ação recomendada:

| Vigente | Ação | Id |
|---|---|---|
| nenhum | inclui | o que o `npx sabia requisitos novo` dá (ex.: `REG-emprestimo-04`) |
| o mesmo, e muda | altera | o do arquivo oficial, ou `<sigla>-<id do ELM>` |
| deixa de valer | exclui | o do arquivo oficial, ou `<sigla>-<id do ELM>` |
| o mesmo, sem mudar | — (só citado) | `<sigla>-<id do ELM>` |

- **Impacto.** Para cada altera e exclui, quem cita o requisito (a HF que embute a REG, a EL da tela) e se muda
  também: muda → entra na tabela com a ação dele; não muda → só citado no texto.
- A decisão da pessoa vai às `decisoes` da ficha do épico.
- **Em desenvolvimento.** O `npx sabia requisitos situacao` diz que uma fatia está com o requisito → conte à pessoa qual e o que ela
  muda: o texto do épico parte do dela, e só vai ao oficial depois do MR dela.
- A versão de referência não fica no PRD: entra nos artefatos afetados da ficha, no detalhar.

## Saída

A ação e o id de cada requisito → passo `escrever`.

## Pare se

Nenhum caso próprio deste passo: requisito que surgir depois volta aqui antes de entrar na ficha.
