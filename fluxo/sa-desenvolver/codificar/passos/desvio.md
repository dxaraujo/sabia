---
{"resumo": "O que sai do plano: desvio leve se registra, fora do escopo vira cadastro, regra sem decisão e texto novo viram Em aberto, arquitetural para e pergunta."}
---
## Entrada

A divergência achada na tarefa: esperado (o plano) × encontrado (o código, `arquivo:linha`) e por que importa.

## Faça

| Caso | Faça | Para? |
|---|---|---|
| desvio leve (decisão técnica equivalente) | corrija, registre em Desvios do `status.json` (Tipo `plano`) e em Decisões técnicas do `design.md` | não |
| melhoria ou trabalho fora do escopo | passo `cadastro`, linha nova com `obs` `origem ft-nnn` | não |
| o código a mudar está num repositório fora dos `repositorios` do `status.json` | crie nele a branch `<id>` pela base da equipe (`sa-desenvolver.iniciar.atribuicao`; na IA autopilot, com a worktree dele), acrescente-o à lista e registre em Desvios (Tipo `repositório`) | não |
| regra sem decisão | Em aberto ao P.O. com `bloqueia` `tarefa N.M`; ofereça a `sa-entrevistar.entrevistar` (agente `sa-especificador`) | só essa tarefa |
| texto do requisito aprovado precisa mudar | Em aberto ao especificador; a tarefa espera o texto novo, que a `sa-plano.replanejar` leva ao plano. Requisito com outra fatia → espera o MR dela | só essa tarefa |
| mudança arquitetural ou irreversível | pare e pergunte; decidido, `sa-plano.replanejar` | sim |
| trilha trivial e o caso pede plano | troque a trilha para a rápida: as pastas e o `status.json` como no `sa-desenvolver.iniciar.atribuicao`, com o Desvio Tipo `trilha`, e siga pela `sa-plano.plano` | sim |

## Saída

Tratado → a próxima tarefa livre; o caso arquitetural ou a troca de trilha → a saída da definição do fluxo.

## Pare se

- Mudança arquitetural ou irreversível sem a decisão da pessoa.
- Só restam tarefas bloqueadas pelo Em aberto → grave o Retomar e pare (na IA autopilot, com
  `precisa da pessoa: Em aberto`).
