Estado: concluído

# sabia-app — importador, integrações, DTOs/endpoints, exportação

Caminhos relativos a `sabia-app/`. Prefixo Java: `backend/src/main/java/br/gov/dataprev/sabia/` (abreviado `…/`).

## Passo 0 — mapa
- Importador ("carga"): pacote `…/service/carga/` (Backlog, SprintLida, EntregasLidas, AcordosLidos, EquipeDaCarga, LeitorDasFontes, Fontes, Conversao*, Conferencia*, Schema) + `…/service/CargaInicialService.java`, `GravacaoDaCarga`, `RoteiroDaCarga`, `PedidoDaCarga`, `DetalhesDaCarga`; schemas em `backend/src/main/resources/carga/*.schema.json`.
- Integrações: `…/integration/` (gitlab, jenkins, lia, email; Http, Integracao, NaFalha, Servico…), `…/config/properties/PropriedadesDaIntegracao.java`, ELM: `…/entity/PendenciaElm.java`, `…/service/ElmDoItemService.java`, `…/service/FeitoNoElm.java`, `…/mcp/FerramentasDoAutopilotEDoElm.java`.
- Docs: `docs/leitura/*.md` (inclui `elm.md`), `docs/partes/*`, `docs/configuracao.md`.

## 1. Importador ("carga")

### 1.1 De onde lê (provado)
- Lê **do GitLab**, não de disco: `LeitorDasFontes.ler(ProjetoNoGitlab, branch, pasta)` pega o commit da ponta da branch e a árvore da pasta do planejamento, todos os arquivos no mesmo commit (`…/service/carga/LeitorDasFontes.java:26-72`).
- Arquivos na raiz da pasta: `backlog.md`, `equipe.json`, `acordos.json`, `roadmap.md`, `kanban.md`, `historico-de-entregas.md`, `regras-aprendidas.md` (`LeitorDasFontes.java:193-197`); agregados no record `Fontes` (`…/service/carga/Fontes.java:8-10`).
- Sprints: regex `sprints/(.+/)?sprint-\d+\.md` — aceita `sprints/<AAAA>/sprint-<nn>.md` e também sem ano (`LeitorDasFontes.java:36`).
- Fichas `fatias/<ID>….json|md` (FICHA), `sustentacao/…` (REGISTRO), `epicos/<pasta>/{pitch.md,prd.md,<pasta>.json}` (`LeitorDasFontes.java:157-165,175-214`).
- Status das specs: `.kiro/specs/*/status.(json|md)` e `openspec/changes(/archive)?/*/status.(json|md)`, JSON preferido ao MD (`LeitorDasFontes.java:31-34,144-155`). Para item `em-andamento` (ou `impedida` com `de em-andamento` no motivo) o status vem da **branch do item** (nome termina no id, ou id+slug) e substitui o da base (D52) (`LeitorDasFontes.java:85-141`).
- Também lê `.sabia/instalacao.json` e `.sabia/config/agentes.json` (`LeitorDasFontes.java:75-78`).

