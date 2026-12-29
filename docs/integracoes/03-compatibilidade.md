# 03 — Compatibilidade campo a campo: Sabiá atual → JSON proposto → sabia-app

> Estado: feita com o 02 (esquema). O 02b (importador e APIs) pode refinar a coluna sabia-app; ver RETOMAR.

## 1. Backlog (`backlog.md` → `backlog.json`, objeto `item`) → `ITEM` (02 §1)

| Sabiá (coluna) | Forma hoje | JSON proposto | sabia-app (02) | Lacuna / conflito |
|---|---|---|---|---|
| `id` | `cor-ft-031` | `id` (string) | `SG_SERIE`+`NU_ITEM` + `ID_EQUIPE`; UK `(equipe, série, nº)`; texto derivado (`IdDoItem.java`) | compatível. O app decompõe; o JSON mantém o texto (decompor é do importador) |
| `título` | texto | `titulo` | `TE_TITULO` 1..120 | o Sabiá não limita a 120 no backlog? **hipótese**: o `status.schema.json` limita a 120; conferir no backlog |
| `tipo` | `épico·fatia·bug·sustentação` | `tipo` com os **mesmos valores acentuados** | `CS_TIPO` ∈ os mesmos, acentuados | compatível; **não** tirar acento (o app usa acento) |
| `status` | com gênero no épico | `status` **sempre no feminino** (`concluida`, `cancelada`, `impedida`) | `CS_STATUS` grava o feminino; masculino só exibição (`Status.java:3-6`) | o JSON adota a regra do app: elimina `statusColuna` |
| (status antes de impedir) | dentro do `motivo` (`de <status>`) | `impedimento.de` | `CS_STATUS_ANTERIOR` | compatível |
| `prioridade` | `crítica` | `prioridade: "crítica"` | `CS_PRIORIDADE` = `'crítica'` | compatível (com acento) |
| `tamanho` | `P·M·G` | `tamanho` | `CS_TAMANHO` | compatível |
| `responsável` | `usuario` | `responsavel` (login) | `ID_MEMBRO_RESPONSAVEL` FK; login = `MEMBRO.NM_LOGIN` | compatível pela junção por login |
| `pai` | id | `pai` | `ID_ITEM_PAI` | compatível |
| `release` | nome | `release` | `ID_RELEASE` → `RELEASE.TE_VERSAO` UK por equipe | compatível |
| `depende de` | ids | `depende_de: []` | `ITEM_VINCULO` tipo `depende` | compatível. O app também tem `corrige` e `relacionado` (sem coluna no Sabiá: **lacuna do Sabiá**) |
| `relator` | `usuario` ou `externo: X` | `relator: {usuario}` ou `{externo}` | `ID_MEMBRO_RELATOR` **ou** `TE_RELATOR_EXTERNO` (check: um só) | **idêntico** ao proposto |
| `ib` | número | `vinculos[] {sistema, tipo:"item", id}` | `TE_IB` `^[0-9]{1,12}$`, um só, sem sistema | **conflito**: o app não guarda sistema nem vários. Precisa de tabela `VINCULO_EXTERNO` no app, ou o importador projeta só o vínculo `produto=elm, tipo=item` em `TE_IB` (perde os outros) |
| `tags` | `a, b` | `tags: []` | `TE_TAGS text[]` ≤ 5 | compatível |
| `motivo` (texto, desde, até) | microformato | `impedimento: {texto, desde, ate, de, por[]}` / `cancelamento: {texto, desde}` | `TE_MOTIVO` ≤300, `DT_MOTIVO`, `DT_IMPEDIDO_ATE` | compatível |
| `motivo · por` | id, usuario, `externo:` misturados | `por: [{item}|{usuario}|{externo}]` | tabela `IMPEDIMENTO` com exatamente um de item/membro/externo | **idêntico** ao proposto |
| `obs · falta` | `falta: <p> · para <r>` | `falta: {pergunta, para}` | `TE_FALTA_PERGUNTA`, `TE_FALTA_PARA` | compatível |
| `obs · urgente` / pedido de urgência / negada | texto | `urgencia: {porque, por, pedida_porque, negada:{por, porque}}` | `TE_URGENCIA_*`, `ID_MEMBRO_URGENCIA*` | compatível; o app tem "negada" que o Sabiá não documenta como convenção da `obs` (**conferir**) |
| `obs · origem` | `origem <id | chamado n | EWM n | review … | lint>` | `origem: {item}` ou `{vinculo}` ou `{texto}` | `TE_ORIGEM` texto livre | o app **não estrutura**; o JSON estrutura mais que o app (o importador achata em texto) |
| `obs · veio de / virou / duplicada de` | texto | `veio_de`, `virou`, `duplicado_de` | `ID_ITEM_ORIGEM`, `ID_ITEM_DESTINO`, `ID_ITEM_DUPLICADO` | compatível |
| `obs · cadastro/triagem/refinamento/cancelamento por` | texto | `eventos: [{tipo, quem, em}]` | **não é coluna**: provavelmente `EVENTO` (hipótese do 02 §9) | o app guarda o rastro como evento, não no item |
| `obs · saiu da sprint (… tarefas)` | texto | evento `saiu-da-sprint` com os vínculos das tarefas | `EVENTO` (hipótese) | — |
| `obs` (resto livre) | texto | `nota` | `TE_OBS` | compatível |
| `entrou_em` | data | `entrou_em` | `DT_ENTRADA` (nullable desde V44) | compatível |
| `concluida_em` | data | `concluida_em` | `DT_CONCLUSAO` | compatível |
| ordem da linha | posição | ordem do array | `NU_ORDEM` | o app guarda ordem explícita; o JSON pode ficar com a posição (o importador numera) |
| — | — | — | `TE_PASTA_SPEC`, pipeline que falhou, `IN_PRONTO`, protótipo, `ITEM_REPOSITORIO` (MR/branch) | estado do app que no Sabiá mora no `status.json` / git: fora do backlog |

