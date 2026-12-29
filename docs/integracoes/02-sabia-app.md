# 02 — Como o sabia-app modela os conceitos do Sabiá (ESQUEMA)

Estado: concluído

> Levantamento **só leitura** de `/Users/dxaraujo/Pessoal/sabia-app`. Escopo: **esquema** (migrations Flyway V1..V44 e entidades JPA).
> APIs, importador e integrações ficam em `02b-sabia-app-apis.md` (outro subagente).
> Caminhos relativos a `sabia-app/`. `mig/` = `backend/src/main/resources/db/migration/`; `ent/` = `backend/src/main/java/br/gov/dataprev/sabia/entity/`; `eng/` = `.../sabia/engine/`.
> **[provado]** = visto no código; **[hipótese]** = inferência.

## 0. Contexto geral

- Spring Boot 4.2.0 (`backend/pom.xml:10`), app 0.9.0 (`backend/pom.xml:16`), PostgreSQL + Flyway (`backend/pom.xml:69-77`); `ddl-auto: validate` e Flyway em `classpath:db/migration` (`backend/src/main/resources/application.yml:10,16-18`). [provado]
- Norma (`mig/V1__inicial.sql:1-3`): "uma tabela por arquivo do Sabiá, uma coluna por campo (D22)"; valores fechados = `text` + `check`; "os ids são os do Sabiá"; prefixos de coluna (D74): `ID_`, `TE_` texto, `CS_` código/enum, `DT_` data, `NU_` número, `QT_` quantidade, `IN_` booleano, `NM_` nome, `SG_` sigla. [provado]
- D2: "O Postgres substitui o markdown" (`docs/partes/00-02-abertura.md:105`). [provado]
- Toda tabela tem PK `bigint generated always as identity` e `DT_CRIACAO`/`DT_ATUALIZACAO timestamptz` (V1, todas as tabelas). [provado]
- Hierarquia desde `mig/V27__equipes.sql`: `PROJETO 1—N EQUIPE`; ITEM, SPRINT, RELEASE, ACORDOS, COLUNA_QUADRO, MEMBRO, CONVITE, ALERTA, REGRA_APRENDIDA pendem de `ID_EQUIPE` (`mig/V27__equipes.sql:25-61`). [provado]

## 1. ITEM (backlog.md)

Tabela `ITEM` criada em `mig/V1__inicial.sql:211-257`; entidade `ent/Item.java:28-152`. Estado acumulado até V44:

| Campo Sabiá | Coluna | Tipo / restrição | Fonte |
|---|---|---|---|
| (equipe) | `ID_EQUIPE` | bigint not null FK EQUIPE (substituiu `ID_PROJETO`) | `mig/V27__equipes.sql:42-45` |
| id | `SG_SERIE` + `NU_ITEM` | série ∈ {EP, FT, AT, IM, BD, IN, OP, EX}; número ≥ 1 | `mig/V1__inicial.sql:214-215` |
| id (texto) | — (derivado) | `<sigla-equipe>-<série>-<nº>` minúsculo, 2 dígitos no épico, 3 nos demais | `eng/IdDoItem.java:13-57`, `ent/Item.java:142-151` |
| título | `TE_TITULO` | text, 1..120 chars | `mig/V1__inicial.sql:216` |
| tipo | `CS_TIPO` | ∈ {'épico','fatia','bug','sustentação'} | `mig/V1__inicial.sql:217`; enum `eng/TipoItem.java:4-8` |
| status | `CS_STATUS` | atual ∈ {nova, aceita, elegivel, em-andamento, a-moldar, em-especificacao, fatiado, impedida, concluida, cancelada} | `mig/V23__epico_do_sabia_3.sql:6-8`; enum `eng/Status.java:8-18` |
| (status antes de impedir) | `CS_STATUS_ANTERIOR` | mesmos valores, sem terminais/impedida | `mig/V23__epico_do_sabia_3.sql:9-10` |
| prioridade | `CS_PRIORIDADE` | só `'crítica'` ou nulo | `mig/V1__inicial.sql:221` |
| tamanho | `CS_TAMANHO` | ∈ {P, M, G} | `mig/V1__inicial.sql:222`; `eng/Tamanho.java:4-7` |
| responsável | `ID_MEMBRO_RESPONSAVEL` | FK MEMBRO | `mig/V1__inicial.sql:223` |
| pai | `ID_ITEM_PAI` | FK ITEM (auto) | `mig/V1__inicial.sql:224` |
| release | `ID_RELEASE` | FK RELEASE, índice parcial | `mig/V31__tags_precedencia_e_release_do_item.sql:6-7` |
| depende de | tabela `ITEM_VINCULO` tipo `depende` | ver §1.1 | `mig/V31...sql:9-10` |
| relator | `ID_MEMBRO_RELATOR` **ou** `TE_RELATOR_EXTERNO` | check: no máximo um preenchido | `mig/V1__inicial.sql:225-226,254` |
| ib (EWM) | `TE_IB` | text, check `^[0-9]{1,12}$` | `mig/V1__inicial.sql:227` |
| tags | `TE_TAGS` | `text[]` not null default `{}`, cardinalidade ≤ 5 | `mig/V31...sql:4-5` |
| motivo (texto) | `TE_MOTIVO` | ≤ 300 chars | `mig/V1__inicial.sql:231` |
| motivo · desde | `DT_MOTIVO` | date | `mig/V1__inicial.sql:233` |
| motivo · até | `DT_IMPEDIDO_ATE` | date | `mig/V1__inicial.sql:234` |
| motivo · por | tabela `IMPEDIMENTO` (V29; `TE_IMPEDIDO_POR` caiu) | ver §1.2 | `mig/V29__impedimento.sql:3-18` |
| obs (livre) | `TE_OBS` | text | `mig/V1__inicial.sql:246` |
| obs · falta | `TE_FALTA_PERGUNTA` (≤200), `TE_FALTA_PARA` (≤80) | | `mig/V1__inicial.sql:238-239` |
| obs · urgente | `TE_URGENCIA_PORQUE`, `ID_MEMBRO_URGENCIA`, `TE_URGENCIA_PEDIDA_PORQUE`; negada: `ID_MEMBRO_URGENCIA_NEGADA`, `TE_URGENCIA_NEGADA_PORQUE` | | `mig/V1__inicial.sql:240-242`; `mig/V16__urgencia_negada.sql:2-4` |
| obs · origem | `TE_ORIGEM` (texto livre: id, `chamado <n>`, `EWM <n>`…) | | `mig/V1__inicial.sql:243`; `docs/partes/06-dominio.md:135` |
| obs · veio de / virou / duplicado | `ID_ITEM_ORIGEM`, `ID_ITEM_DESTINO`, `ID_ITEM_DUPLICADO` | FK ITEM | `mig/V1__inicial.sql:244-245`; `mig/V4__item_duplicado.sql:3` |
| entrou_em | `DT_ENTRADA` | date (nullable desde V44) | `mig/V1__inicial.sql:229`; `mig/V44__o_que_a_carga_pode_nao_saber.sql:4` |
| concluida_em | `DT_CONCLUSAO` | date | `mig/V1__inicial.sql:230` |
| (ordem = prioridade) | `NU_ORDEM` | int not null | `mig/V1__inicial.sql:228`; `ent/Item.java:83-84` |
| pasta da spec | `TE_PASTA_SPEC` | text | `mig/V1__inicial.sql:248` |
| pipeline que falhou | `NU_MR_PIPELINE_FALHOU` (bigint), `NU_BUILD_PIPELINE_FALHOU` (int), juntos ou nenhum | | `mig/V18__pipeline_que_falhou_e_sem_publicacao.sql:2-5` |
| etapa/protótipo | `IN_PRONTO`, `NU_VERSAO_PROTOTIPO`, `TE_DEVOLUCAO_REQUISITOS`, `TE_DEVOLUCAO_PROTOTIPO` | | `mig/V22__fatia_e_bug_do_sabia_3.sql:14-17` |