### 1.2 Parser de tabela Markdown
- `Texto.tabela(texto, coluna)`: primeira tabela cujo cabeçalho começa com `coluna`; linha vira `Map<nomeDaColuna,valor>` **por nome de cabeçalho** (ordem de colunas é livre); `\|` escapa barra; pula 1 linha (separador) (`…/service/carga/Texto.java:31-57`).
- Vazio = `""` ou `—` (`Texto.java:63-70`); data só `AAAA-MM-DD` (`Texto.java:85-94`); listas por vírgula, removendo `` ` `` e `*` (`Texto.java:97-108`).

### 1.3 backlog.md — colunas lidas (provado)
Tabela iniciada pela coluna `id` (`LeitorDasFontes.java:90`). **As 17 colunas são obrigatórias no cabeçalho** (`id, título, tipo, status, prioridade, tamanho, responsável, pai, release, depende de, relator, ib, tags, motivo, obs, entrou_em, concluida_em`); faltando alguma, pendência que trava: "falta a coluna … : rode npx sabia atualizar" (`…/service/carga/ConferenciaDoBacklog.java:20-22,84-97`). Coluna extra é ignorada (hipótese pelo parser por nome, `Texto.java:48-52`). Conversão em `…/service/carga/ConversaoDoItem.java:54-84`:
| Coluna | Campo do Item | Linha |
|---|---|---|
| `id` | codigo (normalizado por `IdDoItem`) | 58,169-173 |
| `título` (com acento) | titulo | 59 |
| `tipo` | tipo (`TipoItem`) | 55 |
| `status` (masc. `impedido/concluido/cancelado` → feminino) | status | 56; `Backlog.java:30-38` |
| `prioridade` | prioridade | 62 |
| `tamanho` (só fatia/bug) | tamanho | 63-64 |
| `responsável` | responsavel (só se membro) | 65 |
| `relator` (`externo: X` ou usuário; não-membro vira `externo: X`) | relator | 66,140-151 |
| `pai` (ignorado em épico) | pai | 67 |
| `release` (só se existir no roadmap) | release | 68-69 |
| `depende de` (lista) | depende | 70-75 |
| `tags` | tags (normalizadas, máx. `Tags.MAXIMO`) | 76-77; `ConferenciaDoBacklog.java:195` |
| `ib` | ib (string; validação `\d{1,12}`, "o ib é só o número") | 78; `ConferenciaDoBacklog.java:200-203` |
| `entrou_em` (obrigatória) | entrouEm | 79; `ConferenciaDoBacklog.java:206-213` |
| `concluida_em` (obrigatória se concluída) | concluidaEm | 80; `ConferenciaDoBacklog.java:214-218` |
| `motivo` | motivoTexto/Desde, impedidoAte, statusAnterior, quemImpede, duplicadoDe | 86-117 |
| `obs` | faltaPergunta/Para, urgencia*, origem, veioDe, virou, obs (resto) | 119-138 |
- `motivo` = `<texto> · por <quem> · desde <data> · até <data> · de <status anterior>` (`…/service/carga/Motivo.java:15-35`); `por` lista ids/usuários/`externo:` (`Motivo.java:37-41`); "duplicada de X" no texto → duplicadoDe (`ConversaoDoItem.java:26,90-92`). Motivo obrigatório em cancelada (`ConferenciaDoBacklog.java:228-230`).
- `obs` é parseada em trechos com padrões: `cadastro|triagem|refinamento|cancelamento por X em DATA`, `impedid[ao] … a DATA`, `saiu da … em DATA`, `aprovação retirada em DATA:`, `reserva de capacidade estourada: …`, `falta: … para …`, `urgente: …`, `pedido…` (`…/service/carga/ObsLida.java:25-35,73,146-156`). O que não reconhece fica em `obs` (resto).
- Quem impede de outra equipe ainda fora do app → aviso e entra como texto "de fora" (`ConversaoDoItem.java:103-117`).

### 1.4 sprints/<AAAA>/sprint-<nn>.md (provado)
- Cabeçalho obrigatório `# AAAA/Sprint nn · AAAA-MM-DD → AAAA-MM-DD`; sem ele (ou data inválida) o arquivo é **ignorado** (`…/service/carga/SprintLida.java:13-31`). Chave interna `"%d/Sprint %02d"` (`SprintLida.java:37-39`). O ano vem do cabeçalho, não da pasta.
- Tabela de tarefas: primeira tabela cujo cabeçalho começa com `Item` (`SprintLida.java:30`); colunas `Item`, `Trabalho` (enum `Trabalho`), `Responsável` (só se membro), `Tarefas` (texto livre), `iniciada_em`, `concluida_em` → record `Tarefa` (`…/service/carga/Conversao.java:157-170`). Linha cujo item não está no backlog é descartada (`Conversao.java:161-163`).
- Linhas de cabeçalho em negrito: `**Meta:**`, `**Reserva de capacidade:** N itens (P%) · migrados M`, `**Capacidade:** vazão prevista N · migrados M · sobra S` (`…/service/carga/SprintDaCarga.java:24-30`).
- Seções (`SecoesDoTexto`): `Métricas` (linha `- Medida em: DATA · meta atingida|não atingida — porquê`), `Review`, `Retro` — guarda linhas `- …` exceto as do modelo `- X: …` (`SprintDaCarga.java:32-66`).
- Review vira evento `review-do-item` por linha `- <id> · <texto>` (exceto "sem feedback"), datado no fim da sprint (`Conversao.java:172-187`).
- Conferência: tarefa aberta duplicada (mesmo item+trabalho sem `concluida_em`), trabalho inexistente, item fora do backlog, sprint em dois arquivos (`…/service/carga/ConferenciaDasTarefas.java:59-91`).

