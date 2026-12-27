---
{"fluxo": "mr", "dono": "sa-desenvolvedor",
 "quando": ["revisão oficial do MR de código, recomendada a um desenvolvedor que não é o autor e aberta ao próprio autor, em qualquer autonomia", "revisa o MR da cor-ft-031", "revisar o MR !42", "aprovar o MR da cor-ft-031"],
 "travas_gerais": ["revisao-independente", "pr-lido-por-pessoa", "sim-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "desenvolvedor", "branch": "nao"},
   {"id": "revisor", "saidas": {"a pessoa não tem a booleana desenvolvedor": "fim", "a pessoa é o autor e prefere pedir a revisão a outro desenvolvedor": "fim"}},
   {"id": "ler", "saidas": {"MR em Draft sem o \"sim\"": "fim"}},
   {"id": "criterios-revisao", "chama": "sa-revisar.revisar", "travas": ["um-nivel-de-subagente"]},
   {"id": "veredito", "saidas": {"nenhum achado com destino adia": "entrega"}},
   {"id": "cadastro", "de": "cadastro"},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "entrega"}
 ]}
---
# MR — revisão oficial do MR de código

Um desenvolvedor revisa o MR com o apoio da `sa-revisar.revisar` (critérios de revisão C), tria os achados no
próprio MR e aprova. O recomendado é quem não é o autor; o próprio autor pode revisar, com o aviso. Vale para qualquer autonomia (IA supervisionada, IA autopilot ou manual). Não há merge direto: o
merge é do autor, pela `sa-desenvolver.encerrar`. A escrita no GitLab (threads, aprovação) é sempre com o "sim".

Entra o id do item ou o link do MR, depois do aviso da `sa-desenvolver.codificar` de que o MR espera revisão. Não há
conferência de sprint.

Aceita: fatia ou bug com MR aberto da branch `<id>`. MR em Draft: avise que o autor ainda não pediu revisão e só
siga com o "sim".

## Entrada: desvios do fluxo

- fatia ou bug sem MR aberto da branch `<id>` → `sa-desenvolver.codificar` (o MR é aberto por ela)
- MR mergeado e o item ainda não `concluida` → `sa-desenvolver.encerrar`
- MR fechado sem merge → mostre o MR e pare: não há o que revisar ■

## Regras

- O revisor não faz commit na branch nem merge: tudo fica no MR (aprovação ou threads).
- Só o BLOQUEANTE trava o merge. Ele sai por `corrige` ou por `descarta` com o motivo.
- Qualquer desenvolvedor revisa; o recomendado é quem não é o autor. As horas de quem revisa vão numa tarefa `REV` (passo `entrega`).
