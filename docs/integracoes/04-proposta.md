# 04 — Proposta: planejamento em JSON e integrações externas genéricas

> Estado: feita (seções 1-5). Ajustes possíveis com o 02b.

## 1. Princípios

1. **O dado de integração é um vínculo, não um campo do item.** Um item tem zero ou mais vínculos externos; cada vínculo aponta
   para um objeto de um sistema. Nada no item tem nome de sistema (`ib`, `Tarefas`, `elm_login` saem do modelo central).
2. **Identidade em três partes**: `sistema` (a instância configurada, não o produto) + `tipo` (o tipo de objeto lá) + `id` (o id
   estável lá). A chave de exibição (`chave`) é separada do `id` (Jira `PROJ-12` x `10023`; ServiceNow `INC001` x `sys_id`;
   GitLab `iid` x `id`). No ELM/EWM, `id` e `chave` coincidem (o número), e a URI OSLC é a identidade canônica (notas-web.md).
3. **O `sistema` é uma referência a uma entrada do registro de sistemas** (`.sabia/config/integracoes.json`), e não a string
   "ELM". Duas instâncias do mesmo produto (dois servidores Jira, ELM de produção e de homologação) são dois sistemas.
4. **O vínculo diz a que ele se refere no Sabiá**: ao item inteiro (o IB) ou a um trabalho do item numa sprint (a tarefa
   DEV/ESP/ATD/REV). Hoje isso está implícito pela coluna (backlog x sprint).
5. **O Sabiá não guarda estado do outro lado**, exceto o mínimo para reconciliar (`visto_em`, `versao`): o status no ELM não é
   copiado. A fonte da verdade do status do item é o Sabiá (o backlog), como hoje.
6. **Sem integração configurada, nada muda**: `vinculos` ausente ou `[]`; nenhum texto de sistema aparece.
7. **O adaptador mora fora do CLI** (MCP, como hoje o `mcp-elm`): o CLI só valida e guarda vínculos; o adaptador fala com a API.

## 2. O vínculo externo (`vinculo`)

```json
{
  "sistema": "elm-prod",
  "tipo": "tarefa",
  "id": "673015",
  "chave": "673015",
  "papel": "DEV",
  "de": { "trabalho": "desenvolvimento", "ciclo": "2026/Sprint 03", "pessoa": "ana.souza" },
  "url": null,
  "criado_em": "2026-11-10",
  "visto_em": "2026-11-10T14:02:00-03:00",
  "versao": null,
  "situacao": "ativo"
}
```

| Campo | Obrig. | Regra | Por quê |
|---|---|---|---|
| `sistema` | sim | chave de `integracoes.json` (`^[a-z0-9-]{2,30}$`) | escopo da identidade; várias instâncias |
| `tipo` | sim | um dos `tipos` daquele sistema no registro (`item`, `tarefa`, `defeito`…: **o nome do Sabiá**, mapeado para o nome lá) | o mapa de tipos é configuração, não dado |
| `id` | sim | **string** (nunca número: ServiceNow GUID, Jira `10023`, ELM `673015`, GitLab global id); padrão de validação por tipo vem do registro | o `\d{1,12}` atual (`conferencia.mjs:228`) vira regra do sistema ELM |
| `chave` | não | o rótulo que a pessoa vê (`PROJ-12`, `INC0010001`); omitido quando igual ao `id` | Jira key muda ao mover de projeto: o `id` fica, a `chave` se atualiza |
| `papel` | não | um dos `papeis` do tipo no registro (no ELM: `DEV`·`ESP`·`ATD`·`REV`) | o "trabalho" do exemplo do dono; é vocabulário do sistema, não do Sabiá |
| `de.trabalho` / `de.ciclo` / `de.pessoa` | não | só no vínculo de tarefa: o trabalho do Sabiá (`desenvolvimento`…), a chave da sprint (ou `Kanban`), o `usuario` (hoje `REV n (usuario)`) | torna explícito o que hoje é posição na tabela |
| `url` | não | só quando não dá para montar pelo `padrao_url` do registro | evita gravar URL (muda com o servidor); permite exceção |
| `criado_em` | sim | AAAA-MM-DD, quando o Sabiá criou ou importou o vínculo | auditoria |
| `visto_em` / `versao` | não | a última leitura bem-sucedida e o ETag/`modified` do outro lado | detectar mudança remota sem copiar estado |
| `situacao` | sim | `ativo` · `cancelado` (cancelado lá pelo Sabiá) · `desligado` (o vínculo deixou de valer sem mexer lá) · `pendente` (criado lá, gravação aqui falhou e foi reconstituída) | "nunca apaga" do ELM (`escrita.md`) vira estado do vínculo; o histórico não some |

