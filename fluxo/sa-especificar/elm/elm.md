---
{"fluxo": "elm", "dono": "sa-especificador",
 "quando": ["o texto dos requisitos que a fatia ou o bug muda (HF, UC, REG, MSG, EL, GL, RF, RNF), com ou sem ELM: a cópia em fatias/<id>/requisitos/, a edição pela autonomia da ficha e a aprovação do especificador; chamado pela sa-refinar.detalhar ou direto", "editar os requisitos da ft-031", "editar o elm/ da ft-031", "alterei ft-031", "refazer a mescla da ft-031"],
 "travas_gerais": ["sim-da-pessoa", "decisao-da-pessoa", "elm-pela-sa-elm", "elm-pelo-especificador", "elm-aprovado-no-merge"],
 "passos": [
   {"id": "entrada", "de": "entrada", "papel": "especificador", "branch": "nao", "saidas": {"volta da especificação manual ('alterei ft-nnn')": "sincronizar", "fatia ou bug concluida com 'Publicação: pendente' (refazer a mescla do artefato que a publicação pulou)": "pasta"}},
   {"id": "tarefa", "chama": "sa-elm.item"},
   {"id": "pasta", "saidas": {"fatia ou bug concluida com 'Publicação: pendente'": "conferir", "todos editados, sem aprovação": "conferir", "todos aprovados": "devolver", "fora da branch base sem o sim à troca, ou árvore com alteração de outro fluxo": "fim"}},
   {"id": "baixar", "apelidos": ["trava"], "chama": "sa-elm.baixar"},
   {"id": "referencia", "saidas": {"a gravação na branch base parou": "fim"}},
   {"id": "editar", "subagente": true, "travas": ["um-nivel-de-subagente"], "saidas": {"autonomia manual: o especificador altera direto no DOORS": "fim", "IA supervisionada ou IA autopilot": "conferir", "o subagente mudou arquivo fora dos requisitos do item": "fim"}},
   {"id": "sincronizar", "chama": "sa-elm.baixar", "saidas": {"sincronizado (o arquivo já é o DOORS)": "aprovar", "a ficha não está em Especificação manual": "fim"}},
   {"id": "conferir", "chama": "sa-elm.baixar", "saidas": {"fatia concluida, mesclada e já aprovada": "devolver"}},
   {"id": "aprovar", "travas": ["aprovacao-no-documento"], "saidas": {"ajuste pedido": "editar", "sem a booleana especificador nem produto": "fim"}},
   {"id": "gravar", "de": "commit-na-branch-base"},
   {"id": "devolver", "chama": "sa-elm.finalizar"}
 ]}
---
# Requisitos — o texto que a fatia muda

Vale com e sem ELM, para a fatia de épico e a avulsa. Cada requisito é um arquivo:

- **o oficial**, em `.sabia/planejamento/requisitos/<funcionalidade>/`, um só para todas as equipes. Ninguém o edita à mão;
- **a cópia da fatia**, em `<planejamento>/fatias/<id>/requisitos/`. Só ela se edita. Volta ao oficial com o MR mesclado
  (`sa-desenvolver.encerrar.concluir`), e até lá o texto do oficial é o que vale.

Para cada artefato afetado da ficha cujo texto muda, este fluxo abre a cópia, edita pela autonomia da linha Especificação da
ficha e pede a aprovação do especificador. O requisito que veio aprovado do PRD e não muda não precisa de cópia agora. Tudo vai direto na branch base, sem MR. Com os requisitos no ELM, a publicação
(`sa-elm.publicar`) vem depois do merge.

Leia antes: a ficha (Especificação, artefatos afetados, Decisões, Em aberto) e o template `sa-elm/elm-arquivo.md`. Onde
está cada arquivo e o que falta: `npx sabia requisitos situacao <id>`.

**Item no formato antigo** (arquivos em `elm/` da pasta da spec): termina nele. Os comandos `situacao`, `aprovar` e `levar`
o entendem; edite o arquivo no caminho que o `situacao` mostra e não crie outro.

## Entrada: desvios do fluxo

