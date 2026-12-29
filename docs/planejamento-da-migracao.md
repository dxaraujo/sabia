# Plano para o Sabiá: o planejamento da migração a partir do Reversa

Plano, ainda não aplicado. Quem altera o Sabiá é o agente que trabalha nele; daqui só sai o pedido. Decidido com o usuário em 2026-12-29 (D266 do Sabiá App; entra na versão 3.9.4; cada item cita o número da D266 que cumpre). As referências `arquivo:linha` do Sabiá são da versão 3.9.2 (commit `01e8f88d`) e podem ter andado; as do Reversa são dos modelos dos agentes (`agents/<agente>/references/templates/`). O detalhe da entrega 3, os requisitos, está no anexo, no fim.

Os exemplos usam a biblioteca fictícia do Sabiá (`sabia-exemplos/migracao`: as units `emprestimo`, `multa`, `renovacao`, `reserva` e `relatorio`, com regras como `EMP-03`, "O leitor com multa em aberto não leva livro"). Onde o exemplo não tem o arquivo, o plano mostra o formato com marcadores (`<unit>`, `BR-MIGRAR-nnn`).

## Glossário

| Termo | O que é |
|---|---|
| Reversa | o framework que extrai as regras de um sistema legado e planeja a migração; grava tudo em `_reversa_sdd/` |
| `migration/` | a pasta que o `/reversa-migrate` grava por último, depois de decidir o que migra; tudo o mais na `_reversa_sdd/` é anterior |
| unit | o corte da extração do legado, cada uma com o seu `requirements.md` |
| Curator | o agente do Reversa que classifica cada regra: MIGRAR, DESCARTAR ou DECISÃO HUMANA (`target_business_rules.md`) |
| Designer | o agente que desenha o sistema novo, depois do Curator (`target_architecture.md`, `topology_decision.md`, modelos alvo) |
| contexto (BC-nn) | um "bounded context" do sistema novo, no `target_architecture.md`; junta units inteiras |
| `.feature` de paridade | os cenários Gherkin que o Inspector grava em `migration/parity_tests/`, para provar que o novo faz o que o legado fazia |
| troca | a virada do legado para o sistema novo, como a `migration_strategy.md` e o `cutover_plan.md` a descrevem |
| marco | no Sabiá, a release do roadmap |

## O problema

Hoje, com a extração do Reversa, o Sabiá monta releases sem prova (os grupos do molde, como "Concessão / Revisão / Judicial / Virada"), fatias com o título pelo prefixo das regras ("Regras EMP") e épicos numerados ("Empréstimo 1, 2, 3"), porque corta um épico por casa da grade do molde e as fatias "pelas regras da casa" (`fluxo/sa-planejamento/projeto/passos/itens.md:24`). A ficha só cita os ids das regras, o "Onde mexer" fica vazio, nenhum requisito nasce, e o burn-up conta itens, sem relação com o que a extração diz que falta provar.

A `migration/` do Reversa já traz o que falta: as regras decididas, os cenários de paridade, o desenho do sistema novo, a estratégia e a troca.

## As entregas

O pedido é grande: vai em cinco entregas, nesta ordem, cada uma com a sua versão.

| Entrega | Itens | Depende de |
|---|---|---|
| 1. A leitura | 1 a 5 | — |
| 2. A estrutura: épicos, fatias, ficha, arquivos | 6, 7, 12 a 20, 29 | 1 |
| 3. Os requisitos na montagem | 8 e o anexo | 2 |
| 4. Os marcos e as conferências | 9 a 11, 21, 22 | 2 |
| 5. O acompanhamento e o relatório | 23 a 28 | 4 |

## O que muda

### A leitura

1. **A `migration/` filtra** (D266 nº 1). Ela é posterior à curadoria: é lá que o Reversa decide o que migra, o que se descarta e o que o destino tem. O resto da `_reversa_sdd/` foi escrito antes e pode trazer o legado antigo, ou regra que o destino já tem. O que vem de fora só entra pelo id de uma regra que a `migration/` manda migrar.
2. **Fora da `migration/`, só o `<unit>/requirements.md`** (D266 nº 1). A Origem de cada regra no `target_business_rules.md` leva a ele, em dois formatos: o do modelo do Curator, um caminho com seção (`_reversa_sdd/<unit>/requirements.md § <seção>`, `reversa-curator/references/templates/target_business_rules.md:25`, que o Sabiá já lê em `cli/reversa.mjs:273`), e a variante em tabela, com o id da regra da unit (`BR-MIGRAR-nnn` → `EMP-03`). Na tabela, a descrição pode vir cortada com "…", e o texto inteiro está no `requirements.md`. Cada seção dele tem um uso:

   | Seção | Uso |
   |---|---|
   | Regras de Negócio | o texto inteiro da regra, só das que migram |
   | Requisitos Funcionais | os RF (o item 8) |
   | Requisitos Não Funcionais | candidatos a RNF, que quem tem `produto` aceita ou descarta um a um: são inferidos do código, e parte deles descreve só o legado |
   | Divergências e decisões de paridade | confere com o `target_business_rules.md`; se discordarem, vale a `migration/` |
   | Prioridade (MoSCoW) | a ordem de corte de escopo |
   | Riscos e Lacunas | confere com o `risk_register.md` e o `ambiguity_log.md`; o que só estiver aqui vira pergunta |
   | Critérios de Aceitação | consulta da fatia de especificação, conferida contra as regras dela: não citam o id da regra e foram escritos antes da curadoria |
   | Só no cálculo antigo, Visão Geral, Responsabilidades, Rastreabilidade de Código | fora, ou consulta: descrevem o legado |