**Unicidade**: `(sistema, tipo, id)` é único no projeto entre vínculos `ativo` — substitui o "mesmo ib" de `acoes/criar.mjs:72`
e o "tira os WIs que já estão em `ib`" da importação (`so-os-novos.md:10`). Um mesmo objeto externo pode ser vinculado a dois
itens só se o registro permitir (`compartilhavel: true`, ex.: um incidente do ServiceNow que gera duas fatias) — **decisão do dono**.

### 2.1 Onde o vínculo mora

Duas opções (decisão em aberto, ver 05):

- **A — no próprio objeto**: `item.vinculos[]` no backlog e `linha.vinculos[]` na sprint. Simples de ler, igual ao de hoje.
- **B — um arquivo só**: `<planejamento>/vinculos.json` (ou `.jsonl`), lista plana de vínculos com `alvo: { item, trabalho?, ciclo? }`.
  Isola o diff da integração, permite a sincronia escrever sem tocar no backlog (menos conflito), e casa com uma tabela
  `VINCULO_EXTERNO` no sabia-app.

Recomendação provisória: **A para o item e a linha** (leitura local, conferência simples), com o formato do vínculo idêntico ao de
B, para que a migração ao sabia-app seja uma projeção mecânica.

## 3. A forma dos três arquivos (alinhada ao sabia-app, 03 §5)

