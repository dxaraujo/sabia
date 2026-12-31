# RETOMAR — 3.9.4 (o planejamento da migração)

- Worktree `~/Pessoal/sabia-394`, branch `v3.9.4`, a partir da `main` `5d069092` (3.9.3, CI verde; o Daniel publica no npm).
- Plano: `docs/planejamento-da-migracao.md`; ajustes da decisão 18: `docs/plano-3.9.4-e-cenarios.md`; decisões: `docs/plano-3.9.4-decisoes.md`.
- Entrega 1 (a leitura): o levantamento do que falta está em `docs/plano-3.9.4-entrega-1.md`.
- Regras: contexto pequeno; leitura longa e implementação por subagente, em passos pequenos, gravando e commitando a cada passo; o 502 da
  API: tentar de novo até cinco vezes e avisar. Commits só no nome do Daniel, sem coautoria. Testes: em `cli/`, `npm test`.

## Como retomar numa sessão nova

1. Leia este arquivo e `docs/plano-3.9.4-instrucoes-agente.md`.
2. `git -C ~/Pessoal/sabia-394 log --oneline -15` e `git status`: o último commit diz o último passo; mudança sem commit é de um passo
   interrompido (confira com `git diff --stat` e rode os testes da parte antes de continuar ou descartar).
3. O próximo passo é o primeiro `[ ]` abaixo. Cada passo marcado tem uma linha com o que mudou e o commit.
4. Lance um subagente por passo (ou dois passos pequenos), com o pedido "siga docs/plano-3.9.4-instrucoes-agente.md" e o texto do passo.
5. Sem pergunta pendente, siga até o fim da 3.9.4 sem parar (pedido do Daniel, 30/12); só pare para uma decisão que nem o plano, nem as
   decisões, nem o código respondem, e pergunte com opções embasadas.
6. No fim de tudo: CHANGELOG da 3.9.4, a versão (só o último número), o merge na `main`, a tag `sabia-3.9.4`, o push, o CI (Linux, macOS,
   Windows) verde, e avisar o Daniel para publicar no npm.

## A sessão principal e os agentes (atualizado a cada agente lançado ou terminado)

Qualquer modelo, noutra sessão, retoma por aqui. Um agente "em curso" que não aparece mais (a sessão caiu) é retomado pelo passo dele no
Andamento: o último commit e a linha "em andamento" dizem onde parou.

| Quando | Agente (sessão) | Tarefa | Situação |
|---|---|---|---|
| 29/12 | ses_d3bd88c82ffesM14kH5Wc0a6Q0 | lacunas da entrega 1 | terminado: `docs/plano-3.9.4-entrega-1.md` |
| 29/12 | ses_d3bd73254ffeNp85zHopOxmFJC, ses_d3b29546bffeYyt8mxDaB6UYrd, ses_d3b1c1929ffeCb7O1W8E61trRr, ses_d3b13ddf4ffe0nWaD2wMGgfG83 | entrega 1, itens 1 e 4 | terminado (`1d65a49d`, `6e5f6a4a`, `6b6ae1d2`) |
| 29/12 | ses_d3b0fc994ffeSJtwehMslfk2a5 | entrega 1, itens 2 e 3 | terminado (`7907edf1`) |
| 30/12 | ses_d3966c7f0ffe1gTqd8PFat6BbZ | entrega 1, perguntas e seções | terminado (`07776326`..`6bc36a19`) |
| 30/12 | ses_d395f4d9cffencsM92zY5PsjzE | entrega 1, item 5 | terminado (`9ded84cc`..`3179b914`) |
| 30/12 | ses_d39536235ffe3mv25ZIlNo2erZ | levantamento da entrega 2 | terminado: `docs/plano-3.9.4-entrega-2.md` |
| 30/12 | ses_d38b969d7ffee7qy31v1J6BZrd | conferência das respostas | terminado: `docs/plano-3.9.4-entrega-2-conferencia.md` |
| 30/12 | ses_d38a89271ffecZhVWoyv89QEwx, ses_d38a89270ffeHBR51zPg1vNWlu | perguntas das entregas 3 a 5 | terminados: `docs/plano-3.9.4-entregas-3-a-5-perguntas.md`, `docs/plano-3.9.4-entregas-4-e-5-perguntas.md` |
| 30/12 | ses_d3863cfd9ffeTY8SsUdjqK6Tv1 | entrega 2, passos 1 e 2 | terminado (`d482de97`, `47d78054`) |
| 30/12 | ses_d385ec3e0ffezKpwMYkt6Kf6TZ | entrega 2, passos 3 e 4 | terminado (`83cc7715`, `2e9b9e1e`) |
| 30/12 | ses_d384e94dfffe7s38i82RB4Obht | entrega 2, passo 5 | terminado (`12bb8756`, `ca44d0f0`), depois de um 502 |
| 30/12 | ses_d3837dc66ffef1a4ROX90MZSNP | entrega 2, passo 6 | terminado (`546c9329`, `d438b7ff`, `d6a17b05`) |
| 30/12 | ses_d38209250ffetXiKO4nn2Zn32z | entrega 2, passo 7a e 7b | terminado (`25a71e60`, `cfec3cd2`), depois de um 502 |
| 30/12 | ses_d380c5236ffe0hUytJUm5fX74A | entrega 2, passos 7c, 7d e 7e (a marca de integração) | terminado (`8a930c37`, `f412a8cc` `cf8377c2`) |
| 30/12 | ses_d37f754a6ffeMEsXo5hbJ4fqyy | entrega 2, passo 8 | terminado (`e74867c9`, `ed9e4f96` `05b88855`) |
| 30/12 | ses_d37e43375ffeYTIqE8K9rEiSJC | entrega 2, passo 9 | terminado (`a36436c4`, `5307ad45`, `e0de0401`, e `465d557b`) |
| 30/12 | ses_d37d815feffe0I6MgygqxaGXL2 | entrega 2, passo 10 | terminado (`46a1fec2`, `192b588e`, `a1545237`, `8b9a9d45`, `3656ec65`) |
| 30/12 | ses_d37b6ec1affeL3B5O6qYtZY70A | entrega 2, passo 11 (e o defeito da Origem em design.md) | terminado (`3eb03eea`, `e99a6cd1`, `36b8fa00`) |
| 30/12 | ses_d37ac8eceffeXo5PTZEfbw4lv9 | levantamento dos passos da entrega 3 | terminado: `docs/plano-3.9.4-entrega-3.md` (`655cc6d5`..`c5ea472e`), depois de um 502; perguntas E3-A a E3-E (respondidas) |
| 30/12 | ses_d372fb5a4fferI4qkBfgEU6KSE | entrega 3, passos 1 e 2 | terminado (`0d8f0513`, `4ffa8f97`) |
| 30/12 | ses_d3728a33affeybzfFf1qCQYcAz | entrega 3, passos 3 e 4 | terminado (`139e548f`, `67f77a72`) |
| 30/12 | ses_d37174741ffekBQzrbyjH6wQDe | entrega 3, passos 5 e 6 | terminado (`cbc60aa7`, `b3af83ce`, `afdefb89`, `aace2884`) |
| 30/12 | ses_d36e27812ffeemOogTWeASnOdX | entrega 3, passos 7 e 8 | terminado (`050108c6`, `e91cdee5`); pergunta E3-G aberta |
| 30/12 | ses_d36d3e8d2ffezVr1HxNjj6G2Qn | entrega 3, E3-G e passos 9 e 10 | terminado (`906a27c0`, `8d374410` `063ac660`) |
| 30/12 | ses_d36ca3ef5ffeBUqH01WKwRSa9t | levantamento dos passos das entregas 4 e 5 | terminado (`fdd474b7`..`d8eeeb23`) |
| 30/12 | ses_d3680d700ffeYu3ejuvcqWUUwg | E4, item 9 | terminado (`460160d4`, `0c2eed6e`, `a3243d8f`, `55b776ca`) |
| 30/12 | ses_d36726169ffeqm4W9lQlaxfoMA | E4, itens 10, 11, 21 e 22 | terminado (03b69dd7, 2f536905, a721e3ca, 24fb7868, 0902c7fe, d34d0bf0, 572e1231, db402c2c e o do item 22, passo 2) |
| 30/12 | ses_d36611e08ffeQW4Qti9dCC7ytn | E5, item 23 (burn-up por cenários) | terminado (`014b260b`, `7e04cc79`, `a80c55b0`, `6fe319b5`, `a0efb608`, `b7fadbf6`, `a2fe8887`) |
| 30/12 | ses_d3643ae4bffeA6bfQjFT22sYy8 | E5, itens 24 e 25 (e a dica e o volta a falhar do 23) | terminado (`16ee750b`, `af6076a5`, `ba732b0b`, `15449c8c`, `94442122`, `d08523fa` `098ec30a`) |
| 30/12 | ses_d362f0b23ffeUGsoiOu2q9pwTJ | E5, itens 26 e 27 (capacidade de revisão; a planilha) | terminado (`aefa1ac6`, `4e89e460`, `c7fec882`, `2c76db14`, `1b9c759c`, `b3da57d1`, `8326ba56`, `f09e1744`) |
| 30/12 | ses_d36224bbbffe239UzraZ8XAv7J | E5, item 28 (o relatório) | terminado (`e2e1db33`, `38baae45`, `5171801a`, `e65f307d` `52f38dad`) |
| 31/12 | (sessão principal) | PR #24 (`v3.9.4` → `main`), CI: run 52891786774 sem falha; o `unidade (macos-latest, 20.12)` travou no `npm test` depois do teste 71 (12:38) até ser cancelado (14:28); local, Node 20.12 no macOS, 653/653 em 43 s; rerun às 14:30; commits locais sem push até o CI fechar | em curso |
| 31/12 | ses_d35eeb3f2ffeg9WJBzngxoFQzv | levantamento da 3.9.5 (skills) em `docs/plano-3.9.5.md` | terminado (`063fb42d`, `8324f7e2`, `678d5c8e`) |
| 31/12 | ses_d33f279adffepyyQoYy5J66u4U | 3.9.5: os casos da avaliação (sabia-revisao, `docs/revisao/avaliacao/`) | terminado (`24424fd8`, `12a8bdef`, na `revisao-estrutural`) |
| 31/12 | ses_d337d5c4fffe0NrBpXX9K8hG06 | 3.9.5: passo 0 (a prova de que o texto lido é o mesmo) e ponto 1 (um fluxo por arquivo), no worktree `~/Pessoal/sabia-395`, branch local `v3.9.5` | terminado (`9842b73b`, `97e84c4e`, `7bb97da1`, `0d7a25db`; caiu uma vez por 502; trilhas −9% a −34%, soma dos 59 fluxos −31%) |
| 31/12 | ses_d33e728cdffe3JEKVAwujwN0c7 | 3.9.5: a avaliação "depois" do ponto 1 (10 × 3, na `revisao-estrutural`) | em curso |
| 31/12 | ses_d33e728cdffe3JEKVAwujwN0c7 | 3.9.5: a rodada "antes" (10 casos × 3) | terminado (`478d2eac`..`908c4f5b`, na `revisao-estrutural`; 105/129 = 81%, média 84% ± 18%; resumo em `docs/revisao/avaliacao/resultados/antes/resumo.md`) |
| 31/12 | ses_d35f349f1ffe2vMICWy07JUn9V | fechamento: CHANGELOG e versão | terminado (`c7f8bd42`) |
| 30/12 | ses_d3680d6ffffeBCkHdHwxWwyOoo | E4, a verificação reforçada (só texto) | terminado (`7373b853`) |