3. **Fora da montagem** (D266 nº 1): o `edge-cases.md` (o caso de borda do legado pode nem existir no novo, e poucos citam uma regra), o `design.md` e o `tasks.md` (descrevem o legado, sem escolher tecnologia), as `user-stories/`, o `architecture.md`, o `business-rules.md` e o resto da raiz. Ficam para consulta.
4. **Os ids.** A regra entra com o id da `migration/` (`BR-MIGRAR-nnn`) e o id da unit (`EMP-03`). O catálogo da raiz (`business-rules.md`, que pode ter outros ids para a mesma regra) deixa de ser fonte quando há `migration/`. Sem `migration/`, o Sabiá monta como hoje, pelo catálogo (`cli/reversa.mjs:350`).
5. **Cada fonte tem um caminho quando falta** (D266 nº 1). O modelo do Reversa não garante tudo:

   | Fonte | No modelo do Reversa | Sem ela |
   |---|---|---|
   | contextos no `target_architecture.md` | sim, mas sem faixa de regras nem contagem (`reversa-designer/references/templates/target_architecture.md:35-44`) | o épico é a unit; com contexto sem faixa, as units dele saem do título ou do texto do contexto, e, sem isso, o agente pergunta |
   | "Local no alvo" nos componentes | não (`:30-32`) | o "Onde mexer" vem do "Mapeamento legado → novo" do `topology_decision.md`; sem ele, fica "a definir" com aviso |
   | unit → `.feature` | não | pela coluna de units da tabela "Fluxos cobertos" do `parity_specs.md`, ou pelos ids citados nos cenários |
   | transições das telas no `target_screens.md` | sim ("Transições de saída", `reversa-screen-translator/.../target_screens.md:41`) | migração sem telas: a ordem vem do `handoff.md` e das dependências de dados |
   | `parity_tests/` | sim | sem cenários: as fatias saem dos fluxos do `requirements.md`, como hoje, e o burn-up conta fatias |

   A leitura nova da `migration/` mora no `cli/alvo.mjs`, que já lê as telas, a topologia, a troca, os riscos e o brief.

### Os épicos

6. **Um épico por contexto do domínio** (D266 nº 11). É o corte do sistema novo: o Designer o faz depois do Curator, com o motivo de cada fusão. As units são o corte da extração.
   - Cada contexto é a soma de units inteiras: a fatia cita a unit e o `requirements.md` dela, e o épico soma a "Contagem por unit" do `target_business_rules.md` das units que junta.
   - A contagem dá o que o épico leva: as regras que migram vão às fatias; as descartadas, ao "Fora do escopo" do pitch e ao "Não implementar" das fatias; as decisões humanas pendentes, às perguntas que seguram as fatias.
   - As regras de código morto vão ao épico de paridade. Além dos contextos: os épicos de fundação, paridade e troca.
   - O `.feature` vai ao épico pela unit dele; o grande vira várias fatias no mesmo épico.
   - Contexto grande demais para acompanhar (o aviso que o molde dava, `cli/projeto.mjs:151`) se divide pelas units dele.
   - A rastreabilidade fica: cenário → fatia → unit → contexto (épico).
7. **O épico nasce com o pitch e o PRD escritos e aprovados, e já `fatiado`** (D266 nº 13). Numa migração, as regras e os cenários já estão decididos na `migration/`. O agente mostra a lista dos épicos com o pitch resumido de cada um; o "ok" de quem tem `produto` na gravação cobre todos, e vale como a decisão de investir (`investimento.decisao`) e a aprovação do PRD (`prd.aprovado_por`, `prd.aprovado_em`), com o usuário do "ok" e a data (`schemas/epico.schema.json`). O pitch traz o problema e o esboço pelas regras que migram, os riscos do `risk_register.md` e o fora do escopo do `discard_log.md` e do brief; o PRD, os objetivos pelo critério de paridade aceita do `parity_specs.md` e os atores pelas telas do `target_screens.md`. **Os requisitos não se aprovam com o PRD:** nascem "falta aprovar" (item 8), diferente do passo `fluxo/sa-prd/prd/passos/aprovar.md:13-14`, que aprova e leva os requisitos com o sim do PRD.

### Os requisitos

8. **Todos os RF da unit nascem na leitura** (D266 nº 10; o detalhe no anexo). Nascem todos os da seção "Requisitos Funcionais" de cada unit com regra que migra, fora os de "Só no cálculo antigo", no épico do contexto da unit. O `requirements.md` não liga o RF a uma regra por coluna (`reversa-writer/references/requirements-template.md:19`): o RF que cita no texto o id de uma regra que migra se liga à fatia dela; os outros ficam só no épico, e o especificador os liga no refinamento. As REG nascem das regras que migram, e os RNF, como candidatos. Tudo em "falta aprovar", aprovado por quem tem `especificador` ou `produto` (D264), um a um ou em lote, com a sua sessão.

### Os marcos

9. **Os marcos são as releases do roadmap** (D266 nº 3). A release diz "o operador consegue X de ponta a ponta", traz a prova (os cenários que a fecham, com o total), os pré-requisitos e o portão para passar à seguinte, e cita a fonte de cada parte. Não há limite de releases: saem quantas o fluxo e a troca pedirem, e o "de 2 a 5" do Sabiá (`fluxo/sa-planejamento/projeto/passos/releases.md:10`) não vale na migração. A última é a prova de aceitação: a suíte inteira passando, o lote de paridade, a homologação com usuários e a troca. Um épico pode ter fatias em mais de uma release.
10. **A ordem é a do fluxo do sistema novo, e sai da `migration/`** (D266 nº 12). As `user-stories/` e o `architecture.md` descrevem o legado. O Sabiá tira a ordem de:
    1. as transições das telas novas no `target_screens.md` (a tela de empréstimo → a de devolução → a de multa, por exemplo);
    2. a ordem de construção do `handoff.md` e as dependências de dados do `target_domain_model.md`, para o que não tem tela;
    3. sem fonte (uma tela sem transição escrita), o agente propõe e pergunta a quem tem `produto`, dizendo que não achou.
