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
     `regras` da ficha, `arquivos.mjs:41`). O título da REG: ver a pergunta E3-B (PERG:64 diz que o agente o escreve e a CLI o
     recebe pronto, mas o rascunho não tem onde). Regra citada por duas fatias: fica na REG da primeira (ordem do rascunho) e a segunda a cita (`altera`).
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

- **Existe:** o "Não vai" com motivo obrigatório (`cli/acoes/projeto-do-rascunho/rascunho.mjs:77`)
  e o descarte proposto não vira "não vai" sozinho (`reversa.mjs:571` no PM; hoje a conferência do item 18 da entrega 2).
- **Falta:** só garantir que a lista do R1 tira as regras de `r.fora` e de `ext.descartadas`. Teste negativo no "a extração vira
  projeto" (`MUL-03`, que está no "Não vai" da fixture, não aparece em nenhum requisito).

## R9. O refinamento completa, não cria (PM:276)

- **Existe:** `fluxo/sa-refinar/detalhar/passos/artefatos.md:22-28` (o Novo pelo `requisitos novo … --item`; "Na fatia de épico, ele
  já está no oficial … só cite") e `fluxo/sa-refinar/regras.md:13-14` ("regra ou fluxo sem requisito no ELM entra … como `inclui`");
  `fluxo/sa-refinar/detalhar/passos/ficha.md:14` (a ficha migrada já vem com as regras). A cópia sai pelo `requisitos abrir`
  (`requisitos.mjs:485-505`) ou no `reservar`, quando a fatia começa (`:507-527`, já copia do oficial o que a ficha `altera`).
- **Falta (só fluxo):**
  1. `artefatos.md`: com a `migration/` (a ficha tem `tipo_fatia`), os `artefatos_afetados` já vêm da montagem com `altera`: não
     crie de novo; o que a extração não tinha entra pelo `requisitos novo … --item` (o `inclui` só para ele).
  2. `regras.md:13-14`: o "requisito não documentado como `inclui`" vale fora da `migration/`; com ela, o requisito já existe no
     oficial (`altera`).
  3. a cópia: não pedir `abrir` no refinamento (a fatia não começou); o `reservar` copia ao começar. Dizer isso no `artefatos.md`.
  - Prova: `sabia fluxos` (a conferência dos passos) e um teste em `requisitos.test.mjs` de que o `reservar` de uma fatia com `altera`
    de um oficial `em-analise` copia (se já não houver; o de `:53` usa `aprovado`).

## R10. Os cenários vêm dos `.feature` da `migration/` (PM:284)

- **Existe (entrega 2, passo 8b):** `featureDaFatia` (`cli/migracao/fatias.mjs`) e `daFatiaMigrada` (`arquivos.mjs:28-42`) gravam o
  `.feature` da fatia com os cenários inteiros, `@CT-nnn` e `@paridade:`; `cenarios` na ficha; `fluxo/sa-refinar/detalhar/passos/
  cenarios.md:16-18` diz para não os dividir nem renumerar. O delta liga cada requisito aos cenários que o citam
  (`requisitos.mjs:694`, `cita`, `:652`: pelo **id do requisito** no título/tag/passos do cenário).
- **Falta:**
  1. "ao lado do RF que cobrem": o cenário cita o id da **regra** (`EMP-03`), não o do requisito (`REG-emprestimo-01`); o `cita` do
     delta não acha, e cai no "sem os meus, todos" (`(meus.length ? meus : cts)`, `:694`). Para ligar, o delta (ou a gravação)
     precisa saber as regras de cada REG: pelo `sources` (R4). Proposta: `cita` aceita também os ids das `fontes` do requisito
     (`§ <id>`). Teste em `requisitos.test.mjs`: delta de uma fatia com duas REG põe em cada uma só os cenários das regras dela.
  2. os critérios do `requirements.md` e o `edge-cases.md` não entram: já é assim (só `regra.cenarios`); teste existente basta.

## R11. O design vem da arquitetura alvo (PM:285)

- **Existe:** `lerAlvo` lê `target_architecture.md` (contextos, Componentes/"Local no alvo"), `topology_decision.md` (Mapeamento) e
  `target_screens.md` (`cli/migracao/alvo.mjs:77-99`), e dá o `onde` por unit; o `reversa migracao` os mostra. O `sa-plano` pesquisa
  pelo `spec-impact-matrix.md` e `adrs/` (`fluxo/sa-plano/plano/passos/pesquisa.md:14-15`); a tabela de leitura em
  `skills/sabia/references/reversa.md:52-58` (a referência do PM, `cli/framework/skills/…`, é hoje `skills/sabia/references/reversa.md`).
  O `design.md` existe só no completo do OpenSpec e no Kiro (`escrever.md:12-16`).
- **Falta (só fluxo e template):**
  1. `pesquisa.md:14-15`: com a `migration/` (a ficha tem `tipo_fatia`), peça os componentes e o "Local no alvo" do
     `target_architecture.md`, o Mapeamento do `topology_decision.md`, o `target_data_model.md`, o `target_screens.md`, o
     `contracts.md` e o `openapi/` da unit; o `design.md` e o `tasks.md` da unit só para consulta.
  2. `escrever.md` e `template/sa-plano/spec-kiro.md:86` / `spec-openspec.md:82`: o design parte deles, com a origem citada
     (`migration/target_architecture.md § <componente>`).
  3. `skills/sabia/references/reversa.md:58` (linha do `sa-plano.plano`): somar os arquivos da `migration/`, e a exceção da `:44-46`.
  - Prova: `sabia fluxos` e o teste dos templates (os que existem para `spec-*.md`).

## R12. As tarefas não partem do `tasks.md` da unit (PM:286)

- **Existe:** o `tasks.md` da spec sai do design (`fluxo/sa-plano/plano/passos/escrever.md:24-26`); o `tasks.md` da unit não é
  fonte (`skills/sabia/references/reversa.md:44`).
- **Falta:** uma linha no `escrever.md` (com a `migration/`, o `tasks.md` da unit é só consulta). Vai no mesmo commit do R11.

## R13. O que fica de fora continua citado (PM:287)

- **Existe:** nenhum fluxo cita o `legacy-mapping.md` nem o `risk_register.md` no plano (grep em `fluxo/`: nada); a pesquisa lê o
  `legacy-mapping.md` da unit pela tabela da referência (`reversa.md:52`).
- **Falta:** no `pesquisa.md` (R11), a lista por caminho: `<unit>/legacy-mapping.md`, `traceability/`, `migration/risk_register.md`,
  como referência da pesquisa. Mesmo commit do R11.

## R14. A fatia P migrada (PM:288; DEC)

- **Decidido (DEC):** a P migrada segue a trilha `rapida` (proposal, delta e tasks), sem design; o R14 vale só para o design.
- **Existe:** `fluxo/sa-desenvolver/iniciar/passos/assumir.md:24-27` (`trivial` nunca com artefatos afetados; `rapida` com eles; P
  em ambas); a matriz `escrever.md:12-16` (OpenSpec rápida: `proposal.md` + delta + `tasks.md`, sem `design.md`;
  `spec-openspec.md:44`, as Decisões técnicas no fim do proposal).
- **Falta:**
  1. `assumir.md`: com a `migration/` (a ficha tem `tipo_fatia`), a P vai na `rapida` (ela sempre tem `altera`, R5), nunca `trivial`.
  2. `escrever.md`/`pesquisa.md`: na P migrada, sem o design pela arquitetura alvo (o R11 só no completo).
  3. no Kiro, a rápida é Quick Spec com `design.md` (`escrever.md:14`; `template/sa-plano/spec-kiro.md:86` "completo e Quick
     Spec"): ver a pergunta E3-E.

## Ordem sugerida dos passos

Cada linha é um commit ("3.9.4, entrega 3: …"), com o teste que prova e `npm test` em `cli/` verde. Os passos 4 a 6 dependem das
respostas E3-A a E3-D; os outros, não.

1. Leitura: o RF só da seção "Requisitos Funcionais", fora "Só no cálculo antigo" (item 8) — `reversa.test.mjs`.
2. `requisitos.mjs`: a numeração do id exportada (`proximoId(raiz, sigla, func)`, usada pelo `novo` e pela montagem) e o
   `--fonte` repetível no `novo` (R1, R3, R4) — `requisitos.test.mjs`.
3. `projeto-do-rascunho/requisitos.mjs`, puro: `requisitosDaMigracao(c)` → [{ id, tipo, titulo, funcionalidade, corpo, sources,
   situacao, verified, fatias }]: REG por grupo de regras 🟢 sem decisão aberta de cada fatia; RF das units que migram, com o item da
   REG que cita; sem "Não vai", descartadas, 🟡, 🔴, HF, UC (item 8, R1, R2, R3, R4, R8) — `projeto-do-rascunho.test.mjs`.
4. O "Já existe" na mesma lista: REG `implementado` com `verified` da linha, sem fatia; o RF todo no "Já existe" também (R7) —
   idem.
5. `requisitosAfetados` na migração: `altera` em toda fatia que toca a REG/RF, pela lista do passo 3 (R5) —
   `projeto-do-rascunho.test.mjs` e o "a extração vira projeto" (`reversa.test.mjs`).
6. A gravação: os arquivos no oficial (`requisitos/<unit>/`) e, com `formato_spec: openspec`, a spec base
   `openspec/specs/<unit>/spec.md`; o `escrever` aceita caminhos da raiz (R1, R6) — `reversa.test.mjs` (`requisitos situacao`
   mostra "falta aprovar"; "Fatias sem requisito" só as sem regra), e um teste com o `openspec` real se ele existir na máquina
   (como os de `validar_spec`), senão só o formato.
7. O delta liga o cenário ao requisito pelas `fontes` (os ids de regra do `sources`) (R10) — `requisitos.test.mjs`.
8. `cobertura.md`: a tabela "Candidato a RNF" (gravação e leitura) e a conferência do descarte sem motivo (R2) — `reversa.test.mjs`.
9. Fluxos e textos: `fluxo/travas.json:15` (a gravação da migração), `sa-prd/prd/passos/aprovar.md:19`, `sa-planejamento/projeto/
   passos/cronograma.md` (o lote de aprovação), `refazer.md:11-13` e `origem-reversa.md:33` (a 🟡/🔴 vira REG na resposta),
   `sa-refinar/detalhar/passos/artefatos.md` e `sa-refinar/regras.md:13-14` (R9), `template/sa-planejamento/projeto.md` (R3, R6, R7,
   RNF) — `sabia fluxos`/os testes de fluxo.
10. Fluxos do plano: `sa-plano/plano/passos/pesquisa.md` e `escrever.md`, `template/sa-plano/spec-kiro.md` e `spec-openspec.md`,
    `skills/sabia/references/reversa.md:44-58` (R11, R12, R13), `sa-desenvolver/iniciar/passos/assumir.md:24-27` (R14).

## Perguntas (o que nem o plano, nem as decisões, nem o código respondem)

- **E3-A (o cenário na spec base).** Teste meu (OpenSpec 2.2.0): requisito da spec base sem `#### Scenario` faz o `archive` de
  qualquer fatia daquela unit recusar ("Requirement must have at least one scenario"), e a montagem grava todos os RF/REG da unit.
  - A. Cada requisito da base leva os cenários de `parity_tests/` das suas regras (`regra.cenarios`), e, sem nenhum, um cenário-
    marcador como o `passosDoOpenSpec` já faz (`requisitos.mjs:679`: "Quando <título> / Então conforme o requisito").
  - B. Só o marcador em todos (a base é provisória; a fatia o troca no MODIFIED).
  - C. A spec base só recebe o requisito quando uma fatia o toca pela primeira vez (ADDED nessa fatia), contra a DEC do `altera` em
    toda fatia.
- **E3-B (o título e o corpo da REG).** DEC: o assunto é o grupo de regras da fatia; PERG:64: "o agente o escreve, a CLI recebe
  pronto"; mas o rascunho (`rascunho.mjs:19`) não tem onde o agente diga o título nem a divisão por bloco (Validação, Cálculo…).
  - A. A REG leva o título da fatia e um bloco só, as regras como R1…Rn com o texto inteiro; o especificador ajusta antes de aprovar.
  - B. Uma tabela nova no rascunho ("Requisitos": Fatia | Título da REG | Regras), escrita pelo agente; sem ela, A.
- **E3-C (o "Já existe" agrupado).** Uma REG por linha da tabela "Já existe" (título pelo `Onde`? pelo texto da primeira regra?) ou
  as regras do "Já existe" juntam-se às REG das fatias da mesma unit? Opções: A. uma por linha, título = texto da primeira regra
  (a linha é o grupo que a pessoa aprovou junto, `projeto.md:85`); B. uma por unit ("<unit>: já existe").
- **E3-D ("Já existe" sem aprovador).** PM:274 manda `em-analise` com aviso; o template e a gravação (`projeto.md:85-86`,
  `arquivos.mjs:98`) preenchem o "Aprovado por" com quem grava. A. Vale o template: quem grava é o aprovador, sempre `implementado`
  (o aviso só no `cobertura.md` editado à mão); B. a linha sem "Aprovado por" no rascunho nasce `em-analise` (o `assinado` deixa de
  preencher o `por` na migração).
- **E3-E (P migrada no Kiro).** A rápida do Kiro é Quick Spec, com `design.md` (`escrever.md:14`). A. No Kiro a P migrada faz o
  Quick Spec sem `design.md` (exceção nova); B. no Kiro, o `design.md` da Quick Spec fica, curto, sem a arquitetura alvo (o R14
  "sem design" vale só no OpenSpec, onde a rápida já não tem).

- **E3-F (passo 6, 30/12):** o OpenSpec 2.2.0 (`validate --strict` e `archive`) recusa o MODIFIED que omite um cenário que a spec base
  já tem para o requisito (pelo nome do `#### Scenario:`). A spec base nasce com os cenários de `parity_tests/` sem `CT-nnn` (ou o
  marcador, com o título do requisito); o delta da fatia (`requisitos delta`) põe os do `.feature` da fatia, com `CT-nnn`. Opções:
  (a) o delta repete, em cada MODIFIED, os cenários da base que faltam (lidos de `openspec/specs/<func>/spec.md`), com o nome de lá;
  (b) a spec base nasce com os nomes que o delta vai usar (o `CT-nnn` da fatia que leva a regra), e o marcador sai na primeira fatia
  (o delta repete o marcador, ou a opção a só para ele); (c) o marcador e os cenários da base, só o título, sem `CT-`, e o delta
  sem o prefixo `CT-` no nome. Teste à mão: com os mesmos nomes nos dois, `--strict` passa e o `archive` dá "~ 2 modified".