**O prazo da pergunta que segura uma release:** o item 22 (D266 nº 8) diz "a véspera da primeira fatia que ela segura"; segurar a release é
segurar as fatias dela, então o prazo é a véspera da primeira fatia da release no cronograma. Fica para o passo 7 ou 8.

**A sessão principal (30/12):** todas as perguntas que bloqueavam a 3.9.4 foram respondidas e estão em `docs/plano-3.9.4-decisoes.md`; não
há pergunta pendente. O Daniel pediu para seguir sem parar até o fim da 3.9.5 (decisões, "Até onde seguir"), passando pelo fechamento da 3.9.4, só perguntando o que nenhum documento responde. A 3.9.3 está
na `main` com o CI verde, à espera da publicação no npm pelo Daniel.

## Andamento

- [x] Entrega 1, item 1 e 4: com `migration/`, só entra a regra que ela decide migrar, com o id `BR-MIGRAR-nnn` e o da unit; o catálogo da raiz deixa de ser fonte.
  - Parado (29/12): a fixture `EXTRACAO` tem `migration/` e a Origem cita ids que só o catálogo tem; aguarda a resposta do Daniel (fixture, descartadas, catálogo como reserva).
  - fixture reescrita: ver o commit "3.9.4, entrega 1: a extração dos testes no formato do Reversa" (ids das units EMP-nn/MUL-nn, Origem
    `_reversa_sdd/emprestimo/requirements.md § Regras de Negócio · EMP-01`). Perderam o sentido na fixture: "o id curto" (EMP-01 por
    BIB-EMP-01) e a linha da unit sem id que cita o catálogo (`BIB-EMP-01..02`); seguem só em testes próprios, a rever no item 2 e 3.
  - [x] com `migration/`: a descartada sai de `regras` e vai a `descartadas` ({ id, texto, motivo, risco, cor, evidencia, unit, decisao }; o mapa ainda a mostra),
    a pendente fica, a sem decisão sai (`semDecisao` e o aviso com os ids). Falta: o catálogo só como reserva e o `BR-MIGRAR-nnn` como apelido.
  - [x] com `migration/`: o catálogo da raiz só completa (texto, cor, evidência; a unit vem da Origem) a regra que ela cita e não está
    em unit; a só do catálogo e não citada não entra (nem em `semDecisao`). O id é o da unit e o `BR-MIGRAR-nnn` é apelido (testado).
- [x] Entrega 1, item 2 e 3: fora da `migration/`, só o `<unit>/requirements.md` (sem design/tasks/questions dando a unit nem ids soltos; o `deFora` sai).
  O texto com "…" na `migration/` já vinha inteiro da unit (testado).
  - [x] com `migration/`, o `<unit>/questions.md` não é lido (`unit.perguntas` vazio); a fixture ganhou o `migration/ambiguity_log.md`
    com o AMB-001 (a do professor, EMP-04), que tomou o lugar do `emprestimo/Q-01` nos testes do projeto.
- [x] Riscos e Lacunas (com `migration/`): o item que não está no `risk_register.md` nem no `ambiguity_log.md` vira pergunta da unit
  (`<unit>/LAC-nn` pela posição na seção, ou `<unit>/<id do item>`). "Está lá": com id no item, se algum id dele aparece lá (o da ficha
  ou citado); sem id, pelo texto normalizado (sem acento, caixa, pontuação e cor) igual ao título ou à descrição de uma ficha.
- [x] Requisitos Não Funcionais (com `migration/`): cada linha da tabela vira `unit.rnf` ({ id `<unit>/RNF-nn` ou o da linha, texto,
  tipo, evidencia, cor, linha }); só leitura, sem export novo nem consumidor (aceitar/descartar é a entrega 3). Sem `migration/`, não há `rnf`.
- [x] Prioridade (MoSCoW) (com `migration/`): a tabela `Requisito | MoSCoW | Justificativa` do modelo do Reversa (reversa-writer,
  requirements-template.md) vira `unit.moscow` ({ requisito, ids citados, moscow, justificativa, linha }); só leitura.
- [ ] Critérios de Aceitação como seção: pulado. No modelo é um bloco ```gherkin solto (Dado/Quando/Então), sem id nem título de
  cenário; o exemplo (`sabia-exemplos/migracao`) e a fixture não o têm. Falta decidir como separar os cenários e a que regra cada um
  se liga (o plano diz que não citam o id da regra); a coluna "Critério de Aceite" do RF já é lida.
- [ ] Divergências conferidas com o `target_business_rules.md`: pulado. A linha (`| D-01 | observado | Decisão: reproduzir |`) não
  cita o id da regra, e a `migration/` só diz migrar/descartar/humana: dizer que "discordam" pediria ligar a divergência a uma regra
  (pelo texto?) e "reproduzir/corrigir" a "migrar/descartar", o que seria inventar. Hoje a divergência é só mostrada (não é pergunta
  nem aviso). Para o Daniel: a `migration/` cita a divergência (Origem `§ Divergências · D-01`)? e qual decisão discorda de qual?
- [x] Entrega 1, seções do `requirements.md`: resolvido pelos documentos (conferência, 30/12): os Critérios de Aceitação são consulta da fatia
  de especificação, fora da montagem (plano :54, R10 :284); nas Divergências, "se discordarem, vale a `migration/`" (plano :51), só listadas.
- [x] Entrega 1, item 5 (falta só a ordem pelo `handoff.md`, sem formato no modelo): as fontes quando faltam, e a leitura da `migration/` em `cli/migracao/alvo.mjs`.
  - A leitura nova mora em `alvo.mjs` e sai no objeto do `lerAlvo` (sem export novo); o que já estava no `reversa.mjs` fica lá.
  - [x] contextos: `lerAlvo().contextos` ({ id `BC-nn`, nome, texto, units, aPerguntar }), do `## Bounded contexts` / `### BC-nn: nome`;
    as units são as que o título ou o texto citam (nome da pasta ou título do requirements.md, sem acento nem caixa). Sem
    contextos, um por unit; o que não cita unit fica `aPerguntar` (a pergunta é do agente, na entrega 2).
  - [x] unit → `.feature`: `lerAlvo().fluxos` ({ fluxo, arquivo, units }) da tabela "Fluxos cobertos" do `parity_specs.md` (colunas
    Unit(s) e Arquivo/Feature/Cenário/Teste); sem a tabela, `null`, e vale a `paridade` da regra (ids citados, `reversa.mjs`). O modelo
    do Reversa não tem essa tabela (o "Fluxos cobertos" só aparece no resumo do Inspector): o formato das colunas é suposição.
  - [x] telas: `lerAlvo().telas[].transicoes`, da linha "**Transições de saída**: [A, B]" logo abaixo de "## Tela: nome" (a de
    subseção, como a Especificação, não conta; o marcador `<…>` do modelo fica de fora).
  - [ ] sem telas, a ordem pelo `handoff.md`: pulado. No modelo (`reversa-migrate/references/templates/handoff.md`) ele só tem a
    "Ordem de leitura recomendada" dos artefatos e o "bottom-up" genérico (infraestrutura → dados → domínio → aplicação → bordas),
    sem ordem de units nem de telas; ler isso como ordem das fatias seria inventar. As "dependências de dados" ficam para a entrega 2.
  - [x] onde mexer: `lerAlvo().onde` ({ unit, onde, fonte }) pela coluna "Local no alvo" dos Componentes do `target_architecture.md`
    (a linha cujo componente ou responsabilidade cita a unit; o modelo não tem a coluna), senão pela linha do Mapeamento do
    `topology_decision.md` que cita a unit ou cujo bounded context novo é o contexto dela; sem nada, "a definir" e o aviso em
    `lerAlvo().avisos` (mostrado no `textoDoAlvo`). O módulo legado de sigla curta (`emp`) não liga sozinho à unit (`emprestimo`).
