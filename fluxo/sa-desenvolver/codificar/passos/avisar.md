---
{"resumo": "Recomenda a revisão do MR por outro desenvolvedor, sem travar o merge, sugere a revisão humana no risco alto, oferece as horas e o merge; na IA autopilot, termina com o resumo à pessoa."}
---
## Entrada

O MR aberto e o `status.md`.

## Faça

**IA autopilot**: não ofereça nada. Mostre o resumo e termine, sem passar ao `sa-desenvolver.encerrar` (o merge é da
pessoa):

- `✅ <id> — MR !<iid> <url>` (com mais de um repositório, um MR por repositório);
- os Desvios registrados na IA autopilot e os Em aberto (no trivial, os da descrição do MR), com os `cadastrar: …` que
  a pessoa grava (`sa-triar.cadastrar`) e os `ELM a fazer: …`, que ficam para o encerrar. Com ELM, grave antes as
  ofertas do item 3 abaixo no Em aberto como `ELM a fazer: …`, com commit e push;
- a revisão do MR (`sa-revisar.mr`) e o merge (`sa-desenvolver.encerrar`) são da pessoa, no agente `sa-desenvolvedor`.

Nos outros modos:

1. Recomende a revisão do MR por outro desenvolvedor pela `sa-revisar.mr`, com o dono da área no `CODEOWNERS`: "a
   revisão de outro desenvolvedor é recomendada, mas não trava o merge". Ofereça as duas saídas, pedir a revisão ou
   seguir para o merge com o CI verde (`sa-desenvolver.encerrar`), em todo item e em qualquer trilha.
2. Risco alto → sugira a revisão humana (`sa-verificar.revisao-humana`).
3. Com ELM, numa tabela só: "o MR !<n> da <id> foi aberto. Deseja comentar o link na DEV <n> e
   passá-la para em revisão?" (`sa-elm.item`, comentar e transição) e "deseja lançar horas na DEV <n> do <id>?"
   (`sa-elm.horas`).
4. MR já aprovado com CI verde → ofereça "seguir para o merge?"; senão, o fluxo termina esperando a revisão.

## Saída

A saída da definição do fluxo: o merge, a espera da revisão ou, na IA autopilot, o resumo.

## Pare se

Nunca: o fluxo termina aqui.