## 2. Sprint / kanban (`sprint-<nn>.md` → `sprint-<nn>.json`) → `SPRINT`, `TAREFA`, `CERIMONIA` (02 §2-4)

| Sabiá | Forma hoje | JSON proposto | sabia-app (02) | Lacuna |
|---|---|---|---|---|
| cabeçalho | `# 2026/Sprint 03 · ini → fim` | `chave`, `inicio`, `fim` | `NU_ANO`+`NU_SPRINT` UK por equipe; `DT_INICIO`/`DT_FIM` | compatível; "aberta" calculada por data nos dois |
| Meta | texto | `meta` | `TE_META` | compatível |
| resultado da meta (Métricas) | `meta atingida` / `não atingida — porquê` | `meta_resultado: {atingida, porque, em}` | `IN_META_ATINGIDA`, `TE_META_PORQUE`, `DT_META_RESPOSTA` | compatível; o Sabiá não guarda a data da resposta (**lacuna do Sabiá**) |
| Reserva | `n itens (p%) · migrados n` | `reserva: {itens, pct, migrados}` | `QT_ITENS_RESERVA`, `NU_PERCENTUAL_RESERVA`, `QT_MIGRADOS_RESERVA` | **idêntico** |
| Capacidade | `vazão prevista · migrados · sobra` | `capacidade: {prevista, migrados, sobra}` | `QT_VAZAO_PREVISTA`, `QT_MIGRADOS`, `QT_SOBRA` | idêntico |
| Métricas | Markdown gerado | `numeros` (retrato publicado) | `TE_NUMEROS jsonb` | o app guarda o retrato em JSON: o Sabiá pode guardar o mesmo objeto em vez do Markdown |
| — | — | — | `CS_COR` | só do app |
| linha Item·Trabalho | sem id | `trabalhos[]: {item, trabalho, responsavel, iniciada_em, concluida_em, vinculos[]}` | `TAREFA` (`ID_ITEM`, `CS_TRABALHO`, `ID_MEMBRO_RESPONSAVEL`, `DT_INICIO`, `DT_CONCLUSAO`, `NU_ORDEM`) | compatível. Unicidade "uma aberta por (sprint,item,trabalho)" é **a mesma** regra nos dois (`conferencia.mjs:122` x `IX_TAREFA_ABERTA_NA_SPRINT`) |
| kanban.md | mesmo formato, arquivo único | `kanban.json` com `trabalhos[]` | `TAREFA` com `ID_SPRINT` nulo | compatível |
| `Tarefas` | `DEV n · REV n (u)` | `vinculos[] {sistema, tipo:"tarefa", id, papel, de.pessoa}` | `TE_TAREFAS_ELM` **texto livre** (o engine documenta `DEV/ESP/ATD`, `InformarTarefa.java:10-13`) | **conflito**: o app guarda o mesmo texto cru. O importador pode re-serializar (`DEV 673015 · REV 673016 (bia.lima)`) sem perda **enquanto só houver ELM**; com outro sistema, perde-se o `sistema` |
| Review | linhas `— por` | `review: {entregas, ideias, backlog}` | `CERIMONIA(tipo=review)` + `PONTO_CERIMONIA` (grupo, texto, autor, `ID_ITEM_CADASTRADO`) + `TE_ORDEM_PENDENTE`, `TE_CANCELAR_PENDENTE` | compatível em espírito; o app é mais rico (etapa, link, publicação). Mapeamento ponto a ponto: ver 02b |
| Retro | linhas com votos, grupos, dono, origem | `retro: [{categoria, texto, por, votos[], grupo[], dono, origem, sobre}]` | `PONTO_CERIMONIA` (`CS_GRUPO`, `ID_PONTO_GRUPO`, dono) + `VOTO_CERIMONIA` UK (ponto, membro) | compatível: grupo = `ID_PONTO_GRUPO`, votos = linhas de voto |
| Lição → regra | `- Lição: … · origem <id>` | `retro[].categoria = "lição"` | `REGRA_APRENDIDA` (`TE_LICAO`, `TE_ORIGEM`) | compatível |

