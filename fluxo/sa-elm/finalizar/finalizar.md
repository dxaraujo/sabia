---
{"fluxo": "finalizar", "dono": "sa-desenvolvedor",
 "quando": ["o sim a \"deseja finalizar a <DEV|ESP|ATD> <n> do <id> no ELM e lançar as horas?\" ao concluir um trabalho", "finalizar a tarefa no ELM", "concluir a DEV 123", "cancelar no EWM", "o item foi cancelado, cancela o IB"],
 "travas_gerais": ["sim-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "chama": "sa-elm.regras", "saidas": {"ELM não configurado (sa-elm.regras)": "fim", "cancelamento": "cancelar"}},
   {"id": "achar-tarefa", "saidas": {"sem tarefa": "devolver"}},
   {"id": "horas-antes", "chama": "sa-elm.horas"},
   {"id": "concluir", "saidas": {"recusa que persiste": "devolver"}},
   {"id": "ligar-artefatos"},
   {"id": "ib", "saidas": {"feito": "devolver"}},
   {"id": "cancelar", "saidas": {"virou épico, e a linha ep-nn está sem o ib: copiar": "gravar", "demais casos": "devolver", "workflow sem cancelamento (precondicao)": "devolver"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver"}
 ]}
---
# Finalizar — concluir ou cancelar no EWM

Ao concluir um trabalho: lança as horas, conclui a tarefa, comenta nela o resumo e o link do MR, liga aos requisitos dos artefatos afetados e,
quando era a última, conclui o IB e o do épico, tudo numa prévia só. Também cancela no EWM o que o Sabiá cancelou ou tirou da sprint.
