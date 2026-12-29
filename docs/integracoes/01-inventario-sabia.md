# 01 — Inventário do Sabiá (backlog, sprint/kanban, histórico de entregas e o ELM)

Repositório: `/Users/dxaraujo/Pessoal/sabia-revisao`, branch `revisao-estrutural` (último commit lido `de6a7a21`). Versão do
CHANGELOG no topo: 3.9.3. Tudo abaixo foi lido no código; o que não foi provado está marcado **hipótese**.

## 1. Os três arquivos hoje

### 1.1 `<planejamento>/backlog.md`

- Formato oficial: `skills/sa-triar/references/backlog.md` (cópia idêntica em `cli/framework/skills/...`; `diff -rq` só acusa
  um `.py` de teste). Uma tabela, ordem das linhas = prioridade.
- Colunas (17), na ordem canônica `cli/conferencia/conferencia.mjs:25` (`COLUNAS_DO_BACKLOG`):
  `id · título · tipo · status · prioridade · tamanho · responsável · pai · release · depende de · relator · ib · tags · motivo · obs · entrou_em · concluida_em`.
- Atenção: `cli/acoes/nova-equipe.mjs:14` tem a sua própria lista (16 colunas, **sem `depende de`**). Duas fontes da verdade
  para o cabeçalho — a migração para JSON resolve isso de graça, mas mostra que hoje o cabeçalho é duplicado.
- Células com **microformatos** (texto estruturado dentro de célula), cada um com parser próprio:
  - `motivo`: `<texto> · por <quem> · desde <data> · até <data> · de <status>` → `lerMotivo` em `cli/projeto/backlog.mjs:20`.
  - `obs`: ~14 convenções (`origem …`, `veio de …`, `cadastro por <u> em <d>`, `saiu da <sprint> em … (<trabalho> · iniciada
    em … · <tarefas>)` etc.) → `rastroDe` em `cli/projeto/backlog.mjs:6`; tabela de convenções no `backlog.md` de referência.
  - `depende de` (lista por vírgula) → `lerDepende` `cli/projeto/backlog.mjs:41`; `tags` (lista por `, `) → `cli/projeto/tags.mjs:20`.
  - `relator`: `usuario` **ou** `externo: <área>` (identidade mista no mesmo campo).
  - Status com gênero: `concluida`/`concluido`, `cancelada`/`cancelado`, `impedida`/`impedido` → `statusColuna`
    `cli/projeto/backlog.mjs:17`, conjuntos `CONCLUIDO/CANCELADO/TERMINAL` `:31-35`.
- Leitura genérica: `tabela(texto, "id")` em `cli/projeto/tabela.mjs:25`; escrita cirúrgica `editarTabela` `:6` (só reescreve
  a linha que mudou — é isso que mantém o diff pequeno hoje; lança se o objeto tem coluna que a tabela não tem: `:15`).
- Leitores diretos de `tabela(…, "id")` (fora de testes): `acoes/preparo.mjs:33`, `acoes/projeto-do-rascunho.mjs:30`,
  `acoes/projeto-do-rascunho/plano.mjs:52`, `calculo/roadmap.mjs:130` (`itensDoBacklog`), `calculo/cronograma.mjs:194`,
  `situacao/entrada.mjs:50`, `situacao/remoto.mjs:84` (via `lerCro…`), `conferencia/conferencia.mjs:188`,
  `projeto/impedimentos.mjs:16` (lê o backlog **de outra equipe no remoto**), `atualizacao/{roadmap,epicos,documentos}.mjs`.
- 51 arquivos `.mjs` do CLI (fora testes/framework) citam `backlog.md` (grep). 91 arquivos de `fluxo/` citam `backlog.md`.

### 1.2 Sprint `<planejamento>/sprints/<AAAA>/sprint-<nn>.md` e `kanban.md`

