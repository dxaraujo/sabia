# 3.9.4, entregas 3 a 5: o que os documentos já respondem e o que resta perguntar (30/12/2026)

Siglas: **PM** = `docs/planejamento-da-migracao.md`; **DEC** = `docs/plano-3.9.4-decisoes.md`; **D266** =
`~/Pessoal/sabia-app/docs/especificacao.md:572` (nº 1 a 17). O que está em DEC não se repete como pergunta.

## O teste pendente: `openspec archive` com MODIFIED de requisito que não está em `openspec/specs/`

OpenSpec 2.2.0 (`~/.local/share/nvm/v24.21.0/bin/openspec`), pasta
`/private/var/folders/cz/7nxmdbyj7_v5xzj0zwmm9x3c0000gn/T/opencode/openspec-teste` (`openspec init --tools none`).

| Caso | Resultado |
|---|---|
| A. MODIFIED, a spec `emprestimo` não existe | `validate --strict` passa ("is valid"), mas avisa: "Archive would refuse this delta". O `archive` recusa: "target spec does not exist; only ADDED requirements are allowed for new specs. MODIFIED and RENAMED operations require an existing spec. Aborted. No files were changed." |
| B. MODIFIED, a spec existe, mas sem esse requisito | Recusa: "emprestimo MODIFIED failed for header "### Requirement: Limite de emprestimos" - not found. Aborted." |
| C. O mesmo delta como ADDED | Aceita: "+ 1", a spec ganha o requisito. |
| D. Depois de C, MODIFIED do mesmo requisito | Aceita: a spec base troca o texto. |
| E. `archive --skip-specs` | Arquiva sem tocar a spec (o MODIFIED inválido passa, e a base não muda). |

**Conclusão (fato):** o `archive` recusa o MODIFIED de requisito que não está na spec base. Vale o ramo já escrito em DEC
("se recusar, a montagem leva os requisitos também à spec base"): a montagem grava cada RF/REG em `openspec/specs/<capability>/spec.md`
(como ADDED já aplicado) antes de qualquer fatia, e a fatia usa MODIFIED. O `validate` não pega o erro; só o `archive`.

## Entrega 3

O item 8 (PM:84) e o Anexo (PM:250-338). Fatos com fonte; pergunta só quando nenhum documento responde e a implementação para.

### Item 8 e R1, os requisitos nascem na montagem

- Fato: todos nascem no `sabia projeto --gravar` (PM:262, DEC "Todos os requisitos nascem na montagem (R1)").
- Fato: o `archive` recusa MODIFIED fora da spec base (o teste acima); a montagem grava cada RF/REG também em
  `openspec/specs/<funcionalidade>/spec.md`. O caminho do delta usa `r.funcionalidade` (`cli/requisitos/requisitos.mjs:686,693`), e a
  funcionalidade é a unit (DEC "a unit é a funcionalidade do id"); logo a spec base é `openspec/specs/<unit>/spec.md`, no formato que o
  `cli/exemplos.mjs:142` já grava (`# <slug> Specification`, `## Purpose`, `## Requirements`).
- Fato: a trava `elm-pelo-especificador` (`fluxo/travas.json:15`) precisa da exceção da gravação (PM:316).
- Fato: o sim do PRD na gravação não aprova os requisitos (PM:317, :330).
- Fato: o RF de "Só no cálculo antigo" se reconhece pelo título da seção (PM:55 a trata como seção do `requirements.md`). O modelo do
  Reversa não tem essa seção (`reversa-writer/references/requirements-template.md:5-58`), nem a fixture (`sabia-exemplos/migracao`): só
  pelo título, sem outro caminho embasado.