### 1.5 kanban.md
- Mesma tabela `Item|Trabalho|Responsável|Tarefas|iniciada_em|concluida_em` (tarefas fora de sprint) (`Conversao.java:91`; `ConferenciaDasTarefas.java:31`).

### 1.6 historico-de-entregas.md e regras-aprendidas.md
- `## AAAA/Sprint nn`, grupos `### Novidades|Correções|Atendimentos|Épicos` (aceita "Épicos concluídos"); outra seção é ignorada (`…/service/carga/EntregasLidas.java:20-52`).
- Linha `**<título>** — <frase> · <id> · <épico> · MR !<n>` ou `<id> · <título> (<nota>)`; o primeiro id vira `item`, os demais ids saem, `MR !n` fica em `referencias` (texto) → `DoAgente.Entrega(grupo,item,titulo,frase,referencias,nota)` (`EntregasLidas.java:54-90`). **MR não vira id estruturado** (provado: só string).
- `regras-aprendidas.md`: `- <regra> · origem <id> · AAAA-MM-DD` (`EntregasLidas.java:92-117`).

### 1.7 equipe.json / acordos.json
- `equipe.json` → `MembroLido.ler`; usa `membros[].usuario`; `membros[].elm_login` diferente do usuario só gera aviso "no aplicativo vale o usuario" (`Conversao.java:89,134-143`). Também `horas_semana` conferido (`…/service/carga/ConferenciaDaEquipe.java:63`).
- `acordos.json` → `AcordosLidos.ler`; chaves lidas: `timebox_semanas`, `reserva_capacidade_pct`, `mr_parado_dias`, `impedimento_dias`, `publicacao_pendente_dias`, `tamanhos`, `dod`, `sle`(`percentual`,`dias`), `a_partir_de`, `previsao` (`…/service/carga/ConferenciaDosAcordos.java:55-78`; `AcordosLidos.java:49`). Acordos obrigatórios (`Json.ler` com requireNonNull em `Conversao.java:59`).

### 1.8 fichas, registros, épicos e status.json
- Fichas/registros/épicos JSON conferidos por schema em `backend/src/main/resources/carga/{ficha,registro,epico,status}.schema.json` (`…/service/carga/Schema.java`). Ficha: `especificacao, pedido, passos, atual, esperado, reproduzido, requisito_citado, nao_muda, regras, cenarios, artefatos_afetados, comentarios, aprovado_por` (`…/service/carga/ConversaoDosDocumentos.java:99-134`); épico: `pedido, limite_de_investimento, investimento{decisao,motivo,por}, mudancas, prd{aprovado_por,aprovado_em}, requisitos` (`ConversaoDosDocumentos.java:140-168`).
- `status.json`: `trilha, autonomia, fase, publicacao, retomar, em_aberto, licoes_aprendidas, execucao{reprovacoes, teto, voltas_de_revisao, …}`, `repositorios[]{nome, principal, branch, mr{iid,url}?, url, estado, mesclado_em}` e `mr{iid,url}` legado do principal (`ConversaoDosDocumentos.java:193-237,339-341`). **MR guardado como `iid` (Long) + `url`** no `Repositorio` (provado).
- Comentário de autor fora do `equipe.json` é descartado com aviso (`ConversaoDosDocumentos.java:241-251`).

