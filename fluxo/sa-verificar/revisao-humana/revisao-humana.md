---
{"fluxo": "revisao-humana", "dono": "sa-desenvolvedor",
 "quando": ["revisão humana sobre o MR aberto, quando o risco pede (o Risco do MR, o revisor ou o P.O.) e na fatia com verificacao reforçada, por qualquer pessoa", "revisão humana da cor-ft-031", "teste de aceite do usuário"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "nenhuma", "branch": "nao"},
   {"id": "branch", "saidas": {"árvore suja": "fim", "commit local à frente do remoto": "fim"}},
   {"id": "cenarios", "chama": "sa-verificar.verificar", "travas": ["um-nivel-de-subagente"]},
   {"id": "decisao", "saidas": {"nenhum ❌ adiado": "entrega"}},
   {"id": "cadastro", "de": "cadastro"},
   {"id": "commit-na-branch-base", "de": "commit-na-branch-base"},
   {"id": "entrega"}
 ]}
---
# Revisão humana — o usuário aceita?

A revisão humana, feita quando o risco pede (o Risco do MR, o revisor ou o P.O.), por qualquer pessoa, sobre a branch
do MR aberto. Na fatia com `verificacao: reforçada` na ficha, ela é a segunda revisão e a homologação, pedida pela `sa-revisar.mr`
sem o Risco pedir; na de paridade, o lote de paridade próprio vale no lugar dela, e ela só é oferecida. A pessoa escolhe os cenários, a `sa-verificar.verificar` os roda num subagente e a pessoa confirma cada
resultado. Os achados são triados no MR, e só o `corrige` segura o merge.

Quem chama: a pessoa ("revisão humana da ft-nnn") ou a oferta da `sa-revisar.mr` (agente `sa-desenvolvedor`). Não há sprint nem
booleana: a pessoa é o `usuario` do `.sabia/local/perfil.json`, procurado no `equipe.json` pela regra da
`sa-status.painel.identidade`.

Aceita: fatia ou bug com MR aberto da branch `<id>`.

## Entrada: desvios do fluxo

- fatia ou bug sem MR aberto da branch `<id>` → `sa-desenvolver.codificar` (a verificação do agente e o MR são dela)
- MR mergeado → a revisão humana é antes do merge ■

## Regras

- A revisão humana não grava arquivo na branch do autor: o `CT.csv` e o `status.json` são dele.
- O ELM aparece só como oferta das horas.
- Não há contagem de rodadas: o disjuntor é só da IA autopilot do desenvolvimento.