- Formato: `template/sa-planejamento/sprint.md` e `template/sa-planejamento/kanban.md`.
- Não é só tabela: cabeçalho `# <AAAA>/Sprint <nn> · <ini> → <fim>`, `**Meta:**`, `**Reserva de capacidade:**`,
  `**Capacidade:** vazão prevista n · migrados n · sobra n` (regex em `cli/projeto/ciclo.mjs:21-28`), a tabela **Itens** e
  três seções em lista com microformato: **Review**, **Retro** (votos, grupos recuados, `dono`, `origem`), **Métricas**
  (gerada por `sabia metricas --md`). Parsers: `retroDaSprint` `cli/conferencia/documentos.mjs:~70`,
  `cli/painel/cerimonia/secao.mjs` (importarSecao), `cli/painel/cerimonia/dados.mjs`.
- Tabela Itens: `Item | Trabalho | Responsável | Tarefas | iniciada_em | concluida_em` (`cli/exemplos/planejamento.mjs:12`,
  `KANBAN_VAZIO` `cli/projeto/ciclo.mjs:32`, `tarefaNova` `cli/acoes/tarefas.mjs:6`). Chave lógica da linha = (Item, Trabalho,
  aberta) — `naTarefa` `cli/acoes/tarefas.mjs:16-25`; a conferência recusa duas abertas do mesmo par
  `cli/conferencia/conferencia.mjs:122-124`. Não há id da linha.
- `Trabalho` ∈ especificação · prototipação · desenvolvimento · atendimento (`TRABALHOS`, conferido em `conferencia.mjs:118`).
- Status do item **não** está na sprint; o backlog é dono único (template sprint.md, "Não há coluna de situação").
- Kanban: mesmo formato de linha, um arquivo só, linhas nunca saem (`template/sa-planejamento/kanban.md`).

### 1.3 `<planejamento>/historico-de-entregas.md` (nome real; não é "entregas-realizadas.md")

- Formato: `template/sa-planejamento/historico-de-entregas.md`. **Não tem tabela**: seções por sprint (mais nova no topo),
  meta com resultado, subseções Novidades/Correções/Atendimentos/Épicos concluídos com linhas
  `**<título>** — <frase> · <id> · <épico> · MR !<n>`.
- Parser: `entregasDoHistorico` + `linhaDeEntrega` em `cli/conferencia/documentos.mjs:~40-63`; lido pela tela Entregas
  `cli/painel/navegador/telas/entregas.mjs`. Escrito só pela `sa-planejamento.review` (passo `historico`).
- A "frase para quem usa" é texto curado pela pessoa (só entra com o "ok") — **não é derivável** dos outros arquivos. É o
  único dos três que é majoritariamente prosa.
- Acoplamento não-ELM: `MR !<n>` é sintaxe do **GitLab** (no GitHub seria `#n`, no Azure `!n` também, mas em outro
  espaço de nomes). Ou seja, há um segundo acoplamento de sistema externo além do ELM.

### 1.4 Exemplos reais (`cli/atualizacao/exemplos/*.json.gz`)

Contagem feita lendo os cinco pacotes (script em memória, nada gravado):

| Pacote | itens no backlog | com `ib` | linhas de sprint/kanban com Tarefas | `elm` no agentes.json |
|---|---|---|---|---|
| 3.1.0-kanban-fechado | 71 | 0 | 0 | não |
| 3.1.0-scrum-fechado | 71 | 0 | 36 linhas, mas **0** ids `DEV/ESP/ATD/REV n` | não |
| 3.3.0-kanban-aberto | 58 | 0 | 0 | não |
| 3.8.4-scrum-aberto | 58 | 0 | 32 (idem, 0 ids reais) | não |
| 3.9.1-migracao | 16 | 0 | 0 | não |

