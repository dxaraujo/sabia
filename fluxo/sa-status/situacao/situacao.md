---
{"fluxo": "situacao", "dono": "sa-desenvolvedor",
 "quando": ["mudar a situação de um item, por quem tem produto ou é o responsável da tarefa em curso: impedir (algo de fora impede o item; pode ter data), liberar o impedido, cancelar um item em andamento ou devolver ao backlog no meio da sprint", "a cor-ft-031 está impedida: ambiente fora do ar", "a cor-ft-031 travou porque o ambiente caiu", "adiar a cor-ft-040 até 20/11", "liberar a cor-ft-031", "cancelar a cor-ft-034, que está em andamento", "devolver a cor-ft-036 ao backlog"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "identificar", "saidas": {"não registrado, terminal ou sem permissão": "fim", "cancelar um item que ainda não começou: é do fluxo dono do status": "fim", "impedir": "impedir", "liberar": "liberar", "cancelar em andamento": "cancelar", "devolver ao backlog": "devolver", "pedido que não vale para o status": "fim"}},
   {"id": "impedir", "saidas": {"impedimento pronto": "gravar", "sem o motivo, sem quem impede ou sem o sim": "fim"}},
   {"id": "liberar", "saidas": {"liberação pronta": "gravar", "sem o sim": "fim"}},
   {"id": "cancelar", "saidas": {"cancelamento pronto": "gravar", "sem o motivo ou sem o sim": "fim"}},
   {"id": "devolver", "saidas": {"equipe no modo kanban": "fim", "devolução pronta": "gravar", "sem o sim": "fim"}},
   {"id": "gravar"},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "seguir", "chama": "sa-elm.finalizar"}
 ]}
---
# Situação — impedir, liberar, cancelar em andamento e devolver ao backlog

O `backlog.md` é o dono do status do item. Este fluxo faz as mudanças de situação que não são de nenhum outro: o
item impedido por algo de fora (outra equipe, ambiente, acesso, fornecedor, decisão externa, ou um "agora não" com
data), a liberação, o cancelamento de um item já em andamento e a devolução ao backlog no meio da sprint. Mostra a
prévia, grava com o "sim" e vai num commit direto na branch base. O Quadro Kanban (`sabia painel`) faz as mesmas
mudanças pela página, com as mesmas regras; o cancelamento do item que ainda não começou, que ele também faz, segue
as da `sa-triar.triar` (o item `nova`), da `sa-refinar.moldar` (o épico a moldar: não investir) e da
`sa-refinar.ajustar` (os demais; o épico com fatias abertas só por ela).

Quem pode: quem tem `produto`, ou o responsável da tarefa em curso (o Responsável da linha de especificação, de prototipação ou de
desenvolvimento da sprint; no atendimento, o `responsável` do item). É uma das exceções ao "só leitura" da skill, com a
`sa-status.fechar-sessao` e a `sa-status.comentar`.

Levar um item do backlog para a sprint é o reabastecimento da `sa-planejamento.sprint`. No modo kanban não há sprint a abastecer nem devolução ao backlog: quem parou de trabalhar no
item o impede (com o motivo) ou o cancela. Cancelar um item que ainda
não começou segue com o dono do status: `sa-triar.triar` (`nova`), `sa-refinar.ajustar` (`aceita`, `elegivel`, épico)
e `sa-refinar.moldar` (épico `a-moldar`).