Chaves: PK `ID_ITEM`; **natural única** `UK_ITEM_1 (ID_EQUIPE, SG_SERIE, NU_ITEM)` (`mig/V27__equipes.sql:44`); índices `IX_ITEM_EQUIPE_ORDEM`, `IX_ITEM_PAI`, `IX_ITEM_RELEASE`. [provado]
Removidas: `TE_BRANCH` (foi para ITEM_REPOSITORIO, `mig/V43...sql:39`), `TE_IMPEDIDO_POR` (V29:18), aprovação de requisitos (V34:15-16). [provado]
Observação: o status do épico é gravado no feminino; `impedido/concluido/cancelado` é só exibição (`eng/Status.java:3-6,41-52`). [provado]
Regra de unicidade do IB: não há UK no banco; o engine recusa o mesmo IB em dois itens abertos (`eng/acoes/InformarItem.java:37-43`, `eng/acoes/Criar.java:53-57`). [provado]

### 1.1 ITEM_VINCULO (depende de / corrige / relacionado)
`mig/V10__vinculos_do_item.sql:3-14`: `ID_ITEM`, `ID_ITEM_ALVO` (FK ITEM), `CS_TIPO` ∈ {corrige, relacionado, depende} (`mig/V31...sql:10`); UK (`ID_ITEM`,`ID_ITEM_ALVO`,`CS_TIPO`); check item ≠ alvo; único `corrige` por item (índice parcial). [provado]

### 1.2 IMPEDIMENTO (motivo · por)
`mig/V29__impedimento.sql:3-16`: `ID_ITEM` + exatamente um de `ID_ITEM_IMPEDE` (FK ITEM), `ID_MEMBRO_IMPEDE` (FK MEMBRO), `TE_EXTERNO` (1..200, o "externo: …") — check `num_nonnulls = 1`; UK `nulls not distinct`. [provado]

## 2. SPRINT (sprints/…/sprint-nn.md)

Tabela `SPRINT` (`mig/V1__inicial.sql:356-374`); entidade `ent/Sprint.java:20-68`.

| Campo Sabiá | Coluna | Tipo / restrição | Fonte |
|---|---|---|---|
| chave `AAAA/Sprint nn` | `NU_ANO` + `NU_SPRINT` | int; nº ≥ 1 | `mig/V1__inicial.sql:359-360`; chave no doc da entidade `ent/Sprint.java:20` |
| datas | `DT_INICIO`, `DT_FIM` | date not null, check fim ≥ início | `mig/V1__inicial.sql:361-362,373` |
| meta | `TE_META` | text | `:363` |
| reserva de capacidade | `QT_ITENS_RESERVA`, `NU_PERCENTUAL_RESERVA` (0..100), `QT_MIGRADOS_RESERVA` | int | `:364-366` |
| capacidade | `QT_VAZAO_PREVISTA`, `QT_MIGRADOS`, `QT_SOBRA` | int | `:367-369` |
| meta atingida (métricas) | `IN_META_ATINGIDA`, `TE_META_PORQUE`, `DT_META_RESPOSTA` | bool/text/date | `mig/V36__meta_numeros_e_entregas_da_sprint.sql:2-4` |
| números/métricas publicados | `TE_NUMEROS` | jsonb | `mig/V36...sql:5`; `ent/Sprint.java:65-67` |
| cor | `CS_COR` ∈ {azul, indigo, laranja, verde, vinho, ouro, roxo, ardosia} | | `mig/V38__cor_da_sprint.sql:2-3` |

Chaves: PK `ID_SPRINT`; **natural única** `UK_SPRINT_1 (ID_EQUIPE, NU_ANO, NU_SPRINT)` (`mig/V27__equipes.sql:47-49`). [provado]
**Não há** colunas `iniciada_em`/`concluida_em` da sprint, nem status da sprint; "aberta" é calculada por data (`eng/estado/Sprint.java:47-51`). [provado]
Equipe kanban não tem sprint (`ent/Equipe.java:45-48`; `mig/V30__modo_da_equipe.sql:4-5`). [provado]

## 3. TAREFA (linhas item × trabalho da sprint / kanban.md)

Criada como `TAREFA_SPRINT` (`mig/V1__inicial.sql:376-390`), renomeada para `TAREFA` (`mig/V30__modo_da_equipe.sql:20-35`); entidade `ent/Tarefa.java:19-54`.

