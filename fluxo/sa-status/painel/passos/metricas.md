---
{"resumo": "WIP por status contra o limite, vazão, lead time médio e idade contra o SLE."}
---
## Entrada

A coleta e o `acordos.json`.

## Faça

Os números da sprint e o histórico saem prontos de `sabia metricas` (JSON, calculado das sprints e do backlog); sem o
comando, valem as definições abaixo.

Linha de topo:
- WIP por status contra o limite do `acordos.json` (`em-revisao` contado pelos MRs abertos; o impedido que veio de
  `em-andamento` segue contando);
- vazão do ciclo: linhas de desenvolvimento e de especificação com `concluida_em` nas datas da sprint, e atendimento à
  parte;
- lead time médio do ciclo, em dias corridos, o do desenvolvimento do item como um todo: da fatia e do bug, do primeiro
  `iniciada_em` das linhas de especificação e de desenvolvimento dele (em qualquer sprint) até o `concluida_em` da
  linha de desenvolvimento, sem separar especificação e desenvolvimento; da sustentação, a linha de atendimento. O SLE
  mede o mesmo tempo;
- idade dos itens `em-andamento` (hoje − o primeiro `iniciada_em` do trabalho principal) contra o SLE, quando existe.

## Saída

As métricas → passo `urgente`. Chamado pela retrospectiva → devolva as métricas e a reserva de capacidade consumida a ela.

## Pare se

Sem condição própria.