### 1.9 Orquestração, gatilho e resultado
- Entrada única: ferramenta MCP `sabia_carga_inicial` (`…/mcp/FerramentasDoProjeto.java:~80-97`) → `CargaInicialService.carregar` (`…/service/CargaInicialService.java:75-98`). **Não achei endpoint REST de carga** (grep em `controller/` sem "carga").
- Fluxo: só administrador (`CargaInicialService.java:36-37,102`); equipe precisa estar vazia — carga é **uma vez só**, sem reimportação/merge (`…/service/GravacaoDaCarga.java:71-77`); lê `.sabia/instalacao.json` e recusa se versão/config não servir (`CargaInicialService.java:78-83`); confere (`ConferenciaDaCarga` + `Conferencia`); com qualquer pendência "trava" **nada é gravado**; senão converte e grava numa transação (`CargaInicialService.java:88-97`).
- Resposta `ResultadoDaCarga{gravou, pendencias[], avisos[], totais}`; `AchadoDaCarga{arquivo,item,campo,motivo}`; `TotaisDaCarga{membros,releases,sprints,itens,tarefas}` (`…/dto/ResultadoDaCarga.java`, `AchadoDaCarga.java`, `TotaisDaCarga.java`).
- Persistência do `ib`: `Item.ib` → coluna `te_ib` (`…/service/MapeamentoDoEstado.java:84,241`).

## 2. Integrações externas

### 2.1 Configuração (só nomes)
- `sabia.integracao.{substitutos, tempo (padrão PT10S), tempo-do-merge (PT60S), gitlab, jenkins}` — endereço do servidor GitLab/Jenkins é global; o projeto grava **só o caminho** (D132) (`…/config/properties/PropriedadesDaIntegracao.java:9-17`).
- Clientes em `…/integration/`: `gitlab/GitlabClient`, `jenkins/JenkinsRest`, `lia/LiaClient` (IA), `email/EmailClient`; base comum `Http`, `Integracao`, `NaFalha`/`NaoSegue`/`SegueComAceite`/`SegueManual`, `FalhaDeIntegracao` (lista de arquivos).
- **Não há cliente Jira, Azure DevOps, ServiceNow, OSLC, EWM ou DOORS** no backend: grep `jira|servicenow|azure|oslc|ewm|doors` em `*.java` só acha textos de UI/mensagens (`…/engine/acoes/Criar.java:57`, `InformarItem.java:35`, `Impedir.java:75`, `…/service/TimelineDoItem.java:350`, `…/engine/quadro/CalculoDoQuadro.java:376`, `…/mcp/FerramentasDeLeitura.java:82`).

### 2.2 ELM (EWM/DOORS) — só registrado pelo agente (provado)
- Decisão D165: "o aplicativo não fala com o ELM"; o agente faz pela `sa-elm` e informa via MCP `sabia_informar_elm` (situação `pendente|feito`) (`…/mcp/FerramentasDoAutopilotEDoElm.java:51-69`).
- `pendente` → grava `PendenciaElm{item, tePendencia≤300}` (tabela `PENDENCIA_ELM`) e evento `elm-pendente` na timeline, Via.AGENTE (`…/service/ElmDoItemService.java:33-54`; `…/entity/PendenciaElm.java:4-17`).
- `feito` → `FeitoNoElm{acao, tarefa, horas, sprint, ib}` com ações `concluir-tarefa(tarefa)`, `lancar-horas(tarefa,horas)`, `incluir-na-sprint(sprint[,tarefa])`, `criar-ib(ib)`, `publicar-requisitos()`; formatos tarefa/ib `[0-9]{1,12}`, sprint `.{1,60}` (`…/service/FeitoNoElm.java:13-55`); evento `elm-feito` e remove a pendência resolvida (`ElmDoItemService.java:56-70`). Timeline: "criou o **IB n** no ELM", "publicou os requisitos no DOORS" (`…/service/TimelineDoItem.java:220-223,349-350`).
- **Id externo do ELM = só `Item.ib` (string numérica, coluna `te_ib`)**; nº de tarefa EWM e horas ficam apenas nos dados JSON do evento, não em coluna própria (provado pelo `dados` do evento; não achei outra coluna). Sem URL do ELM. Sem sincronia; direção única agente→app, declarativa.
- `equipe.json.membros[].elm_login` não é guardado: só aviso se diferente do usuario (`…/service/carga/Conversao.java:134-143`).