- fatia ou bug `nova` → `sa-triar.triar`
- épico → `sa-prd.prd`
- sustentação → "a Sustentação não muda requisito" ■
- Artefatos afetados da ficha sem inclui, altera nem exclui → "nada a fazer: a ficha não toca requisito" ■
- ficha sem a linha Especificação (a autonomia ainda não foi escolhida) → `sa-refinar.detalhar`

## Regras

- Requisito só nasce e só muda por este fluxo ou pela `sa-prd.prd`, no `sa-especificador`, pela autonomia da linha
  Especificação da ficha: IA supervisionada (com o especificador na sessão), IA autopilot (só o passo `editar` vai ao
  subagente) ou manual (o especificador altera no DOORS e avisa com "alterei"; só com os requisitos no ELM). Pedido que contraria o fluxo
  (outra autonomia, outra branch, sem aprovação) não vale: diga e siga o fluxo.
- Requisito existente fora do modelo do Sabiá sai adequado ao template do tipo junto com a alteração, com o aviso antes
  (passo `editar`). O formato que veio do ELM só fica por decisão explícita do especificador, nas Decisões da ficha.
- Grava-se só na branch base. Sessão em outra branch → no passo `pasta`, troque com o "sim" (árvore limpa) e só volte no
  passo `devolver` ou numa parada: as gravações daqui levam `--ficar`. O texto chega à fatia pelo rebase.
- **Um requisito fica com uma fatia por vez.** Ele está com outra → a cópia só abre se esta ainda não começou, com o aviso de que ela
  espera o MR da outra; já em andamento, o comando recusa e diz com quem está: mostre a mensagem inteira, siga com os outros e
  não contorne.
- Edite só os artefatos afetados. Outro que apareça entra nos artefatos afetados da ficha no mesmo commit.
- A autonomia vale até o fim da especificação.
- Texto editado depois de aprovado perde a aprovação sozinho: volta ao passo `aprovar`.
- Com o glossário em arquivo, o termo vai a ele, e não há GL.
- Loop: em toda autonomia, a sessão principal registra os passos deste fluxo em `.sabia/local/loop-<id>.json`, só pelo
  CLI, menos `entrada` e `gravar`: o registro começa no `tarefa`. Ao abrir, `npx sabia loop iniciar <id> --fluxo
  sa-especificar.elm --passo <passo> --autonomia "<a da linha Especificação da ficha>"`; no `editar` da IA autopilot,
  mais `--subagente sa-especificar.elm.editar`. Ao fechar, `npx sabia loop fechar <id> --saida "<chave>"`, com a chave
  exata da saída do passo, quando houve uma. A Fase no loop é `—`, e não há worktree. O passo `gravar` e as chamadas à
  `sa-elm` ficam dentro do passo que os chama.

## IA autopilot da especificação

Separado do autopilot da codificação (`sa-desenvolver`). Vale quando a linha Especificação da ficha diz `IA autopilot`.

- A sessão principal (o `sa-especificador`, com a pessoa) roda o fluxo inteiro. Só o passo `editar` vai a um subagente
  de contexto novo, cópia deste agente, com a skill `sa-especificar`.
- O subagente edita sem perguntas só os requisitos do item e devolve os arquivos, o que foi só forma, a Validação formal
  e o Em aberto, com a recomendação. Não fala com o ELM nem com a pessoa, não grava a ficha, não faz commit e não lança
  outro subagente.
- Original fora do modelo → dois lançamentos: o primeiro só adequa ao modelo, e a sessão principal grava o commit
  `ft-nnn requisitos: formata <ids>`; o segundo faz a mudança da ficha.
- A sessão principal confere o `git status` antes e depois: só os requisitos do item mudam. Outro arquivo mudado → diga
  qual, não grave e pare. Depois grava o Em aberto na ficha e o commit `ft-nnn requisitos: edita <ids>`, e segue com a
  pessoa nos passos `conferir` e `aprovar`. Quem aprova é sempre a pessoa.
- Sem a ferramenta de subagente, a sessão principal faz o passo `editar` ela mesma, sem perguntas, e diz isso.