11. **Os outros dados da release:**

    | Parte | Fonte |
    |---|---|
    | A prova | os cenários dos `.feature` de `parity_tests/`, inclusive `negativas/` e `screens/`, contados como no item 15 |
    | As releases da troca | a estratégia escolhida no `migration_strategy.md` |
    | Os pré-requisitos e o portão | as seções do `cutover_plan.md` (pré-requisitos, passos, critérios de go / no-go) e os riscos do `risk_register.md` |
    | Release que só fecha com o fluxo inteiro | os contras da estratégia escolhida no `migration_strategy.md` |

### As fatias

12. **O título da fatia diz o comportamento** (D266 nº 4) ("Empréstimo bloqueado para quem tem multa em aberto"), nunca o prefixo das regras, e o épico não leva número de sequência.
13. **Quatro tipos de fatia, cada um com o seu "pronto quando"** (D266 nº 5):

    | Tipo | Quando | Pronto quando |
    |---|---|---|
    | fundação | ambiente, esqueleto, suíte de testes, roteamento, integração | um critério que se confere (build passando, deploy no ar) |
    | especificação | regra sem cenário, tela sem layout | os cenários escritos, ainda falhando, na ficha da fatia que vai implementá-los, e o artefato aprovado |
    | implementação | a regra e os cenários existem | os cenários passando, a revisão aprovada e a conferência em homologação |
    | paridade | compara o novo com o legado (negativos do código morto, não regressão, lote retrospectivo) | os cenários de paridade passando e as divergências revisadas com o dono do negócio |

    O tipo é da fatia; o Trabalho "especificação" das métricas (`cli/metricas.mjs:16`) é a etapa de qualquer item e continua como está.
14. **A verificação** (D266 nº 16): padrão (P ou M sem integração externa) ou reforçada (G, paridade, integração externa ou sincronização com o legado: dupla revisão ou lote de paridade próprio, e conferência obrigatória em homologação). A reforçada pesa 2 na carga de revisão (item 26). O comando avisa a fatia G ou de paridade com verificação padrão.
15. **O tamanho sai dos cenários:** P até 5, M de 6 a 12, G acima de 12, ou com decisão aberta, ou com integração externa. Na contagem, o "Esquema do Cenário" vale 1, e o cenário-meta dos negativos ("o teste falha se o comportamento aparecer") não conta. A fatia de paridade não se divide pelo tamanho: um lote é um lote.
16. **Os cenários vêm só dos `.feature`** (D266 nº 6).
    - **A ligação com a regra:** o cenário cobre a regra cujo id (o `BR-MIGRAR-nnn` ou o da unit) está no título dele ou num comentário logo acima. A faixa de ids no cabeçalho do arquivo ("EMP-01 a EMP-10") não prova nada: com ela, toda regra pareceria coberta; sem ela, as regras sem cenário aparecem e vão ao item 17.
    - **A citação:** o arquivo e o título do cenário (`emprestimo.feature › Leitor com multa em aberto não leva livro`), com a linha só como ajuda: a linha muda quando o Reversa edita o arquivo.
    - **O cenário que cobre mais de uma fatia é dividido** (D265): cada fatia leva a parte que entrega.
17. **Regra sem cenário vai à fatia de implementação do seu fluxo, que espera a fatia de especificação do épico.** A de especificação escreve os cenários na ficha daquela, e o total do burn-up sobe quando ela fecha (item 23). Sem fatia de implementação que sirva, a de especificação propõe uma, que entra como escopo novo, com o motivo.
18. **O descarte tem prova** (D266 nº 7). O código morto que não deve voltar ganha uma fatia de paridade com testes negativos, e cada fatia lista o seu "Não implementar".
19. **A troca vira fatias próprias** (D266 nº 9), tiradas do `cutover_plan.md` e do `parity_specs.md`: o comparador, a decisão em paralelo, o roteamento, o plano de volta, a homologação com usuários e a decisão de seguir ou não.
20. **Processo do escopo sem extração não se assume** (D266 nº 15). Quando o `migration_brief.md` declara um processo sem unit, contexto, tela nem `.feature` próprio, a falta é da extração:
    - as regras que citam o processo migram com a unit delas;
    - o fluxo do processo vira uma pergunta com dono, a quem tem `produto`: nova extração, ou fora desta migração. Só com a resposta "fora" ele entra no "Não vai", com o motivo e quem aprovou, como todo descarte (`cli/reversa.mjs:571`).

    O sinal costuma estar no próprio `parity_specs.md`, na lista de lacunas declaradas (um fluxo "não escavado"), ou numa regra que cita uma unit que não existe.

### As conferências

21. **Toda regra tem destino e, se coberta, cenário** (D266 nº 8): fatia com cenário ligado (item 16), fatia de especificação, "Já existe" ou "Não vai". O `sabia projeto` já recusa a regra 🟢 sem destino; passa a avisar a regra coberta sem cenário ligado.
22. **A decisão tem prazo** (D266 nº 8): a véspera da primeira fatia que ela segura. O Sabiá já faz isso com a pergunta (`itens.md:31`); passa a valer para toda decisão que bloqueia uma fatia.

### O acompanhamento