### 2.3 GitLab (provado)
- `GitlabClient` = API REST v4 do **GitLab CE 10.8**, token `PRIVATE-TOKEN` da **pessoa** (não de serviço), JSON snake_case tolerante a campos desconhecidos (`…/integration/gitlab/GitlabClient.java:~8-35,312-314`). Operações: usuário, MRs abertos/mesclados/da branch, MR por `iid`, notas, discussões, emojis, `criarMr`, `comentar`, `aprovar`, `mesclar`, squash, branches, commit, árvore, arquivo, `apagar` e `gravar` (commit via `/repository/commits`) (`GitlabClient.java:60-295`).
- `MrDoGitlab{iid,title,state,author,sourceBranch,targetBranch,webUrl,createdAt,updatedAt,workInProgress,mergeStatus,sha,mergedAt,mergedBy}` (`…/integration/gitlab/MrDoGitlab.java`).
- Id externo do MR: `ItemRepositorio{nmRepositorio, inPrincipal, teBranch, nuMr (iid), teUrlMr, csEstadoMr, dtMesclado}` (tabela `ITEM_REPOSITORIO`, D245/D259) (`…/entity/ItemRepositorio.java`; gravado em `…/service/RepositoriosDoEstado.java:52-63`). Também `Item.nuMrPipelineFalhou` (`…/entity/Item.java:46`). O MR é **achado pela branch do item** (`item.branch`), não pelo id gravado (`…/service/gitlab/MrService.java:501-549`).
- `sabia_criar_mr` (MCP) abre o MR branch→base com labels/etiquetas, registra evento `mr-aberto` com `{mr: iid}` e devolve `MrCriado{iid,url}` (`MrService.java:502-530`; `…/service/TrabalhoDoItemService.java:250-255`; `…/dto/MrCriado.java`).
- Mesclar pelo app conclui o item (D166) (`…/service/ConclusaoNoMergeService.java:16-43`).
- Sincronia: **sob demanda (pull na leitura)**; não há webhook nem job de sincronia (grep `webhook|@Scheduled`: só `…/scheduler/JobDeAlertas.java:43`).
- Falha (D94): GitLab `NaoSegue` (operação não é feita, devolve o texto); Jenkins `SegueComAceite`; LIA `SegueManual` (`…/integration/NaFalha.java`; `NaoSegue.java`). Sem resposta = status 0 "não respondeu" (`…/integration/Integracao.java`).
- Auditoria: ações gravam eventos na timeline do item com `Via{TELA,AGENTE,IA,CERIMONIA,…}` (`…/entity/Via.java:6-10`; ex. `ElmDoItemService.java:51,68`).
- Jira/Azure/ServiceNow: **inexistentes** (ver 2.1).

## 4. Exportação de volta ao Sabiá (arquivos)
- **Não há exportador geral** (backlog.md/sprint/kanban/histórico não são escritos pelo app): grep por `historico-de-entregas|backlog.md|kanban.md|status.json` fora de `service/carga/` não acha escrita.
- Escritas pontuais no repositório via GitLab, com token de quem publica:
  - `regras-aprendidas.md` na branch base (append `- <regra> · origem <id> · AAAA-MM-DD`; falha vira aviso, a publicação no app já está gravada) (`…/service/gitlab/RegrasAprendidasService.java:~20-75`).
  - Apaga a pasta da spec da fatia/bug cancelada (`…/service/gitlab/PastaDaSpecService.java:39,75`).
  - (hipótese, não verificado) protótipos em `BaseDePrototiposService`.
