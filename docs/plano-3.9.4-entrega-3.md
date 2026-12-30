# 3.9.4, entrega 3: os requisitos nascem na montagem (item 8 e Anexo R1 a R14)

Item 8 e Anexo (R1 a R14) de `docs/planejamento-da-migracao.md` (PM), com os fatos de `docs/plano-3.9.4-entregas-3-a-5-perguntas.md`
(PERG) e as decisões de `docs/plano-3.9.4-decisoes.md` (DEC, a seção "Entrega 3 e o código morto" e as gerais). Levantamento na
branch `v3.9.4` depois da entrega 2 (`36b8fa00`). Só levantamento: nenhum código mudou.

## O caminho de hoje, em resumo

- `cli/acoes/projeto-do-rascunho.mjs:33`: com a extração, `requisitos: []` (não procura nem cria requisito); fora dela,
  `requisitosAbertos` (`projeto-do-rascunho/requisitos.mjs:6-8`).
- `projeto-do-rascunho/requisitos.mjs:17-21` `requisitosAfetados`: a primeira fatia que cita o id na Fonte/título `inclui`, a seguinte
  `altera`; gravado na ficha em `arquivos.mjs:85` (`artefatos_afetados`).
- `cli/requisitos/requisitos.mjs:467-477` `novo`: sem `--item`, grava no oficial `.sabia/planejamento/requisitos/<func>/`, `em-analise`,
  `draft`; um `sources` só, do `--arquivo`. `aprovar` (`:533-555`) grava `verified` de quem está na sessão; `--implementado` dá
  `situacao: implementado` (`:551`).
- `requisitos.mjs:681-702` `delta`: o delta OpenSpec por funcionalidade, ADDED/MODIFIED/REMOVED pela `acao`; cada requisito leva os
  cenários do `.feature` da fatia que o citam.
- `cli/migracao/reversa.mjs:410-428`: `unit.requisitos` ({ id `<unit>/RF-nn`, texto, prioridade, criterio }), `unit.rnf`, e o
  `apelidos` do RF pela coluna Origem.
- Princípio mantido: **o agente monta, o CLI confere e grava** (como na entrega 2).

## Item 8. Todos os RF da unit nascem na leitura (PM:84)

- **Existe:** a leitura dos RF, `cli/migracao/reversa.mjs:424-428` (`unit.requisitos`, tabela com `RF-` e coluna Requisito, em qualquer
  seção; a Origem vira `apelidos`); `unit.rnf` (`:414-417`). O épico do contexto da unit: `epicoDaFonte` (`cli/migracao/alvo.mjs:147`)
  e `epicosDoAlvo` (`alvo.mjs:126-139`).
- **Falta:**
  1. o RF só da seção "Requisitos Funcionais": hoje a linha `RF-` entra de qualquer seção. O "Só no cálculo antigo" (PM:55) fica fora
     pelo título da seção (PERG: o modelo do Reversa não tem a seção; só pelo título). Teste em `reversa.test.mjs` (uma tabela `RF-`
     sob "Só no cálculo antigo" não vira `unit.requisitos`).
  2. "de cada unit com regra que migra": filtro das units com regra viva em `ext.regras` (o mesmo `vivas` de `epicosDoAlvo`).
  3. a ligação do RF à fatia pelo id de regra citado no texto ou na Origem (é o R2/R5); o RF que não cita fica só no épico.
  4. a criação (R1) e o RNF como candidato (R2).
- Não é pergunta: o "nasce no épico" é o épico do contexto por referência (a unit e a Fonte); o arquivo nasce no oficial (DEC).

## R1. Os requisitos nascem na montagem (PM:262)

- **Existe:** `projetoDoRascunho` (`cli/acoes/projeto-do-rascunho.mjs:55-72`): `arquivosDoProjeto` (`arquivos.mjs:109-117`) e
  `escrever` (`projeto-do-rascunho.mjs:37-40`) gravam tudo no planejamento; o `mapaDoProjeto` depois. O `novo` do requisito
  (`requisitos.mjs:467-477`) grava fora do planejamento da equipe (`.sabia/planejamento/requisitos/<func>/`, `OFICIAL`,
  `requisitos.mjs:23`) e numera pelo maior id existente (`:472-473`). A spec base no formato OpenSpec já é escrita no exemplo
  (`cli/exemplos.mjs:142`: `# <slug> Specification`, `## Purpose`, `## Requirements`).
