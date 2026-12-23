---
{"resumo": "Pergunta 'algum desdobramento?': cada um vira cadastro com 'origem <ID>'; a lição vai em Lições aprendidas do registro; um commit '<ID> concluir' leva o registro, o backlog e os cadastros."}
---
## Entrada

O item `concluida` ou `cancelada`, sem commit ainda (passo `finalizar`).

## Faça

1. Pergunte "algum desdobramento?".
   - Nada → siga para o commit.
   - Defeito, mudança ou outro item de Sustentação → cadastro comum (passo `cadastro`) com `origem <ID>` na `obs`.
2. Lição, se houver, numa linha da seção Lições aprendidas do registro: lição · regra proposta. A resposta que se repete também
   vira lição. As lições aprendidas vão para a curadoria na `sa-planejamento.retrospectiva` (agente `sa-especificador`).
   No modo kanban não há retrospectiva: mostre as lições do item numa tabela numerada, com a regra proposta, e pergunte uma vez quais viram regra (os números | nenhuma).
   A escolhida vira uma linha nas Regras aprendidas do `.sabia/sabia.md` (`- <regra> · origem <id> · AAAA-MM-DD`), no mesmo
   commit; a outra fica só no registro. A regra que já existe não se repete.
3. O commit `<ID> concluir` pelo commit direto na branch base (passo `commit-na-branch-base`) leva o registro, o `backlog.md` e os cadastros.
4. Ofereça "seguir para a próxima?".

Com os itens de trabalho no ELM e item novo nascido do atendimento: "<AT> gerou <novo>. Deseja criar o IB do <novo> no ELM, ligado à tarefa do
atendimento?" (`sa-elm.item`, IB e ligação).

## Saída

Desdobramento → passo `cadastro`, um por item; depois, o commit no passo `commit-na-branch-base`. Nada → passo
`commit-na-branch-base`. Depois do commit, o fluxo termina.
