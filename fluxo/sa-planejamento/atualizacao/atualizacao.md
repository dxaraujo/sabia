---
{"fluxo": "atualizacao", "dono": "sa-especificador",
 "quando": ["trocar a versão da linguagem, do framework ou do servidor no mesmo sistema: diagnóstico, decisões, saltos em ordem e a conferência do antes com o depois", "atualizar o Java", "migrar de versão", "subir o framework"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa"],
 "passos": [
   {"id": "diagnostico", "saidas": {"sem o que atualizar": "fim"}},
   {"id": "decisoes"},
   {"id": "saltos", "saidas": {"sem o ok": "fim"}},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "seguir", "saidas": {"escopo fechado": "→ sa-planejamento.projeto", "escopo aberto": "→ sa-triar.cadastrar", "agora não": "fim"}}
 ]}
---
# Atualização de versão — o mesmo sistema, em versão nova

O sistema fica e a versão muda. Não há regra a levar para outro lugar, mas a pergunta final é a mesma da migração: continua
fazendo o mesmo? O fluxo serve a qualquer stack; a receita (o que procurar, os comandos) vem do toolkit dela, pelo campo
`atualizacao`. Aqui só se planeja: cada salto vira itens, e cada item segue o caminho de sempre, com branch e MR.
