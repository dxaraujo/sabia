---
{"resumo": "Propõe as linhas de desenvolvimento (itens elegível, crítica primeiro, até a sobra que a especificação deixou) e de atendimento (até a reserva de capacidade)."}
---
## Entrada

A sobra e a reserva de capacidade (passo `capacidade`), as linhas de especificação escolhidas (passo `especificacao`)
e o `backlog.md` da branch base.

## Faça

**Escopo `fechado` com `cronograma.md`**: comece por `npx sabia cronograma --abrir --inicio <início da sprint>`. Proponha
primeiro os `atrasados`, depois os `previstos`, na ordem dele: o `elegivel` é linha de desenvolvimento; o `aceita`, de
especificação (e de desenvolvimento, se cabe terminar na sprint). O que espera um item que não termina antes nem está nesta
sprint fica de fora, com o aviso. A pessoa ajusta, e a sobra segue a regra abaixo. Diferente do previsto: depois de gravar a
sprint, ofereça refazer o cronograma (`sa-planejamento.projeto`).

1. **Desenvolvimento**: itens `elegivel` (fatia ou bug). Prioridade `crítica` primeiro, depois a ordem das linhas do
   `backlog.md`, até a sobra menos as linhas de especificação escolhidas. Item impedido não entra; o que espera outro (a coluna `depende de`) só entra se quem ele espera
   termina antes ou está na mesma sprint. Dois itens que mudam o mesmo requisito
   (`sa-status.pendencias`) não andam ao mesmo tempo: só entram os dois se o segundo cabe depois do MR do primeiro.
2. **Atendimento**: itens sustentação `nova` ou `em-andamento` com prazo dentro da sprint, até a reserva de capacidade.
3. Qualquer pessoa da equipe diz se cabe; quem tem `produto` decide.

## Saída

As linhas de desenvolvimento e atendimento → passo `responsaveis`.
