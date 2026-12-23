---
{"resumo": "Edita o arquivo inteiro pela autonomia da ficha: IA supervisionada com o especificador, IA autopilot num subagente de contexto novo, sem perguntas, que só edita os requisitos do item e devolve, ou manual direto no DOORS (diz e encerra); o existente fora do modelo é avisado e adequado ao template do tipo antes da mudança."}
---
## Entrada

As cópias em `<planejamento>/requisitos/` com commit de referência (ou novas), a ficha (Regras, Cenários, Decisões, Em aberto) e a linha
Especificação da ficha.

## Faça

Tipo com skill de toolkit no seu prompt (sem agente: a seção Tipos com skill de toolkit do `.sabia/sabia.md`) → o
arquivo desse tipo sai pela skill, com o fluxo e o template do tipo; na volta, confira o arquivo pelo template
`sa-elm/elm-arquivo.md`. Os outros tipos seguem o template do tipo (`requisitos/template-hf.md`, `requisitos/template-uc.md`, `requisitos/template-reg.md`,
`requisitos/template-msg.md`, `requisitos/template-el.md`, `requisitos/template-gl.md`, `requisitos/template-rf.md`,
`requisitos/template-rnf.md`).

- **Status.** O arquivo editado passa a `status: draft`; os outros campos do começo são do comando.
- **IA supervisionada.** O especificador edita, com o Dev, o arquivo inteiro no estado depois da mudança. Regra sem
  fonte vai à `sa-entrevistar.entrevistar`, nunca ao texto.
- **IA autopilot.** Este passo roda num subagente de contexto novo, cópia deste agente, com a skill `sa-especificar`,
  pelas regras da IA autopilot da especificação (regras deste fluxo). O subagente edita sem perguntas só os
  requisitos do item; o que não tem fonte volta como Em aberto, com a recomendação. Ele não fala com o ELM nem com a
  pessoa, não grava a ficha, não faz commit e não grava na branch base: devolve os arquivos editados, o que foi só forma,
  o resultado da Validação formal e o Em aberto. A sessão principal confere, grava e segue.
- **Manual** (só com ELM). Não edite. Diga "altere no DOORS `<ids>`; avise com `alterei ft-nnn`" e encerre. Original fora do modelo →
  diga também quais; a adequação, no manual, é do especificador, no DOORS.
- **Exclui.** O texto fica como veio; a ação exclui fica na linha dos artefatos afetados da ficha.
- **Regra por contexto.** A REG é um assunto inteiro, com as condições numeradas. O item mexe em várias REG pequenas do mesmo
  assunto → proponha juntá-las numa só, dizendo quais saem, e só junte com o "sim" do especificador; nunca junte as que o
  item não toca.
- **Texto que veio do código.** O Em aberto traz a alteração pronta, escrita na codificação ou na revisão → use-a, mostre o diff e
  peça a aprovação; não refaça a entrevista.
- **Citar, não copiar.** A HF e o UC citam a regra no passo (`REG-2101`, ou `REG-2101/R3` para uma condição) e nunca repetem
  o texto dela.
- **Altera em requisito existente: adequação ao modelo.** Antes da mudança, em toda sessão de edição e não só na
  primeira, confira o arquivo pelo template do tipo (rótulos, ordem e Checklist) e pelo `sa-elm/elm-arquivo.md`. Fora do
  modelo (rótulos de outro padrão, fluxo sem FA e FE citados no passo, `\*\*` e `\` soltos da conversão do DOORS) → avise
  antes de editar, sem perguntar: "`<id>` está fora do modelo do Sabiá: junto com a alteração, o arquivo sai inteiro no
  template do tipo". Faça a adequação primeiro, num commit só dela (passo `gravar`, commit `ft-nnn requisitos: formata <ids>`):
  o corpo inteiro no template, sem mudar regra, valor nem ator. O que o template pede e o original não tem não é
  inventado, e o trecho que não cabe no template ou que a ficha contradiz não some calado: os dois vão ao Em aberto da
  ficha, com a recomendação. Só depois vem a mudança da ficha, em outro commit. No IA autopilot, o passo vai a dois
  subagentes, um depois do outro: o primeiro só adequa ao modelo e diz o que foi só forma; a sessão principal confere o
  `git status` e grava o commit `formata`; só então o segundo faz a mudança da ficha, e a sessão principal grava o
  commit `edita`.
- **Manter o formato do ELM** só por decisão explícita de quem tem `especificador`, dita para aquele artefato e nunca
  presumida: silêncio, "ok" ao aviso ou pressa não são essa decisão. Ela vira uma linha de Decisões da ficha
  (`D-nn | manter o formato do DOORS em <id> | por quê | quem | quando`) antes da edição. Com a decisão, mude só o
  necessário na forma que veio, sem inventar campo que o original não tem, e tire só o resto de conversão. No IA
  autopilot não há quem decida: sem a linha já gravada na ficha, o subagente adequa.
- **Antes de gravar.** Confira cada arquivo editado pelo Checklist do template do tipo e pelo `sa-elm/elm-arquivo.md` (o
  frontmatter lê como YAML, `draft` sem `verified`, sem resto de conversão); achado de forma, corrija já.
- **Validação formal.** HF, UC e REG têm a seção Validação formal no template do tipo: rode-a item por item em cada
  arquivo editado, com as tabelas que ela pede, e mostre o resultado na sessão antes de gravar (no IA autopilot, o
  subagente o devolve e a sessão principal o mostra). Vale também para o artefato mantido no formato do ELM, pelos ids
  e referências que ele usa. O que pede conteúdo vai ao Em aberto da ficha; nunca crie fluxo, gatilho ou referência
  para fechar a conta.

Cada sessão grava pelo commit direto na branch base (passo `gravar`, commit `ft-nnn requisitos: edita <ids>`) e volta aqui; a
edição pode levar várias sessões. No IA autopilot, quem grava é a sessão principal, depois de conferir o `git status`.

No manual, junto da frase, mostre o link de cada artefato a alterar no DOORS.

## Saída

IA supervisionada ou IA autopilot, edição gravada → passo `conferir`. Manual → o fluxo termina até o "alterei".

## Pare se

- Manual → a frase acima e pare.
- IA autopilot: o subagente mudou arquivo fora dos requisitos do item → diga qual, não grave e pare.