| Campo Sabiá | Coluna | Tipo / restrição | Fonte |
|---|---|---|---|
| sprint | `ID_SPRINT` | FK SPRINT, **nullable** desde V30 (kanban) | `mig/V30...sql:31` |
| equipe | `ID_EQUIPE` | FK EQUIPE not null | `mig/V30...sql:32` |
| item | `ID_ITEM` | FK ITEM not null | `mig/V1__inicial.sql:379` |
| trabalho | `CS_TRABALHO` | ∈ {especificação, prototipação, desenvolvimento, atendimento} | `mig/V23__epico_do_sabia_3.sql:13-14`; `eng/Trabalho.java:4-8` |
| responsável | `ID_MEMBRO_RESPONSAVEL` | FK MEMBRO | `mig/V1__inicial.sql:381` |
| **tarefas externas** "DEV 673015 · REV … · ESP …" | `TE_TAREFAS_ELM` | **text livre, um campo só**, sem check | `mig/V1__inicial.sql:382`; `ent/Tarefa.java:46` |
| iniciada_em / concluida_em | `DT_INICIO` / `DT_CONCLUSAO` | date | `mig/V1__inicial.sql:383-384` |
| ordem | `NU_ORDEM` | int | `:385` |

Chaves: PK `ID_TAREFA`; únicos parciais: uma tarefa **aberta** por (sprint, item, trabalho) `IX_TAREFA_ABERTA_NA_SPRINT` e por (equipe, item, trabalho) sem sprint `IX_TAREFA_ABERTA_SEM_SPRINT` (`mig/V1__inicial.sql:389`, `mig/V30...sql:27,33-34`). [provado]
Formato do texto: o engine documenta `DEV <id>`, `ESP <id>`, `ATD <id>` (`eng/acoes/InformarTarefa.java:10-13`); a especificação cita também `REV <id> (<usuario>)` (`docs/partes/10-sprint.md:85`). O banco **não** decompõe tipo/nº/usuário. [provado]

## 4. CERIMONIA (review e retro da sprint)

`mig/V1__inicial.sql:392-410`: `ID_SPRINT` FK, `CS_TIPO` ∈ {review, retrospectiva}, `CS_ETAPA`, apresentador/condução (FK MEMBRO), link (`TE_TOKEN_LINK`, `DT_EXPIRACAO_LINK`), `TE_PUBLICADO` (texto publicado), `DT_PUBLICACAO`, `ID_MEMBRO_PUBLICACAO`, `TE_ORDEM_PENDENTE text[]`, `TE_CANCELAR_PENDENTE jsonb`. UK (`ID_SPRINT`,`CS_TIPO`). [provado]
- `PONTO_CERIMONIA` (`mig/V1__inicial.sql:412-433`): pontos da review/retro com `CS_GRUPO`, `TE_TEXTO`, autor (FK ou `NM_AUTOR`), agrupamento (`ID_PONTO_GRUPO`), dono, `IN_MANTER`, `ID_ITEM_CADASTRADO` (FK ITEM — ação da retro virou item). [provado]
- `VOTO_CERIMONIA` (`mig/V1__inicial.sql:435-442`): UK (ponto, membro). [provado]
- Retro → regras: `REGRA_APRENDIDA` (`mig/V1__inicial.sql:502-512`, + `TE_LICAO` em `mig/V20...sql:2`, equipe em V27:55-57): `TE_REGRA`, `TE_ORIGEM`, `DT_DESDE`, `NU_ORDEM`. [provado]

## 5. ENTREGA (historico-de-entregas.md / release notes por sprint)

`mig/V1__inicial.sql:524-537`; entidade `ent/Entrega.java:16-45`.
- `ID_SPRINT` FK not null (a entrega é **por sprint**, não por release). [provado]
- `CS_GRUPO` ∈ {Novidades, Correções, Atendimentos, Épicos} (era "Épicos concluídos" até `mig/V36...sql:7-10`); enum `eng/GrupoDaEntrega.java:4-8` liga grupo→tipo (fatia, bug, sustentação, épico). [provado]
- `NU_ORDEM`, `ID_ITEM` (FK nullable), `TE_TITULO`, `TE_FRASE`, `TE_REFERENCIAS` (texto: ids e **`MR !n`** juntos, sem coluna própria), `TE_NOTA`. [provado]
- Sem UK além da PK. [provado]

## 6. RELEASE (roadmap.md)