- Conclusão: depois da carga o **app é a fonte da verdade**; o agente lê/grava via MCP, não pelos `.md` (hipótese reforçada por "a carga é uma vez só", `GravacaoDaCarga.java:71`).

## 3. DTOs e endpoints REST (provado)
- JSON global em **snake_case** (`backend/src/main/resources/application.yml:21` `property-naming-strategy: SNAKE_CASE`); os nomes abaixo são os campos Java → JSON snake_case.
- Rotas: prefixo `/api/projetos/{projeto}` e `…/equipes/{sigla}` (`…/controller/EquipeDaRota.java:27`; `ConsultaController.java:31`).

| Endpoint | DTO | Campos relevantes | Fonte |
|---|---|---|---|
| `GET …/equipes/{sigla}/backlog` | `BacklogResposta{itens[Linha]}` | `id, tipo, titulo, status, situacao, terminal, sprints[], na_sprint_em_curso, tamanho, urgente, responsavel, trabalho_na_sprint, nao_entra, fatias, pai, espera_triagem, release, depende[], tags[]` — **sem `ib`** | `…/controller/ConsultaController.java:67`; `…/dto/BacklogResposta.java` |
| `GET …/itens/{codigo}` | `PaginaDoItem` (+ `@JsonUnwrapped` Conteudo/Lateral/DoCodigo) | topo: `id,tipo,titulo,status,situacao,impedido,prioridade,…`; `campos{tamanho,pai,relator,ib,entrou_em,idade_dias,concluido_em,lead_time_dias,origem,duplicado_de,corrige,release,depende,segura,tags}`; `tarefas[{trabalho,responsavel,inicio,fim,dias,sprint,em_curso}]`; `branch, pasta_spec, publicacao, mr{iid,url,estado,autor,atualizado_em,…,mesclado}, falta_gitlab`; `timeline[{dia,fatos}]` | `ConsultaController.java:77`; `…/dto/PaginaDoItem.java:18-48,73-76,189-206` |
| `GET/POST/PUT …/equipes/{sigla}/sprints[/{ano}/{numero}[/cor]]`, `…/sprints/sugestao` | `Sprints`, `SprintResposta{ano,numero,chave("2026/Sprint 04"),inicio,fim,meta,aberta,vazao_prevista,cor}` | | `…/controller/ProjetoController.java:143-169`; `…/dto/SprintResposta.java` |
| `GET …/entregas`, `…/sprints/{ano}/{numero}/entregas` | `EntregasResposta{unidade,periodos}`, `EntregasDoPeriodo{periodo,inicio,fim,publicada,meta,meta_atingida,meta_porque,resposta_pendente,feito,previsto,lead_medio,atendimento_horas,reserva_horas,entregas}`, `EntregaDoPeriodo{grupo,id,titulo,frase,dias,epico,referencias}` | `referencias` é texto (ex. "MR !n") | `…/controller/MetricasController.java:41-47`; `…/dto/Entrega*.java` |
| `GET …/metricas`, `…/sprints/{ano}/{numero}/metricas` | `MetricasResposta`, `MetricasDaSprintResposta` | | `MetricasController.java:30-36` |
| `GET …/quadro` | `QuadroResposta` | | `ConsultaController.java:60` |
| `GET/POST …/mrs[/{iid}[/conversas|/comentarios|/aprovar|/mesclar]]`, `GET …/itens/{codigo}/pipeline|arquivos[/{*caminho}]` | `MrsResposta`, `PaginaDoItem.Mr`, `PipelineResposta`, `ArquivosResposta` | MR por `iid` | `…/controller/GitlabController.java:29-92` |
| `POST …/acoes`, `…/acoes/lote` | `RespostaDeAcao` | mudanças de estado pelo engine | `…/controller/AcaoController.java:20-35` |
- Ids externos expostos: **`ib`** (string, só na página do item e no material da IA `…/service/ia/MaterialDaConversa.java:179`) e **MR `iid`+`url`**. Nº de tarefa EWM, horas e sprint do ELM só aparecem como texto na timeline. Não há campo `elm_url`/`ewm_id`/`jira_key`.
- Agente (MCP) usa `DoAgente.*`: `Trabalho{trilha,autonomia,fase,publicacao,retomar,desvios,em_aberto,licoes_aprendidas,…,execucao}`, `Entregas{sprint,entregas}`, `Entrega{grupo,item,titulo,frase,referencias,nota}` (`…/dto/DoAgente.java:62-66,109-114`).