(As "linhas com Tarefas" do scrum são falso positivo do meu contador — a coluna está vazia; o grep por `(DEV|ESP|ATD|REV) \d+`
deu zero em todos.) **Conclusão provada: nenhum exemplo de atualização exercita o ELM.** O conversor de `ib`/Tarefas para JSON
não teria massa de teste real; seria preciso criar um pacote novo com ELM.

## 2. Quem lê e quem grava cada coluna

### 2.1 Contagem de leitores no CLI (rg, `.mjs` fora de testes/`framework`, padrões `.col`, `["col"]`, `"col":`, `col:`)

Indicativo, não exato (os nomes genéricos como `status`, `tipo`, `pai`, `release` têm falso positivo alto):

| Coluna | linhas / arquivos |
|---|---|
| `ib` | 9 / 7 |
| `Tarefas` | 7 / 5 |
| `obs` | 22 / 15 |
| `motivo` | 137 / 49 (alto falso positivo) |
| `depende de` | 10 / 7 |
| `tags` | 48 / 21 |
| `relator` | 16 / 12 |
| `responsável` (backlog) / `Responsável` (sprint) | 20 / 11 e 18 / 10 |
| `Trabalho` | 36 / 14 |
| `iniciada_em` · `concluida_em` · `entrou_em` | 38/18 · 114/34 · 13/11 |
| `tamanho` · `prioridade` · `pai` | 43/19 · 20/15 · 63/31 |

### 2.2 `ib` — todos os pontos no CLI (lista fechada)

| Onde | O que faz |
|---|---|
| `cli/conferencia/conferencia.mjs:228` | valida `^\d{1,12}$` ("o ib é só o número") — **regra ELM-específica no validador genérico** |
| `cli/acoes/criar.mjs:70-72` | lê `dados.ib` do formulário; recusa duplicado entre itens não terminais (`mesmoIb`) |
| `cli/painel/navegador/quadro/novo-item.mjs:34,81` | campo "Nº no EWM (IB)", `pattern="\d*"`, `maxlength=12` |
| `cli/painel/navegador/quadro/cartao.mjs:50` | mostra `IB <n>` no cartão |
| `cli/painel/item/barra.mjs:38` | linha "IB" na barra do item |
| `cli/situacao/entrada.mjs:55,64` | `sabia entrada <n>`: número puro acha o item pelo `ib` |
| `cli/situacao/status.mjs:396` | expõe `ib` no JSON de status (consumido pelo painel) |

### 2.3 `Tarefas` — todos os pontos no CLI

| Onde | O que faz |
|---|---|
| `cli/acoes/tarefas.mjs:6` | linha nova com `Tarefas: ""` |
| `cli/acoes/sprint.mjs:41,48` | ao tirar da sprint, copia as tarefas para a `obs` (texto) e avisa "com ELM, cancele a tarefa pela sa-elm.finalizar" |
| `cli/situacao/entrada.mjs:57,77` | acha a linha cujo texto Tarefas contém o número (regex `(^|\D)n(\D|$)`) |
| `cli/situacao/status.mjs:479` | `tarefas` como **string crua** no JSON do painel |
| `cli/painel/item/timeline.mjs:36` | mostra a string na linha do tempo |
| `cli/acoes/assumir.mjs:40,48` | avisos "com ELM, a tarefa ATD/ESP é pela sa-elm.item" |

O CLI **nunca interpreta** o microformato `DEV n · REV n (usuario)`: só copia ou procura número por regex. Quem o monta e
interpreta é o modelo, seguindo os fluxos (`fluxo/sa-elm/regras/passos/ids.md:11-12`, `titulos.md`). Isto é um ponto
importante: hoje o "parser" do campo de integração é o LLM.

### 2.4 Quem grava (fluxos, painel)

- Backlog: cada fluxo na sua transição (tabela "Status" do `backlog.md` de referência) + o painel (Quadro Kanban), tudo por
  `sabia gravar` (`cli/acoes/gravar-na-base.mjs`) com commit direto na branch base.