- **Decidido (DEC):** nasce no oficial `requisitos/<unit>/`, `em-analise`; com o `altera` em toda fatia, também na spec base
  `openspec/specs/<unit>/spec.md` (o archive recusa MODIFIED fora dela, PERG:6-20).
- **Falta:**
  1. uma função pura que, da extração e do rascunho, monte a lista de requisitos a criar: [{ tipo, titulo, funcionalidade (unit),
     corpo, sources, situacao, verified?, fatias }]. Lugar: `cli/acoes/projeto-do-rascunho/requisitos.mjs` (já é a etapa dos
     requisitos). O `escrever` só escreve dentro do `plan`: os requisitos e a spec base têm caminho da raiz; o `arquivosDoProjeto`
     ganha um segundo conjunto (da raiz) ou o `escrever` aceita caminhos fora do `plan`.
  2. numerar os ids na montagem (`RF-<unit>-nn`, `REG-<unit>-nn`) antes das fichas, para o `artefatos_afetados` citar o id. Reusar a
     regra do `novo` (`requisitos.mjs:472-473`) exportando a numeração (hoje interna): um uso no `novo`, outro na montagem.
  3. a spec base: só com `formato_spec: openspec` (`cli/instalacao/agentes.mjs:38`); no Kiro, nada (o Kiro não arquiva).
     **Fato novo (teste meu, 30/12, OpenSpec 2.2.0, pasta `…/opencode/os2`):** a spec base com um requisito **sem** `#### Scenario`
     faz o `archive` da fatia recusar ("Validation errors in rebuilt spec … Requirement must have at least one scenario. Aborted"),
     mesmo com o MODIFIED trazendo o cenário daquele requisito, porque os outros da base continuam sem. Com todos os da base com
     cenário, o MODIFIED passa (`~ 1 modified`). Logo, cada requisito gravado na spec base leva pelo menos um cenário: ver a
     pergunta E3-A no fim.
  4. a trava `elm-pelo-especificador` (`fluxo/travas.json:15`): o texto passa a admitir a gravação do `sabia projeto` na migração
     (PM:316). Hoje o `sa-planejamento.projeto` nem a lista (`fluxo/sa-planejamento/projeto/projeto.md:4`): muda só o texto da trava.
  5. o projeto já gravado: o agente pergunta e decide (DEC); o CLI não muda nada sozinho (o `cronograma.md` existente já recusa
     refazer, `projeto-do-rascunho.mjs:27`).

## R2. RF e REG separados; RNF candidato; sem HF nem UC (PM:263-269)

- **Existe:** `TIPOS_REQ` (`requisitos.mjs:24`); `template/requisitos/template-rf.md:9-21` ("O sistema deve…", item com
  `REG-<id> <título>`, `sources`); `template-reg.md:9-40` (tabela `N | Condição | O que acontece`, blocos Validação/Cálculo/…); o
  `documentar` junta por assunto (`fluxo/sa-especificar/documentar/passos/escrever.md:10-19`, um `sources` por condição).
  `unit.requisitos[].texto` é a frase do RF; `apelidos` liga `<unit>/RF-nn` às regras da Origem (`reversa.mjs:427-428`).
- **Decidido (DEC):** título e funcionalidade da extração; a REG é uma por grupo de regras de uma mesma fatia (o contexto), unit =
  funcionalidade; o candidato a RNF numa tabela do `cobertura.md` (o descartado fica, com o motivo).
- **Falta:**
  1. o corpo do RF: "O sistema deve <texto do RF>." e um item por REG que ele cita (`REG-<unit>-nn <título>`); `sources` com
     `<unit>/requirements.md § RF-nn`. A ligação RF→regra: os ids citados no texto do RF (`idsDoTexto`, `reversa.mjs:28`) e a Origem
     (`apelidos`).
  2. o corpo da REG: as regras do grupo como R1…Rn, no bloco `**Validação:**` (o texto inteiro da regra como Condição, "O que
     acontece" vazio? ver a pergunta E3-B), um `sources` por condição, na ordem (`<unit>/requirements.md § <id>`, como a `fonte` das
     `regras` da ficha, `arquivos.mjs:41`). O título da REG: o título da fatia (o grupo é o da fatia; o título já diz o
     comportamento, item 12). Regra citada por duas fatias: fica na REG da primeira (ordem do rascunho) e a segunda a cita (`altera`).
  3. o RNF: `textoDaCobertura` (`reversa.mjs:540-543`) e `lerPartes` (`:558-566`) ganham a tabela "Candidato a RNF" (colunas
     `Candidato a RNF | Unit | Tipo | Evidência | Decisão | Motivo | Por | Em`), gravada com os `unit.rnf` das units que migram;
     aceito, o agente roda `requisitos novo RNF` sem `--item` (`em-analise`); descartado, `Motivo` obrigatório (conferência na
     `coberturaDoProjeto`, `reversa.mjs:578-597`, como o "já existe sem quem aprovou", `:595-596`). Nomes das colunas: escolha minha,
     no estilo da "Não vai".
  4. nenhuma HF nem UC: nada a fazer, só o teste que confirma.

