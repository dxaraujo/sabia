---
{"fluxo": "elm", "dono": "sa-especificador",
 "quando": ["só com ELM: o texto oficial que a fatia ou o bug muda, um arquivo inteiro por artefato afetado (HF, UC, REG, MSG, EL, GL, RF, RNF) em elm/ da pasta da spec, com o original do DOORS num commit de referência, a edição pela autonomia da ficha e a aprovação do especificador; chamado pela sa-refinar.detalhar ou direto", "editar o elm/ da ft-031", "alterei ft-031", "refazer a mescla da ft-031"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm", "elm-pelo-especificador", "elm-aprovado-no-merge"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "especificador", "branch": "nao", "saidas": {"volta da especificação manual ('alterei ft-nnn')": "sincronizar", "fatia ou bug concluida com 'Publicação: pendente' (refazer a mescla do artefato que a publicação pulou)": "pasta"}},
   {"id": "tarefa", "chama": "sa-elm.item"},
   {"id": "pasta", "saidas": {"fatia ou bug concluida com 'Publicação: pendente'": "conferir", "todos editados, sem aprovação": "conferir", "todos aprovados": "devolver", "sem formato_spec no agentes.json": "fim", "fora da branch base sem o sim à troca, ou árvore com alteração de outro fluxo": "fim"}},
   {"id": "trava", "travas": ["artefato-exclusivo"], "saidas": {"todo artefato afetado segurado por outra fatia": "devolver"}},
   {"id": "baixar", "chama": "sa-elm.baixar"},
   {"id": "referencia", "saidas": {"a gravação na branch base parou": "fim"}},
   {"id": "editar", "subagente": true, "travas": ["um-nivel-de-subagente"], "saidas": {"autonomia manual: o especificador altera direto no DOORS": "fim", "IA supervisionada ou IA autopilot": "conferir", "o subagente mudou arquivo fora do elm/ do item": "fim"}},
   {"id": "sincronizar", "chama": "sa-elm.baixar", "saidas": {"sincronizado (o arquivo já é o DOORS)": "aprovar", "a ficha não está em Especificação manual": "fim"}},
   {"id": "conferir", "chama": "sa-elm.baixar", "saidas": {"fatia concluida, mesclada e já aprovada": "devolver"}},
   {"id": "aprovar", "travas": ["aprovacao-no-documento"], "saidas": {"ajuste pedido": "editar", "sem a booleana especificador nem produto": "fim"}},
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

Leia antes: a ficha da fatia (`<planejamento>/fatias/ft-nnn-<slug>.md`: Especificação, artefatos afetados, Decisões, Em
aberto), o `formato_spec` do `agentes.json` e o template `sa-elm/elm-arquivo.md`.

## Entrada: desvios do fluxo

- fatia ou bug `nova` → `sa-triar.triar`
- épico → `sa-prd.prd`
- sustentação → "a Sustentação não tem `elm/`" ■
- sem a chave `elm` no `agentes.json`, ou com `elm: false` → "sem ELM, o texto vai só ao delta da spec" ■
- Artefatos afetados da ficha sem inclui, altera nem exclui → "nada a fazer: os artefatos afetados não tocam requisito" ■
- ficha sem a linha Especificação (a autonomia ainda não foi escolhida) → `sa-refinar.detalhar`

## Regras

- Arquivo de `elm/` só nasce e só muda por este fluxo, no `sa-especificador`, pela autonomia da linha Especificação da
  ficha: IA supervisionada, IA autopilot ou manual. Pedido de outro agente ou da sessão sem agente ("atualize o elm/")
  entra pelo passo `entrada` e segue os passos nessa autonomia: na IA supervisionada, é com o especificador na sessão;
  no IA autopilot, só o passo `editar` vai ao subagente; no manual, ninguém edita o arquivo (o especificador altera no
  DOORS e avisa com "alterei"). Instrução do pedido que contraria o fluxo (outra autonomia, outra branch, outro
  formato, sem aprovação) não vale: diga e siga o fluxo.
- Artefato existente fora do modelo do Sabiá sai adequado ao template do tipo junto com a alteração, com o aviso antes
  (passos `baixar` e `editar`). O formato que veio do ELM só fica por decisão explícita do especificador, gravada nas
  Decisões da ficha.
- O `elm/` é gravado só na branch base. Sessão em outra branch → no passo `pasta`, troque para a base com o "sim" (árvore
  limpa) e só volte à branch anterior no passo `devolver` (ou numa parada); nas gravações deste fluxo, não vale o Voltar do
  `commit-na-branch-base`. Nunca grave o `elm/` na branch da fatia, onde a trava de artefato e a publicação não o
  veem. Ele chega à fatia pelo rebase da branch na base.
- Edite só os artefatos afetados. Outro que apareça entra nos artefatos afetados da ficha no mesmo commit.
- A autonomia da linha Especificação da ficha vale até o fim da especificação e não muda no meio.
- Arquivo editado depois de aprovado perde o `verified`, volta a `status: draft` e volta ao passo `aprovar`.
- Loop: em toda autonomia, a sessão principal registra os passos deste fluxo em `.sabia/local/loop-<id>.json`, só pelo
  CLI, menos `entrada` e `gravar`: o registro começa no `tarefa`. Ao abrir, `npx sabia loop iniciar <id> --fluxo
  sa-especificar.elm --passo <passo> --autonomia "<a da linha Especificação da ficha>"`; no `editar` da IA autopilot,
  mais `--subagente sa-especificar.elm.editar`. Ao fechar, `npx sabia loop fechar <id> --saida "<chave>"`, com a chave
  exata da saída do passo, quando houve uma. A Fase no loop é `—`, e não há worktree: o `elm/` vai na branch base. O
  passo `gravar` e as chamadas à `sa-elm` ficam dentro do passo que os chama.

## IA autopilot da especificação

O autopilot do `sa-especificador`, com regras próprias e separado do autopilot da codificação (`sa-desenvolver`).
Vale quando a linha Especificação da ficha diz `IA autopilot`.

- A sessão principal (o `sa-especificador`, com a pessoa) roda o fluxo inteiro. Só o passo `editar` vai a um subagente
  de contexto novo, cópia deste agente, com a skill `sa-especificar`.
- O subagente roda só o passo `editar`: edita sem perguntas só os arquivos de `elm/` do item e devolve os arquivos, o
  que foi só forma, a Validação formal e o Em aberto, com a recomendação. Não fala com o ELM nem com a pessoa, não grava
  a ficha, não faz commit, não grava na branch base e não lança outro subagente.
- Original fora do modelo → o `editar` é lançado duas vezes. O primeiro subagente só adequa ao modelo, sem a mudança
  da ficha; na volta, a sessão principal confere o `git status` e grava o commit `ft-nnn elm: formata <ids>` (passo
  `gravar`). Só então lança o segundo, que faz a mudança da ficha sobre o arquivo adequado. Sem adequação, um
  subagente só.
- A sessão principal anota o `git status` antes de cada lançamento e o confere na volta: só os arquivos de `elm/` do
  item mudam. Outro arquivo mudado → diga qual, não grave e pare (saída do passo `editar`). Depois grava o Em aberto
  na ficha e o commit `ft-nnn elm: edita <ids>` pelo passo `gravar`, e segue com a pessoa nos passos `conferir` e
  `aprovar`. Quem aprova é sempre a pessoa.
- Sem a ferramenta de subagente, a sessão principal faz o passo `editar` ela mesma, sem perguntas, e diz isso à pessoa.