- `ib`: `sa-elm.item` (passos `ib`, `ib-em-lote`, `gravar-ids`), `sa-elm.importar-backlog` (`mapear.md:12`), cadastro
  (`fluxo/cadastro.md:25`), `sa-triar.triar` (`ler.md:14`, `registrar.md:21`), painel (+ Novo item).
- `Tarefas`: só `sa-elm.item` (passo `tarefa`, `gravar-ids`).
- Sprint (cabeçalho, linhas, review, retro, métricas): `sa-planejamento.sprint|review|retrospectiva`, as skills que iniciam
  ou concluem trabalho, o painel (cerimônias e quadro).
- Histórico: só `sa-planejamento.review` (passo `historico`).
- Contagem: 91 arquivos de `fluxo/` citam `backlog.md`; 61 citam sprint/kanban/coluna Tarefas; 4 citam o histórico.

## 3. Mapa do acoplamento com o ELM

| Camada | Evidência | Tamanho |
|---|---|---|
| Configuração | chave `elm` no `agentes.json`: `elmDe` `cli/projeto/equipes.mjs:63-66` → `{pa, bundle, itens, requisitos}`; arquivo `.sabia/config/elm/pa_<nome>.json` (`cli/atualizacao/sabia2.mjs:7`), com `ccm.equipes.<sigla>.{time,backlog,iteracoes}`, `tipos`, `links`, `horas`, `rm` (`skills/sa-elm/references/pa.md`) | 1 chave + 1 arquivo por PA |
| Pessoa | `elm_login` em `schemas/equipe.schema.json:21` | 1 campo |
| MCP | `mcp.json`: servidor `elm` = `uvx mcp-elm@4.4.0`; credenciais `ELM_SERVER/ELM_USER/ELM_PASSWORD` no `env` do MCP (`pa.md`, bloco 0) — **fora do repositório**, bom | — |
| Dados do planejamento | coluna `ib` (backlog), coluna `Tarefas` (sprint/kanban), `obs` `origem EWM <n>` e `saiu da … (<tarefas>)` | 2 colunas + 2 convenções de texto |
| Requisitos (fora do escopo pedido, mas é ELM) | front-matter `elm: {id, hash, visto_em}` e `codigo.json` (`cli/requisitos/requisitos.mjs:27,72-77,89`); `onde === "elm"` | outro subsistema inteiro (DOORS Next) |
| Regras de negócio no CLI | validação `\d{1,12}` (`conferencia.mjs:228`), "Publicar no ELM" (`cli/painel/passo.mjs:27`, `situacao/status.mjs:174,358`), avisos "com ELM" (`acoes/sprint.mjs:48`, `acoes/assumir.mjs:40,48`) | 47 `.mjs` citam ELM/EWM/IB/DOORS |
| Fluxos | `fluxo/sa-elm/` = 13 subfluxos, 101 arquivos `.md`; fora dele, 184 arquivos de `fluxo/skills/template` citam ELM/EWM/IB | 754 linhas em `fluxo/`, 149 em `skills/`, 45 em `template/` |
| Vocabulário | prefixos `DEV/ESP/ATD/REV` = tipo de tarefa **e** trabalho ao mesmo tempo (`titulos.md`); `REV n (<usuario>)` porque "o ELM aceita um só dono lançando horas por tarefa" (`titulos.md`) — uma restrição do ELM vazou para o formato do dado | — |

### 3.1 Regras de integração que já existem (e precisam sobreviver)

- **Idempotência por id gravado**: id já no Sabiá → usa; sem id, procura criação interrompida pelo título
  (`elm_listar_wi` com `titulo_prefixo`) — `fluxo/sa-elm/regras/passos/escrita.md:16-18`. O título `[<id>] <título>` é a
  **chave de correlação** de fato (`titulos.md`).