### 1.10 Versão exigida do Sabiá
- `.sabia/instalacao.json.versao` deve ser **exatamente `3.9.2`** (`ProjetoLido.VERSAO`): mais nova → "peça a atualização do aplicativo"; mais velha → recusa com `npx sabia atualizar` (`…/service/carga/ProjetoLido.java:21-37`). Pasta de planejamento e branch base vêm de `.sabia/config/agentes.json` → `equipes[]{sigla, planejamento, branch_base}` (`ProjetoLido.java:48-70`); sem `planejamento`, usa `CaminhosDoPlanejamento.RAIZ`.

## 5. Docs/ADRs do sabia-app
- D117/D234/D235/D236 (carga inicial: agente dispara via MCP, app lê do GitLab na branch base, nada gravado com pendência, encerrado incompleto só avisa, mesmas regras do `sabia planejamento conferir`, regra nova entra antes no Sabiá; tamanhos numéricos) — `docs/partes/00-02-abertura.md:220,337-339`.
- Resumo da carga no modelo de dados: "uma vez só, na equipe ainda vazia… numa transação… recusa versão diferente… status do item em andamento vem da branch (D52)… evento só com dia entra sem hora" — `docs/partes/14-modelo-de-dados.md:13`. Membro pode vir da carga sem conta (`usuario_id` nulo), ligado pelo usuário corporativo — `14-modelo-de-dados.md:51`.
- D7 "ELM fica com o agente (`sa-elm`); o aplicativo só guarda o que o agente informa" — `docs/partes/00-02-abertura.md:110`; D55 usuário corporativo único (não há `elm_login`), app é ponto único de integração com GitLab/Jenkins, `usa_elm` pelo admin — `00-02-abertura.md:158`; D165 pendência ELM — `00-02-abertura.md:268`.
- `docs/leitura/elm.md` (conferido v0.7.41): opções separadas `itens_no_elm`/`requisitos_no_elm` (também em `…/dto/ProjetoResposta.java:8`, `PedidoDeProjeto.java:7`), tarefas DEV/ESP/ATD/REV, IB, iteração, horas; publicação DOORS depois do merge; "Nada do ELM segura o merge" (`docs/leitura/elm.md:20-45`).
- Specs detalhadas por tema: `docs/partes/15-api.md`, `16-mcp.md`, `18-gitlab.md` (não lidas em detalhe aqui).
- Jira só citado como analogia (D150) — `00-02-abertura.md:253`; nada de Azure/ServiceNow.
- Frontend: tipos por feature em `frontend/src/features/*/types.ts` + `api.ts` (espelham os DTOs; não detalhado). Mocks citam `itens_no_elm`, `requisitos_no_elm`, `sa-elm` (`frontend/src/mocks/configuracao.ts:58-59`, `mocks/prompt.ts:17,36`).

## Lacunas / hipóteses
- Não verifiquei `ConferenciaDoRoadmap`/`ReleaseLida` (roadmap.md: colunas `objetivos`, `dentro de`, `início`, `fim`, `concluída em` aparecem em `ReleaseLida.java:39-44`).
- `fichas/status.json` com nome fixo `fichas/` **não existe** no leitor: fichas vêm de `fatias/`, `sustentacao/`, `epicos/` e o status de `.kiro/specs`/`openspec/changes` (provado em `LeitorDasFontes.java:31-36,157-160`).
- Não verifiquei se `BaseDePrototiposService` grava no git.