- **Pergunta E3-1 (onde o requisito nasce).** PM:264 "Ele nasce no épico do contexto da unit"; mas o épico grava em
  `epicos/<id>/requisitos/` e leva ao oficial com o PRD aprovado (`cli/requisitos/requisitos.mjs:2-3`), e o sim do PRD da migração não
  aprova os requisitos (PM:317).
  - A. No oficial, `requisitos/<unit>/`, `em-analise` (o `requisitos novo` sem `--item`, `requisitos.mjs:474-475`, como o
    `documentar`, `fluxo/sa-especificar/documentar/passos/escrever.md:13`). O `em-analise` do R6 e o `implementado` do R7 só existem no oficial
    (`requisitos.mjs:76`, a `situacao` só com `onde === "oficial"`). O épico fica pela Fonte e pela unit; a fatia abre a cópia.
  - B. Na pasta do épico, `epicos/<id>/requisitos/` (`requisitos.mjs:2-3`, PM:264). Exige separar o `levar` do sim do PRD
    (`fluxo/sa-prd/prd/passos/aprovar.md:13-14`), e a spec base do `openspec` (o teste acima) teria de nascer antes do oficial.

### R2, RF, REG, RNF, HF, UC

- Fato: RF no `template-rf.md` (`template/requisitos/template-rf.md:9-14`), id `RF-<unit>-nn` (`requisitos.mjs:472-473`), título e
  funcionalidade da extração (DEC). A origem em `sources` (R4, `template-rf.md:20`).
- Fato: REG uma por grupo de regras de uma fatia (DEC), condições R1…Rn com um `sources` por condição
  (`documentar/passos/escrever.md:10-19`, `template/requisitos/template-reg.md:9-21`).
- Fato: o RF cita a REG no item (`template-rf.md:12,19`); a ligação sai do id no texto ou da Origem (`apelidos`,
  `cli/migracao/reversa.mjs:426-427`).