23. **Um burn-up só** (D266 nº 16). Na migração com `.feature`, ele substitui o de hoje e conta cenários; fora dela, fica como está, por itens.
    - **O feito** são os cenários das fatias concluídas (passando, revisadas e conferidas). Cenário que volta a falhar não baixa a curva: aparece na Conferência, que já mostra o que "deixou de estar provado" (`cli/mapa.mjs:116-133`).
    - **O total** são os cenários de todas as fatias, contados como no item 15. Ele só muda com data: quando uma fatia de especificação fecha (a data dela) ou quando a extração muda (a data da foto, item 29). A marca diz o porquê, como o burn-up já faz com o item que entra.
    - **A previsão, o farol e o corte de escopo** passam a contar cenários por semana: a vazão em cenários concluídos (`previsaoDe` e o Monte Carlo, `cli/metricas.mjs:188-194`) e o corte somando cenários (`corteDe`, `cli/burnup.mjs:87-93`). Misturar o total em cenários com a vazão em fatias daria uma data sem sentido.
    - As fatias sem cenário (fundação, troca) não mexem na linha: aparecem na release, que só fecha com elas.
24. **A release mostra** as fatias, as prontas, os cenários, os concluídos e as regras sem fatia, na aba Releases e na tela.
25. **A pergunta mostra a situação:** aberta, vencida (passou do prazo) ou respondida.
26. **A capacidade de revisão só avisa** (D266 nº 16). Um campo novo na equipe diz quantas fatias por semana cada pessoa revisa. A carga da semana soma o peso das fatias que vão à revisão nela (1 na padrão, 2 na reforçada); acima da capacidade, a planilha e o relatório avisam. O cronograma e a previsão continuam pela vazão.
27. **A planilha** (`cli/planilha.mjs:136-147`: Resumo, Itens, Cronograma, Releases, Perguntas, Não vai, Mapa de-para e Conferência):

    | O que passa a mostrar | Hoje | Item |
    |---|---|---|
    | o progresso pelos cenários | o burn-up por itens; a Conferência conta os provados, fora do burn-up | 23 |
    | por release: fatias, prontas, cenários, concluídos, regras sem fatia | a release com feitos e itens | 24 |
    | as regras com cenário e release | o Mapa de-para, sem as duas colunas | 29 |
    | a situação da pergunta | Perguntas, com dono, prazo, o que segura e resposta | 25 |
    | a carga de revisão por semana e a sobrecarga | o limite de WIP por estado, com o `em-revisao` | 26 |
    | a verificação de cada fatia | não existe | 14 |
    | o "pronto quando" por tipo | não existe | 13 |

    Ficam como estão: as voltas de revisão e a taxa de retrabalho (`cli/metricas.mjs:203-209`), o caminho crítico e a folga do Cronograma, e o burn-up calculado pelo histórico, sem foto semanal.

### O relatório para a direção

28. **Uma página para quem está acima do projeto** (D266 nº 17), gerada por `npx sabia relatorio` em HTML que se imprime como PDF, sem dependência nova. A direção conta como dentro do projeto (D59 nº 1): o relatório traz "atrasado" e "em risco"; o portal segue sem rótulo de prazo (D58). Não traz id de regra, fatia nem nome de pessoa.

    | Parte | O que mostra | De onde vem |
    |---|---|---|
    | Cabeçalho | o projeto, a data, o prazo e o farol | os acordos e o `farolDe` (`cli/metricas.mjs:196-201`) |
    | Quanto andou | o percentual e o término com 50% e 85% de chance | o burn-up e a previsão (item 23) |
    | O gráfico | o burn-up, o mesmo da tela Andamento | `cli/burnup.mjs` |
    | As releases | a frase, o prazo, a previsão, a situação e o percentual de cada uma | as releases e o cronograma |
    | Entregue no período | as releases concluídas desde a data pedida (`--desde`; sem ela, o último período) | o `concluida_em` das releases |
    | O que está pegando | no máximo 5 linhas, cada uma com o efeito no prazo: a pergunta vencida que segura uma release; a etapa mais lenta que o normal, pelos dias de cada Trabalho (especificação, desenvolvimento) e pelo tempo em revisão; a semana com revisão acima da capacidade | as perguntas, as métricas (`entregasDaSprint`, `revisaoDosItens`, a idade do que está em andamento, `cli/metricas.mjs:66-69`, `:203-209`, `:244-247`) e o item 26 |
    | As próximas releases | as 2 ou 3 seguintes, com o prazo e a previsão | as releases |

### Os arquivos do Sabiá na migração

29. **Fica só o que ainda é preciso** (D266 nº 14):

    | Arquivo | Fica? | Por quê |
    |---|---|---|
    | `molde-migracao.md` | sai | os grupos e as categorias davam os épicos e as releases; agora são o contexto e o marco. Sai com ele o `cli/molde.mjs` do caminho da migração |
    | `confronto.md` | fica, só quando o sistema novo já tem parte do que migra | é a única fonte, regra a regra, do lugar no sistema novo que o "Já existe" exige (`cli/projeto.mjs:87`); o `target_domain_model.md` só diz reuso ou delta por faixa de regras. Também dá a data com que a foto envelhece (`cli/reversa.mjs:206`) e a dica do mapa (`cli/mapa.mjs:272-279`). Quando o destino não tem nada do que migra, não se grava |
    | `cobertura.md` | fica, menor | guarda o que não está em outro lugar: as linhas da extração, da política "Quando discordam" e da virada, as Perguntas, o "Já existe" e o "Não vai" com quem aprovou. Sai a tabela Itens, porque a Fonte está na ficha, e a linha Molde |
    | `mapa-migracao.md` | fica | a conferência de que toda regra tem destino; ganha as colunas Cenário e Release, e perde "Grupo e categoria" |
    | `extracao.json` | fica | a foto da extração, com que o comando vê o que mudou; passa a guardar também os cenários de cada fatia, para o total do burn-up ter data |

