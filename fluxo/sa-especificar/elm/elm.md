---
{"fluxo": "elm", "dono": "sa-especificador",
 "quando": ["só com ELM: o texto oficial que a fatia ou o bug muda, um arquivo inteiro por artefato afetado (HF, UC, REG, MSG, EL, GL, RF, RNF) em elm/ da pasta da spec, com o original do DOORS num commit de referência, a edição pela autonomia da ficha e a aprovação do especificador; chamado pela sa-refinar.detalhar ou direto", "editar o elm/ da ft-031", "alterei ft-031", "refazer a mescla da ft-031"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm", "elm-pelo-especificador", "elm-aprovado-no-merge"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "especificador", "branch": "nao", "saidas": {"volta da especificação manual ('alterei ft-nnn')": "sincronizar", "fatia ou bug concluida com 'Publicação: pendente' (refazer a mescla do artefato que a publicação pulou)": "pasta"}},
   {"id": "tarefa", "chama": "sa-elm.item"},
   {"id": "pasta", "saidas": {"fatia ou bug concluida com 'Publicação: pendente'": "conferir"}},
   {"id": "trava", "travas": ["artefato-exclusivo"], "saidas": {"todo artefato afetado segurado por outra fatia": "devolver"}},
   {"id": "baixar", "chama": "sa-elm.baixar"},
   {"id": "referencia"},
   {"id": "editar", "saidas": {"autonomia manual: o especificador altera direto no DOORS": "fim", "IA supervisionada ou IA autopilot": "conferir"}},
   {"id": "sincronizar", "chama": "sa-elm.baixar", "saidas": {"sincronizado (o arquivo já é o DOORS)": "aprovar"}},
   {"id": "conferir", "chama": "sa-elm.baixar"},
   {"id": "aprovar", "travas": ["aprovacao-no-documento"], "saidas": {"ajuste pedido": "editar"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver", "chama": "sa-elm.finalizar"}
 ]}
---
# Elm — o texto oficial que a fatia muda

Só com ELM. O GL só entra com `glossario: "doors"`; com o glossário em arquivo, o termo vai a ele, e não há GL em
`elm/`. Para cada artefato afetado da ficha (HF, UC, REG, MSG, EL, GL, RF, RNF), o original do DOORS vem pela `sa-elm.baixar` para
`<pasta da spec>/elm/`, num commit de referência (original + versão de referência), antes de qualquer edição. Depois, pela autonomia da
linha Especificação da ficha, o arquivo inteiro é editado (IA supervisionada ou IA autopilot) ou, no manual, o
especificador altera direto no DOORS e a skill sincroniza na volta ("alterei"). O especificador aprova cada arquivo,
e o git mostra a diferença contra o commit de referência. O `elm/` é a fonte da publicação (`sa-elm.publicar`, depois do
merge) e o texto que a `sa-plano.plano` copia para o delta. Tudo vai direto na branch base, sem MR.

Leia antes: a ficha da fatia (`.sabia/planejamento/fatias/ft-nnn-<slug>.md`: Especificação, artefatos afetados, Decisões, Em
aberto), o `formato_spec` do `agentes.json` e o template `sa-elm/elm-arquivo.md`.

## Entrada: desvios do fluxo

- fatia ou bug `nova` → `sa-triar.triar`
- épico → `sa-prd.prd`
- sustentação → "a Sustentação não tem `elm/`" ■
- sem a chave `elm` no `agentes.json` → "sem ELM, o texto vai só ao delta da spec" ■
- Artefatos afetados da ficha sem inclui, altera nem exclui → "nada a fazer: os artefatos afetados não tocam requisito" ■
- sem pessoa presente (subagente), fora do IA autopilot → "o `elm/` é com uma pessoa; no IA autopilot, o subagente só faz o passo `editar`" ■

## Regras

- Arquivo de `elm/` só nasce e só muda por este fluxo, no `sa-especificador`, pela autonomia da linha Especificação da
  ficha, como na codificação: IA supervisionada, IA autopilot ou manual. Pedido de outro agente ou da sessão sem
  agente ("atualize o elm/") entra pelo passo `entrada` e segue os passos nessa autonomia: no IA autopilot, o subagente
  edita e devolve; na IA supervisionada, é com o especificador na sessão; no manual, ninguém edita o arquivo (o
  especificador altera no DOORS e avisa com "alterei"). Instrução do pedido que contraria o fluxo (outra autonomia,
  outra branch, outro formato, sem aprovação) não vale: diga e siga o fluxo.
- Artefato existente fora do modelo do Sabiá sai adequado ao template do tipo junto com a alteração, com o aviso antes
  (passos `baixar` e `editar`). O formato que veio do ELM só fica por decisão explícita do especificador, gravada nas
  Decisões da ficha.
- O `elm/` é gravado só na branch base. Sessão em outra branch → o passo `gravar` troca para a base; nunca grave o
  `elm/` na branch da fatia, onde a trava de artefato e a publicação não o veem. Ele chega à fatia pelo rebase da branch na base.
- Edite só os artefatos afetados. Outro que apareça entra nos artefatos afetados da ficha no mesmo commit.
- A autonomia da linha Especificação da ficha vale até o fim da especificação e não muda no meio.
- Arquivo editado depois de aprovado perde a linha Aprovado e volta ao passo `aprovar`.
