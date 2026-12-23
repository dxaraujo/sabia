---
{"resumo": "Oferece finalizar a tarefa ESP no ELM e seguir para o fatiamento na mesma sessão; o épico fica em-especificacao até o fatiamento."}
---
## Entrada

O `prd.md` aprovado e gravado.

## Faça

1. **Tarefa.** Com tarefa `ESP` na linha do `sprint-<nn>.md`, "deseja finalizar a <DEV|ESP|ATD> <n> do <id> no ELM e lançar as horas?"; sim → `sa-elm.finalizar`.
   A resposta não muda o fluxo.
2. **Próximo.** "Seguir para o fatiamento?" (`sa-refinar.fatiar`) na mesma sessão. O épico fica `em-especificacao`
   até a `sa-refinar.fatiar` gravar `fatiado`. Os requisitos sobem ao DOORS depois de implementados, não daqui.

## Saída

Sim → passa à `sa-refinar.fatiar`. Senão, termine com o resumo.