## Os formatos

Nomes propostos; o agente do Sabiá pode ajustá-los, mantendo o sentido.

- **Ficha da fatia** (`schemas/ficha.schema.json`, que tem `additionalProperties: false`): novos `tipo_fatia` (`fundação`, `especificação`, `implementação`, `paridade`), `verificacao` (`padrão`, `reforçada`), `origem` (`unit`, `contexto`), `onde_mexer` (lista) e `nao_implementar` (lista). Os campos `regras` (`numero`, `texto`, `fonte`) e `cenarios` já existem: a regra leva o texto inteiro e a fonte no `requirements.md`; o cenário ganha um terceiro ramo no `oneOf`, `{ feature, titulo }`, além do Dado/Quando/Então e do requisito.
- **Release no `roadmap.md`:** as linhas Prova, Pré-requisitos, Portão e Fonte, além de Objetivos, Depende de e Concluída em.
- **Equipe** (`schemas/equipe.schema.json`): a capacidade de revisão por pessoa, em fatias por semana.
- **Pergunta:** a situação é calculada, e não se grava.

## O que já existe no Sabiá

- A regra 🟢 sem destino impede a gravação, e a 🔴 sem dono também.
- O prazo da pergunta sai do cronograma (item 22).
- A regra que diz o que o sistema não faz pede um cenário que falha se ele fizer, e a ficha leva o que não implementar (`itens.md:33`, `cronograma.md:19`).
- Fundação, carga de dados e virada já são itens, na ordem fundação → dados → regras → telas → virada.
- A Conferência por regra ou por cenário, com o que deixou de estar provado (`cli/mapa.mjs:116-133`).
- As voltas de revisão, a taxa de retrabalho, o tempo em revisão, o caminho crítico e a folga.

## O que contraria o Sabiá de hoje

- **O épico:** um por casa da grade passa a um por contexto; o molde deixa de cortar o plano.
- **O épico nasce aprovado e fatiado:** sem passar pelo `sa-refinar.moldar` e pelo `sa-prd.prd`, e sem que o sim do PRD aprove os requisitos (`fluxo/sa-prd/prd/passos/aprovar.md:13-14`).
- **Os requisitos nascem na gravação:** a trava `elm-pelo-especificador` (`fluxo/travas.json`) diz que requisito só é criado pela `sa-especificar.elm` e pela `sa-prd.prd`; a gravação do projeto migrado passa a criá-los (D265).
- **O item de paridade:** hoje não se cria item só de paridade, salvo um antes da virada (`itens.md:32-33`); os itens 15, 18 e 19 pedem fatias de paridade próprias.
- **O corte das fatias:** das regras da casa passa aos `.feature`.
- **O refinamento:** o cenário que falta nasce numa fatia de especificação, e não no `sa-refinar.detalhar`.
- **O número de releases:** sem limite na migração; hoje o passo `releases` pede de 2 a 5.
- **A leitura da raiz:** as precedências passam a vir da `migration/` (`handoff.md`, `target_domain_model.md`, `data_migration_plan.md`), e não do `dependencies.md` e da `spec-impact-matrix.md` (`precedencias.md`, "Origem Reversa"); o catálogo da raiz deixa de ser fonte quando há `migration/`.
- **O burn-up e a previsão** em cenários, na migração.

## Onde mexer

| O quê | Onde |
|---|---|
| A leitura da `migration/` (contextos, componentes, `handoff.md`, modelo de domínio, estratégia) e os caminhos sem cada fonte | `cli/alvo.mjs`, `cli/reversa.mjs`, `fluxo/sa-planejamento/projeto/passos/origem-reversa.md`, `cli/framework/skills/sabia/references/reversa.md` |
| O épico por contexto, no lugar da casa da grade | `fluxo/sa-planejamento/projeto/passos/molde.md` e `itens.md`, `cli/projeto.mjs:103-108` e `:146-151`, `cli/molde.mjs`, `cli/sincronia.mjs`, `template/sa-planejamento/projeto.md` |
| O épico aprovado e fatiado na gravação | `cli/projeto.mjs` (gravação), `schemas/epico.schema.json`, `template/sa-refinar/pitch.md`, `template/sa-prd/prd.md`, `template/sa-refinar/epico.md`, `fluxo/sa-prd/prd/passos/aprovar.md` |
| Os requisitos na gravação | ver o anexo; e `fluxo/travas.json` |
| A release como marco, com prova, pré-requisitos, portão e fonte | `fluxo/sa-planejamento/projeto/passos/releases.md`, `template/sa-planejamento/roadmap.md`, `cli/projeto.mjs` |
| Os tipos, a verificação, o tamanho pelos cenários, a ligação regra-cenário e a ficha | `itens.md`, `schemas/ficha.schema.json`, `template/sa-refinar/ficha.md`, `cli/reversa.mjs`, `fluxo/sa-refinar/regras.md` |
| As precedências pela `migration/` | `fluxo/sa-planejamento/projeto/passos/precedencias.md` |
| A conferência de destino e cenário, e o prazo das decisões | `cli/reversa.mjs` (a trava), `cli/mapa.mjs`, `fluxo/sa-planejamento/projeto/passos/cronograma.md` |
| O burn-up, a previsão e o corte em cenários | `cli/burnup.mjs`, `cli/metricas.mjs`, `cli/cronograma.mjs` |
| A release, a pergunta e a capacidade de revisão na planilha | `cli/planilha.mjs`, `schemas/equipe.schema.json` |
| O relatório | um comando novo, `cli/relatorio.mjs` |
| O molde e a tabela Itens fora da cobertura; o confronto opcional; a foto com os cenários | a função `textoDaCobertura` em `cli/reversa.mjs`, `cli/projeto.mjs:163-175`, `cli/mapa.mjs`, `cli/sincronia.mjs`, `fluxo/sa-planejamento/projeto/passos/confronto.md` |

