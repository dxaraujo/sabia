---
{"resumo": "Avisa que o MR espera a revisão de um desenvolvedor ≠ autor, sugere a revisão humana no risco alto, oferece as horas e o merge."}
---
## Entrada

O MR aberto e o `status.md`.

## Faça

1. Avise que o MR espera a revisão de qualquer desenvolvedor ≠ autor pela `sa-revisar.mr`, com o dono da área no
   `CODEOWNERS`. No item urgente (prioridade `crítica`), em qualquer trilha, a revisão é sugerida e não obrigatória:
   diga "item urgente: a revisão de outro desenvolvedor é recomendada, mas não trava o merge" e ofereça as duas
   saídas, pedir a revisão ou seguir para o merge com o CI verde.
2. Risco alto → sugira a revisão humana (`sa-verificar.revisao-humana`).
3. Fora do autopilot, com ELM, numa tabela só: "o MR !<n> da <id> foi aberto. Deseja comentar o link na DEV <n> e
   passá-la para em revisão?" (`sa-elm.item`, comentar e transição) e "deseja lançar horas na DEV <n> do <id>?"
   (`sa-elm.horas`).
4. Fora do autopilot: MR já aprovado com CI verde → ofereça "seguir para o merge?"; senão, o fluxo termina esperando
   a revisão.
5. Autopilot: devolva à pessoa o link do MR, os Desvios e os Em aberto (inclusive os `cadastrar: …` para ela gravar);
   as perguntas do ELM ficam para o encerrar.

## Saída

A saída da definição do fluxo: o merge, ou a espera da revisão.

## Pare se

Nunca: o fluxo termina aqui.
