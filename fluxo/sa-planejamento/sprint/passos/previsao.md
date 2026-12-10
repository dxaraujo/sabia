---
{"resumo": "Propõe as linhas de desenvolvimento (itens elegível, crítica primeiro, até a sobra que a especificação deixou) e de atendimento (até a reserva de capacidade)."}
---
## Entrada

A sobra e a reserva de capacidade (passo `capacidade`), as linhas de especificação escolhidas (passo `especificacao`)
e o `backlog.md` da branch base.

## Faça

1. **Desenvolvimento**: itens `elegivel` (fatia ou bug). Prioridade `crítica` primeiro, depois a ordem das linhas do
   `backlog.md`, até a sobra menos as linhas de especificação escolhidas. Item impedido não entra. O item preso pela trava de artefato
   (`sa-status.pendencias`) entra com o aviso `aguarda <FT> (artefato <id>)`.
2. **Atendimento**: itens sustentação `nova` ou `em-andamento` com prazo dentro da sprint, até a reserva de capacidade.
3. Qualquer pessoa da equipe diz se cabe; quem tem `produto` decide. A DoR é só o checklist da ficha.

## Saída

As linhas de desenvolvimento e atendimento → passo `responsaveis`.

## Pare se

Sem condição própria.
