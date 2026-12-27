---
{"fluxo": "requisitos", "dono": "sa-especificador",
 "quando": ["a situação dos requisitos do projeto, de uma funcionalidade, de um item ou de um só: o que está em desenvolvimento e com quem, o que falta implementar ou aprovar, o implementado e o que falta subir ao ELM", "qual a situação dos requisitos", "situação dos requisitos do empréstimo", "o que falta aprovar", "o que falta subir ao ELM", "como está a REG-2101"],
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
| em desenvolvimento na `cor-ft-012` | a fatia está com ele, e as outras esperam o MR dela |
| aprovado, falta implementar | o texto está certo, e nenhuma fatia o pegou ainda |
| falta aprovar | ninguém aprovou o texto, ou ele mudou depois de aprovado |
| implementado | é o que o sistema faz hoje |
| implementado, falta subir ao ELM | só com os requisitos no ELM: o "sim" da subida não veio |

Mostra também a versão, as fatias que alteraram cada um, em ordem, e as fatias sem requisito nenhum. Com uma pasta local do ELM, diz se
o texto mudou lá; a idade dela vem no título.
