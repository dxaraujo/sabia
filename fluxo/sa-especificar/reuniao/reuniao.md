---
{"fluxo": "reuniao", "dono": "sa-especificador",
 "quando": ["opcional: a transcrição de uma reunião (.vtt, .md ou .txt em .sabia/local/reunioes/) vira ATA aprovada em <planejamento>/atas/, e as decisões vão à seção Decisões do documento do item; pedido direto de quem conduziu a reunião ou oferta da sa-prd.prd, da sa-prd.mudanca, da sa-refinar.moldar e da sa-refinar.detalhar", "tenho a transcrição da reunião do ep-03", "registrar a ata da reunião"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao", "saidas": {"ATA em rascunho para a mesma transcrição": "aprovar", "pedido sem id (\"tenho a transcrição da reunião\")": "transcricao"}},
   {"id": "transcricao", "saidas": {"código 1 do transcricao.py: nenhuma fala reconhecida": "fim", "código 2 do transcricao.py: arquivo, codificação ou --papel inválido": "fim"}},
   {"id": "escrever"},
   {"id": "aprovar", "saidas": {"ajuste pedido": "escrever", "sem o \"sim\" (o rascunho fica em .sabia/local/reunioes/)": "devolver"}},
   {"id": "decisoes"},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver", "saidas": {"outra transcrição sem ATA": "transcricao", "decisão muda um prd.md aprovado": "→ sa-prd.mudanca", "decisão muda o texto do requisito de uma fatia": "→ sa-especificar.elm"}}
 ]}
---
# Reunião — a ATA da transcrição

Opcional. A transcrição de uma reunião vira uma ATA aprovada em `<planejamento>/atas/`, e as decisões dela vão à
seção Decisões do documento do item: o `pitch.md` (antes da decisão de investir), o `prd.md` ou a ficha. A transcrição nunca sai da
máquina. Nada vai ao ELM aqui: a ATA sobe junto da publicação, se a `sa-elm.publicar` perguntar.

Entrada: o item (`ep-nn` ou `ft-nnn`) não terminal e a transcrição em
`.sabia/local/reunioes/<id>-<AAAA-MM-DD>.<vtt|md|txt>`. Uma reunião pode tratar de mais de um item (o épico e uma
fatia dele): o `<id>` do nome é o principal, e a ATA lista todos no `**Item:**`.

## Entrada: desvios do fluxo

- sustentação → "a ATA é de épico, fatia ou bug" ■
- sem transcrição em `.sabia/local/reunioes/` nem um arquivo dito pela pessoa → "ponha a transcrição em `.sabia/local/reunioes/<id>-<AAAA-MM-DD>.<vtt|md|txt>`" ■

## Regras

- A transcrição e o `.transcricao.md` ficam em `.sabia/local/reunioes/`: nunca vão ao git nem ao ELM.
- Nunca invente fala, decisão ou participante: o que a transcrição não diz não entra na ATA.
- Aprovada, a ATA não muda. Renumerar o `ata-nn` ou um `D-nn` porque outro commit chegou antes não é mudar.
- Decisão num `prd.md` aprovado não entra direto: a ATA vai sozinha, e a decisão segue pela `sa-prd.mudanca`, que tira a
  aprovação e registra a versão antes de editar.
