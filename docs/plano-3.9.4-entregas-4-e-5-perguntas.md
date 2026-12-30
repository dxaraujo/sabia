# 3.9.4, entregas 4 e 5: o que já está respondido e o que falta perguntar

Fontes: `docs/planejamento-da-migracao.md` (plano), `docs/plano-3.9.4-decisoes.md` (decisões), D266 (`~/Pessoal/sabia-app/docs/especificacao.md:572`),
modelos do Reversa (`~/Pessoal/sabia-backup-sessao/externos/reversa/agents/*/references/templates/`).

## Entrega 4

### Item 9: a release como marco

Fatos:
- A frase vai em Objetivos; o `roadmap.md` ganha as linhas Prova, Pré-requisitos, Portão e Fonte (plano:190).
- Sem limite de releases na migração; fora dela, de 2 a 5 (decisões:9; `fluxo/sa-planejamento/projeto/passos/releases.md:10`).
- A última é a prova de aceitação: suíte inteira, lote de paridade, homologação e troca (plano:88; D266 nº 3).
- Um épico pode ter fatias em mais de uma release: o `releases.md:11` já diz "a fatia só leva a coluna quando sai em outra".
- Hoje o rascunho só lê Release, Dentro de e Objetivos (`cli/acoes/projeto-do-rascunho/rascunho.mjs:17`; `template/sa-planejamento/projeto.md:9`),
  e o `roadmap.md` tem Dentro de, Objetivos, Depende de, Início, Fim e Concluída em (`cli/projeto/releases.mjs:26-44`). As linhas novas
  entram nos dois.
- O modelo do Reversa tem uma só lista de pré-requisitos e um só "go / no-go", os da troca inteira
  (`reversa-strategist/references/templates/cutover_plan.md:18-21`, `:46-52`). O risco tem Status (aberto, mitigando, aceito, encerrado)
  e não cita unit (`risk_register.md:17-27`); o leitor já lê os abertos (`cli/migracao/alvo.mjs:78`).

Pergunta P1. **De onde sai o portão (e os pré-requisitos) de uma release que não é a da troca?** O `cutover_plan.md` só tem o da troca.
- A. Da própria prova: o portão é "os cenários da release passando", e os pré-requisitos são as releases de que ela depende. Base: plano:88
  ("traz a prova ... e o portão para passar à seguinte"); `releases.mjs:41` (Depende de). Consequência: só a última leva o `cutover_plan.md`.
- B. O go / no-go e os pré-requisitos do `cutover_plan.md` em toda release. Base: plano:99 (a tabela não restringe à troca). Consequência:
  todas as releases repetem o mesmo portão.
- C. Sem fonte, o agente propõe e pergunta a quem tem `produto`, dizendo que não achou. Base: plano:92 (o caminho do item 10 sem fonte).

Pergunta P2. **Que risco vai a qual release?** O risco não cita unit.
- A. Os riscos abertos e mitigando vão todos ao portão da última release. Base: plano:99; `risk_register.md:27`.
- B. Só à release dos épicos cujas units o risco cita, como no pitch; o que não cita nenhuma não vai a release. Base: decisões:30
  ("cada risco vai só aos épicos cujas units ele cita"). Consequência: quase nenhum risco chega (`plano-3.9.4-entrega-2-conferencia.md:103`).

### Item 10: a ordem pelo fluxo do sistema novo

Fatos:
- As transições já são lidas: `lerAlvo` dá `telas: [{ nome, origem, transicoes }]` (`cli/migracao/alvo.mjs:63`, `:74-75`), do campo
  "Transições de saída" do modelo (`target_screens.md:41`). Hoje só o `reversa migracao` as mostra (`alvo.mjs:101`).
- O `handoff.md` não traz ordem por contexto: só "Implementar bottom-up ... infraestrutura → dados → domínio → aplicação → bordas"
  (`reversa-migrate/references/templates/handoff.md:77-78`). O `target_domain_model.md` não tem campo de dependência: as Entidades têm
  "Aggregate dono" e "Origem no legado" (`target_domain_model.md:30-32`). A ordem padrão do Sabiá já é a mesma do handoff
  (fundação → dados → regras → telas → virada, `fluxo/sa-planejamento/projeto/passos/itens.md:28-29`).