`mig/V1__inicial.sql:446-463` + V5, V27, V31, V33, V44; entidade `ent/Release.java:29-85`.
- `ID_EQUIPE` FK; `TE_VERSAO` (o nome da seção `## R1…`); **UK `(ID_EQUIPE, TE_VERSAO)`** (`mig/V27__equipes.sql:51-53`). [provado]
- `TE_OBJETIVOS text[]` (era `TE_OBJETIVO`, `mig/V33...sql:3-7`), `TE_DESCRICAO_CURTA` ≤ 28, `DT_INICIO_PREVISTO`/`DT_FIM_PREVISTO` (nullable desde V33:9-10), `DT_CONCLUSAO`, `ID_MEMBRO_CONCLUSAO` (pode faltar com data, V44:2-3), `NU_ORDEM`. [provado]
- Sub-release: `ID_RELEASE_PAI` FK auto (`mig/V33...sql:11-16`); "um nível só" (`ent/Release.java:54`). [provado]
- Depende de: `RELEASE_DEPENDENCIA (ID_RELEASE, ID_RELEASE_ANTERIOR)` PK composta (`mig/V33...sql:18-24`). [provado]
- Exclusão lógica: `DT_EXCLUSAO`, `ID_MEMBRO_EXCLUSAO` (`mig/V5...sql:2-5`). [provado]
- Item→release: `ITEM.ID_RELEASE`; a antiga `RELEASE_EPICO` caiu (`mig/V31...sql:17`). [provado]
- Histórico: `RELEASE_EVENTO` (`mig/V5...sql:7-20`), tipos atuais em `mig/V33...sql:29-31` (criada, versao, objetivo, descricao, dentro-de, depende, epico-incluido/retirado, epicos-reordenados, item-incluido/retirado, concluida, conclusao-desfeita, excluida) com `TE_ANTES`/`TE_DEPOIS`; `RELEASE_REMARCACAO` (campo inicio/fim, data anterior/nova) `mig/V1__inicial.sql:465-476`. [provado]

## 7. EQUIPE, MEMBRO, ACORDOS, PROJETO (equipe.json, acordos.json)

- `PROJETO` (`mig/V1__inicial.sql:56-90`, alterado V2,V3,V5,V7,V14,V15,V21,V27,V35): `TE_CODIGO` UK (slug), `SG_PROJETO` UK (`^[a-z0-9]{3,10}$`, V14:6), `TE_CAMINHO_GITLAB`, `TE_CAMINHO_JOB_JENKINS` (V7: só o caminho; servidor vem da configuração), prefixos de branch (`TE_PREFIXO_FATIA/BUG/URGENTE`), `CS_ALVOS text[]` ⊂ {kiro, opencode}, `CS_FORMATO_SPEC` ∈ {kiro, openspec}, `CS_SITUACAO` ∈ {ativo, finalizado}, `IN_ITENS_NO_ELM`, `IN_REQUISITOS_NO_ELM` (V35:2-4, substituíram `IN_USA_ELM`), `IN_TELAS` (V21). [provado]
- `EQUIPE` (`mig/V27__equipes.sql:4-19`; `ent/Equipe.java:18-56`): `SG_EQUIPE` **UK global** (`^[a-z0-9]{3,10}$`, é o prefixo do id do item), `NM_EQUIPE`, `TE_BRANCH_BASE`, `TE_PASTA_PLANEJAMENTO` default `.sabia/planejamento`, `CS_SITUACAO` ∈ {ativa, encerrada}, `CS_MODO` ∈ {scrum, kanban} (`mig/V30...sql:4-6`), `NU_ORDEM`. [provado]
- `MEMBRO` (`mig/V1__inicial.sql:92-108` + V27:25-28; `ent/Membro.java:16-45`): `ID_EQUIPE`, `ID_USUARIO` (nullable: membro sem conta), `NM_MEMBRO`, `NM_LOGIN` (`^[a-z0-9_.-]+$`) = o `usuario` do Sabiá, papéis `IN_PRODUTO`/`IN_DESENVOLVEDOR`/`IN_ESPECIFICADOR`, `QT_HORAS_SEMANA`, `IN_ATIVO`; UK (`ID_EQUIPE`,`NM_LOGIN`) e (`ID_EQUIPE`,`ID_USUARIO`). **Não há coluna `elm_login`** (D55; `docs/leitura/elm.md`, tabela de decisões). [provado]
- `AUSENCIA` (`mig/V1__inicial.sql:110-119`): período por membro. [provado]
- `ACORDOS` (`mig/V1__inicial.sql:161-189` + V11,V13,V24,V27,V30): 1 por equipe (UK `ID_EQUIPE`); timebox, WIPs (especificação, elegível, desenvolvimento, MR pendentes), SLE, alertas (inclui `NU_ALERTA_PUBLICACAO_DIAS` — publicação pendente no ELM), `NU_PERCENTUAL_RESERVA` (5..30, múltiplo de 5), tamanhos (`QT_HORAS_TAMANHO_P`, `QT_DIAS_TAMANHO_M/G`), `TE_DOD text[]`, disjuntor, `IN_ID_NO_COMMIT` (id da tarefa do EWM no commit, `docs/partes/10-sprint.md:470`), `IN_CT_NO_TESTE`, `IN_TAGS_NO_MR`, `TE_PREVISAO_A_PARTIR_DE` (`AAAA/Sprint n` ou data). [provado]
- `COLUNA_QUADRO` (kanban/quadro; `mig/V15...sql`, V22, V23, V27:38-40): `CS_QUADRO` ∈ {sprint, epicos}, `CS_COLUNA` (lista fechada por quadro), `NM_COLUNA`, `IN_VISIVEL`, `NU_ORDEM`, `CS_COR`; UK (equipe, quadro, coluna). O kanban.md do Sabiá vira `TAREFA` sem sprint (§3). [provado]