## 3. Histórico de entregas (`historico-de-entregas.md` → `entregas.json`) → `ENTREGA` (02 §5)

| Sabiá | JSON proposto | sabia-app (02) | Lacuna |
|---|---|---|---|
| seção por sprint | `sprints[]: {chave, …}` (meta e resultado **referenciados** da sprint, não copiados) | `ENTREGA.ID_SPRINT` FK; meta/resultado estão na `SPRINT` | o Sabiá **copia** a meta no histórico; o app não. No JSON, não copiar |
| grupo | `grupo` ∈ Novidades·Correções·Atendimentos·Épicos | `CS_GRUPO` ∈ os mesmos (renomeado "Épicos" na V36) | compatível: usar "Épicos", não "Épicos concluídos" |
| linha | `{ordem, item, titulo, frase, nota, vinculos[]}` | `NU_ORDEM`, `ID_ITEM` (nullable), `TE_TITULO`, `TE_FRASE`, `TE_NOTA` | compatível |
| `· <id> · <épico> · MR !n` | `item`, `epico` (derivável do `pai`), `vinculos:[{sistema:"gitlab", tipo:"mr", chave:"!42"}]` | `TE_REFERENCIAS` texto ("ids e MR !n juntos") | **conflito**: o app achata; o importador re-serializa sem perda. O MR também está em `ITEM_REPOSITORIO.NU_MR`/`TE_URL_MR` — dois lugares |
| Épicos concluídos `(fatias)` | `fatias: []` | dentro de `TE_REFERENCIAS` (hipótese) | — |

## 4. Configuração, pessoas e integração

| Sabiá | JSON proposto | sabia-app (02) | Lacuna |
|---|---|---|---|
| chave `elm` (`itens`, `requisitos`) no `agentes.json` | `integracoes.json` com `sistemas[*].partes` | `PROJETO.IN_ITENS_NO_ELM`, `IN_REQUISITOS_NO_ELM` (booleanos, por projeto) | o app é por **projeto**, o registro proposto é por **equipe** (`por_equipe`); o app não tem sistemas genéricos |
| `pa_<nome>.json` | fica do adaptador ELM | não existe (o app não fala com o ELM, D7) | — |
| `equipe.json` `elm_login` | `contas: {"elm-prod": "login"}` | **não guarda** (D55) | o app decidiu não ter; a migração descarta (ou o app precisa de `MEMBRO_CONTA_EXTERNA`) |
| credenciais no `env` do MCP | idem (nunca no registro) | `CREDENCIAL` cifrada por pessoa, `CS_SERVICO` ∈ {gitlab, jenkins, lia} | o app guarda token; o Sabiá não. Outro sistema exige migration no app (check fechado) |
| pendência "ELM a fazer: …" (Em aberto do `status.json`, `painel/passo.mjs:27`) | vínculo `pendente` ou evento | `PENDENCIA_ELM (ID_ITEM, TE_PENDENCIA)` | **conceito equivalente**: generalizar para `PENDENCIA_EXTERNA (sistema, …)` |
| MR | `vinculos {sistema:"gitlab", tipo:"mr"}` | `ITEM_REPOSITORIO` (`NU_MR`, `TE_URL_MR`, `CS_ESTADO_MR`, `DT_MESCLADO`) | o app já tem um **vínculo externo tipado para o MR**, com URL e estado: é o modelo mais próximo do proposto, e o precedente para `VINCULO_EXTERNO` |
| auditoria | git + `obs` + `criado_em` do vínculo | `EVENTO` (via, status antes/depois, `TE_DADOS jsonb`) | compatível: os `eventos[]` do item JSON viram linhas de `EVENTO` |

