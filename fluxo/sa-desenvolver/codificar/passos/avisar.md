---
{"resumo": "Depois do MR: recomenda a revisão de outro desenvolvedor e, no risco alto ou na fatia reforçada, a revisão humana, e oferece o merge; na IA autopilot, mostra o resumo e termina."}
---
## Entrada

O MR aberto e o `status.json`.

## Faça

**IA autopilot**: não ofereça nada. Mostre o resumo e termine, sem passar ao `sa-desenvolver.encerrar`:

- `✅ <id> — MR !<iid> <url>` (com mais de um repositório, um MR por repositório);
- os Desvios e os Em aberto (no trivial, os da descrição do MR), com os `cadastrar: …` que a pessoa grava
  (`sa-triar.cadastrar`);
- a revisão do MR (`sa-revisar.mr`) e o merge (`sa-desenvolver.encerrar`) são da pessoa, no agente `sa-desenvolvedor`.

Nos outros modos:

1. Recomende a revisão do MR por outro desenvolvedor (`sa-revisar.mr`), com o dono da área no `CODEOWNERS`: "é
   recomendada, mas não trava o merge". Pergunte uma vez: pedir a revisão ou seguir para o merge com
   o CI verde (`sa-desenvolver.encerrar`)? A resposta vale lá: o encerrar não recomenda de novo.
2. Risco alto → sugira a revisão humana (`sa-verificar.revisao-humana`). Fatia com `verificacao: reforçada` na ficha → diga que a
   revisão é dupla (a do MR e a revisão humana, a homologação; na de paridade, o lote de paridade próprio no lugar da revisão humana)
   e que a falta vai 🔴 ao merge, sem travar.
3. MR já aprovado com CI verde → ofereça "seguir para o merge?"; senão, o fluxo termina esperando a revisão.