## Como conferir

- **A fixture** de `cli/reversa.test.mjs` não ganha caso inventado: os arquivos da `migration/` que ela passar a ter seguem os modelos do Reversa (`agents/<agente>/references/templates/`), com a biblioteca fictícia que o Sabiá já usa (`sabia-exemplos/migracao`). A variante em tabela do `target_business_rules.md` entra na forma em que o Reversa a grava. Não há fixture à parte: o caminho quando falta uma fonte (item 5) se confere tirando o arquivo da mesma fixture.
- **Entrega 1:** nada da raiz entra, salvo o `requirements.md` pelas regras que migram; a regra descartada só aparece no "Não vai" e no "Não implementar"; as duas formas da Origem levam ao texto inteiro; sem cada fonte, o caminho do item 5 vale, com aviso.
- **Entrega 2:** um épico por contexto, com a soma das contagens, mais fundação, paridade e troca (sem o `target_architecture.md`, um por unit); o épico nasce `fatiado`, com o pitch e o PRD aprovados pelo usuário do "ok" e a data; cada fatia tem tipo, verificação, título pelo comportamento, tamanho pelos cenários (o esquema vale 1, o cenário-meta não conta), cenários citados pelo título, o texto inteiro das regras e o "Onde mexer"; a faixa do cabeçalho não liga regra; a regra sem cenário fica numa fatia de implementação que espera a de especificação; o código morto está numa fatia de paridade; não se grava o molde, nem o confronto quando o destino não tem nada; o processo do brief sem extração vira pergunta com dono, e não "Não vai".
- **Entrega 3:** a do anexo.
- **Entrega 4:** cada release tem frase, prova, pré-requisitos, portão e fonte, na ordem das transições; sem o `target_screens.md`, a ordem do `handoff.md`; a conferência dá 0 regras sem destino e avisa a coberta sem cenário; a precedência sai da `migration/`; a decisão que segura uma fatia tem prazo.
- **Entrega 5:** o burn-up conta os cenários das fatias concluídas; o total muda só com data (a fatia de especificação que fecha, a foto que muda); a previsão usa a vazão em cenários; um cenário que volta a falhar não baixa a curva e aparece na Conferência; fora da migração, o burn-up é o de hoje; a release tem as colunas do item 24; a pergunta vencida aparece como vencida; a semana com carga acima da capacidade é avisada, com o peso 2 da reforçada; a fatia G com verificação padrão gera aviso; o `relatorio` gera uma página com as sete partes do item 28, sem id de regra, fatia nem nome de pessoa, e imprime sem cortar.
- Sem `migration/`, o projeto monta como hoje.

## Em aberto, para o agente do Sabiá perguntar

- A fatia de especificação conta no cronograma com o mesmo peso das outras, ou só a revisão dela?
- O relatório sai quando alguém pede, ou também numa rotina? E quem pode gerá-lo?
- Projeto já gravado antes desta mudança: refaz os épicos, as releases e as fatias, ou só acrescenta o que falta (tipo, prova, origem e os requisitos, com um `--requisitos` à parte)?
- O "de 2 a 5" releases do passo `releases` continua fora da migração, ou também sai? (Na migração não há limite, item 9.)
- O cenário de uma regra com decisão humana pendente entra no total do burn-up antes da resposta, ou só depois?

## Anexo: a entrega 3, os requisitos e as specs

Decidido com o usuário em 2026-12-29 (D264 e D265, mudadas em parte pela D266). Os itens levam a letra R para não se confundirem com os do plano.

### O problema

Na migração a partir do Reversa, o `sabia projeto` monta épicos, fatias, releases e cronograma a partir das regras da extração, mas não cria nenhum requisito: com a extração presente, ele nem procura os que já existem (`cli/projeto.mjs:148`). O requisito só nasce no refinamento de cada fatia (`fluxo/sa-refinar/detalhar/passos/artefatos.md:22-28`). Até lá, o analista de negócio não tem o que validar, e a tela Requisitos mostra só "Fatias sem requisito".

O catálogo completo já existe, na extração lida e no mapa (`cli/mapa.mjs:60-86`). Falta ele virar requisito.

### O que muda

R1. **Os requisitos nascem na montagem.** Ao gravar o projeto (`sabia projeto --gravar`), o Sabiá cria os requisitos a partir do catálogo, antes de qualquer fatia andar.
R2. **Requisito funcional e regra de negócio, separados.** A extração traz os dois, e cada um vira o tipo dele no Sabiá (`TIPOS_REQ`, `cli/requisitos.mjs:19`):
   - **O que o sistema antigo faz vira RF.** Todo requisito funcional da seção "Requisitos Funcionais" do `requirements.md` de cada unit com regra que migra, fora os de "Só no cálculo antigo", vira um RF, no `template-rf.md`: "O sistema deve <capacidade>" (D266). Ele nasce no épico do contexto da unit. A seção não tem coluna que ligue o RF a uma regra (`agents/reversa-writer/references/requirements-template.md:19`): o RF que cita no texto o id de uma regra que migra se liga à fatia dessa regra; o outro fica só no épico, e o especificador o liga no refinamento.
   - **As regras que o sistema antigo segue viram REG.** As regras de negócio (`BIB-EMP-03` no `business-rules.md`, `emprestimo/R3` na unit) viram REG, uma por assunto, com as condições R1…Rn e o id de cada regra da extração em `sources`, como o `sa-especificar.documentar` já faz (`fluxo/sa-especificar/documentar/passos/escrever.md:10-19`). Regra não é RF, e o RF não guarda as regras como conteúdo.
   - **O RF cita a REG.** No item em que a regra se aplica, o RF cita o id e o título da REG (`template-rf.md:12`). A ligação sai do id citado no texto do RF, ou da coluna Origem quando a extração a tem (`apelidos`, `cli/reversa.mjs:385-386`).
   - **As histórias não viram HF na montagem.** As `user-stories/` são anteriores à migração e descrevem a jornada do legado; a HF nasce no refinamento, como hoje (D266).
   - **Caso de uso não é artefato do Reversa.** Lá, "caso de uso" só nomeia o corte das units (`granularity`); não há `UC-` na extração, e por isso não nasce UC.
   - **RNF nasce só como candidato.** A seção "Requisitos Não Funcionais" do `requirements.md` é inferida do código, e parte dela descreve só o legado. Cada linha entra como candidato a RNF, que quem tem `produto` aceita ou descarta um a um; aceito, vira RNF `em-analise` (D266).