## R3. Só as 🟢 viram REG; a 🟡 e a 🔴 depois (PM:270)

- **Existe:** `regra.cor` (`reversa.mjs:381`); a 🟡 é "a confirmar" no mapa (`cli/migracao/mapa.mjs:92`) e aviso na cobertura
  (`inferidas`, `reversa.mjs:522`, `avisosDaCobertura` `:532`); a 🔴 é pergunta com dono que segura a fatia (`perguntasComPrazo`,
  `arquivos.mjs`; `errosDaCobertura` `reversa.mjs:528-531`). A Resposta vai à coluna do `cobertura.md` (`refazer.md:11-13`).
- **Decidido (DEC):** a 🟡 confirmada e a 🔴 respondida viram REG na hora da resposta, com a origem em `sources`.
- **Falta:**
  1. na montagem, o filtro `cor === "🟢"` e sem `decisao.aberta` para a REG (a regra 🟢 com decisão humana pendente: fica fora até a
     resposta, como a 🔴; é a "regra pendente" da DEC, que conta no burn-up mas não vira REG).
  2. no fluxo (sem CLI novo): `fluxo/sa-planejamento/projeto/passos/refazer.md:11-13` e `origem-reversa.md:33` dizem: com a resposta
     na coluna Resposta, ou a 🟡 conferida no código, crie a REG pelo `requisitos novo REG … --funcionalidade <unit>` (sem `--item`,
     `em-analise`) com a resposta ou o `arquivo:linha` em `sources`, e a cite na ficha da fatia com `altera` (a fatia ainda não
     começou: a ficha muda no mesmo commit). Um teste de texto não cabe; a prova é o `sabia fluxos` conferir os passos.
  3. o `novo` aceita só um `sources` (o `--arquivo`): a REG da resposta precisa da origem. Opção mínima: `--fonte <texto>` repetível
     no `novo` (um uso no fluxo, outro na montagem, se a montagem usar o `novo`). Teste em `requisitos.test.mjs`.

## R4. A origem fica no requisito (PM:271)

- **Existe:** `CAMPOS` com `sources` (`requisitos.mjs:28`); `lerRequisito` lê `fontes` (`:75`); a ficha já guarda a `fonte` de cada
  regra como `<unit>/requirements.md § <id>` (`arquivos.mjs:41`).
- **Falta:** gravar `sources` no RF (`[{id: <unit>/requirements.md § RF-nn}]`) e na REG (um por condição, na ordem). Mesmo formato
  da `fonte` da ficha. Teste no "a extração vira projeto" (`reversa.test.mjs`): o RF e a REG lidos por `doOficial` têm as fontes.

## R5. Já ligado à fatia, com `altera` em toda fatia (PM:272; DEC)

- **Existe:** `requisitosCitados` (`projeto-do-rascunho/requisitos.mjs:11-14`) e `requisitosAfetados` (`:17-21`, `inclui` na primeira);
  na migração o `requisitos` do contexto é `[]` (`projeto-do-rascunho.mjs:33`), e por isso nenhuma ficha migrada tem artefato. O
  delta lê a `acao` (`requisitos.mjs:695`); a trava deixa várias fatias com o mesmo requisito, uma ativa por vez (`:126-134`).
- **Falta:**
  1. na migração, a ligação não sai do texto da Fonte (ela cita ids de regra, não de requisito), e sim da lista montada no R1: cada
     fatia cujas `cob.porItem` (`reversa.mjs:515`) tocam regras de uma REG recebe a REG; e o RF que cita uma dessas regras. Sempre
     `acao: altera` (DEC), sem `versao`. `requisitosAfetados` ganha o ramo da migração (recebe os pares já calculados).
  2. o RF que não cita regra que migra não entra em ficha nenhuma (fica só no épico, pela unit).
  3. a fatia de especificação, de fundação, de paridade e de troca: entram só as que têm regra na Fonte (as outras não têm
     requisito; ficam em "Fatias sem requisito" só se não tiverem regra, como diz PM:327).
  - Teste: no "a extração vira projeto", a ficha da fatia de `EMP-03` tem `{ requisito: REG-emprestimo-nn, acao: altera }` e o
    `RF-emprestimo-01`; nenhuma `inclui`; fora da migração, o `inclui` na primeira continua (teste existente).

