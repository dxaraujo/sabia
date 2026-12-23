---
{"resumo": "Entrada comum de quem pega um item: existe, terminal, impedida, é deste fluxo, papel pelo equipe.json, dono e a branch <id>."}
---
## Entrada

Um id do Sabiá, um número do EWM, uma tarefa do EWM (`DEV`, `ESP` ou `ATD` com o número) ou um pedido em texto. O papel
e a branch que o fluxo pede estão acima; os desvios, na seção Entrada: desvios do fluxo.

## Faça

**Chamado por outro fluxo** (em linha ou como subagente) → pule este passo: quem chamou já entrou. A passagem (a saída
`→ skill.fluxo` que a pessoa aceita) não é chamada: a entrada roda.

1. Rode `npx sabia entrada <pedido> --fluxo <skill.fluxo>` na pasta em que se trabalha. Ele lê o backlog publicado e
   imprime os fatos do item e o primeiro caso que casa. Pedido em texto, sem id: não rode; é "não registrado".
2. Na ordem, o primeiro que casar decide:
   - uma saída do passo `entrada` na definição do fluxo casa com os fatos → siga por ela, mesmo que o comando diga pare;
   - **impedido** ou **terminal** pelo comando → faça o que ele diz;
   - um **desvio do fluxo** casa com os fatos (tipo, status, trilha, Fase, branch; o estado do MR vem do GitLab) →
     "`<id>` está `<estado>`: entre pela `<skill.fluxo>`" (com o agente dela, quando é outro) e pare; linha terminada em
     ■: diga a frase dela e pare;
   - nem deste fluxo nem dos desvios → "não é deste fluxo: veja `sa-status.item`" e pare;
   - senão, o que o comando disse: `pergunte:` faz a pergunta e só segue com o "sim"; `parou:` mostra a frase e para.
3. **Não registrado**, com o "sim" → o cadastro comum (a linha nasce `nova`; épico, `a-moldar`). Siga só se os desvios
   deste fluxo aceitam esse status; senão, "cadastrado `<id>`; a triagem é pela `sa-triar.triar`" e pare. O dado de work
   item vem do EWM (`sa-elm.item`) ou da pessoa.

A sprint nunca é pré-condição, e o ELM é só oferecido.

## Saída

Item registrado, deste fluxo, com a pessoa certa e na branch certa → o próximo da lista, ou o passo da saída que casou.

## Pare se

- O comando ou um desvio do fluxo manda parar, ou a pessoa não deu o "sim" pedido → a frase do caso, com a
  `skill.fluxo` seguinte quando há uma. Nunca ofereça descartar, `stash` nem `reset`.
