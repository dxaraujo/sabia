---
{"fluxo": "item", "dono": "sa-desenvolvedor",
 "quando": ["o sim a \"criar o item de backlog no ELM\" (só o IB, sem linha na sprint nem tarefa) na triagem, no cadastro ou no refinamento", "o sim a \"deseja incluir <id> no ELM na Sprint <nn>, com a tarefa <DEV|ESP|ATD> no seu nome?\" ao assumir um trabalho (DEV, ESP ou ATD)", "criar o item no ELM", "criar a tarefa no EWM", "criar o IB dos itens sem IB", "ler o WI 4567", "comentar na minha tarefa", "anexar na tarefa"],
 "travas_gerais": ["sim-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "inicio", "chama": "sa-elm.regras", "saidas": {"ELM não configurado (sa-elm.regras)": "fim", "pedido de IB em lote": "ib-em-lote", "ler um WI": "ler-wi", "comentar ou anexar": "comentar"}},
   {"id": "ib", "saidas": {"sem o sim": "devolver", "só o IB (oferta da triagem, do cadastro ou do refinamento)": "gravar-ids"}},
   {"id": "linha-no-sprint", "saidas": {"sem sprint aberta": "gravar-ids"}},
   {"id": "tarefa", "saidas": {"recusa precondicao de novo": "devolver"}},
   {"id": "gravar-ids", "saidas": {"ids prontos": "gravar", "nada a gravar": "devolver"}},
   {"id": "ib-em-lote", "saidas": {"falha no meio": "gravar"}},
   {"id": "gravar", "de": "commit-na-branch-base", "saidas": {"gravado": "devolver"}},
   {"id": "ler-wi", "saidas": {"lido": "devolver", "nao_encontrado": "ler-wi"}},
   {"id": "comentar", "saidas": {"tarefa de outra pessoa": "fim"}},
   {"id": "devolver"}
 ]}
---
# Item — IB e tarefa ao assumir um trabalho

Ao assumir um trabalho: cria o IB se faltar, cria e assume a tarefa do trabalho (`DEV` · `ESP` · `ATD`) e grava
os ids. No modo só o IB, cria só o IB e grava a coluna `ib`. A pedido, também cria IB em lote (todas as linhas sem
`ib`, ou a lista de ids de quem chamou), lê um WI e comenta ou anexa na tarefa da própria pessoa.