- Fato: nenhuma HF, nenhum UC (PM:267-268, D266 nº 10).
- Fato: `unit.rnf` já é lido (`cli/migracao/reversa.mjs:411-414`, RETOMAR:27-28: "aceitar/descartar é a entrega 3").
- **Pergunta E3-2 (onde fica o candidato a RNF até o produto decidir).** Nenhum documento diz o lugar nem o comando.
  - A. Uma tabela no `cobertura.md`, como o "Já existe" e o "Não vai" (`reversa.mjs:528-531`, `textoDaCobertura`); aceito, o agente roda
    `requisitos novo RNF` (`em-analise`, PM:269). O descartado fica na tabela, com o motivo.
  - B. No Em aberto do épico do contexto, como pede a trava para quem não cria requisito (`fluxo/travas.json:15` "os outros registram em
    Em aberto"); aceito, vira RNF. Consequência: o Em aberto não tem campo de descarte com motivo.
- Fato: o título da REG é o nome do assunto, como no `documentar` ("uma REG por contexto (`Validar empréstimo`)",
  `documentar/passos/escrever.md:10-11`), e o assunto é o grupo de regras da fatia (DEC); o agente o escreve, a CLI recebe pronto.

### R3, só as 🟢; a pista e a pergunta depois

- Fato: só a 🟢 vira REG (PM:270, D266 nº 10 "as REG das regras 🟢 que migram"); a 🟡 fica "a confirmar" (`cli/migracao/mapa.mjs:92`).
- Fato: a pergunta respondida vai à coluna Resposta do `cobertura.md` e libera as fatias (`fluxo/sa-planejamento/projeto/passos/refazer.md:11-13`).
- **Pergunta E3-3 (quando a 🟡 confirmada e a 🔴 respondida viram REG).** PM:315 só diz "o fluxo que resolve `PER-nn` e o 'a confirmar'".
  - A. Só quando a extração muda: o `sabia reversa atualizar --gravar` vê a regra 🟢 ou a Resposta e cria a REG (`refazer.md:11-13`;
    PM:296 "O Sabiá continua só lendo a `_reversa_sdd/`"; o `reversa devolver` leva a confirmação ao Reversa, `refazer.md:15-16`).
    Consequência: a regra espera o Reversa.
  - B. Na hora em que a resposta entra na coluna Resposta (`refazer.md:13`) ou a 🟡 é conferida no código
    (`origem-reversa.md:30` "Confira no código do legado antes de pôr num item"), o agente cria a REG, com a resposta ou o
    `arquivo:linha` em `sources` (`documentar/passos/escrever.md:17-18`). Consequência: a REG nasce sem a extração mudar.

### R4, R6, R8

- Fato: `sources` com o id da extração (PM:271; `template-rf.md:20`).
- Fato: tudo `em-analise`, sem `verified` (PM:273; `requisitos.mjs:474-475` já grava `em-analise` e `draft`); aprova quem tem
  `especificador` ou `produto` (`requisitos.mjs:450-453`), um a um ou em lote (`documentar/passos/aprovar.md:12-15`).
- Fato: o "Não vai" não vira requisito (PM:275).

### R5, a ligação com a fatia

- Fato: substituído pela DEC (`altera` em toda fatia, sem `inclui`); o "inclui na primeira" de hoje está em
  `cli/acoes/projeto-do-rascunho/requisitos.mjs:16-20`, que na migração passa a dar sempre `altera`. A pergunta "regra em releases
  diferentes" (PM:336) cai junto. A ligação pela Fonte (`requisitosCitados`, `:11-14`) já existe.

### R7, o "Já existe"

- Fato: REG `implementado`, sem item, com `verified` de quem está no "Aprovado por" e a data do "Em" (PM:274); a leitura do "Aprovado
  por" e do "Em" já existe (`cli/migracao/reversa.mjs:552`). Sem "Aprovado por", `em-analise` com o aviso de `reversa.mjs:529-530`.
- Fato: o `verified` com outro nome que não o da sessão é escrita da gravação (o `aprovar` usa quem está na sessão, `requisitos.mjs:338,342`);
  o PM:274 pede o nome da linha, então a gravação o escreve direto, como o `--implementado`.

### R9, o refinamento completa

- Fato: muda `fluxo/sa-refinar/detalhar/passos/artefatos.md:22-28` e `fluxo/sa-refinar/regras.md:13-14` (hoje: "regra ou fluxo sem
  requisito no ELM entra nos artefatos afetados como `inclui`"); na migração, a cópia sai pelo `requisitos abrir` (`requisitos.mjs:483-490`).

### R10, R11, R12, R13

- Fato: R10 resolvido pela DEC (o cenário copiado inteiro ao `.feature` da fatia, `@CT-nnn` e `@paridade:`; o `.feature` com mais de 12
  se divide, o cenário não). Os critérios do `requirements.md` e o `edge-cases.md` ficam fora (PM:284).
- Fato: R11, o design da spec pelas fontes da `migration/` listadas (PM:285; D266 nº 17 "o design da spec vêm da arquitetura alvo");
  muda `fluxo/sa-plano/plano/passos/pesquisa.md:14-15` e `escrever.md`.
- Fato: R12, as tarefas saem do design da spec, como hoje (PM:286). R13, o resto citado por caminho (PM:287).

### R14, a fatia P sem spec

- **Pergunta E3-4 (a fatia P migrada e a spec).** R14 (PM:288) diz que a P não ganha spec; mas toda fatia migrada tem `altera` (DEC), a
  trilha `trivial` é "nunca com artefatos afetados" (`fluxo/sa-desenvolver/iniciar/passos/assumir.md:24`), e o MODIFIED só chega à spec
  base pelo delta do `openspec/changes/` (`requisitos.mjs:681-684`; o teste acima).
  - A. A P migrada vai na trilha `rapida`: `proposal.md` + delta + `tasks.md` (`fluxo/sa-plano/plano/passos/escrever.md:14`;
    `assumir.md:25` "mudança pequena com artefatos afetados"); o R14 passa a valer só para o design (sem `design.md` pela arquitetura
    alvo). Consequência: muda o texto do R14.
  - B. A P migrada é `trivial`, sem spec (R14 literal); o requisito volta ao oficial pelo `requisitos levar` no MR, sem delta, e a spec
    base do OpenSpec fica com o texto da montagem. Consequência: abre exceção em `assumir.md:24` e a spec base fica para trás.

### O "Em aberto" do anexo (PM:333-337)

- Título e funcionalidade, assunto da REG, projeto já gravado: respondidos na DEC. "Regra em releases diferentes": cai com o `altera` em
  toda fatia (DEC).

### Resumo da entrega 3: o que resta perguntar

E3-1 onde o requisito nasce (oficial ou pasta do épico) · E3-2 onde fica o candidato a RNF · E3-3 quando a 🟡 confirmada e a 🔴
respondida viram REG · E3-4 a fatia P migrada e a spec.