R3. **Só as regras 🟢 viram REG.** A pista 🟡 continua "a confirmar" e vira requisito quando alguém a confirmar. A pergunta 🔴 continua como `PER-nn`, com dono, segurando a fatia (`cli/reversa.mjs:430-431`, `cli/projeto.mjs:77-82`); respondida, a regra vira requisito.
R4. **A origem fica no requisito.** O RF guarda o id do requisito funcional da extração, e a REG, os ids das regras, em `sources`, para o mapa e para quem revisa.
R5. **Já ligado à fatia.** A fatia cuja Fonte cita a regra ou o requisito funcional recebe o RF e as REG dele nos Artefatos afetados: `inclui` na primeira, `altera` nas seguintes, como o `sabia projeto` já faz fora do Reversa (`cli/projeto.mjs:150`). A ligação continua num sentido só, gravado na fatia; o caminho de volta, da regra para as fatias, segue calculado pelo mapa.
R6. **Nasce "falta aprovar".** O requisito de regra 🟢 entra em `em-analise`, sem `verified`, mesmo sendo fato do código. Quem valida é quem tem `especificador` ou `produto` (`cli/requisitos.mjs:427-431`), um a um ou em lote.
R7. **"Já existe" nasce aprovado e implementado, sem fatia.** A regra da tabela "Já existe" não vira item nem entra nos Artefatos afetados de nenhuma fatia: vira REG `implementado`, sem ligação a item (e o RF cujas regras estão todas no "Já existe" também), com `verified` de quem está no "Aprovado por" da linha e a data do "Em", como no lote do `sa-especificar.documentar` (`--implementado`). Sem "Aprovado por", nasce `em-analise`, com o aviso que já existe (`cli/reversa.mjs:529-530`).
R8. **"Não vai" não vira requisito.** Continua na tabela "Não vai", com o motivo obrigatório (`cli/projeto.mjs:88`). O descarte proposto pelo Reversa continua sem virar "não vai" sozinho (`cli/reversa.mjs:571`).
R9. **O refinamento completa, não cria.** O `sa-refinar.detalhar` encontra o requisito já ligado à fatia e trabalha na cópia dele; só cria um novo para o que a extração não tinha. Muda o passo `artefatos` e a regra do "requisito não documentado" (`fluxo/sa-refinar/regras.md:13-14`).

**Fonte desta parte:** o modelo do redator do Reversa (`agents/reversa-writer/references/requirements-template.md:17-22` e `SKILL.md:81,148,207`), conferido no exemplo fictício `sabia-exemplos/migracao`. A seção `## Requisitos Funcionais` tem as colunas `ID | Requisito | Prioridade | Critério de Aceite` (a fixture do Sabiá traz também `Origem`), e o RF é uma frase no infinitivo sobre o que a unit faz, sem papel nem fluxo de ator.

### As specs prontas do Reversa entram na fatia

Hoje o Reversa entra só como mapa e fonte das regras, por id: a ficha cita os ids, e os cenários, o design e as tarefas da fatia são escritos do zero, a partir das entrevistas (`fluxo/sa-refinar/detalhar/passos/cenarios.md:12-13`, `fluxo/sa-plano/plano/passos/escrever.md:14-29`). A extração já traz isso pronto por unit, e deve ser trazida, não refeita:

R10. **Os cenários vêm dos `.feature` da `migration/`.** Os `.feature` do `parity_tests/` viram os `CT-nn` da ficha da fatia, já na montagem, ao lado do RF que cobrem, cada um citado pelo arquivo e pelo título do cenário, com a linha só como ajuda, e ligado à regra pelo id no título ou num comentário logo acima (item 16). O cenário que cobre mais de uma fatia é dividido: cada fatia leva a parte dele que ela entrega. Os critérios Dado/Quando/Então do `requirements.md` não entram na montagem, porque não citam o id da regra e foram escritos antes da curadoria: são consulta da fatia de especificação, conferidos contra as regras dela. O `edge-cases.md` fica fora, porque o caso de borda do legado pode nem existir no sistema novo (D266).
R11. **O design vem da arquitetura alvo.** O `sa-plano.plano` parte do que a `migration/` diz do sistema novo: os componentes e o "Local no alvo" do `target_architecture.md`, o "Mapeamento legado → novo" do `topology_decision.md`, o `target_data_model.md` e o `target_screens.md`, mais o `contracts.md` e o `openapi/`. Ele os traz para o `design.md` da spec, no formato Kiro ou OpenSpec, citando a origem. Hoje esses arquivos são só pesquisa (`fluxo/sa-plano/plano/passos/pesquisa.md:14-15`). O `design.md` da unit descreve o legado (as rotinas, os dados lidos e gravados, o fluxo do sistema antigo) e fica para consulta (D266).
R12. **As tarefas não partem do `tasks.md` da unit.** Ele descreve o comportamento do legado, citando o trecho do código antigo e sem escolher tecnologia. Fica para consulta, e as tarefas da spec saem do design da spec, como hoje (D266).
R13. **O que fica de fora continua citado.** O que não couber na ficha nem na spec (o `legacy-mapping.md`, a rastreabilidade do código, o `risk_register.md`) fica como referência, por caminho, para a pesquisa.
R14. **A fatia pequena (P) não ganha spec.** Ela leva só os cenários da extração na ficha, como hoje leva os da entrevista.