## 8. Ids externos no esquema (ELM/EWM, MR, URL)

| O quê | Onde | Forma | Fonte |
|---|---|---|---|
| IB (item do EWM ligado ao item) | `ITEM.TE_IB` | só o número, `^[0-9]{1,12}$`; sem sistema/URL | `mig/V1__inicial.sql:227`; `docs/partes/00-02-abertura.md:91` |
| Tarefas do EWM (DEV/ESP/ATD/REV) | `TAREFA.TE_TAREFAS_ELM` | texto livre, um campo por linha | `mig/V1__inicial.sql:382` |
| Origem externa (chamado, EWM n) | `ITEM.TE_ORIGEM` | texto livre | `mig/V1__inicial.sql:243` |
| Relator externo | `ITEM.TE_RELATOR_EXTERNO` | texto | `mig/V1__inicial.sql:226` |
| Impedimento externo | `IMPEDIMENTO.TE_EXTERNO` | texto 1..200 | `mig/V29__impedimento.sql` |
| Pendência de integração ELM | `PENDENCIA_ELM (ID_ITEM, TE_PENDENCIA ≤300)` UK (item, texto) | aviso; o agente registra/limpa (D165) | `mig/V17...sql:11-18`; `ent/PendenciaElm.java` |
| Projeto usa ELM | `PROJETO.IN_ITENS_NO_ELM`, `IN_REQUISITOS_NO_ELM` | bool | `mig/V35...sql:2-4` (D188) |
| MR / branch por repositório | `ITEM_REPOSITORIO`: `NM_REPOSITORIO`, `IN_PRINCIPAL`, `TE_BRANCH`, `NU_MR`, `TE_URL_MR`, `CS_ESTADO_MR` ∈ {aberto, mesclado, fechado}, `DT_MESCLADO` | **única URL externa guardada** | `mig/V43...sql:19-37` |
| MR do pipeline que falhou | `ITEM.NU_MR_PIPELINE_FALHOU`, `NU_BUILD_PIPELINE_FALHOU` | número | `mig/V18...sql:2-5` |
| MR na entrega | `ENTREGA.TE_REFERENCIAS` | texto "MR !n" | `mig/V1__inicial.sql:524-537` |
| Caminho GitLab/Jenkins | `PROJETO.TE_CAMINHO_GITLAB`, `TE_CAMINHO_JOB_JENKINS` | caminho; host na config | `mig/V7...sql` (D132) |
| Credenciais | `CREDENCIAL (ID_USUARIO, CS_SERVICO ∈ {gitlab, jenkins, lia}, TE_TOKEN_CIFRADO)` UK (usuário, serviço) | token por pessoa, AES-GCM (`security/Cifra.java`, chave `sabia.chave`) | `mig/V6...sql` |

