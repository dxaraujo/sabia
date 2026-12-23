---
{"fluxo": "documentar", "dono": "sa-especificador",
 "quando": ["escrever os requisitos do que o sistema já faz, uma funcionalidade por vez, a partir do código, da extração do Reversa ou de documentos antigos, sem item no backlog", "documente a funcionalidade empréstimo", "documentar o que já existe", "organizar os documentos antigos de requisitos"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "aprovacao-no-documento", "elm-pela-sa-elm"],
 "passos": [
   {"id": "escopo", "saidas": {"a pessoa quer mudar o comportamento, não só documentar": "→ sa-triar.triar", "sem especificador nem produto na sessão, e a pessoa não quer só o rascunho": "fim"}},
   {"id": "levantar", "chama": "sa-pesquisar.pesquisar", "travas": ["um-nivel-de-subagente"]},
   {"id": "escrever"},
   {"id": "duvidas"},
   {"id": "aprovar", "saidas": {"ajuste pedido": "escrever", "nada aprovado": "gravar"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver", "saidas": {"outra funcionalidade": "escopo", "com os requisitos no ELM e o sim de subir": "→ sa-elm.sincronizar"}}
 ]}
---
# Documentar — os requisitos do que já existe

Para sistema antigo ou sem documentação. Só quando alguém pede, **uma funcionalidade por vez**. O agente lê o que o sistema faz hoje e
escreve as histórias, as regras por contexto, as mensagens e os termos, já com o código ligado; a pessoa confere e aprova. O código já
existe, então o requisito nasce direto no oficial, `.sabia/planejamento/requisitos/<funcionalidade>/`, e a aprovação já o deixa como
implementado, sem passar por item nenhum.

**Regras deste fluxo**

- Documenta o que o sistema faz, não o que deveria fazer. O que parece erro vira pergunta e, com o "sim", um bug na triagem; o
  requisito descreve o comportamento que a pessoa confirmar.
- Nada inventado: cada condição tem de onde veio (`arquivo:linha`, a regra da extração ou o documento antigo). O que não deu para confirmar é
  dúvida, não texto.
- Requisito que já existe não é escrito de novo: complete o código ligado dele.