## R6. Nasce "falta aprovar" (PM:273)

- **Existe:** `novo` sem `--item` grava `situacao: em-analise`, `status: draft`, sem `verified` (`requisitos.mjs:475`); a `situacao`
  mostra "falta aprovar" (`NO_TEXTO`, `:389`); aprova quem tem `especificador` ou `produto` (`quemAprova`, `:450-453`), um a um ou em
  lote pelo item ou pelos ids (`aprovar`, `:533`). O sim do PRD aprova os requisitos da **pasta do épico** (`mudarRequisitos`,
  `:708`); na migração eles estão no oficial, então o sim do PRD da gravação não os toca: nada muda no CLI (PM:317 já cumprido pelo
  lugar). Falta só a nota em `fluxo/sa-prd/prd/passos/aprovar.md:19` ("os requisitos não vão junto; aprova-os o especificador").
- **Falta:** a gravação usar o mesmo frontmatter do `novo` (`em-analise`, `draft`). O lote da aprovação na migração: o
  `documentar/passos/aprovar.md:10-15` ("Aprovo os <n> de uma vez?"), com `requisitos aprovar <ids>` (sem `--implementado`, aqui
  vira `aprovado`, falta implementar, `:551`). Falta dizer isso no fluxo da migração (`fluxo/sa-planejamento/projeto/passos/
  cronograma.md`, depois da gravação). Teste: `requisitos situacao` depois do `projeto --gravar` lista os novos em "falta aprovar".

## R7. "Já existe" nasce aprovado e implementado, sem fatia (PM:274)

- **Existe:** a tabela "Já existe" com `Em` e `Aprovado por` lida (`reversa.mjs:563`); na gravação, a linha sem `Em`/`Aprovado por`
  ganha hoje e quem gravou (`assinado`, `arquivos.mjs:98-100`; o template diz o mesmo, `template/sa-planejamento/projeto.md:85-86`);
  o aviso "já existe sem quem aprovou" só na `coberturaDoProjeto` (`reversa.mjs:595-596`). O `aprovar --implementado` grava
  `verified` de quem está na sessão (`:550`), não de outra pessoa.
- **Falta:**
  1. as regras do "Já existe" viram REG (pelo mesmo agrupamento? a linha da tabela é o grupo natural: uma REG por linha do "Já
     existe", título pelo `Onde`? ver a pergunta E3-C), `situacao: implementado`, `status: stable`, `verified: {by: <Aprovado por>,
     at: <Em>, hash: <marca>}` (`marca`, `requisitos.mjs:63`), sem item; o RF cujas regras estão todas no "Já existe" também.
  2. contradição a resolver: o `assinado` já preenche o `por` com quem grava, então "sem Aprovado por" nunca acontece na gravação; o
     PM:274 pede `em-analise` com aviso. Ver a pergunta E3-D.
  3. o implementado sem fatia e sem código ligado: a `situacao` o marca "sem código ligado" (`SEM_CODIGO`, `:169`, `:378`); o `Onde`
     do "Já existe" é a classe/tabela do destino, que poderia ir ao `codigo` pelo `ligar` (`:201`). Fica fora (o PM não pede).
  4. na spec base do OpenSpec, o "Já existe" entra também (ele é vigente) — com o cenário, ver E3-A.
  - Teste: o "Já existe" com aprovador vira REG `implementado` com `verified.by` da linha, em nenhuma ficha, e fora de "Fatias sem
    requisito" (`fatiasSemRequisito`, `:350-356`, conta só fatias).

## R8. "Não vai" não vira requisito (PM:275)

- **Existe:** o "Não vai" com motivo obrigatório (`rascunho.mjs`; `cli/projeto.mjs:88` no PM é hoje `rascunho.mjs` `errosDoRascunho`)
  e o descarte proposto não vira "não vai" sozinho (`reversa.mjs:571` no PM; hoje a conferência do item 18 da entrega 2).
- **Falta:** só garantir que a lista do R1 tira as regras de `r.fora` e de `ext.descartadas`. Teste negativo no "a extração vira
  projeto" (`MUL-03`, que está no "Não vai" da fixture, não aparece em nenhum requisito).