Regras comuns: nomes de campo em minúsculas sem acento; **valores** de enum iguais aos do app (com acento: `épico`, `crítica`,
`especificação`); status sempre no feminino; campo vazio **ausente** (como o `status.schema.json`: "O campo sem conteúdo não
aparece"); serialização `JSON.stringify(x, null, 2)` + `\n`, ordem de chaves fixa (contrato, 05 §0); limites iguais aos do app
(título ≤ 120, motivo ≤ 300, tags ≤ 5); cada campo com `x-banco`, como os schemas atuais (**se** o dono mantiver o `x-banco`, D10).

### 3.1 `backlog.json`

```json
{
  "$schema": "https://raw.githubusercontent.com/dxaraujo/sabia/v4.0.0/schemas/backlog.schema.json",
  "itens": [
    {
      "id": "cor-ft-031",
      "titulo": "Bloquear após 3 tentativas inválidas",
      "tipo": "fatia",
      "status": "impedida",
      "tamanho": "M",
      "pai": "cor-ep-03",
      "release": "R2",
      "depende_de": ["cor-ft-030"],
      "relator": { "usuario": "ana.souza" },
      "tags": ["autenticacao"],
      "impedimento": {
        "texto": "ambiente de homologação fora do ar",
        "por": [{ "externo": "infra" }],
        "desde": "2026-11-11",
        "de": "elegivel"
      },
      "vinculos": [
        { "sistema": "elm-prod", "tipo": "item", "id": "12322", "criado_em": "2026-10-12", "situacao": "ativo" }
      ],
      "eventos": [
        { "tipo": "cadastro", "por": "ana.souza", "em": "2026-10-12" },
        { "tipo": "triagem", "por": "bia.lima", "em": "2026-10-12" }
      ],
      "entrou_em": "2026-10-12"
    }
  ]
}
```

- A **ordem do array é a prioridade** (sem `ordem` explícita; o importador numera `NU_ORDEM`). Evita o diff de renumerar todos.
- `relator`, `impedimento.por[]`: `{usuario}` | `{item}` | `{externo}` — exatamente um (o `num_nonnulls = 1` do app, `V29`).
- `eventos[]` substitui as convenções de rastro da `obs`; o resto vira `nota`. Tipos de evento fechados no schema
  (`cadastro`, `triagem`, `refinamento`, `cancelamento`, `impedimento-liberado`, `saiu-da-sprint`, `reserva-estourada`, `virada`).
- `falta`, `urgencia`, `veio_de`, `virou`, `duplicado_de`, `origem` como objetos próprios (colunas próprias no app).
- `vinculos` ausente sem integração.

### 3.2 `sprints/<AAAA>/sprint-<nn>.json` e `kanban.json`

```json
{
  "chave": "2026/Sprint 03", "inicio": "2026-11-09", "fim": "2026-11-20",
  "meta": "o cliente consulta o extrato sem ligar para o suporte.",
  "meta_resultado": { "atingida": true, "em": "2026-11-20" },
  "reserva": { "itens": 1, "pct": 20, "migrados": 0 },
  "capacidade": { "prevista": 4, "migrados": 1, "sobra": 3 },
  "trabalhos": [
    { "item": "cor-ft-031", "trabalho": "desenvolvimento", "responsavel": "ana.souza", "iniciada_em": "2026-11-10",
      "vinculos": [
        { "sistema": "elm-prod", "tipo": "tarefa", "id": "673015", "papel": "DEV", "criado_em": "2026-11-10", "situacao": "ativo" },
        { "sistema": "elm-prod", "tipo": "tarefa", "id": "673016", "papel": "REV", "de": { "pessoa": "bia.lima" }, "criado_em": "2026-11-12", "situacao": "ativo" }
      ] }
  ],
  "review": { "entregas": [ { "item": "cor-ft-031", "feedbacks": [ { "texto": "cliente aprovou o extrato", "por": "Rui Prado" } ] } ],
              "ideias": [ { "texto": "filtro por data no extrato", "por": "Rui Prado", "item": "cor-ft-040" } ],
              "backlog": { "ordem": ["cor-ft-052", "cor-ft-040"], "cancelados": [ { "item": "cor-ft-049", "motivo": "fora do escopo" } ], "por": "bia.lima" } },
  "retro": [
    { "categoria": "Negativo", "texto": "revisão de MR lenta", "votos": ["Ana Souza", "Bia Lima", "Caio Reis"],
      "grupo": [ { "texto": "MR parado três dias", "por": "Bia Lima" } ] },
    { "categoria": "Ação", "texto": "…", "sobre": "revisão de MR lenta", "por": "Ana Souza", "dono": "ana.souza" }
  ],
  "numeros": { "medida_em": "2026-11-20", "…": "o objeto de sabia metricas --json" }
}
```

- `trabalhos[]` = `TAREFA` do app; a regra "uma aberta por (item, trabalho)" fica no `conferir`.
- `numeros` = `SPRINT.TE_NUMEROS` (jsonb): o retrato publicado; o painel continua calculando ao vivo.
- `kanban.json`: só `trabalhos[]`.

### 3.3 `entregas.json` (no lugar de `historico-de-entregas.md`)

```json
{
  "sprints": [
    { "chave": "2026/Sprint 03",
      "itens": [
        { "grupo": "Novidades", "item": "cor-ft-031", "titulo": "Bloqueio de conta após 3 tentativas inválidas",
          "frase": "a conta bloqueia sozinha e o cliente recebe o aviso por e-mail",
          "vinculos": [ { "sistema": "gitlab", "tipo": "mr", "id": "42", "chave": "!42", "criado_em": "2026-11-18", "situacao": "ativo" } ] },
        { "grupo": "Atendimentos", "item": "cor-at-012", "titulo": "Extrair contas bloqueadas de outubro" },
        { "grupo": "Épicos", "item": "cor-ep-03", "titulo": "Bloqueio de conta por tentativas", "fatias": ["cor-ft-030", "cor-ft-031"] }
      ] }
  ]
}
```

- Meta e resultado **não** se copiam (estão na sprint); o épico pai sai do `pai` do backlog.
- Alternativa mais simples (recomendada se D7 = "MR fica cravado"): `mr: 42` no lugar do vínculo.

## 4. JSON Schema de exemplo — o vínculo (`$defs/vinculo`)

Compartilhado pelos schemas do backlog, da sprint e das entregas. A validação do `tipo`, do `papel` e do padrão do `id` contra o
registro (`integracoes.json`) não cabe no JSON Schema (é referência cruzada entre arquivos): fica no `sabia planejamento conferir`,
como hoje a conferência cruza backlog e `equipe.json` (`conferencia.mjs:119`).

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://raw.githubusercontent.com/dxaraujo/sabia/v4.0.0/schemas/vinculo.schema.json",
  "title": "Vínculo com um objeto de um sistema externo",
  "type": "object",
  "additionalProperties": false,
  "required": ["sistema", "tipo", "id", "criado_em", "situacao"],
  "properties": {
    "sistema":  { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]{1,29}$", "description": "Chave em integracoes.json (a instância, não o produto)." },
    "tipo":     { "type": "string", "pattern": "^[a-z][a-z0-9-]{1,29}$", "description": "Tipo do Sabiá declarado no registro do sistema (item, tarefa, defeito, mr, incidente…)." },
    "id":       { "type": "string", "minLength": 1, "maxLength": 200, "description": "Id estável lá. Sempre string." },
    "chave":    { "type": "string", "maxLength": 100, "description": "Rótulo de exibição, quando difere do id (PROJ-12, INC0010001, !42)." },
    "papel":    { "type": "string", "pattern": "^[A-Z][A-Z0-9_-]{0,15}$", "description": "Papel do objeto no sistema (DEV, ESP, ATD, REV no ELM)." },
    "de": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "trabalho": { "enum": ["especificação", "prototipação", "desenvolvimento", "atendimento"] },
        "ciclo":    { "type": "string", "pattern": "^(\\d{4}/Sprint \\d{2}|Kanban)$" },
        "pessoa":   { "type": "string", "minLength": 1 }
      }
    },
    "url":       { "type": "string", "format": "uri", "description": "Só quando o padrao_url do registro não serve." },
    "criado_em": { "type": "string", "format": "date" },
    "visto_em":  { "type": "string", "format": "date-time" },
    "versao":    { "type": "string", "maxLength": 200, "description": "ETag ou data de modificação vista lá." },
    "situacao":  { "enum": ["ativo", "pendente", "cancelado", "desligado"] }
  },
  "not": { "anyOf": [ { "required": ["token"] }, { "required": ["senha"] }, { "required": ["password"] } ] }
}
```

### 4.1 Exemplos: hoje → vínculo

| Hoje | Vínculo |
|---|---|
| backlog `ib` = `12322` | `{ "sistema": "elm-prod", "tipo": "item", "id": "12322", "criado_em": "…", "situacao": "ativo" }` |
| sprint Tarefas `DEV 673015` na linha `cor-ft-031 · desenvolvimento` da 2026/Sprint 03 | `{ "sistema": "elm-prod", "tipo": "tarefa", "id": "673015", "papel": "DEV", "de": { "trabalho": "desenvolvimento", "ciclo": "2026/Sprint 03" }, … }` (o `de` é redundante quando o vínculo mora na linha; obrigatório no arquivo à parte, opção B) |
| `REV 673016 (bia.lima)` | `{ …, "tipo": "tarefa", "id": "673016", "papel": "REV", "de": { "trabalho": "desenvolvimento", "pessoa": "bia.lima" } }` |
| `ESP 4520` nas linhas de especificação e prototipação da mesma pessoa (`tarefa.md`: "anote-a nas duas linhas") | o mesmo vínculo nas duas linhas; com o arquivo à parte, um vínculo com `de.trabalho` em lista — **decisão de modelagem**: preferir duplicar (é como é hoje) |
| histórico `MR !42` | `{ "sistema": "gitlab", "tipo": "mr", "id": "<id global ou iid>", "chave": "!42", … }` |
| obs `origem EWM 4567` | `eventos: [{ "tipo": "origem", "vinculo": { "sistema": "elm-prod", "tipo": "item", "id": "4567" } }]` |
| Jira | `{ "sistema": "jira-cliente", "tipo": "item", "id": "10023", "chave": "PAG-12", … }` |
| ServiceNow | `{ "sistema": "servicenow", "tipo": "incidente", "id": "46f8c8c2…", "chave": "INC0010001", … }` |

## 5. Registro de sistemas (`.sabia/config/integracoes.json`)

Configuração de projeto, versionada, **sem segredos** (credencial continua no `env` do MCP, como hoje em `pa.md` bloco 0).

```json
{
  "$schema": "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/integracoes.schema.json",
  "versao": 1,
  "sistemas": {
    "elm-prod": {
      "produto": "elm",
      "nome": "EWM da empresa",
      "adaptador": { "mcp": "elm", "config": ".sabia/config/elm/pa_cor.json" },
      "padrao_url": "https://elm.exemplo/ccm/resource/itemName/com.ibm.team.workitem.WorkItem/{id}",
      "tipos": {
        "item":    { "rotulo": "IB",     "nome_la": "Item de Backlog", "id": "^\\d{1,12}$", "nivel": "item",     "unico_por_item": true },
        "tarefa":  { "rotulo": "Tarefa", "nome_la": "Tarefa",          "id": "^\\d{1,12}$", "nivel": "trabalho", "pai": "item",
                     "papeis": { "DEV": ["desenvolvimento"], "ESP": ["especificação", "prototipação"], "ATD": ["atendimento"],
                                 "REV": { "trabalhos": ["desenvolvimento"], "por_pessoa": true } } },
        "defeito": { "rotulo": "Defeito", "nome_la": "Defeito", "id": "^\\d{1,12}$", "nivel": "item", "importa_como": "bug" }
      },
      "importa": { "item": "fatia", "defeito": "bug" },
      "titulo": { "item": "[{id}] {titulo}", "tarefa": "[{papel}] {id} {titulo}" },
      "partes": { "itens": true, "requisitos": true }
    },
    "jira-cliente": {
      "produto": "jira",
      "adaptador": { "mcp": "jira" },
      "padrao_url": "https://cliente.atlassian.net/browse/{chave}",
      "tipos": {
        "item":   { "rotulo": "Issue", "nome_la": "Story", "id": "^\\d+$", "chave": "^[A-Z][A-Z0-9]+-\\d+$", "nivel": "item" },
        "defeito":{ "rotulo": "Bug",   "nome_la": "Bug",   "id": "^\\d+$", "chave": "^[A-Z][A-Z0-9]+-\\d+$", "nivel": "item", "importa_como": "bug" }
      }
    },
    "servicenow": {
      "produto": "servicenow",
      "padrao_url": "https://empresa.service-now.com/nav_to.do?uri=incident.do?sys_id={id}",
      "tipos": { "incidente": { "rotulo": "INC", "id": "^[0-9a-f]{32}$", "chave": "^INC\\d+$", "nivel": "item", "importa_como": "sustentação" } }
    }
  },
  "por_equipe": { "cor": ["elm-prod"], "pag": ["jira-cliente", "servicenow"] }
}
```

- **O ELM vira um caso**: `produto: "elm"` e o que hoje é regra no código (`\d{1,12}`, prefixos `DEV/ESP/ATD/REV`, título
  `[<id>] <título>`, "Defeito → bug") vira dado do registro. O `pa_<nome>.json` continua sendo do adaptador ELM (o CLI não o
  interpreta além do que já faz em `atualizacao/sabia2.mjs`).
- `por_equipe` resolve várias equipes com sistemas diferentes (hoje `ccm.equipes.<sigla>` no `pa`).
- `por_pessoa` (`REV`) generaliza a restrição "um só dono lançando horas por tarefa" (`titulos.md`) sem que ela vaze para o
  formato do vínculo.
- O `elm_login` do `equipe.json` vira `contas: { "elm-prod": "login" }` por pessoa (**decisão do dono**: migrar ou manter o campo).
- A chave `elm` do `agentes.json` (`elmDe`, `cli/projeto/equipes.mjs:63`) fica como está nesta proposta: ela também liga os
  **requisitos** (DOORS Next), que estão fora do escopo pedido. Ela passa a ser lida por `sistemas[produto=elm].partes`.