- [x] Entrega 2 (itens 6, 7, 12 a 20, 29), feita em 30/12 (passos 1 a 11, `d482de97`..`36b8fa00`; suíte 613/613): levantamento em `docs/plano-3.9.4-entrega-2.md`.
  Cada subagente segue `docs/plano-3.9.4-instrucoes-agente.md`. Os passos são os da "Ordem sugerida" do levantamento, com as decisões valendo
  sobre ele (o cenário não se divide; especificação uma por épico; código morto no épico de paridade, proposto pelo agente):
  - [x] 1. schema da ficha: tipo_fatia, verificacao, nao_implementar (opcionais; `nao_implementar` é a lista dos ids das descartadas)
  - [x] 2. cli/migracao/fatias.mjs: tamanho pelos cenários, verificação, tag de origem (o `featureDaFatia` fica para o passo 8, com a gravação)
  - [x] 3. a ligação cenário → regra pela tag
    - `projeto/cenarios.mjs` `lerFeature`: cada cenário ganha `comentarios` (as linhas `#` logo acima, sem linha em branco no meio).
      `migracao/reversa.mjs` (o laço dos `parity_tests/`): com `migration/`, cada regra ganha `cenarios: [{ arquivo, titulo }]`, pelo id
      no título, no comentário logo acima ou nas tags do cenário (com os apelidos `BR-MIGRAR-nnn`); o cabeçalho não conta. `paridade`
      (lista de arquivos, usada no inventário) fica, derivada dos `cenarios`. Sem `migration/`, `paridade` como antes e `cenarios` vazio.
      Testes em `reversa.test.mjs` e `cenarios.test.mjs`. Os consumidores de `cenarios` são dos passos 7 e 8.
  - [x] 4. os épicos pelo contexto
    - `migracao/alvo.mjs` `epicosDoAlvo(ext, alvo)` → { epicos: [{ contexto (BC-nn ou null), tipo (contexto/fundação/paridade/troca),
      nome, units, regras: { migram, descartadas, pendentes }, grande }], avisos }: um por contexto de `lerAlvo().contextos` (sem BC,
      um por unit), mais fundação, paridade e troca; avisos: unit em dois contextos, unit em nenhum, contexto que não cita unit, contexto
      grande (> 40 e > 2× a média, "divida pelas units"). Sem `migration/`, vazio. `textoDoAlvo(a, epicos)` acrescenta o bloco "Épicos
      por contexto"; `sabia reversa migracao` o mostra (e `epicos` no `--json`). Teste em `mapa.test.mjs`. Ficou para o passo 6: o
      contexto na Fonte do rascunho, o `sabia projeto` sem molde e o aviso de contexto grande no lugar do da casa (`avisos.mjs`).
  - [x] 5. processos sem extração e as fatias da troca
    - [x] 5a. as fatias da troca: `lerAlvo().cutover` ([{ passo, dono, n, duracao, reversivel }], da tabela de "## Passos do cutover"
      do `cutover_plan.md`; o marcador `<…>` do modelo fica de fora); `epicosDoAlvo` dá ao épico de troca `fatias` ([{ titulo,
      tipo_fatia, fonte, virada }]: comparador e homologação com usuários `paridade`; decisão em paralelo, roteamento, plano de volta
      `fundação`; uma `fundação` por passo do cutover, Fonte `cutover_plan.md · passo n`; por último a decisão de seguir, `virada: true`).
      `textoDoAlvo` mostra "Fatias da troca". Teste em `mapa.test.mjs`. O aviso da troca sem as seis no `sabia projeto` é do passo 7.
    - [x] 5b. `lerAlvo().processosSemExtracao`: as partes do "- **Incluído**:" do `migration_brief.md` (partido por vírgula, ponto e
      vírgula e " e ") que nenhum nome casa como palavra inteira, nos dois sentidos (unit: pasta ou título; contexto com BC; tela; fluxo
      da tabela Fluxos cobertos; a Funcionalidade dos `parity_tests/*.feature`). `textoDoAlvo` mostra "Processos sem extração (pergunte
      a quem tem produto: nova extração ou fora desta migração?)". `errosDoRascunho(..., { migration })` (de `ext.decidida`): na
      migração, o Segura da pergunta aceita o nome de uma release do rascunho ou do roadmap; fora dela, como antes. Testes em
      `mapa.test.mjs` e `reversa.test.mjs`. Ficou para o passo 7: o erro do processo sem Pergunta nem Não vai; para depois (sem
      formato no modelo): as lacunas "não escavado" do `parity_specs.md` e a regra que cita unit inexistente. A gravação da pergunta
      que segura release (`arquivos.mjs`: prazo e `idDe` do Segura) não foi mexida: o prazo sai vazio e o nome da release fica como está.
  - [x] 6. o rascunho: colunas e conferências de título (`546c9329`, `d438b7ff` e o do 6c)
    - [x] 6a. `rascunho.mjs` `lerRascunho`: cada item ganha `tipo_fatia` e `verificacao` (colunas opcionais "Tipo de fatia" e
      "Verificação", minúsculas, `null` vazias); `errosDoRascunho(..., { migration })`: na migração, a fatia sem Tipo de fatia e o
      valor fora do enum do `schemas/ficha.schema.json` (via `schemaDe("ficha")`) são erro; fora dela, nada se confere. A gravação na
      ficha é o passo 8. Template `sa-planejamento/projeto.md` e `itens.md` com as colunas. Teste em `reversa.test.mjs` (o `RASCUNHO`
      ganhou as colunas).
    - [x] 6b. `projeto-do-rascunho/migracao.mjs`: `lerMigracao`, com `ext.decidida`, não lê o molde (`arqMolde`/`grade` nulos) e
      dá `epicos` (de `epicosDoAlvo(ext, lerAlvo(ext.pasta))`); `errosDaMigracao(c)` (recebe o contexto inteiro) soma
      `errosDosEpicos`: a Fonte do épico tem de dizer o contexto (`alvo.mjs` `epicoDaFonte`: o BC-nn; sem contextos, a unit ou o nome;
      senão `fundação`/`paridade`/`troca`), a fatia que cita regra fica sob o épico do contexto da unit dela, a sem regra sob
      fundação/paridade/troca (salvo `especificação`). `avisos.mjs`: o contexto grande (`alvo.mjs` `avisoDoContextoGrande`, o mesmo
      texto do `reversa migracao`) no lugar do da casa. `palavra` (alvo.mjs) não escapa mais o `-` (dava erro na regex `u`). Texto
      em `itens.md` e no template. Testes em `reversa.test.mjs` (o `E3` do `RASCUNHO` ganhou a Fonte `troca`).
    - [x] 6c. `migracao/fatias.mjs`: `tituloDePrefixo(titulo, ids)` (cita um id de regra, ou o prefixo dos ids, na caixa dele, como
      palavra: "Regras EMP", "EMP-01..03", "EMP e MUL"; "Regras do empréstimo" e "Emp" passam) e `epicoNumerado(titulo)` (número de
      sequência de até dois algarismos na frente, "1. X", "E1 - X", "Épico 3", "Parte 2: X", ou no fim, "X 2", "X (2)", "X - parte
      2"; "Migração para o Java 2021" passa). Exemplos em `fatias.test.mjs`. `projeto-do-rascunho/migracao.mjs` `errosDosTitulos`:
      erro na montagem com a `migration/`. `conferencia/conferencia.mjs`: `migracaoDaPasta` ganha `decidida` (a foto tem decisão) e
      o `conferirFontes` avisa (trava: false) o título no item aberto. Testes em `reversa.test.mjs` e `conferencia.test.mjs`; texto
      em `itens.md`.
  - [x] 7. o rascunho: tamanho, verificação, especificação, código morto
    - [x] 7a. `projeto-do-rascunho/avisos.mjs` `avisosDoTamanho` (só com `epicos`, isto é, com a `migration/`): os cenários da
      fatia são os `cenarios` das regras que ela cita (`cob.porItem`), sem repetir; com algum (fora o `@meta`), o declarado diferente
      de `tamanhoPorCenarios` (aberta = alguma regra com `decisao.aberta`) é aviso ("F1 tem 1 cenário: P, não M (vale o declarado)");
      sem cenário, nada. A Verificação `padrão` onde `verificacaoDe` dá reforçada (G ou paridade) é aviso. `regra.cenarios[]` ganhou
      `tags` (`reversa.mjs`). A marca de integração externa/sincronização ainda não é lida (não há coluna; fica para quando houver).
      O `RASCUNHO` de `reversa.test.mjs`: F1 passou a P. Texto em `itens.md` e no template. Commit "3.9.4, entrega 2: o tamanho
      pelos cenários e a verificação reforçada, avisos".
    - [x] 7b. `projeto-do-rascunho/migracao.mjs` `errosDaEspecificacao` (em `errosDaMigracao`, com `epicos`): a fatia de
      implementação que leva regra sem `cenarios` tem de ter no Depende de uma fatia de especificação do mesmo Pai, senão erro
      ("F1 leva EMP-02..03, EMP-NEG-01, sem cenário: dependa da fatia de especificação de E1 (uma por épico), que os escreve"); duas
      de especificação no mesmo épico, erro; a regra sem cenário que só está em fatia de outro tipo válido (paridade, fundação),
      erro ("MUL-01 não tem cenário: vai a uma fatia de implementação da unit multa, não só a F3"). O `RASCUNHO` de
      `reversa.test.mjs` ganhou F5 (especificação, E1) e F6 (especificação, E2), e F1/F2/F3 dependem delas. Texto em `itens.md` e
      no template. Não confere se a implementação é "da unit" além do épico (o 6b já põe a fatia sob o épico do contexto da unit).
    - [x] 7c. o código morto: a tabela Não vai do rascunho ganha a coluna opcional **Código morto** (`sim`/vazia; `lerPartes`
      em `reversa.mjs` dá `fora[].morto`). `projeto-do-rascunho/migracao.mjs` `errosDoCodigoMorto` (em `errosDaMigracao`, com
      `epicos`): a descartada (`ext.descartadas`) marcada sem fatia `paridade` sob um épico cuja Fonte é `paridade` que a cite na
      Fonte é erro ("MUL-03 é código morto: cite-a numa fatia de paridade do épico de paridade, ..."); as não marcadas, nada.
      Teste em `reversa.test.mjs`. Texto no template (exemplo BIB-MUL-05) e em `itens.md` (o agente propõe pela Justificativa,
      `produto` confirma). A coluna ainda não vai ao `cobertura.md` (gravação, passo 8).
    - [x] 7d. `projeto-do-rascunho/migracao.mjs`: `lerMigracao` dá `processos` (`lerAlvo().processosSemExtracao`, nulo sem a
      `migration/`); `errosDosProcessos` (em `errosDaMigracao`): o processo que nenhuma Pergunta (texto ou Fonte) nem linha do Não
      vai (regras ou motivo) cita como palavra (`alvo.mjs` `palavra`, agora exportada) é erro. `alvo.mjs`: `SEIS` (título, tipo,
      regex) alimenta `fatiasDaTroca` e `faltamNaTroca(titulos, { virada })` (as seis que nenhum título diz; a Virada do rascunho
      conta como a decisão de seguir). `avisos.mjs` `avisoDaTroca`: o épico com Fonte `troca` sem alguma das seis é aviso. O
      `RASCUNHO` de `reversa.test.mjs` ganhou T1..T5 sob E3. Testes em `reversa.test.mjs`; texto no template e em `itens.md`.
    - [x] 7e. a marca de integração: a tabela de itens ganha a coluna opcional **Integração** (`sim`/vazia; `lerRascunho` dá
      `integracao` booleano). `avisos.mjs` `avisosDoTamanho` passa `integracao` a `tamanhoPorCenarios` (a marcada é G mesmo sem
      cenário: "F2 é de integração externa ou sincronização com o legado: G, não P (vale o declarado)") e a `verificacaoDe` (com
      `padrão`, aviso). O agente a escreve tirando das Bordas com o legado e do Backfill e delta (não há leitura desses no CLI). Teste
      em `reversa.test.mjs`; texto no template e em `itens.md`. A gravação na ficha (como a do tipo e da verificação) é o passo 8.
  - O passo 7 está feito (7a a 7e).
  - [x] 8. a gravação: o .feature e a ficha
    - [x] 8a. `projeto-do-rascunho/arquivos.mjs` `daFatiaMigrada` (só com `epicos`, isto é, com a `migration/`, e só na fatia): a
      ficha ganha `tipo_fatia`, `verificacao` (a da coluna, ou `verificacaoDe(i)` com tamanho, tipo e a marca `integracao`: a
      marca não tem campo próprio, só entra na conta), `regras` ([{ numero, texto, fonte: `<unit>/requirements.md § <id>` }],
      as de `cob.porItem`) e `nao_implementar`: na de implementação, as `ext.descartadas` da unit das regras dela, fora as de
      código morto; na de paridade, as de código morto que a Fonte cita. `migracao.mjs` `descartadasDoRascunho` (exportada, usada
      também pelo `errosDoCodigoMorto`). `projeto()` de `reversa.test.mjs` aceita a extração; testes no "a extração vira
      projeto" e no do código morto. O texto "a ficha só cita" de `template/sa-refinar/ficha.md:147` fica para o passo 11.
    - [x] 8b. `migracao/fatias.mjs` `featureDaFatia({ id, titulo, cenarios })` (com `escreverFeature`): os cenários de
      `lerFeature` com `caminho`, renumerados `@CT-001…` (o CT de lá sai), as tags mantidas e a `tagDeOrigem` (o caminho em
      `parity_tests/`, sem o `migration/parity_tests/`). `arquivos.mjs` `daFatiaMigrada(i, c, nome)` → { campos, cenarios }: os
      `regra.cenarios` das regras da fatia, sem repetir, relidos inteiros do arquivo da extração; com algum, grava
      `fatias/<id>-<slug>/<id>-<slug>.feature` e `cenarios` na ficha. Testes em `fatias.test.mjs` (ida e volta) e no "a extração
      vira projeto" (`featureDaFicha` acha o arquivo). Não confere o cenário em duas fatias (fica para a sincronia, item 16 passo 5).
    - [x] 8c. `reversa.mjs` `textoDaCobertura`: o Não vai ganha a coluna Código morto (`sim`) quando alguma linha é (o
      `lerPartes` já a lê de volta); sem nenhuma, a tabela como antes. `arquivos.mjs` `perguntasComPrazo`: a pergunta que segura
      uma release (nome no Segura que não é Ref) vence na véspera da primeira fatia dela no cronograma (a release do item ou a
      do pai, e as sub-releases), nunca antes de hoje. Testes no do processo sem extração e no do código morto (`reversa.test.mjs`).
  - O passo 8 está feito (8a a 8c).
  - [x] 9. a gravação: pitch, PRD e ficha do épico
    - [x] 9a. `migracao/alvo.mjs` `lerAlvo().paridade`: { metrica, janela, bloqueio }, dos campos da seção 'Critérios de "paridade
      aceita"' do `parity_specs.md` (o campo do modelo sem preencher fica vazio). O `target_screens.md` não tem ator (modelo do
      Reversa): os Atores do PRD ficam de fora (seção vazia não aparece). Teste em `mapa.test.mjs`. Quem lê: o PRD do épico (9b/9c).
    - [x] 9b. `migracao/epico.mjs` (novo, puro): `pitchDoEpico({ id, titulo, problema, esboco, fora })` (Problema, Esboço da
      solução, Fora do escopo; sem Riscos: o risk_register não cita unit, os riscos vão ao portão da última release, entrega 4) e
      `prdDoEpico({ id, titulo, problema, paridade, fora })` (Problema, Objetivos e métricas pela `lerAlvo().paridade`; sem Atores).
      Seção vazia não aparece. Teste novo `migracao/epico.test.mjs`. Quem importa: a gravação (9c).
    - [x] 9c. `arquivos.mjs` `doEpicoMigrado` (só com `epicos`, isto é, com a `migration/`): o épico grava `pitch.md` e `prd.md`
      e a ficha com `investimento: { decisao: "investir", por: quem, em: hoje }` e `prd: { aprovado_por, aprovado_em }`. Problema: o
      `texto` do contexto (`lerAlvo().contextos`, pelo `epicoDaFonte`); Esboço: as regras que migram das units (sem decisão aberta),
      "texto (id)"; sem units (fundação, paridade, troca), os títulos das fatias do épico; Fora do escopo: as descartadas das units
      ("id: motivo") e o `escopo.exclui` do brief. `lerMigracao` devolve também `alvo`. Testes em `reversa.test.mjs`: no "a extração
      vira projeto" (a ficha vale no schema, `errosDe`; a conferência sem pendência de pitch/PRD) e o novo "o pitch do épico diz o
      problema pelo texto do contexto". Para a entrega 4: os riscos do `risk_register.md` não vão ao pitch (não citam unit).
    - [x] 9d. `arquivos.mjs` `pitchDaMigracao(i, c)` → { problema, esboco, fora } (exportada; usada pelo `doEpicoMigrado` e pelo
      `projeto-do-rascunho.mjs` `pitchesDoOk`): com `epicos`, o resultado ganha `pitches: [{ ref, titulo, linha }]` (o problema, ou
      o esboço, até 100 caracteres) e o `textoDoProjeto` sem gravar termina com 'o "ok" aprova o pitch e o PRD destes N épicos (vale
      como investir):' e uma linha por épico. Teste no "o pitch do épico diz o problema…" (`reversa.test.mjs`). Ficam para o passo
      11 (fluxos): o texto do "ok" no passo 4 do `fluxo/sa-planejamento/projeto/passos/cronograma.md` e a nota em
      `fluxo/sa-prd/prd/passos/aprovar.md:13-14` (na migração o PRD nasce aprovado; os requisitos não vão junto, entrega 3).
  - O passo 9 está feito (9a a 9d).
  - [x] 10. os arquivos (item 29)
    - [x] 10.5. O molde fora do caminho da migração: `lerMigracao` já não o lia com `ext.decidida` (`arqMolde` nulo); o mapa
      (10.3) e a sincronia (`sincronia.mjs`, parte 3) não o leem nem cobram com `ext.decidida`; `comandos/reversa.mjs` `reversa
      grade` com a `migration/` só diz `GRADE_NA_MIGRACAO` ("com a migration/, o épico é o contexto: veja `sabia reversa
      migracao`", saída 0). Fluxo: `projeto.md` dá saídas ao `origem-reversa` (com a `migration/` → `confronto`; sem ela →
      `molde`) e a Saída de `passos/origem-reversa.md` diz o mesmo. Teste nos comandos de `reversa.test.mjs`. A conversa do
      projeto já gravado com molde (o agente pergunta) fica para o passo 11 (só texto no fluxo).
    - A MUL-03 da extração de teste (descartada sem unit, fora de todo `nao_implementar`): é a fixture. A Origem dela é `MUL-03`
      e a regra só existe no `business-rules.md` da raiz; no modelo do Reversa (`discard_log.md` e a tabela DESCARTAR do
      `target_business_rules.md`) a Origem é sempre `_reversa_sdd/<unit>/{requirements,design}.md § <seção>`. Caso real possível,
      não tratado: a Origem no `design.md` de uma regra que não está no `requirements.md` da unit (o `daOrigem` de `reversa.mjs`
      só reconhece `requirements.md`, e com a `migration/` o `design.md` não é lido).
    - Corrigido: o `daOrigem` de `decisoesDe` (`reversa.mjs`) aceita `<unit>/requirements.md` ou `<unit>/design.md` (a unit vem do
      caminho, sem ler o design.md). Teste no do código morto (`reversa.test.mjs`). Commit "3.9.4: a descartada com a Origem no
      design.md ganha a unit".
  - O passo 10 está feito (10.1 a 10.5).
    - [x] 10.4. `mapa.mjs` `fotoDaExtracao(ext, { …, cenarios })` e `textoDaFoto`: a foto ganha `cenarios: { <fatia>: ["CT-001"] }`
      (só quando há algum; a data já era o `em`); `cenariosDasFatias(raiz, plan)` os lê dos `.feature` gravados, e o
      `atualizarDaExtracao` os passa só com `ext.decidida`. Na gravação do projeto, `arquivos.mjs` `daMigracao` os tira dos `.feature`
      que as `fichas` montam (novo parâmetro `dasFichas`). `diferencaDe` não muda. Teste no "a extração vira projeto": a foto do
      projeto e a refeita pelo `atualizarDaExtracao` têm o CT-001 da F1.
    - [x] 10.3. `mapa.mjs` `mapaDoProjeto`: com `ext.decidida` (a `migration/`), o molde não é lido e a casa é o contexto da unit
      (`lerAlvo().contextos`, "BC-nn nome", ou o nome); a tabela usa `COLUNAS_DA_MIGRACAO` (Contexto no lugar de Grupo e categoria,
      e Cenário e Release depois do Item). Cenário: os CT do `.feature` do item com a tag de origem (`tagDeOrigem`) de um cenário
      da regra (`cenariosDaFicha`, tirada do `cenariosDoItem`); Release: a do item, ou a do pai. Cada linha ganha `casa` (o
      batimento e a sincronia a usam, em vez de juntar grupo e categoria). `lerMapa` lê os dois formatos (`casa` de "Grupo e
      categoria" ou de "Contexto"; `cenarios` e `release` só no novo). Teste no "a extração vira projeto" (`reversa.test.mjs`).
    - [x] 10.2. `reversa.mjs` `textoDaCobertura` com `itens` nulo não escreve `## Itens`; `arquivos.mjs` `daMigracao` (com `epicos`,
      isto é, com a `migration/`) passa `itens: null` e `molde: null`. Os leitores da tabela Itens passam pelo `itensDaCobertura`:
      `sincronia.mjs` (o item morto que cobre regra), `mapa.mjs` `atualizarDaExtracao` (os itens de cada mudança), `conferencia.mjs`
      `migracaoDaPasta`. Teste no "a extração vira projeto": sem `## Itens` nem `**Molde:**`, e a cobertura igual com a tabela
      montada das Fontes dos pedidos.
    - [x] 10.1. `migracao/reversa.mjs` `itensDaCobertura(raiz, plan, texto)` (exportada; usada pelo `coberturaDoProjeto`): o que cada
      item cobre vem das `regras` das fichas da migração (as com `tipo_fatia`; o id depois do `§` da fonte) e, no item sem elas (o
      projeto antigo), da tabela Itens. Teste no "a extração vira projeto": a cobertura igual sem a tabela (o `porItem` sem os itens
      vazios). Os outros leitores da tabela Itens (`sincronia.mjs:82`, `mapa.mjs:237`, `conferencia.mjs` `migracaoDaPasta`) vão no 10.2.
  - [x] 11. os fluxos e templates
    - [x] 11a. os passos de `fluxo/sa-planejamento/projeto/passos/`: `origem-reversa.md` (só a regra que a `migration/` migra; o
      catálogo só completa; Épicos por contexto, Fatias da troca, Processos sem extração; a unit em dois contextos, perguntar),
      `confronto.md` (Entrada sem molde; o destino sem nada do que migra, perguntar; por contexto), `itens.md` (Entrada; a regra
      sem casa só sem a `migration/`; o contexto grande; a ficha com as regras inteiras, tipo, verificação, não implementar, e o
      épico aprovado), `releases.md` (o 2 a 5 fora da migração), `cronograma.md` (o "ok" aprova o pitch e o PRD dos épicos, vale
      como investir; o que grava sem molde), `precedencias.md` (a implementação depende da especificação), `refazer.md` (o projeto
      gravado com molde: o `reversa atualizar` não converte; o agente decide com quem está na sessão, refazer ou acrescentar; a
      sincronia não cobra o molde). Commit "3.9.4, entrega 2: os passos do projeto na migração, sem molde" (`e99a6cd1`).
    - [x] 11b. `fluxo/sa-prd/prd/passos/aprovar.md` (na migração o PRD nasce aprovado pelo "ok" do cronograma; os requisitos não
      vão junto), `fluxo/sa-refinar/detalhar/passos/` `ficha.md` (a ficha com `tipo_fatia` já traz regras inteiras, tipo,
      verificação e não implementar; `reforçada` = dupla revisão e homologação), `cenarios.md` (os de `parity_tests/` já
      copiados, sem dividir nem renumerar; a de especificação escreve no `.feature` da implementação), `regras.md` (a fonte
      `<unit>/requirements.md § <id>`, o `nao_implementar`); `template/sa-refinar/ficha.md` ("Item migrado": o "só cita" vale
      sem a `migration/`; com ela, os campos novos); `template/sa-planejamento/projeto.md` (exemplo da tabela com `BC-01`, Tipo
      de fatia, Verificação e Integração; o que a gravação faz). Os textos das três decisões (especificação uma por épico, código
      morto pela Justificativa com o sim de `produto`, Integração pelas Bordas e o Backfill) já estavam no `itens.md` e no
      template (passo 7). Suíte: 613 pass, 0 fail. Commit "3.9.4, entrega 2: o PRD, o refinamento e os templates na migração".
      Não mexido: o `fluxo/sa-revisar` e o `sa-verificar` (ler `reforçada`, item 14 passo 4 do levantamento): fica para a
      entrega que os toca; o CHANGELOG é do fechamento.
  - O passo 11 está feito (11a e 11b).