### O que não muda

- Os estados do mapa (sem destino, planejada, entregue, provada, não vai, a confirmar) e o cálculo deles.
- A trava da montagem: regra 🟢 sem destino impede a gravação (`cli/reversa.mjs:470`); na virada, só avisa (`cli/mapa.mjs:176-186`).
- A aprovação: a marca do texto em `verified`, que cai se o texto mudar (`cli/requisitos.mjs:506-528`), e o `requisitos levar`, que recusa o que está sem aprovação (`:554`).
- Requisito sem aprovação não trava a fatia: avisa no plano e no merge, como hoje.
- O Sabiá continua só lendo a `_reversa_sdd/`.

### Onde mexer, das specs

| O quê | Onde |
|---|---|
| Os `.feature` viram CT na ficha | `cli/projeto.mjs` (gravação), `fluxo/sa-refinar/detalhar/passos/cenarios.md`, `template/sa-refinar/ficha.md:53-107` |
| A arquitetura alvo no `design.md` da spec | `fluxo/sa-plano/plano/passos/pesquisa.md` e `escrever.md`, `template/sa-plano/spec-kiro.md` |
| A referência | `cli/framework/skills/sabia/references/reversa.md:44-58` |

### Onde mexer

| O quê | Onde |
|---|---|
| Criar os requisitos ao gravar o projeto migrado | `cli/projeto.mjs` (gravação), usando o que `requisitos novo` já faz em `cli/requisitos.mjs` |
| Agrupar as regras por requisito da extração | a leitura da extração em `cli/reversa.mjs:266-312` |
| Ligar o requisito à fatia pela Fonte | `cli/projeto.mjs:150`, que hoje só vale fora do Reversa |
| O "Já existe" como requisito implementado | `cli/projeto.mjs` e o lote de `fluxo/sa-especificar/documentar/passos/aprovar.md` |
| O refinamento achar o requisito pronto | `fluxo/sa-refinar/detalhar/passos/artefatos.md`, `fluxo/sa-refinar/regras.md`, `fluxo/sa-refinar/detalhar/passos/ficha.md:13` |
| A pista confirmada e a pergunta respondida virarem requisito | o fluxo que resolve `PER-nn` e o "a confirmar" |
| A referência e o modelo | `cli/framework/skills/sabia/references/reversa.md`, `template/sa-planejamento/projeto.md` |
| Criar o requisito na gravação, apesar da trava `elm-pelo-especificador` | `fluxo/travas.json` |
| O sim do PRD da migração não aprova os requisitos | `fluxo/sa-prd/prd/passos/aprovar.md:13-14` |

### Como conferir

- Projeto de exemplo com extração (a fixture de `cli/reversa.test.mjs`): depois de `sabia projeto --gravar`, o `emprestimo/RF-01` vira um RF que cita a REG de `BIB-EMP-03`; as regras viram REG por assunto; tudo `em-analise` e ligado à fatia da Fonte.
- Nenhuma regra vira RF, e nenhum RF guarda regras como conteúdo; a 🟡 e a 🔴 não viram requisito.
- O "Já existe" com aprovador nasce `implementado` e aprovado, sem nenhuma fatia ligada; sem aprovador, `em-analise` com aviso. Ele não aparece em "Fatias sem requisito" nem conta como requisito de fatia.
- `requisitos situacao` mostra os novos em "falta aprovar", e "Fatias sem requisito" cai para as fatias sem regra 🟢.
- O refinamento de uma fatia migrada não cria requisito duplicado.
- O mapa e a trava da montagem dão o mesmo resultado de antes.
- A fatia migrada nasce com os CT dos `.feature`, citados pelo arquivo e pelo título, e o `detalhar` não os reescreve; nenhum CT vem dos critérios do `requirements.md` nem do `edge-cases.md`.
- Todo RF da seção "Requisitos Funcionais" nasce, menos os de "Só no cálculo antigo"; o que cita uma regra que migra se liga à fatia dela, e o outro fica só no épico. O RNF aparece como candidato, e nenhuma HF nasce na montagem.
- O sim do PRD na gravação não aprova os requisitos: eles continuam em "falta aprovar".
- A spec da fatia migrada traz o design pela arquitetura alvo da `migration/`, citando a origem; nada vem do `design.md` nem do `tasks.md` da unit.

### Em aberto, para o agente do Sabiá perguntar

- O título e a funcionalidade do requisito: os da extração (`requirements.md` da unit) ou os do épico (o contexto)?
- O assunto de cada REG: as seções do `business-rules.md`, a unit, ou o que o `documentar` já usa?
- Regra citada por fatias de releases diferentes: a primeira fatia, na ordem do cronograma, recebe o `inclui`?
- Projeto já gravado antes desta mudança: a mesma pergunta do fim deste plano (refazer, ou acrescentar com um `--requisitos` à parte).
