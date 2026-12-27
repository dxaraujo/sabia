---
{"resumo": "Confere a reserva de capacidade consumida (as linhas de atendimento do sprint aberto) contra a reserva de capacidade do acordos.json; dentro dela ou com prioridade crítica, segue; estourada, avisa, e a pessoa decide puxar ou esperar."}
---
## Entrada

O item de Sustentação `nova` ou `em-andamento` (passos `entrada` ou `registrar`).

## Faça

1. Item já `em-andamento`: pule este passo.
2. Modo kanban, ou sem sprint aberta: não há reserva de capacidade a conferir; siga.
3. Reserva de capacidade consumida = a contagem das linhas `atendimento` do `sprint-<nn>.md` aberto, contra o `**Reserva de capacidade:**` dele
   (o `reserva_capacidade_pct` do `acordos.json`). Dentro da reserva de capacidade, ou com prioridade `crítica` (urgente), siga.
4. Reserva de capacidade estourada → mostre 🟡 com o consumido e o total, e pergunte: puxar assim mesmo ou esperar. A decisão é da
   pessoa da sessão e vai na `obs`: `reserva de capacidade estourada, <n> de <total>: <decisão> (<usuario>, AAAA-MM-DD)`, gravada com o passo `assumir` (ou
   logo, pelo commit direto na branch base, se a decisão é esperar).

## Saída

Dentro da reserva de capacidade, urgente ou puxar assim mesmo → passo `assumir`.

## Pare se

- A decisão é esperar → grave a `obs` e pare.