- [x] Entrega 3 (item 8 e o Anexo R1 a R14), feita em 30/12 (`0d8f0513`..`063ac660`; suíte 621/621; o `openspec` real aceita o MODIFIED): fatos e decisões em `docs/plano-3.9.4-entregas-3-a-5-perguntas.md` e nas decisões.
  - [x] levantamento dos passos em `docs/plano-3.9.4-entrega-3.md` (10 passos; `655cc6d5`..`c5ea472e`). Perguntas abertas: E3-A
    (cenário na spec base: o `archive` recusa requisito da base sem cenário, teste de 30/12), E3-B (título e corpo da REG), E3-C
    ("Já existe" agrupado), E3-D ("Já existe" sem aprovador), E3-E (P migrada no Kiro). Os passos 1-3 e 7-10 não dependem delas. Respondidas em 30/12 (decisões, "Entrega 3, o levantamento").
  - [x] 1. o RF só da seção "Requisitos Funcionais", fora "Só no cálculo antigo"
    - `cli/migracao/reversa.mjs` (laço das linhas da unit, `foraDosRf`): com a `migration/`, a tabela `RF-` só vira `unit.requisitos` sob
      um título "Requisitos Funcionais"/"Functional Requirements" e fora de "cálculo antigo"; sem ela, como antes. Teste novo em
      `reversa.test.mjs`. Suíte 614/614. Commit: este ("3.9.4, entrega 3: o RF só da seção Requisitos Funcionais").
  - [x] 2. a numeração do id exportada; `requisitos novo --fonte` repetível
    - `cli/requisitos/requisitos.mjs`: `proximoId(raiz, sigla, func, todos?)` exportada (a numeração que era interna ao `novo`; o `novo`
      a usa; a montagem do passo 6 a importa, passando `todos` para numerar vários em sequência). O `novo` grava um `sources` por
      origem: o `--arquivo` primeiro, depois cada `--fonte`, na ordem. `cli/comandos/argumentos.mjs`: `REPETIVEIS = ["fonte"]`, a lista
      vai em `opcoes.fontes` e o `opcoes.fonte` continua o último valor (o `sabia plano --fonte` não muda). Ajuda do `requisitos novo`
      (`cli/comandos/ajuda.mjs`) com `[--fonte <origem> ...]`; nenhuma doc lista as opções do `novo` além da ajuda (os fluxos que usam
      `--fonte` são do passo 9). Testes em `requisitos.test.mjs` e `sabia.test.mjs` (lerArgs). Suíte 615/615. Commit: este
      ("3.9.4, entrega 3: proximoId exportado e o --fonte repetível no requisitos novo").
  - [x] 3. a lista pura de REG (🟢 sem decisão aberta) e RF das units que migram (título da REG = o da fatia)
    - `cli/acoes/projeto-do-rascunho/requisitos.mjs`: `requisitosDaMigracao(c, todos = [])` → [{ id, tipo, titulo, funcionalidade,
      corpo, sources, situacao: "em-analise", verified: null, fatias, regras }]. Uma REG por fatia e unit (título = o da fatia; corpo
      `**Validação:**` com R1..Rn, o texto inteiro como Condição e "O que acontece" vazio; `sources` `<unit>/requirements.md § <id>`);
      a regra que duas fatias citam fica na REG da primeira, e `fatias` lista todas as que a tocam (para o passo 5). Fora: riscada,
      🟡, 🔴, `decisao.aberta`, Não vai, descartadas e o "Já existe" (este fica para o passo 4). Um RF por `unit.requisitos` das units
      com regra viva: "O sistema deve …." e um item `- REG-… <título>` por REG que ele cita (texto ou Origem/`apelidos`), `sources`
      `<unit>/requirements.md § RF-nn`; o RF que só cita regra fora (Não vai/descartada) não nasce. Ids pelo `proximoId(null, sigla,
      func, todos)` em sequência; `regras` = os ids de regra do requisito (para o passo 5 e o 7). Sem uso fora do teste ainda (o
      passo 6 o chama). Teste em `acoes/projeto-do-rascunho.test.mjs`. Suíte 616/616. Commit: este ("3.9.4, entrega 3: a lista dos
      requisitos da migração").
  - [x] 4. o "Já existe" como REG `implementado` (uma por linha; sem aprovador, `em-analise`)
    - `requisitosDaMigracao(c, todos)` (agora lê `c.hoje`): cada linha do `rascunho.existe` (regras vivas, fora do Não vai) vira uma REG
      sem fatia, título = texto da primeira regra, mesmo corpo/`sources` das outras; com `por`, `situacao: implementado`, `status:
      stable`, `verified: { by: por, at: em || hoje, hash: marca(titulo, corpo) }` (`marca` de `requisitos.mjs`); sem `por`,
      `em-analise`/`draft`/`verified: null`. O RF cujas regras vivas estão todas no "Já existe" nasce igual (implementado só se todas as
      linhas dele têm aprovador). Todo item da lista traz `status`. `arquivos.mjs` (`daMigracao`, `daLinha`): com a `migration/`
      (`epicos`), o "Já existe" não ganha mais quem grava nem o dia quando falta o `Aprovado por` (sem `migration/`, o `assinado` de
      antes). `avisos.mjs` (`avisoDoJaExiste`, só com `epicos`): `"já existe" sem quem aprovou: <regras> (o requisito nasce a aprovar;
      …)`; a `coberturaDoProjeto` já avisava. `template/sa-planejamento/projeto.md:85-88`: o texto da migração. Testes em
      `acoes/projeto-do-rascunho.test.mjs` e no "o que já existe" de `migracao/reversa.test.mjs`. Suíte 617/617. Commit: este
      ("3.9.4, entrega 3: o Já existe vira REG implementada").
    - Para o passo 6: a lista traz `regras` (ids de regra) além do pedido; gravar com `montar` o `verified` como
      `{by: …, at: …, hash: …}` e `sources` como `[{id: …}]`, e numerar passando os requisitos existentes (`deTodos`) em `todos`.
  - [x] 5. `altera` em toda fatia que toca o requisito
    - `cli/acoes/projeto-do-rascunho/requisitos.mjs`: `requisitosAfetados(item, { rascunho, requisitos, criados })`: com `criados` (a
      lista do `requisitosDaMigracao`), cada fatia em `x.fatias` ganha `{ requisito: x.id, acao: "altera" }`, sem `inclui`.
      `cli/acoes/projeto-do-rascunho.mjs` (`projetoDoRascunho`, ao gravar, só com `c.migracao.epicos`): `c.criados =
      requisitosDaMigracao(c, todosOsRequisitos(raiz))`; `todosOsRequisitos(raiz)` exportada de `cli/requisitos/requisitos.mjs` (o
      `deTodos(tudo(raiz), raiz)`). Os arquivos dos requisitos ainda não são gravados (passo 6): as fichas já os citam. Testes: o "a
      extração vira projeto" (`reversa.test.mjs`) e o da lista (`acoes/projeto-do-rascunho.test.mjs`). Suíte 617/617. Commit: este
      ("3.9.4, entrega 3: na migração, toda fatia altera o requisito que toca").
  - [x] 6. a gravação no oficial `requisitos/<unit>/` e na spec base `openspec/specs/<unit>/` (com os cenários ou o marcador)
    - 6a (feito): `cli/requisitos/requisitos.mjs`: `arquivoNoOficial(req)` → [caminho, texto] (o `requisitos/<func>/<id>-<slug>.md` como o
      `novo` sem `--item`, com `situacao`, `status`, `verified {by, at, hash}` e `sources [{id}]`; `fontesEmYaml` interna, também no
      `novo`) e `specBaseDaMigracao(func, rs, antes)` → [`openspec/specs/<func>/spec.md`, texto] (`# <func> Specification`, `## Purpose`,
      `## Requirements`; cada requisito com `doDelta` e os cenários dados, ou o marcador do `passosDoOpenSpec`; com a spec já escrita,
      os blocos vão ao fim); o `cenario` do `delta` virou `cenarioDoOpenSpec(c, prefixo)`, usado pelos dois. `cli/acoes/projeto-do-
      rascunho/arquivos.mjs`: `requisitosDoProjeto(c)` (os `c.criados` no oficial e, só com `formato_spec: openspec` no `agentes.json`
      (`cfgDe`), a spec base por funcionalidade, com os cenários de `parity_tests/` das `regras` de cada um, lidos inteiros).
      `projeto-do-rascunho.mjs`: `escrever(c, arquivos, daRaiz)` grava também a partir da raiz e recusa o requisito que já existe (a
      spec base, não: ela ganha os blocos); `r.arquivos` lista os da raiz (o commit da montagem). Teste novo em `reversa.test.mjs`
      ("os requisitos nascem no oficial…": Kiro só o oficial; `requisitos situacao` "falta aprovar"; fatias sem requisito só as sem
      regra; OpenSpec com a spec base; `openspec validate <spec> --strict` se houver o `openspec`). Suíte 618/618. Commit: este
      ("3.9.4, entrega 3: os requisitos da migração gravados no oficial e na spec base").
    - 6b (feito, E3-F): `cli/acoes/projeto-do-rascunho/arquivos.mjs`: `cenariosDasRegras(ext, rs, lidos)` (saiu do `daFatiaMigrada`,
      que a usa) e `requisitosDoProjeto` dá a cada cenário da spec base o `nome` `CT-nnn ` pela posição no `.feature` da primeira fatia
      que leva a regra (a ordem do `featureDaFatia`); sem fatia, só o título. `cli/requisitos/requisitos.mjs`: `specBaseDaMigracao` usa
      `c.nome`; `cenariosDaBase(texto, titulo)` (interna) lê os `#### Scenario:` de um requisito da base; o `delta` da ficha com
      `tipo_fatia` (só a migração) acrescenta a cada MODIFIED os cenários da base que ele não traz (o marcador), com o mesmo nome; fora
      da migração não muda. Teste "os requisitos nascem no oficial…" (`reversa.test.mjs`): com o `openspec` no PATH, `validate --strict`
      das duas specs, o `requisitos delta` da fatia do empréstimo (MODIFIED da REG e do RF, este com o CT e o marcador), `validate
      --strict` da change e `archive -y` com "~ 2 modified" (os cenários de `parity_tests/` do teste só têm GIVEN: o teste põe um THEN
      antes do `--strict`); sem o `openspec`, pulado. Suíte 618/618. Commit: este ("3.9.4, entrega 3: a spec base com os nomes do delta, e
      o delta repete o que falta da base").
  - [x] 7. o delta liga o cenário ao requisito pelos ids de `sources`
    - feito: `cli/requisitos/requisitos.mjs`, `delta`: com `tipo_fatia` na ficha (só a migração), o cenário é também do requisito cujas
      `fontes` (`<unit>/requirements.md § <id>`, o id depois do `§`) têm o id de uma tag dele (`regrasDe`, `dele`); se algum cenário da
      fatia casou (`ligados`), o requisito sem nenhum fica só com os da base (o `faltam` do E3-F), sem o "sem os meus, todos"; nenhum
      casou, como antes. Fora da migração não muda. Teste novo em `requisitos.test.mjs` ("delta da fatia migrada: …": três REG, dois
      CT, cada um no seu; a terceira com o marcador da base; sem `tipo_fatia`, todos em cada). Suíte 619/619. Commit: este ("3.9.4,
      entrega 3: o delta da fatia migrada liga o cenário ao requisito pelas fontes").
    - Pergunta aberta (E3-G): a tag do cenário de `parity_tests/` costuma ser o id do alvo (`@BR-MIGRAR-001`, apelido de `EMP-01`), que
      não está no `sources`; aí nada casa e vale o "todos" (é o caso do fixture do `reversa.test.mjs`, por isso ele não foi estendido).
      Opções: (a) o `featureDaFatia` acrescenta a tag do id da regra (`@EMP-01`) ao cenário copiado; (b) o delta casa também pelo nome
      do cenário na spec base (o E3-F já dá os mesmos nomes `CT-nnn <título>` sob o requisito certo); (c) o `sources` leva também o
      apelido.
    - E3-G feito (decisão: opção a): `cli/acoes/projeto-do-rascunho/arquivos.mjs`, `cenariosDasRegras` dá a cada cenário `regras` (os
      ids da unit das regras de `rs` que o citam); `cli/migracao/fatias.mjs`, `featureDaFatia` acrescenta `@<id>` de cada uma, sem
      repetir tag que já tem (sem caixa), antes da tag de origem. O delta (passo 7) já casa a tag com o id do `sources`. Testes:
      `fatias.test.mjs` (o `@EMP-01` sem duplicar) e, em `reversa.test.mjs`, o .feature da F1 e o "os requisitos nascem no oficial…"
      (com o `openspec`: o CT só na REG-emprestimo-01, o RF só com o marcador; `archive` "~ 2 modified"). Suíte 620/620. Commit: este
      ("3.9.4, entrega 3: o cenário copiado leva a tag do id da unit (E3-G)").
  - [x] 8. a tabela "Candidato a RNF" no `cobertura.md`
    - feito: `cli/migracao/reversa.mjs`: `textoDaCobertura` ganha `rnf` e, com algum, a tabela `## Candidato a RNF` depois do Não vai
      (`COLUNAS_RNF`: `Candidato a RNF | Unit | Tipo | Evidência | Decisão | Motivo | Por | Em`); `lerPartes` lê `rnf` [{ texto, unit,
      tipo, evidencia, decisao (minúsculas), motivo, por, em }]; `coberturaDoProjeto` avisa "candidato a RNF descartado sem o motivo: …".
      `cli/acoes/projeto-do-rascunho/arquivos.mjs`: `candidatosARnf(ext)` (os `unit.rnf` das units com regra viva), só com a `migration/`
      decidida (`epicos`). `template/sa-planejamento/projeto.md`: o parágrafo da tabela (aceito → `requisitos novo RNF` sem `--item`,
      em análise; descartado fica com o Motivo). Teste novo em `reversa.test.mjs` ("…os candidatos a RNF vão à tabela…"). Suíte
      620/620. Commit: este ("3.9.4, entrega 3: a tabela Candidato a RNF no cobertura.md").
    - Para o passo 9: citar a tabela em `fluxo/sa-planejamento/regras.md:16,34` e em `skills/sabia/references/reversa.md:66` (onde o
      `cobertura.md` é descrito), se o Daniel quiser; o template já diz.
  - [x] 9. os fluxos e textos: trava, PRD, 🟡/🔴 viram REG na resposta, refinamento
    - feito: `fluxo/travas.json` (`elm-pelo-especificador`: a frase da migração, o `projeto --gravar` e o `requisitos novo … --fonte`
      da `sa-planejamento.projeto`); `fluxo/sa-prd/prd/passos/aprovar.md` (o ok não aprova os requisitos; quem aprova);
      `sa-planejamento/projeto/passos/cronograma.md` (passo 5: os requisitos no oficial, o lote "Aprovo os <n> de uma vez?" com
      `requisitos aprovar <ids>`); `origem-reversa.md` (passo 11 novo: a 🔴 respondida e a 🟡 confirmada viram REG na hora,
      `requisitos novo REG … --fonte "<unit>/requirements.md § <id>" --fonte "<resposta>"`, citada com `altera`); `refazer.md` (o
      mesmo no `reversa atualizar`); `sa-refinar/detalhar/passos/artefatos.md` e `sa-refinar/regras.md` (R9: com a `migration/`, não
      criar de novo nem `abrir`; só o novo é `inclui`); `template/sa-planejamento/projeto.md` (o parágrafo dos requisitos da
      montagem); a tabela Candidato a RNF em `fluxo/sa-planejamento/regras.md` (lista e tabela dos arquivos) e em
      `skills/sabia/references/reversa.md` (A migração inteira). O `--fonte` repetível do `novo` já existia (nada no CLI). Teste novo
      em `requisitos.test.mjs` ("na migração, o requisito em análise no oficial, com altera…": o `reservar` copia). Não há comando
      `sabia fluxos`: a conferência dos fluxos é a dos testes da suíte. Suíte 621/621. Commit: este ("3.9.4, entrega 3: os fluxos
      e textos dos requisitos da migração").
  - [x] 10. os fluxos do plano: arquitetura alvo no design, `tasks.md` da unit para consulta, P na `rapida` (Kiro sem `design.md`)
    - feito (só texto; o CLI não cobra o `design.md`): `fluxo/sa-plano/plano/passos/pesquisa.md` (passo 2: com `tipo_fatia`, no
      completo, os arquivos da arquitetura alvo, o `design.md`/`tasks.md` da unit para consulta, e o `legacy-mapping.md`,
      `traceability/` e `risk_register.md` como referência, R11/R13); `escrever.md` (a exceção à matriz: a P migrada na rápida sem
      design, no Kiro a Quick Spec sem `design.md`, as Decisões técnicas nas Notes do `tasks.md` (E3-E); o design pela arquitetura
      alvo, com a origem; o `tasks.md` da unit só consulta, R12); `template/sa-plano/spec.md` (o parágrafo depois da matriz),
      `spec-kiro.md` (no `design.md`: a exceção da P migrada e a origem no completo) e `spec-openspec.md` (a origem no design);
      `fluxo/sa-desenvolver/iniciar/passos/assumir.md` (a P migrada na `rapida`, nunca `trivial`, R14);
      `skills/sabia/references/reversa.md` (a exceção da `migration/` e a linha do `sa-plano.plano`). Suíte 621/621 (os testes de
      compilação dos fluxos e templates nela). Commit: este ("3.9.4, entrega 3: os fluxos do plano da fatia migrada").
- [x] Fechamento da 3.9.4 (31/12; PR #24 verde nos 17 jobs, merge fast-forward na `main` em `14ab6075`, tag `sabia-3.9.4`, push; falta só o Daniel publicar): CHANGELOG e versão; PR `v3.9.4` → `main` para o CI (Linux, macOS, Windows); merge; tag
  `sabia-3.9.4`; push; avisar o Daniel para publicar. Teste instável visto duas vezes: `cli/acoes/gravar-na-base.test.mjs` ("o que foge
  das regras do backlog é recusado"); se cair no CI, investigar.
  - CHANGELOG (seção 3.9.4), versão 3.9.4 (cli/package.json, package-lock, plugin.json, README `requer`), impacto 3.9.4 (o projeto com molde: refaz ou acrescenta) e o teste `atualizacao.test.mjs:99`. Suíte 654/654. Commit `c7f8bd42`. Falta: PR, CI, merge, tag.
- [x] Entregas 4 (feita em 30/12, `460160d4`..`3186def5`) e 5 (feita em 31/12, `014b260b`..`52f38dad`; suíte 654/654): fatos em `docs/plano-3.9.4-entregas-4-e-5-perguntas.md`.
  - [x] levantamento dos passos em `docs/plano-3.9.4-entregas-4-e-5.md` (terminado, `fdd474b7`..`d8eeeb23`); a E4-A respondida em 30/12 (decisões)
  - [x] E4. item 9: a release como marco (Prova, Pré-requisitos, Portão, Fonte; riscos no portão da última)
    - feito por ses_d3680d700ffeYu3ejuvcqWUUwg (passos (c) 1 a 4 de `docs/plano-3.9.4-entregas-4-e-5.md`); o `aceito` sai dos
      riscos do portão (o modelo do Reversa só lista os status; vale a decisão: aberto e mitigando)
    - passo 1: `cli/migracao/alvo.mjs`, `lerAlvo` dá `prerequisitos` (lista de "Pré-requisitos" do `cutover_plan.md`) e `gonogo: { go,
      nogo }` (sublistas de "Critérios de go / no-go"), pela função nova `listaDaSecao`; os riscos ganham `status`, e o `aceito` sai (o
      `textoDoAlvo` só os conta); teste em `cli/migracao/mapa.test.mjs` (RISK-003 aceito sai, RISK-004 mitigando fica). Suíte 621/621. Commit `460160d4`.
    - passo 2: `cli/projeto/releases.mjs`, `lerRoadmap` lê `prova`, `prerequisitos`, `portao` e `fonte` (texto pelo `valor`, `null` sem
      a linha); teste em `cli/calculo/roadmap.test.mjs` (o de `lerRoadmap`). Suíte 621/621. Commit `0c2eed6e`.
    - passo 3: `cli/acoes/projeto-do-rascunho/plano.mjs`, `montarRoadmap` escreve Prova, Pré-requisitos, Portão e Fonte só com
      `c.migracao.epicos`, por `cenariosDasReleases` (cenários únicos das regras das fatias, sem `@meta`, pela release do item ou do pai;
      a de sub-releases soma) e `marcoDaRelease` (não exportada); a última é a última release de topo do rascunho. O teste ficou em
      `cli/migracao/reversa.test.mjs` ("cada release é um marco"), onde está a extração com `migration/`, e não em
      `projeto-do-rascunho.test.mjs` (sem fixture da migração); o teste sem `migration/` não mudou. Suíte 622/622. Commit `a3243d8f`.
    - passo 4: `template/sa-planejamento/projeto.md` (o Objetivos na migração e as quatro linhas que a gravação escreve) e
      `fluxo/sa-planejamento/projeto/passos/releases.md` (passo 1). Só texto. Suíte 622/622.
  - [x] E4. itens 10 e 11: a ordem pelo fluxo; a estratégia e a release que só fecha com o fluxo inteiro
    - item 10, passo 1: `cli/migracao/alvo.mjs`, `textoDoAlvo`: a linha da tela em "Telas com leiaute" ganha `→ <transições>`; teste em
      `cli/migracao/mapa.test.mjs` ("as Transições de saída"). Suíte 622/622. Commit `03b69dd7`.
    - item 10, passo 2: `fluxo/sa-planejamento/projeto/passos/releases.md`, passo 1: a ordem na migração (as transições das telas, o
      `handoff.md`, o `target_domain_model.md`; sem fonte, propõe e pergunta, dizendo que não achou). Só texto. Suíte 622/622. Commit `2f536905`.
    - item 11, passo 1: `cli/migracao/alvo.mjs`: `AGENTES` com `migration_strategy.md` (Strategist); `estrategiaDe` (não exportada) e
      `lerAlvo().estrategia` = `{ nome, escolhida, contras }` | null (a da "Estratégia escolhida" pela letra ou nome; sem ela, a
      "Estratégia recomendada", `escolhida: false`; Contras na linha, partidos no ";", ou recuados sob ela); `textoDoAlvo` mostra
      "Estratégia: <nome> (escolhida | recomendada, a confirmar com quem tem produto)" e um "contra:" por linha. Teste em
      `cli/migracao/mapa.test.mjs` ("a estratégia do migration_strategy.md"). Nenhum teste contava os que faltam. Suíte 623/623. Commit `a721e3ca`.
    - item 11, passo 2: `cli/acoes/projeto-do-rascunho/plano.mjs`, `marcoDaRelease`: a Fonte da última release ganha
      "· Releases da troca: migration_strategy.md › <nome>" quando há estratégia. Teste em `cli/migracao/reversa.test.mjs` ("cada release
      é um marco"), como o do item 9. Suíte 623/623. Commit `24fb7868`.
    - item 11, passo 3: `fluxo/sa-planejamento/projeto/passos/releases.md`, passo 1: quantas releases a troca leva pela estratégia
      (Strangler Fig, Big Bang, Parallel Run; a recomendada é proposta) e os Contras dizem a release que só fecha com o fluxo inteiro.
      Só texto. Suíte 623/623. Commit: este. Itens 10 e 11 feitos.
  - [x] E4. itens 21 e 22: regra coberta sem cenário (aviso no projeto gravado); o prazo das decisões
    - item 21, passo 1: `cli/conferencia/conferencia.mjs`: `regrasSemCenario(d, feature, { espera })` (não exportada; os ids depois do
      `§` de `d.regras[].fonte` sem cenário com `@<id>`); `conferirDocumento` recebe `migracao` e `espera` no ctx e avisa (`trava: false`)
      "EMP-03 está na fatia e nenhum cenário do <feature> a cita (@EMP-03)" só com `migracao.decidida`, `tipo_fatia` implementação ou
      paridade e o item aberto; `espera` (em `conferirFontes`): o `depende de` cita uma ficha `tipo_fatia: especificação` não
      concluída. Teste em `cli/conferencia/conferencia.test.mjs` ("a regra da fatia sem cenário"). Suíte 624/624. Commit `d34d0bf0`.
    - item 21, passo 2: `fluxo/sa-planejamento/projeto/passos/itens.md`: a linha do aviso no projeto gravado (não há fluxo que liste o
      que a conferência avisa). Só texto. Suíte 624/624. Commit `572e1231`.
    - item 22, passo 1: `cli/acoes/projeto-do-rascunho/migracao.mjs`: `errosDasPerguntas` (não exportada, em `errosDaMigracao`): a
      pergunta cuja Fonte cita uma regra (pelo `leitorDeIds` com os apelidos) que está numa fatia (`cob.porItem`) e não a segura é erro
      "a pergunta \"…\" cita EMP-06, que está em F2: ela segura F2". Teste em `cli/migracao/reversa.test.mjs` ("a pergunta que cita a
      regra"); o exemplo `cli/exemplos/migracao.mjs` segue sem erro (sincronia e comandos). Suíte 625/625. Commit `db402c2c`.
    - item 22, passo 2: `template/sa-planejamento/projeto.md` (Perguntas) e `fluxo/sa-planejamento/projeto/passos/itens.md`: "a pergunta
      segura as fatias das regras que ela cita". Só texto. Suíte 625/625. Commit: este. Itens 21 e 22 feitos.
  - [x] E4. a verificação reforçada em sa-revisar e sa-verificar (E4-A), feita (ses_d3680d6ffffeBCkHdHwxWwyOoo): na ficha com
    `verificacao: reforçada`, a revisão é dupla, a do MR mais a `sa-verificar.revisao-humana` (a homologação), que o
    `sa-revisar.mr.veredito` pede antes de aprovar; na `tipo_fatia: paridade`, o lote de paridade próprio vale no lugar dela (só
    oferecida). Mudou: `fluxo/sa-revisar/mr/passos/veredito.md` (item 3 e resumo); `fluxo/sa-verificar/revisao-humana/revisao-humana.md`
    (`quando` e texto) e `passos/cenarios.md` (o padrão: todos os da fatia; na paridade, o lote); `fluxo/sa-desenvolver/codificar/passos/avisar.md`
    (item 2 e resumo); `fluxo/sa-desenvolver/encerrar/passos/aprovacao.md` (Entrada com a ficha; item 1: sem aprovação → 🔴 "sem a revisão
    do MR", sem o 🔎 → 🔴 "sem a segunda revisão, a homologação", sem travar, pelo item 5). O `revisor.md` não mudou (quem revisa é o
    mesmo). Suíte 621/621. Commit: este ("3.9.4, entrega 4: a verificação reforçada na revisão e no merge").
  - [x] E5. item 23: o burn-up por cenários (`014b260b`..`a2fe8887`)
    - feitos: passos (c) 1 a 7 de `docs/plano-3.9.4-entregas-4-e-5.md` (ses_d36611e08ffeQW4Qti9dCC7ytn)
    - passo 1: `cli/migracao/fatias.mjs` `pesoDosCenarios` (sem `@meta`; o `tamanhoPorCenarios` o usa) e `entradaDoCenario(c, { fatia,
      especificacao })` (`@paridade:` ou sem especificação → `fatia.entrou_em`; senão o `concluida_em` dela, `null` se aberta); testes em
      `fatias.test.mjs`. Suíte 627/627. Commit: "burn-up, passo 1" (`014b260b`).
    - passo 2: `cli/migracao/mapa.mjs` `cenariosDoBurnup({ fonte, backlog })` (sem `plan`: o `fonte` já é do planejamento) → null sem
      decisão na foto ou sem `.feature` nas fichas; senão Map(id da fatia → [{ em }]), sem `@meta`, a especificação pela coluna `depende de`
      (a ficha com `tipo_fatia: especificação`); a fatia sem entrou_em → "0000". Teste em `mapa.test.mjs` (fonte em memória). Quem importa:
      o passo 6. Suíte 628/628. Commit: "burn-up, passo 2" (`7e04cc79`).
    - passo 3: `cli/calculo/burnup.mjs` `pesoNoDia(cenarios, d)` (interno): 1 sem `cenarios`; com, os cenários do item com `em <= d`
      (o item concluído até `d` conta todos; fora do mapa, 0); `fotoDe(conta, { cenarios })`, `crescimentoDe(…, { cenarios })` e
      `burnupDoProjeto({ …, cenarios })` (total, feitos e pontos em cenários, `unidade_de_conta: "cenário"`). Teste em `burnup.test.mjs`.
      Suíte 629/629. Commit: "burn-up, passo 3" (`a80c55b0`).
    - passo 4: `cli/calculo/metricas.mjs` `amostraDaPrevisao(…, { peso })` e `previsaoDe(…, { peso })`: a vazão soma `peso(item)` (padrão
      1). Teste em `metricas.test.mjs`. Suíte 630/630. Commit: "burn-up, passo 4" (`6fe319b5`).
    - passo 5: `burnup.mjs` `corteDe({ …, peso })`: a busca pelo prefixo somado dos abertos (`cabe(somado[m])`); o burn-up passa o
      `pesoNoDia(cenarios, hoje)`. Teste no "corte" de `burnup.test.mjs`. Suíte 630/630. Commit: "burn-up, passo 5" (`a0efb608`).
    - passo 6: ligado. `cli/conferencia/documentos.mjs` (no escopo fechado, `cenariosDoBurnup({ raiz, plan })`; o burn-up recebe `cenarios`
      e uma previsão própria com `peso`; o `prev` do roadmap e do cronograma fica por itens); `cli/calculo/gerencial.mjs`
      `acompanhamentoDaEquipe({ …, cenarios })` (foto, burn-up, previsão e crescimento em cenários; janelas e entregas em itens);
      `cli/situacao/remoto.mjs:87` passa `cenariosDoBurnup({ fonte: r, backlog })` no fechado. O `cenariosDoBurnup` aceita `raiz`/`plan`
      (o `fonteLocal`) sem `fonte`. Testes em `documentos.test.mjs` e `gerencial.test.mjs`. Suíte 632/632. Commit: "burn-up, passo 6" (`b7fadbf6`).
      O "cenário que volta a falhar não baixa a curva": o feito é pelo item concluído, e a prova que falhou já sai na Conferência.
    - passo 7: `cli/painel/navegador/telas/projeto-fechado.mjs` (Feito, Ritmo, prazo vencido) e `telas/burnup.mjs` (a legenda "… que entraram")
      dizem "cenário/cenários" com `B.unidade_de_conta === "cenário"`. Teste em `cli/painel/painel.test.mjs` com um B em cenários num worker,
      e não com o `exemplos/migracao.mjs`: o exemplo não tem `migration/` (a foto sem decisão), e o burn-up dele fica por itens. Ficou de
      fora (o plano não pede): a dica do ponto, "Entrou 1 item" (`burnup.mjs:66`). Suíte 633/633. Commit: "burn-up, passo 7".
  - [x] E5. itens 24 e 25: o que a release mostra; a situação da pergunta (`16ee750b`..`098ec30a`; a planilha, no item 27)
    - feitos (ses_d3643ae4bffeA6bfQjFT22sYy8): a. a dica do ponto do burn-up em cenários; b. o cenário que volta a falhar na
      Conferência (já estava); c. os passos (c) dos itens 24 e 25 de `docs/plano-3.9.4-entregas-4-e-5.md`, menos os da planilha
    - a.: `cli/painel/navegador/telas/burnup.mjs` `dicaDo`: "Entrou/Saiu N cenário(s)" com `B.unidade_de_conta === "cenário"`; fora,
      "item/itens". Teste em `cli/painel/painel.test.mjs` (worker, o `dicaDo` com um `gr` falso). Suíte 634/634. Commit: "a dica do ponto" (`16ee750b`).
    - b.: nada a mudar: a Conferência já mostra o cenário que volta a falhar (`conferenciaDe`, `cli/migracao/mapa.mjs:144-152`: em
      `faltam`, `porque: "falhou"`; nos pontos, `caiu`), em regras e em cenários (testes em `mapa.test.mjs:181-199` e `:265`); o burn-up
      não baixa porque o feito é pelo item concluído (passo 6 do item 23).
    - item 24, passo 1: `cli/calculo/roadmap.mjs` `roadmapDaEquipe(…, { cenarios })`: com ele, cada release ganha `cenarios` e
      `concluidos` (o `pesoNoDia(cenarios, hoje)` de `burnup.mjs`, agora exportado, nas fatias dela) e `fatias`/`prontas` (só
      `tipo === "fatia"`); a dividida soma as subs. Sem `cenarios`, nada muda. Teste em `roadmap.test.mjs`. Suíte 635/635. Quem passa o
      `cenarios`: o passo 3. Commit: "release, passo 1" (`af6076a5`).
    - item 24, passo 2: `cli/migracao/mapa.mjs` `semFatiaDosEpicos({ raiz, plan, fonte })`: do mapa gravado (com a coluna Release, o
      da migração), as linhas "sem destino" (já só as 🟢: a 🟡/🔴 é "a confirmar") com o Contexto; cada uma vai ao épico cuja Fonte
      (`Fonte: …` no `pedido` da ficha em `epicos/`) cita o BC-nn (`palavra` de `alvo.mjs`; sem BC, o texto do Contexto). → Map(id do
      épico → [regra]) ou null sem o mapa. Teste em `mapa.test.mjs` (fonte em memória). Quem importa: o passo 3 (`documentos.mjs` põe
      na release do épico). Suíte 636/636. Commit: "release, passo 2" (`ba732b0b`).
    - item 24, passo 3: ligado. `roadmapDaEquipe(…, { semFatia })` (o Map do passo 2): `semFatia` em cada release, pelos épicos dela;
      a dividida junta as das subs. `cli/conferencia/documentos.mjs`: o `cenarios` (`cenariosDoBurnup`) sai antes do roadmap e vai a ele,
      com `semFatia: cenarios && semFatiaDosEpicos({ raiz, plan })`; `cli/situacao/remoto.mjs:84-87`: o `cenarios` numa variável só, para
      o roadmap e o acompanhamento, e o `semFatiaDosEpicos({ fonte: r })`. Testes em `roadmap.test.mjs` e `documentos.test.mjs` (a
      release com 5 cenários, 2 concluídos, 2 fatias, 1 pronta, `semFatia` EMP-09; o `total` continua 3, com o bug). Suíte 637/637.
      Commit: "release, passo 3" (`15449c8c`).
    - item 24, passo 4: `cli/painel/navegador/telas/roadmap-itens.mjs` `coluna(…, { release })` e `emCenarios(r)`: com `r.cenarios`,
      a medida é "N de M cenários · P de F fatias prontas" (o % pelos cenários) e, com `semFatia`, "R regras sem fatia"; sem, "N de M
      itens" como hoje. Teste em `painel.test.mjs` (worker, `quadroDasReleases`). Suíte 638/638. Commit: "release, passo 4". O passo 5
      (a planilha) fica no item 27, passo 2. O prazo de cada release no escopo fechado já é a previsão pelo conteúdo dela
      (`roadmap.mjs`, `fechado`: o fim pelo P85 dos itens, sem farol por release), como na decisão; nada a mudar.
    - item 25, passo 1: `cli/migracao/reversa.mjs` `situacaoDaPergunta(p, hoje)` → "respondida" | "vencida" | "aberta" (calculada, não
      gravada); `cli/migracao/sincronia.mjs` usa-a nas vencidas (:105) e o `migracaoDoProjeto` põe `situacao` em cada pergunta; a tela
      `telas/migracao.mjs` (`perguntas`) põe o ponto vermelho por `p.situacao === "vencida"`. Testes em `sincronia.test.mjs` e
      `mapa.test.mjs` ("a tela da migração"). Suíte 639/639. Commit: "pergunta, passo 1" (`d08523fa`).
    - item 25, passo 2: a tela (`perguntas` em `telas/migracao.mjs`) diz "· vencida" ao lado da data, com o ponto vermelho. Teste em
      `painel.test.mjs` (worker, `telaMigracao`). Suíte 640/640. Commit: "pergunta, passo 2" (`098ec30a`). O passo 3 (a planilha) fica no item 27,
      passo 3.
  - [x] E5. item 26: a capacidade de revisão (aviso) (`aefa1ac6`, `4e89e460`, `c7fec882`; a planilha e o relatório nos itens 27 e 28)
    - feitos (ses_d362f0b23ffeUGsoiOu2q9pwTJ):
    - passo 1: `schemas/equipe.schema.json` `revisoes_semana` (inteiro ≥ 0, opcional); uma linha em `template/sa-planejamento/equipe.md`
      e em `fluxo/sa-planejamento/inicial/passos/equipe.md`. Teste em `cli/projeto/equipes.test.mjs` (`errosDe("equipe", …)`). Suíte
      641/641. Commit: "revisão, passo 1".
    - passo 2: `cli/calculo/cronograma.mjs` `cargaDeRevisao({ periodos, pesoDe, membros, semanas })` → [{ periodo, carga, capacidade,
      acima }] ou null (ninguém ativo com `desenvolvedor` e `revisoes_semana`). Teste em `cronograma.test.mjs`. Quem importa: o passo 3.
      Commit: "revisão, passo 2".
    - passo 3: `cli/conferencia/documentos.mjs` `revisaoDe` → `doc.revisao = { periodos, acima }` (os períodos do `cronograma.md`
      gravado; o peso pela `verificacao` das fichas, por `fichasDaMigracao(raiz, plan)`, nova em `cli/migracao/reversa.mjs`, que o
      `itensDaCobertura` também usa; semanas: 1 no kanban, `timebox_semanas` (ou 2) no scrum); null sem cronograma ou sem o campo.
      Teste em `documentos.test.mjs`. Suíte 643/643. Commit: "revisão, passo 3". O passo 4 (planilha, relatório): itens 27 (passo 4) e 28.
  - [x] E5. item 27: a planilha (`2c76db14`, `1b9c759c`, `b3da57d1`, `8326ba56`, `f09e1744`; com os passos 5 do 24, 3 do 25 e 4 do 26)
    - feitos (ses_d362f0b23ffeUGsoiOu2q9pwTJ):
    - passo 1: `cli/acoes/planilha/abas.mjs` `resumo`: com `B.unidade_de_conta === "cenário"`, "Cenários feitos N de M" no lugar de
      "Itens feitos" e o Ritmo em "cenários por <unidade>" (o "1 itens" de hoje fica como está). Teste em `cli/acoes/planilha.test.mjs`
      (o `MIGRA`: fichas com `.feature`, extração decidida; serve aos passos seguintes). Suíte 644/644. Commit: "planilha, passo 1".
    - passo 2 (o passo 5 do item 24): `abaDasReleases`: com alguma release com `cenarios`, as colunas Fatias, Prontas, Cenários,
      Concluídos e Regras sem fatia (a contagem de `semFatia`) no lugar de Feitos e Itens; sem, como hoje. Teste em `planilha.test.mjs`.
      Suíte 645/645. Commit: "planilha, passo 2".
    - passo 3 (o passo 3 do item 25): `perguntas(cobertura, volta, hoje)`: a coluna Situação (`situacaoDaPergunta`, importada de
      `reversa.mjs`) depois de Até; sem `volta`, não é amarela e não volta. Teste em `planilha.test.mjs`. Suíte 646/646. Commit: "planilha, passo 3".
    - passo 4 (o passo 4 do item 26): aba nova "Revisão" (Período, Carga, Capacidade, Acima sim/não) de `doc.revisao`, depois de
      "Não vai"; não sai sem `doc.revisao`. Teste em `planilha.test.mjs`. Suíte 647/647. Commit: "planilha, passo 4".
    - passo 5: aba Itens, com fichas da migração, as colunas Tipo da fatia, Pronto quando e Verificação (depois de Responsável);
      `estadoDo` ganha `fichas` (Map id → ficha, por `fichasDaMigracao`); o texto curto em `PRONTO_QUANDO` (`cli/migracao/fatias.mjs`),
      repetido no template `sa-planejamento/projeto.md` (Tipo de fatia). Fora da migração, nada muda. Teste em `planilha.test.mjs`.
      Suíte 648/648. Commit: "planilha, passo 5".
  - [x] E5. item 28: o relatório (`sabia relatorio`) (`e2e1db33`, `38baae45`, `5171801a`, `e65f307d` `52f38dad`)
    - passo 2: `relatorio.mjs` `pegandoDe` (o `pegando` do `relatorioDe`, que ganha `linhas`, as do `trabalhoDe`, e `riscos`, os
      do `lerAlvo`): no máximo 5 { texto, efeito }: as perguntas vencidas, uma linha por release que seguram (pelo `release_de`; o
      efeito com a previsão P85 dela); por Trabalho, os itens abertos há mais dias que o P85 dos concluídos (linha repetida entre
      sprints conta uma vez; só com `MINIMO[modo].minimo` medidas, senão nada); `doc.revisao.acima`; os riscos abertos no portão da
      última release aberta. Teste em `relatorio.test.mjs`. Suíte 651/651. Commit: "relatório, passo 2". Quem passa `linhas` e
      `riscos`: o passo 4 (a leitura do projeto).
    - passo 3: `cli/painel/relatorio.mjs` `paginaDoRelatorio({ relatorio, burnup, escopo })`: HTML único (cabeçalho com o farol e
      o "atrasado"/"em risco", Quanto andou, o gráfico, As releases em tabela, Entregue desde, O que está pegando, As próximas), o
      botão "Imprimir ou salvar em PDF"; os dados embutidos (`burnup`, um `quadro` vazio e `documentos.hoje`, que o `telas/dados.mjs`
      pede); `cli/painel/navegador/relatorio.mjs` desenha o `burnup(B, { larg: 900 })` em `#grafico`; `cli/painel/estilo/relatorio.css`
      (com `@media print`, A4). Teste em `painel.test.mjs` (as seções; o SVG pelo módulo num worker). Suíte 652/652 (o
      `gravar-na-base` falhou uma vez e passou isolado e na nova rodada: intermitente). Commit: "relatório, passo 3".
    - passo 4: `cli/comandos/paginas.mjs` `relatorio` (`--desde`, nova em `argumentos.mjs`, validada como o `--inicio`; `--json`
      → o `relatorioDe`; sem ele, grava `.sabia/local/relatorio-<data>.html` e, no terminal, abre com `open`/`start`/`xdg-open`).
      `cli/painel/relatorio.mjs`: `relatorioDoProjeto` (status + documentos, as `linhas` do `trabalhoDe` e os `riscos` do `lerAlvo`
      quando há `migration/`) e `gravarRelatorio`; a página agora vale do disco (file://): o CSS embutido (`arquivoDoPainel`) e o
      SVG desenhado pelo `navegador/relatorio.mjs` num worker; sem os dados crus (o burn-up traz ids e nomes). A ajuda (linha
      detalhada depois de `planilha ler` e o menu) e o `README.md` (seção "Relatório para a direção" e a lista de comandos).
      Testes em `comandos.test.mjs` (grava, sem id nem nome; `--json --desde`; data errada sai com 1) e `painel.test.mjs`. Suíte
      653/653. Commit: "relatório, passo 4".
    - passo 5: `cli/painel/servidor.mjs` GET `/relatorio` (`?desde=`, 400 com data errada; pela rede também, só lê), pelo
      `relatorio(desde)` do `painelDaEquipe` (`cli/painel/da-equipe.mjs`, com `relatorioDoProjeto` + `paginaDoRelatorio`), que o
      `painel.mjs` passa no projeto de uma equipe e o `porEquipe` já leva no de várias (`/<sigla>/relatorio`). O botão "Relatório para
      a direção" (`botaoDoRelatorio`, aba nova) na tela Roadmap (`telas/roadmap.mjs`), logo abaixo do cabeçalho: o painel não tem
      tela "Andamento"; o burn-up que o plano chama assim fica no Roadmap. CSS `.rel-bt` em `telas.css`. Teste em `painel.test.mjs`.
      Suíte 654/654. Commit: "relatório, passo 5".
    - passo 1: `cli/calculo/relatorio.mjs` `relatorioDe(doc, { hoje, desde, nome })` (puro, sobre o `documentosDoProjeto`) →
      { cabecalho: { projeto, data, prazo, farol, situacao ("atrasado"/"em risco" só no fechado, pelo prazo e o farol do burn-up) },
      andou: { pct, p50, p85, unidade, concluido_em } | null, releases: [{ nome, frase, prazo (aberto), fim (fechado, o estimado),
      previsao, pct (cenários ou itens), marca, alerta (aberto), concluida_em }], desde, entregues (`concluida_em >= desde`, subs
      também; sem `desde`, o início do último período fechado), pegando: [] (passo 2), proximas (até 3 depois da em curso) }. Quem
      lê o projeto (status + documentos) fica para o passo 4 (o comando), para o export ter quem importe. Teste em
      `cli/calculo/relatorio.test.mjs` (o `gerarMigracao`; nenhum `RN-`/`FT-`/`bib-`/`EMP-` nem nome ou usuário da equipe; o
      atrasado/em risco; o desde). Suíte 650/650. Commit: "relatório, passo 1".
- A saber (entrega 3): o OpenSpec só valida cenário com THEN; um `.feature` do Reversa sem THEN cai no `--strict` (a conferir numa extração
  real). No Kiro, sem `design.md`, as decisões técnicas da P migrada vão às Notes do `tasks.md` (escolha do agente, por analogia).
- Para depois (anotado no passo 11): `fluxo/sa-revisar` e `fluxo/sa-verificar` tratarem `verificacao: reforçada` como dupla revisão e
  homologação obrigatória (item 14, passo 4); entra na entrega 4 (as conferências).