## 5. Resumo das lacunas e conflitos

1. **`ib` e `Tarefas` no app são exatamente o acoplamento de hoje** (`TE_IB` com check ELM; `TE_TAREFAS_ELM` texto cru). Generalizar
   só no Sabiá cria uma assimetria: o JSON genérico entra no app achatado em colunas ELM. **O app precisa da mudança junto**
   (tabela `VINCULO_EXTERNO`), ou a generalização só vale do lado Sabiá. → decisão do dono.
2. **O app já modela vários pontos melhor que o Markdown, e igual ao JSON proposto**: relator (membro **ou** externo),
   impedimento (item/membro/externo), reserva e capacidade, retro com grupos e votos, entrega por grupo. Seguir os nomes e as
   regras do app nesses pontos é ganho certo.
3. **Status no feminino** em todos os tipos (regra do app) simplifica o Sabiá.
4. **O rastro da `obs` (cadastro/triagem/…) é evento no app**, não campo: o JSON deve ter `eventos[]`, não colunas.
5. **O app tem o que o Sabiá não tem**: vínculos `corrige`/`relacionado`, urgência negada, data da resposta da meta, cor da sprint.
   O JSON pode aceitar esses campos opcionais para a ida e volta sem perda (D11 no 06).
6. **O MR em dois lugares** no app (`ITEM_REPOSITORIO` e `ENTREGA.TE_REFERENCIAS`); no JSON, a entrega deve **referenciar** o vínculo do item, não repetir.
7. O app tem regra de forma própria (`TE_TITULO` ≤ 120, `TE_MOTIVO` ≤ 300, tags ≤ 5): o JSON Schema do Sabiá deve ter os **mesmos limites**, senão a carga recusa (o `x-banco` dos schemas existentes já segue esse padrão).
8. A carga do app aceita o formato do Sabiá **3.9.2** (`ProjetoLido.VERSAO`, 02 §11): toda mudança de formato no Sabiá exige versão nova da carga no app, sincronizada.

## 6. O que o 02b (importador e APIs) muda nesta análise

1. **A carga do app já lê o Markdown atual** (17 colunas obrigatórias pelo nome, `ConferenciaDoBacklog.java:20-22`; `obs` quebrada
   por padrões fixos, `ObsLida.java:25-35`; sprints, kanban e histórico, 02b §1.3-1.6). **A migração para o app não precisa de JSON
   no Sabiá.** O argumento "JSON aproxima do sabia-app" vale para o desenho dos campos, não para a carga.
2. **A carga é única e travada em `3.9.2`** (`ProjetoLido.java:21`; só com a equipe vazia, `CargaInicialService.java:75-98`).
   Qualquer mudança de formato no Sabiá (Markdown genérico **ou** JSON) exige carga nova no app; não há reimportação.
3. **O app tem parsers dos microformatos** (`motivo`, `obs`) em Java, que o Sabiá não tem em código para `Tarefas`: o parser do
   app é a melhor especificação existente do que a `obs` contém de fato — reaproveitar as regras dele no conversor (R3).
4. **Depois da carga o app é a fonte** (**hipótese**, 02b §4: não há exportação de volta). Logo, o formato do Sabiá só importa até
   a carga: o investimento em JSON tem horizonte limitado se a migração for para valer.
5. **No app, o ELM é só registrado pelo agente** (`sabia_informar_elm` → `PENDENCIA_ELM` ou evento `elm-feito`); número de tarefa
   vai nos dados do evento, não em coluna. O vínculo genérico proposto cabe aí como **evento + tabela de vínculo**, sem cliente HTTP.
6. **O MR é achado pela branch**, não pelo id (`MrService.java:501-549`): no app, o vínculo do MR é derivado. Reforça D7 (MR pode
   ficar fora do registro genérico).
7. A API REST expõe `ib` só no detalhe do item (`campos`); `EntregaDoPeriodo.referencias` é texto: as telas do app não dependem de
   vínculos estruturados hoje.
