---
{"resumo": "Pergunta, uma de cada vez, se os itens de trabalho e se os requisitos ficam no ELM."}
---
## Entrada

A sessão sem agente e, na atualização, o que está ligado.

## Faça

Duas perguntas, uma por mensagem, cada uma dizendo o que muda no dia a dia:

1. **"Os itens de trabalho ficam no ELM?"** Sim → o Sabiá oferece criar o item e a tarefa, lançar as horas e criar a sprint no EWM.
2. **"Os requisitos ficam no ELM?"** Sim → depois de implementado, o requisito sobe ao DOORS e sai do projeto. Não → os requisitos
   ficam em `.sabia/planejamento/requisitos/`, com o mesmo fluxo.

Na atualização, a parte que a pessoa não pediu para mudar fica como está, sem pergunta. Desligar os requisitos com algum já no DOORS →
diga que o texto deles continua só lá.

## Saída

Alguma ligada → passo `mcp`. Nenhuma → passo `aplicar`, com `elm: false`.