- **Nunca apaga**: cancela por transição (`escrita.md:19-20`).
- **Prévia + "sim"** por lote; só a sessão principal escreve (`escrita.md:9-14`).
- **Falha parcial**: "Um id criado no ELM que não pôde ser gravado no repositório → mostre o id para a pessoa gravar"
  (`ids.md:16`); lote de IB: "grave os que nasceram" (`ib-em-lote.md:19`).
- **Importação sem duplicar**: tira os WIs cujo número já está em `ib`, inclusive cancelados (`importar-backlog/passos/so-os-novos.md:10`).
- **Mapa de tipos**: Defeito → bug, Item de Backlog → fatia (`mapear.md`). Mapa de estados: transições por estado em `pa`
  (`pa.md`, bloco 3). Relator: `elm_login` → `usuario` (`mapear.md`).
- **Onde os ids moram** (`ids.md:13`): "Nenhum id vai no `status.json`, na ficha ou no registro de Sustentação" — decisão
  explícita de concentrar os ids externos no planejamento.

## 4. Infraestrutura que pesa na decisão de formato

- Conflito no rebase: `juntarAcrescimos` `cli/acoes/gravar-na-base.mjs:61-74` resolve sozinho **só** o caso "as duas pontas
  acrescentaram linhas no mesmo lugar" (Markdown: duas linhas novas no fim da tabela). Para `.json`, `inteiro` (`:76-77`)
  aceita a junção só se o resultado ainda for JSON válido. Num array JSON, dois acréscimos no fim geram `},\n{` mal formados
  ou vírgulas faltando com frequência — **hipótese** forte de que a auto-resolução vai falhar mais em JSON (testar na fatia 1
  do plano).
- `.gitattributes`: `* text=auto eol=lf` — tabelas e JSON contam com `\n`.
- Planilha (`cli/acoes/planilha*.mjs`) exporta e **volta** (prioridade, release) — outro escritor do backlog.
- `sabia atualizar` (`cli/atualizacao/index.mjs`): lista de acertos ordenados por dependência; já há conversores de
  backlog (`completarColunas`, `acertarRelator` em `atualizacao/planejamento.mjs`) e de Markdown → JSON para a ficha/épico
  (`atualizacao/documentos.mjs`, `epicos.mjs`). É o lugar natural do conversor.

## 5. Precedentes já no repositório (contam para a decisão)

- **ADR 0001** (`docs/adr/0001-estado-em-arquivos-no-git.md`): "tabelas em Markdown onde a pessoa edita, JSON com schema onde o
  programa confere". Passar o backlog/sprint para JSON **contraria a letra desta ADR** — exige uma ADR nova (ou emenda).
- **ADR 0003**: só o formato atual no dia a dia; conversores em `cli/atualizacao/`. Logo, a mudança é "big bang" por projeto
  (não há leitura dupla Markdown+JSON no código do dia a dia).
- **`x-banco`** nos schemas JSON (ficha 45, épico 37, status 31, registro 25 ocorrências): cada campo já declara a coluna do
  banco do sabia-app (`ITEM.TE_TITULO`, `ITEM.ID_ITEM_PAI`, `ITEM.CS_TIPO`, `DOCUMENTO.CS_FASE`…). É o precedente exato do que o
  dono quer ("forte influência do modelo do sabia-app") — e já foi criticado em `docs/mercado.md:54` ("Banco da empresa
  no schema público").
- `docs/mercado.md:50-53` já propôs "um ponto de extensão 'rastreador externo', com o ELM como o primeiro; o segundo uso
  real (Jira ou GitHub Issues) é que justifica criá-lo" e contou 253 arquivos com ELM/EWM.
- Decisões 12 e 16 de as decisões da revisão estrutural (no histórico do git, `docs/revisao/decisoes.md` da branch `revisao-estrutural`): nomes, valores e limites "são os do sabia-app, que carrega os arquivos do
  Sabiá" — o sabia-app **já lê arquivos do Sabiá** (fatias/, status.json, CT.csv, requisitos/). Ver 02.
