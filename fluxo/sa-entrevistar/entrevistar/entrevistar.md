---
{"fluxo": "entrevistar", "dono": "sa-especificador",
 "quando": ["esclarecimento proporcional do trecho tocado: árvore de decisões, rodadas de até 5 perguntas com recomendação e registro nas decisões e no Em aberto da ficha do item (a do épico, a da fatia ou a do bug); chamado pela sa-refinar.moldar, sa-refinar.detalhar, sa-prd.prd, sa-prd.mudanca, sa-desenvolver.codificar ou direto", "vamos alinhar o cor-ft-031", "responder o em aberto do cor-ep-03", "me entreviste", "o que falta definir"],
 "travas_gerais": ["decisao-da-pessoa"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao"},
   {"id": "arvore", "chama": "sa-pesquisar.pesquisar", "travas": ["um-nivel-de-subagente"]},
   {"id": "rodadas", "saidas": {"resposta abriu ramos, ou a fronteira não está vazia": "rodadas"}},
   {"id": "registrar"},
   {"id": "linguagem", "saidas": {"chamada por outra skill (ela grava junto com o documento dela)": "devolver"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver"}
 ]}
---
# Entrevistar — alinhar antes de escrever

O esclarecer do Sabiá: a árvore de decisões só do trecho tocado, o que tem fonte respondido pela
`sa-pesquisar.pesquisar` e, para a pessoa, só a regra de negócio, em rodadas de até 5 perguntas, cada uma com a
recomendação. Grava nas `decisoes` e no `em_aberto` da ficha do item. Vale a decisão de uma pessoa, com quem e
quando; a lacuna de rotina vira suposição; o que fica em aberto bloqueia só o que depende dele.

Entrada: o item e a ficha dele, de quem chama. Na chamada direta, ela sai do id: a do épico (`epicos/ep-nn-<slug>/ep-nn-<slug>.json`) ou a da
fatia e do bug.

## Entrada: desvios do fluxo

- sustentação → "a Sustentação não passa pela entrevista: `sa-atender.atender` (agente `sa-desenvolvedor`)" ■

## Regras

- Na IA autopilot, sem a pessoa na sessão: não pergunte. Tudo sem fonte vai ao Em aberto com a recomendação, e quem
  chamou não trata recomendação como decisão.
- Decisão técnica entre alternativas equivalentes é do Dev e vai ao `design.md`, não aqui.