- A tela não diz a que unit ou contexto pertence: a Origem é o arquivo do legado (`target_screens.md:37`). A ligação tela → épico, quando
  a Origem não leva à unit, cai no caminho 3 do item: o agente propõe e pergunta a quem tem `produto`, dizendo que não achou (plano:92).
- A ordem é proposta pelo agente no passo `releases` e decidida por quem tem `produto` (`releases.md:10-19`); o CLI confere que quem o item
  espera não está numa release depois da dele (`releases.md:11-12`). Nada a perguntar.

### Item 11: os outros dados da release

Fatos:
- A estratégia escolhida está na "Decisão humana › Estratégia escolhida" do `migration_strategy.md` (`reversa-strategist/references/templates/migration_strategy.md:51-55`),
  com os Prós e Contras de cada uma (`:24-26`). O Sabiá ainda não lê esse arquivo (só o cita em `AGENTES`, `cli/migracao/alvo.mjs:10`):
  a leitura é nova no `alvo.mjs` (plano:69). Sem a "Decisão humana" preenchida, vale a "Recomendação do Strategist" (`:44-46`) só como
  proposta, e o agente pergunta (o caminho sem fonte, plano:92).
- O catálogo diz o que cada estratégia pede (`reversa-strategist/references/migration-strategies.md:7-25`): Strangler Fig é incremental
  e com roteamento, Big Bang é uma janela só, Parallel Run pede prova de equivalência por longo período. Quantas releases a troca leva é
  proposta do agente com o ok de quem tem `produto` (`releases.md:19`), citando a estratégia na Fonte. Nada a perguntar.
- As fatias da troca já estão decididas: as seis do plano mais uma por passo do `cutover_plan.md` (decisões:45-46); os passos já são lidos
  (`alvo.mjs:91`, `virada`).
- A prova conta os `.feature` de `parity_tests/`, inclusive `negativas/` e `screens/` (plano:97), como no item 15, com o cenário-meta fora
  (decisões, "o cenário-meta dos negativos tem a tag `@meta`").
- A Fonte é texto: "Nomes propostos; o agente do Sabiá pode ajustá-los, mantendo o sentido" (plano:187). Proposta: uma linha "Fonte" com
  o arquivo de cada parte (`Prova: parity_tests/ · Portão: cutover_plan.md › Critérios de go / no-go`).

## Entrega 4, as conferências

### Item 21: toda regra tem destino e, se coberta, cenário

Fatos:
- O erro da regra 🟢 sem destino já existe: "regras 🟢 fora dos itens, do 'já existe' e do 'não vai'" (`cli/migracao/reversa.mjs:518-520`);
  o mapa já tem o estado "sem destino" (`cli/migracao/mapa.mjs:67`, `:103`).
- Os quatro destinos (plano:132): fatia com cenário ligado, fatia de especificação (a regra fica na de implementação, que espera a de
  especificação do épico: plano:121; decisões, "a fatia de especificação é uma por épico"), "Já existe" ou "Não vai".