- **Não existe** tabela genérica de vínculo externo (sistema + id + URL), nem coluna de sistema (ELM/Jira/Azure/GitHub/ServiceNow). [provado: grep sem ocorrências em `backend/src/main` fora de schemas/descrições]
- ELM: "o aplicativo só guarda o que o agente informa" (D7, `docs/partes/00-02-abertura.md:110`); nenhum cliente HTTP do ELM; `CREDENCIAL` não tem serviço `elm`. [provado]
- `MEMBRO` não guarda `elm_login`. [provado]

## 9. Auditoria / histórico

- `EVENTO` (`mig/V1__inicial.sql:541-557`; `ent/Evento.java`): `ID_ITEM`, autor (`ID_MEMBRO`), `CS_TIPO` (id da ação do engine), `CS_VIA` ∈ {tela, agente, ia, cerimonia, job} (`ent/Via.java`), `CS_STATUS_ANTERIOR`/`CS_STATUS_NOVO`, `TE_DADOS jsonb`, `DT_CRIACAO`. Gravado por `EstadoDoProjetoService.gravar(..., Via)` (`service/EstadoDoProjetoService.java:395`). [provado]
- `RELEASE_EVENTO`, `RELEASE_REMARCACAO` (§6). [provado]
- Mudanças de `TE_IB`/`TE_TAREFAS_ELM` viram evento de ação (`informar-item`, `informar-tarefa`) [hipótese: pelo padrão do engine; não conferido o tipo exato].

## 10. Lacunas (esquema)

1. **Id externo sem sistema nem URL**: `TE_IB` guarda só o número; não dá para ligar a Jira/Azure/GitHub/ServiceNow, nem a mais de um IB por item. [provado]
2. **Tarefas do EWM em texto livre** (`TAREFA.TE_TAREFAS_ELM`): tipo (DEV/ESP/ATD/REV), nº e usuário não são colunas; não há validação nem índice. [provado]
3. **Sem tabela de vínculo externo genérica** (sistema, chave, URL, estado de sincronia, última sincronia). [provado]
4. **Sem registro de sincronia/ELM**: só `PENDENCIA_ELM` (o que falta); o que foi feito some da tabela; sem data/autor da publicação no ELM. [provado; histórico pode estar em EVENTO — hipótese]
5. **Unicidade do IB só no engine**, não no banco. [provado]
6. **Sprint sem `iniciada_em`/`concluida_em`/status** — só datas planejadas. [provado]
7. `TE_ORIGEM`, `TE_RELATOR_EXTERNO`, `TE_EXTERNO`, `TE_REFERENCIAS` são textos livres com referências externas não estruturadas. [provado]
8. `CREDENCIAL.CS_SERVICO` fechado em {gitlab, jenkins, lia}: novo sistema exige migration. [provado]
9. URL externa só em `ITEM_REPOSITORIO.TE_URL_MR`; hosts ficam na configuração. [provado]

## 11. Versionamento e migrations

- Flyway, `V<n>__<descricao>.sql`, **V1..V44** em `backend/src/main/resources/db/migration/`; semente repetível `db/semente/R__semente.sql`, `R__semente_itens.sql` (locais por `FLYWAY_LOCAIS`, `application.yml:16-18`). [provado]
- Hibernate `ddl-auto: validate`: entidade e esquema têm de bater (`application.yml:10`). [provado]
- AGENTS.md: "Migração nova usa o próximo número livre; não altere uma já publicada". [provado]
- Migrations-chave para integrações: V1 (`TE_IB`, `TE_TAREFAS_ELM`), V6 (credencial única), V7 (caminhos GitLab/Jenkins), V17 (`PENDENCIA_ELM`), V18 (pipeline que falhou), V35 (itens/requisitos no ELM), V43 (`ITEM_REPOSITORIO`), V44 (campos que a carga pode não saber). [provado]
- Formato do Sabiá aceito pela carga: `ProjetoLido.VERSAO = "3.9.2"` (`service/carga/ProjetoLido.java:15`) — o esquema acompanha o Sabiá 3.x. [provado]
