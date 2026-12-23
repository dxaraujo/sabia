---
{"fluxo": "requisitos", "dono": "sa-especificador",
 "quando": ["a situação dos requisitos do projeto, de uma funcionalidade, de um item ou de um só: o que está em análise, aprovado, em trabalho, implementado ou provado, e o que falta subir ao ELM", "qual a situação dos requisitos", "situação dos requisitos do empréstimo", "o que falta aprovar", "o que falta subir ao ELM", "como está a REG-2101"],
 "travas_gerais": ["elm-pela-sa-elm"],
 "passos": [
   {"id": "mostrar"},
   {"id": "oferecer", "saidas": {"nada a fazer ou sem o sim": "fim", "aprovar ou editar o de um item": "→ sa-especificar.elm", "documentar ou organizar": "→ sa-especificar.documentar", "sincronizar com o ELM": "→ sa-elm.sincronizar"}}
 ]}
---
# Requisitos — a situação de cada um

Lê os arquivos na hora: não há lista de controle a manter, então a resposta nunca está velha. Só leitura.

| Situação | Quer dizer |
|---|---|
| em análise | ninguém aprovou o texto, ou ele mudou depois de aprovado |
| aprovado, falta implementar | o texto está certo; nenhum item terminou de cumpri-lo |
| em trabalho na `ft-012` | um item o implementa ou altera agora |
| implementado, falta provar | já está em `docs/requisitos/`, mas alguma condição não tem caso de teste aceito |
| provado | todas as condições têm caso de teste aceito |

Com ELM, a linha diz também se o texto está igual ao de lá, falta subir, é mais novo aqui ou lá, ou mudou nos dois lados, pela cópia
baixada; a idade dela vem no título.