- "Coberta sem cenário ligado", logo, é a regra numa fatia de implementação sem cenário cujo id (tag ou título) a cite, e cuja fatia não
  espera a de especificação do épico: é o aviso novo. A ligação é a tag do id (`plano-3.9.4-e-cenarios.md`, linha "16, a ligação": "o id
  vira tag (`@BR-MIGRAR-001`, `@EMP-03`)"), e a faixa do cabeçalho não liga (plano:118).
- A regra descartada só fica em `descartadas` (o "Não vai"), e a sem decisão sai das regras com o aviso "não decidiu N regras"
  (decisões:20-22): nenhuma das duas entra na conta de destino. A com decisão pendente fica e segura a fatia (decisões:21).
- O aviso sai no `sabia projeto` (plano:132) e na conferência do projeto gravado (decisões:35, o mesmo padrão de "aviso na conferência").
  Nada a perguntar.

### Item 22: a decisão tem prazo

Fatos:
- O prazo da pergunta já é calculado na gravação: sem `Até`, a véspera do período do primeiro item que ela segura, nunca antes de hoje
  (`cli/acoes/projeto-do-rascunho/arquivos.mjs:13-16`; `template/sa-planejamento/projeto.md:75`); a vencida já gera aviso
  (`cli/migracao/sincronia.mjs:106`; `cli/situacao/entrada.mjs:90`).
- Na migração, toda decisão que segura fatia já vira pergunta: a decisão humana aberta e a ambiguidade pendente (`cli/migracao/reversa.mjs:291`),
  o `ambiguity_log.md` e os "Riscos e Lacunas" (decisões:25-26), e a regra com decisão pendente segura a fatia (decisões:21). Logo o
  "passa a valer para toda decisão" (plano:133) é cobrir com o cálculo de hoje as perguntas que nascem na montagem. Falta só o `Segura` delas
  apontar a fatia da regra (a da unit).
- A pergunta que segura uma release (decisões:47): o único caminho embasado é a mesma regra, "a véspera da primeira fatia que ela segura"
  (plano:133; D266 nº 8), lida como a primeira fatia da release no cronograma. No escopo `fechado` a release não tem Início próprio: "as
  datas saem do cronograma dos itens" (`releases.md:16-17`). Fato, não pergunta.
- Fora daqui: o que acontece no projeto gravado com a resposta "nova extração" é do item 20 (entrega 2), não da 4.

## Entrega 5

### Item 23: um burn-up só, por cenários

Fatos:
- Hoje o burn-up conta fatias e bugs (`CONTA`, `cli/projeto/backlog.mjs:38`; `cli/calculo/burnup.mjs:74-76`), a foto por dia é `fotoDe`
  (`burnup.mjs:29-35`), a vazão conta fatias e bugs concluídos por período (`ENTREGA`, `cli/calculo/metricas.mjs:110`, `:123-133`), e o
  corte é uma busca pelo número de itens que cabe (`corteDe`, `burnup.mjs:59-66`). Os três ganham o peso "cenários da fatia"; o corte
  passa a somar cenários (plano:140).
- Quando vale: migração com `parity_tests/`; sem cenários, "o burn-up conta fatias" (plano:67). Fora da migração, como hoje (plano:137).
- Os cenários de cada fatia vêm do `.feature` dela (`featureDaFicha`/`comCenarios`, `cli/projeto/cenarios.mjs:67-77`), com o esquema
  valendo 1 e o `@meta` fora (plano:115; decisões, "o cenário-meta dos negativos tem a tag `@meta`").
- O bug não é fatia: o feito são "os cenários das fatias concluídas" (plano:138), e o cenário que volta a falhar não baixa a curva
  (plano:138). Logo o bug não mexe na linha na migração, como as fatias sem cenário (plano:141).
- A data de entrada de cada cenário: o copiado de `parity_tests/` (com a tag `@paridade:…`, decisões:4-5) entra com a fatia ou na data da foto
  da extração que o trouxe (plano:139; `extracao.json` guarda os cenários de cada fatia, plano:182); o escrito pela fatia de especificação
  (sem a tag `@paridade:`) entra na data em que ela fecha (plano:139). A tag já distingue os dois. Nada a perguntar.
- O cenário de regra com decisão pendente entra já no total (decisões:10).
- O cronograma (caminho crítico, `vazao_inicial` em itens, `dias_por_tamanho`) fica como está (plano:157; `template/sa-planejamento/acordos.md:29-30`):
  só o burn-up, a previsão, o farol e o corte mudam de unidade.

### Item 24: o que a release mostra

Fatos:
- Hoje a release tem `total` (os itens), `feitos` e a previsão (`cli/calculo/roadmap.mjs:60`, `:84`, `:99-100`), na aba Releases da
  planilha (`cli/acoes/planilha/abas.mjs:63-72`: Feitos, Itens) e na tela Roadmap do painel (`cli/painel/navegador/telas/roadmap.mjs`).
- As cinco contagens (plano:142): fatias (`total`), prontas (`feitos`), cenários e concluídos (somas do item 23 pelas fatias da release),
  regras sem fatia. As duas últimas só na migração com cenários (plano:137).
- "Regras sem fatia" da release: a regra 🟢 do épico da release (o contexto, plano:73) que não está em fatia, nem no Já existe,
  nem no Não vai, o "sem destino" do mapa (`cli/migracao/mapa.mjs:67`), que a gravação já recusa (`reversa.mjs:518-520`). Depois de
  gravado, só aparece quando a extração muda (a foto, plano:139) ou a fatia é cancelada. Nada a perguntar.
- O épico pode ter fatias em mais de uma release (plano:88): a conta é pela release da fatia, como hoje (`releases.md:11`).

### Item 25: a situação da pergunta

Fatos:
- A regra já existe: vencida é a sem resposta com `Até` antes de hoje (`cli/migracao/sincronia.mjs:105`); respondida, a com Resposta;
  aberta, o resto. A situação é calculada e não se grava (plano:192).
- A aba Perguntas da planilha tem Pergunta, Segura, Dono, Até e Resposta (`cli/acoes/planilha/abas.mjs:74-80`): ganha a coluna
  Situação, só de leitura (sem `volta`). O dia de corte é o "hoje" que o comando já usa. Nada a perguntar.

### Item 26: a capacidade de revisão só avisa

Fatos:
- O campo novo vai no membro do `equipe.json` (`schemas/equipe.schema.json:13-30`, `additionalProperties: false`), opcional, em fatias
  por semana (plano:191). Quem revisa é quem tem `desenvolvedor` ("revisa MR, de preferência de outro autor", `equipe.schema.json:22`).
- A carga da semana é a soma dos pesos das fatias planejadas nela, 1 na padrão e 2 na reforçada (plano:144). Onde cada fatia cai sai do
  cronograma (`onde`, `cli/calculo/cronograma.mjs:95`). O plano não diz quem revisa cada fatia futura, e o Sabiá não tem revisor por item:
  a conta só pode ser da semana contra a soma das capacidades da equipe. No `scrum`, o período é a sprint: a capacidade vezes o
  `timebox_semanas` (`template/sa-planejamento/acordos.md:21`). Única leitura com base; fato.
- Membro sem o campo não conta, e sem nenhum campo não há aviso (plano:144: "só avisa"). O cronograma e a previsão não mudam (plano:144).
- O aviso da fatia G ou de paridade com verificação padrão já é da entrega 2 (plano:114). Como se faz a "dupla revisão" fica fora desta
  entrega (`docs/plano-3.9.4-entrega-2.md:163`): aqui só o peso 2.

### Item 27: a planilha

Fatos (as abas em `cli/acoes/planilha/abas.mjs`; o plano cita `cli/planilha.mjs`, que hoje é `cli/acoes/planilha.mjs`):
- Progresso pelos cenários (23): o Resumo já lê o burn-up (`B.feitos`, `B.total`, `B.media`, `abas.mjs:14-25`); com o burn-up em cenários,
  "Itens feitos" vira "Cenários concluídos" e o "Ritmo" diz "cenários por semana" (a unidade vem do burn-up, plano:140).
- Por release (24): a aba Releases (`abas.mjs:63-72`) ganha Prontas, Cenários, Concluídos e Regras sem fatia; Feitos/Itens viram Prontas/Fatias.
- Cenário e Release no Mapa de-para (29): colunas novas, e "Grupo e categoria" vira "Contexto" (decisões:48; `abas.mjs:95`).
- Situação da pergunta (25): coluna nova na aba Perguntas (item 25 acima).
- Carga de revisão (26): o plano diz "a planilha e o relatório avisam" (plano:144) e põe na tabela "a carga de revisão por semana e a
  sobrecarga" (plano:153). O lugar natural é a aba Cronograma, que já é por período (`abas.mjs:49-61`): uma linha de aviso no Resumo e a
  carga por período. Nomes podem ser ajustados (plano:187).
- Verificação (14) e "pronto quando" por tipo (13): colunas novas na aba Itens (`abas.mjs:33-46`), lidas da ficha (`tipo_fatia`,
  `verificacao`, plano:189); o "pronto quando" é o texto fixo do tipo (plano:107-112), não um campo.
- Nenhuma coluna nova volta para o projeto (só as amarelas voltam, `abas.mjs:28`). Nada a perguntar.

### Item 28: o relatório para a direção

Fatos:
- Sob pedido, pelo comando e pelo painel, qualquer pessoa gera; sem rotina (decisões:7).
- Cabeçalho: o prazo e o farol saem do `acordos.json` (`prazo`, `template/sa-planejamento/acordos.md:28`) e do `farolDe`
  (`cli/calculo/metricas.mjs:200-203`); "Quanto andou" e o término P50/P85, do burn-up (`burnup.mjs:74-100`, em cenários na migração, item 23).
- O gráfico: o desenho da tela é `burnup(B)` (`cli/painel/navegador/telas/burnup.mjs:16`), que gera o SVG; o relatório o reaproveita sem
  a dica (que usa `document`, `:65`). HTML que se imprime, sem dependência nova (plano:161).
- "Entregue no período": o `concluida_em` das releases (`cli/projeto/releases.mjs:44`); sem `--desde`, o último período fechado
  (a sprint ou a semana, `cli/calculo/periodos.mjs:9-11`).
- "O que está pegando": as fontes já existem: perguntas com `Até` e `Segura` (item 25), a idade do que está em andamento
  (`envelhecimentoDe`, `metricas.mjs:247-259`), o tempo em revisão (`revisaoDosItens`, `:207-213`), os dias por Trabalho (`entregasDaSprint`,
  `:72-80`) e a carga de revisão (item 26). O efeito no prazo: o cronograma já calcula o fim com e sem um item (`efeito`,
  `cli/calculo/cronograma.mjs:213-221`) e a folga de cada item (`cli/calculo/rede.mjs:69`).
- Sem id de regra, fatia nem nome de pessoa (plano:161): a linha da pergunta vencida diz a release que ela segura e o papel, não o dono.
- As próximas: as 2 ou 3 releases seguintes não concluídas, na ordem do roadmap (plano:171).

Pergunta P3. **Qual é o "prazo" e a "situação" de cada release no escopo `fechado`?** A migração do exemplo é `fechado`
(`cli/exemplos/migracao.mjs:123`), e aí a release não tem Fim: "as datas saem do cronograma dos itens" (`releases.md:16-17`), e
"a data calculada não é compromisso" (`cli/projeto/releases.mjs:20`), logo hoje nunca é "atrasada" nem "em risco".
- A. A release mostra só a previsão e o percentual; "atrasado" e "em risco" só no cabeçalho, pelo prazo do projeto. Base:
  `releases.mjs:20`; plano:165 (o farol é do cabeçalho). Consequência: a coluna "prazo" das releases fica vazia no `fechado`.
- B. O prazo da release é a data dela na linha de base do cronograma (o plano aprovado), e a situação compara a previsão com ela. Base:
  a linha de base já guarda o plano aprovado (`cli/calculo/cronograma.mjs:126-133`, `base: { em, itens, fim }`); D59 nº 1 (plano:161, a
  direção vê "atrasado" e "em risco"). Consequência: a linha de base passa a guardar o fim de cada release (hoje só o do projeto).

Pergunta P4. **O que é a etapa "mais lenta que o normal"?** O plano não diz o "normal" (plano:170).
- A. Acima do P85 do próprio histórico (o cycle time, `metricas.mjs:238`, ou a duração por tamanho, `:103`). Base: os percentis já
  calculados. Consequência: sem histórico (menos de 3 sprints ou 4 semanas, `MINIMO`, `:112`), não há linha.
- B. Acima do SLE do `acordos.json` (`sle.dias`), que já gera o aviso crítico da idade (`template/sa-planejamento/acordos.md:33`). Base:
  o acordo da equipe. Consequência: só vale para quem gravou o SLE, e é um número só para todas as etapas.

## Resumo: as perguntas que restam

- P1 (item 9): o portão e os pré-requisitos das releases que não são a da troca.
- P2 (item 9): a que release vai o risco, se ele não cita unit.
- P3 (item 28): o prazo e a situação da release no escopo `fechado`.
- P4 (item 28): o que é "mais lenta que o normal".

Os itens 10, 11, 21, 22, 23, 24, 25, 26 e 27 se resolvem com o que já está escrito.
