# 05 — Análise crítica, pontos não levantados, alternativas, custos e riscos

> Estado: feita.

## 0. Experimento: conflito no rebase, Markdown x JSON x JSON Lines (provado)

Pasta temporária `…/T/opencode/merge-exp` e `merge-exp2` (repositórios git descartáveis). Usei o `juntarAcrescimos` **real**
do CLI (`cli/acoes/gravar-na-base.mjs:61`), importado sem alteração, e o mesmo `git -c merge.conflictStyle=diff3 rebase` que o
`sabia gravar` usa (`gravar-na-base.mjs:81`).

| Caso | Markdown (tabela) | JSON (array, um objeto por linha) | JSON (pretty, um campo por linha) | JSON Lines |
|---|---|---|---|---|
| A. duas pessoas cadastram um item cada (acréscimo no fim) | conflito → **`juntarAcrescimos` resolve** | conflito → **não resolve** (a linha anterior ganha `,` nas duas pontas: a base muda, `null`, "a pessoa decide") | conflito → **resolve, e o resultado é JSON válido** (o git alinha o `},\n{` como inserção antes do `}` final; a base do trecho fica vazia) | conflito → **resolve** |
| B. duas pessoas mudam o status de dois itens **vizinhos** | conflito (linhas adjacentes) | não rodado | **sem conflito** (as linhas mudadas ficam separadas por linhas de contexto) | conflito (linhas adjacentes) |
| C. duas pessoas mudam **campos diferentes do mesmo item** | conflito | — | conflito (os campos `status` e `tamanho` eram adjacentes) | conflito |

Leituras:

1. O caso **A** é o mais comum no Sabiá (cadastro, linha nova na sprint) e é exatamente o que o `sabia gravar` resolve sozinho
   hoje. **Depende da serialização**: o array com um objeto por linha quebra a auto-resolução (a vírgula do elemento anterior faz
   as duas pontas mudarem a mesma linha); o JSON *pretty* com 2 espaços (o `JSON.stringify(x, null, 2)` que o CLI já usa em 42
   lugares) **resolve por sorte de alinhamento** do diff — funciona com o último elemento terminando em `}` numa linha própria,
   mas é frágil em tese. Testei também com objetos de formas diferentes (um com `vinculos` aninhado, outro com `tamanho`),
   serializados por `JSON.stringify(x, null, 2)`: **resolveu, JSON válido, os 4 itens presentes**. A serialização passa a ser
   **contrato** (ordem de chaves fixa, 2 espaços, `\n` final), com teste de regressão deste caso.
2. Mitigações possíveis: (a) **JSON Lines** (um item por linha, sem vírgula entre elementos) preserva A igual ao Markdown;
   (b) objeto indexado por id (`"itens": {"cor-ft-001": {…}}`) **não** resolve A (vírgula também); (c) um **merge driver** JSON
   semântico por id (custom `merge=` no `.gitattributes`, mas exige instalar o driver em cada máquina: `git config merge.<x>.driver`
   — o `.gitattributes` sozinho não basta); (d) **ensinar o `juntarAcrescimos` a juntar elementos de array** (fazer o parse dos
   três lados e unir por id) — é o mais robusto e fica dentro do CLI.
3. O JSON *pretty* ganha do Markdown no caso **B** (edições em itens diferentes não conflitam). Mas a ordem do backlog é a
   prioridade: reordenar (`acoes/backlog.mjs` `reordenar`) move blocos inteiros e conflita em qualquer formato.
4. O diff de uma mudança de status em JSON pretty é 1 linha (`"status": …`), mais legível que a linha inteira da tabela.
   Para a revisão por diff, JSON pretty é **melhor** que a tabela larga de 17 colunas; JSON Lines é **pior** (linha enorme).

## 0.1 Medida: tamanho (≈ custo de leitura pelo modelo), provado

Backlog real do exemplo `3.8.4-scrum-aberto` (58 itens), lido com o `tabela()` do CLI e serializado sem células vazias:

| Forma | bytes | linhas | x Markdown |
|---|---|---|---|
| `backlog.md` (tabela) | 14 972 | 63 | 1,00 |
| JSON *pretty* (2 espaços) | 26 139 | 789 | **1,75** |
| JSON Lines | 20 187 | 58 | 1,35 |
| JSON compacto | 20 199 | 1 | 1,35 |
| Itens da `sprint-09.md` (12 linhas): tabela x JSON pretty | 1 085 x 1 660 | — | 1,53 |

Os nomes de chave repetidos por item custam mais do que o cabeçalho único da tabela. Os fluxos hoje mandam o modelo **ler o
`backlog.md`** (91 arquivos de `fluxo/` o citam). Em JSON pretty, cada leitura inteira custa ~75% mais tokens (estimativa
proporcional a bytes; **hipótese** quanto à razão exata de tokens). Mitigação: o modelo **não lê o arquivo**, pede ao CLI
(`npx sabia item <id> --json`, `npx sabia backlog --campos id,titulo,status`), e **não escreve o arquivo**, chama uma ação
(`npx sabia acao <tipo> …`, reaproveitando o catálogo do painel, `cli/acoes/catalogo.mjs`, 24 ações exportadas). Isso é
também o que torna o JSON seguro: o modelo editando JSON à mão erra vírgula; editando tabela, erra coluna.

**Achado estrutural (provado):** dos 117 arquivos de `fluxo/` que citam `backlog.md`, sprint ou `kanban.md`, **nenhum** chama
uma ação do CLI para gravar o planejamento (grep por `npx sabia acao|executar`: 0); 57 deles gravam pelo
`commit-na-branch-base` depois de o modelo **editar a tabela** (passo 2 "Escreva só as linhas…", `fluxo/commit-na-branch-base.md`).
O CLI conhece as transições (o catálogo do painel), mas os fluxos não o usam: há **duas implementações** de cada transição — a
do painel (código) e a do fluxo (texto para o LLM). A conferência (`conferencia.mjs`, chamada no `sabia gravar commit`) é a
única rede comum. Trocar o formato do arquivo obriga a reescrever as duas; **expor as ações do catálogo como comando** antes
reduz a troca de formato a uma mudança só no código.

## 1. Crítica da ideia do dono

O que está certo:

- **Tirar o nome do sistema do modelo** (`ib`, `Tarefas`) é correto: hoje uma restrição do EWM ("um só dono lançando horas por
  tarefa") virou formato de dado (`REV n (usuario)`, `fluxo/sa-elm/regras/passos/titulos.md`), e o validador genérico tem regra
  de ELM (`conferencia.mjs:228`).
- **O vínculo como lista** resolve o que a coluna única não resolve: item com IB e também um incidente do ServiceNow; duas
  tarefas REV de revisores diferentes; o histórico de uma tarefa cancelada e recriada.
- **JSON com schema** traz o que a ADR 0001 já reconhece para os outros arquivos: o programa confere. Hoje, quatro células
  (`motivo`, `obs`, `depende de`, `tags`) são mini-linguagens com parser próprio (01, §1.1), e o `Tarefas` não tem parser nenhum
  — quem o interpreta é o LLM (01, §2.3).

O que está incompleto no exemplo (`{sistema, tipo, id, trabalho}`):

1. **Falta o escopo** (qual servidor/organização/projeto). `"sistema": "ELM"` é produto, não instância. Dois servidores, ou um
   Jira do cliente e um da casa, colidem. → `sistema` = chave do registro (04 §5).
2. **Falta a chave de exibição** separada do id (Jira `PROJ-12` muda ao mover a issue; ServiceNow `number` x `sys_id`). → `chave`.
3. **`id` como número** (673015) quebra para ServiceNow (GUID) e Jira key; e número JSON perde precisão acima de 2^53. → string.
4. **`trabalho: "DEV"` mistura dois vocabulários**: `DEV/ESP/ATD/REV` é o *papel da tarefa no ELM*; `desenvolvimento/…` é o
   *trabalho do Sabiá*. `ESP` cobre dois trabalhos (especificação e prototipação), `REV` é de outra pessoa. → `papel` (do sistema)
   + `de.trabalho` (do Sabiá) + `de.pessoa`.
5. **Falta o ciclo de vida do vínculo**: o ELM "nunca apaga, cancela" (`escrita.md`). Sem `situacao`, o vínculo cancelado ou
   some (perde-se a auditoria e a importação recria o item, porque `so-os-novos.md:10` olha "inclusive canceladas") ou fica
   igual a um ativo.
6. **Falta a correlação de volta**: hoje a idempotência de criação depende do **título** `[<id>] <título>` no outro lado
   (`escrita.md:16-18`). Isso é uma chave de correlação de fato; precisa virar regra do adaptador, configurável (Jira tem
   `globalId`/labels, ServiceNow `correlation_id`), não convenção de título.

## 2. Pontos que o dono não levantou

| # | Ponto | Situação hoje (provado) | O que a proposta precisa dizer |
|---|---|---|---|
| 1 | **Identidade e chave natural** | O id do Sabiá (`cor-ft-031`) é a chave natural e "nunca muda" (`backlog.md`, "Id estável"); troca de série é linha nova com `veio de`. O id externo não é chave de nada, só é "único entre não terminais" (`acoes/criar.mjs:72`) | O id do Sabiá continua sendo a PK. O vínculo é `(sistema,tipo,id)` único entre `ativo`. Na troca de série (`virou`), o vínculo **migra** para o novo item ou fica no cancelado? Hoje o cancelamento do épico "mantém o IB, que a linha `ep-nn` já leva" (`sa-elm/finalizar/passos/cancelar.md:13`) — regra a preservar |
| 2 | **Idempotência** | Por id gravado + busca pelo título (`escrita.md:16`) | Mantém; o vínculo `pendente` cobre o "criou lá e não gravou aqui" |
| 3 | **Falha parcial** | "Id criado no ELM que não pôde ser gravado → mostre o id para a pessoa gravar" (`ids.md:16`); lote: grave os que nasceram (`ib-em-lote.md:19`) | O CLI ganha `npx sabia vinculo gravar …` para o modelo **não** editar JSON; na falha de push, o vínculo fica no commit local (o `sabia gravar voltar` já mantém) |
| 4 | **Reconciliação** | Não existe para itens (só para requisitos: `sa-elm.sincronizar`, três textos e `visto_em`, `requisitos.mjs:274-280`) | Um `sabia vinculos conferir` só-leitura: vínculo cujo objeto sumiu, foi movido, mudou de estado lá contra o estado aqui. O padrão de três versões + `visto_em` já existe nos requisitos: reaproveitar |
| 5 | **Direção e fonte da verdade** | Itens: o Sabiá é a verdade do status; o ELM recebe (cria IB/tarefa, transições). Entrada só pela importação (`importar-backlog`) e pela leitura de WI na triagem (`ler.md:14`). Requisitos: bidirecional com "sim" | Declarar por sistema e por campo: `status` Sabiá → lá; `titulo` Sabiá → lá na criação; `descricao` lá → Sabiá só na importação. Sem isso, cada adaptador novo reinventa |
| 6 | **Mapeamento de estados** | No `pa`: "transições — o caminho de cada estado aberto do IB e da tarefa até concluir" (`pa.md`, bloco 3). Não há mapa de status do Sabiá para o de lá: o fluxo decide quando transicionar | Registro com `estados: { "concluida": "concluir", "cancelada": "cancelar" }` por tipo; o caminho continua no adaptador |
| 7 | **Mapeamento de tipos** | "Defeito → bug, Item de Backlog → fatia" (`mapear.md`); `épico` só "quando a pessoa disser" | `importa_como` por tipo no registro (04 §5) |
| 8 | **URLs** | Nenhuma URL de item é guardada; o painel mostra só `IB <n>` (`cartao.mjs:50`) sem link | `padrao_url` no registro (`{id}`/`{chave}`); `url` explícita só como exceção. URL não deve ser a chave (muda com o servidor) |
| 9 | **Versionamento do schema** | Os JSON têm `$schema` com URL do `main` (`status.schema.json:3`) — não há versão no documento; a ADR 0003 versiona pelo **Sabiá** (`agentes.json.sabia`), não pelo arquivo | Seguir a ADR 0003 (versão do Sabiá manda) e **não** criar `versao` por arquivo; o `$id` do schema com a versão (hoje aponta para `main`: o schema muda sob os projetos antigos) |
| 10 | **Migração (`sabia atualizar`)** | Conversores em `cli/atualizacao/`; já há MD → JSON para ficha/épico/registro/status (`atualizacao/documentos.mjs:1`) | Conversor `backlog.md` → JSON é mecânico **exceto** `obs` (texto livre misturado com convenção) e `Tarefas` (sem parser; formato só por convenção do LLM). Ver risco R3 |
| 11 | **Revisão por diff / conflito** | Medido no §0 | JSON pretty + contrato de serialização; ou JSON Lines |
| 12 | **Editar à mão** | A ADR 0001 diz "tabelas em Markdown onde a pessoa edita" | Decisão do dono: a pessoa ainda edita o backlog à mão? Se sim, Markdown gerado não serve (vira só leitura) e JSON à mão exige o `sabia planejamento conferir` antes do commit (o `sabia gravar commit` já confere) |
| 13 | **Painel** | Lê por `statusDoProjeto` (`situacao/status.mjs`), que já devolve objetos (`ib`, `tarefas` string) | O painel é o consumidor mais fácil: o formato do arquivo fica atrás de `tabela()`/`sprintsDe()`. Trocar `ib`/`tarefas` por `vinculos` muda `cartao.mjs`, `barra.mjs`, `novo-item.mjs`, `timeline.mjs` |
| 14 | **Fluxos/skills e tokens** | Medido no §0.1; os fluxos editam a tabela à mão | Sem ações do CLI, o JSON aumenta tokens e erros; com elas, diminui |
| 15 | **Credenciais** | No `env` do MCP (`ELM_SERVER/USER/PASSWORD`, `pa.md` bloco 0), fora do git. Bom | O registro (`integracoes.json`) **nunca** leva segredo; o schema proíbe chaves como `token`, `senha`, `password` |
| 16 | **Auditoria** | `obs` guarda "cadastro por … em …"; commits com mensagem `elm: item <id>` (`gravar-ids.md`); o git é o log | `criado_em` e `situacao` no vínculo; o resto continua no git. Quem criou lá = a conta da pessoa no MCP (fora do Sabiá) |
| 17 | **Integração desligada/ausente** | `elmDe(cfg)` nulo → os fluxos "fim" (`sa-elm/item/passos/inicio.md:17`); os exemplos de atualização **não têm ELM** (01 §1.4) | Vínculo ausente = `[]` omitido; vínculo de sistema que saiu do registro: a conferência **avisa** e não trava (o dado histórico fica legível) |
| 18 | **Várias equipes** | `pa.ccm.equipes.<sigla>`; impedimento lê o backlog de outra equipe no remoto (`projeto/impedimentos.mjs:16`) | `por_equipe` no registro; o formato JSON precisa ser lido igual pelo leitor do remoto (`git show origin/…:backlog.json`) |
| 19 | **Quantos lugares leem cada coluna** | 01 §2: `ib` 7 arquivos, `Tarefas` 5 (CLI); 61-91 arquivos de fluxo | `ib`/`Tarefas` são baratos de trocar no CLI; caros nos fluxos (`sa-elm/` 101 arquivos + 184 fora) |
| 20 | **Segundo acoplamento: GitLab** | `MR !<n>` no histórico de entregas (template), `mcp-gitlabpr` no `mcp.json`, `perfil.json` "o seu usuário do GitLab" | O MR também é um vínculo externo (`{sistema: "gitlab", tipo: "mr", id, chave: "!42"}`). Tratar o ELM e deixar o GitLab cravado repete o problema |
| 21 | **Requisitos (DOORS Next)** | Front-matter `elm: {id, hash, visto_em}` e `codigo.json` (`requisitos.mjs:27,72-77`) | Fora do pedido, mas é o mesmo conceito (vínculo com versão vista). Decidir se entra no mesmo modelo agora ou depois |
| 22 | **Privacidade** | "Atendimentos: só `<id> · <título>`. Dado de cliente não vai ao git" (template do histórico) | Vínculo a um incidente de ServiceNow pode carregar dado pessoal na `chave`/título: o registro deve permitir `guardar_chave: false` |
| 23 | **Números JSON e ordem** | — | `id` sempre string; a ordem do array é a prioridade (como hoje a ordem das linhas): não ordenar o JSON por id ao serializar |

## 3. Alternativas de formato

| Alternativa | A favor | Contra | Quando escolher |
|---|---|---|---|
| **0. Manter Markdown, só generalizar o vínculo** (colunas `ib`/`Tarefas` → coluna `externos` com `elm-prod:item:12322 · elm-prod:tarefa:673015/DEV`) | menor custo; zero mudança no painel e nos fluxos fora de `sa-elm`; ADR 0001 intacta | mais um microformato numa célula; não aproxima do sabia-app; não resolve `obs`/`motivo` | se a migração ao sabia-app for distante ou incerta |
| **1. JSON é a fonte, Markdown gerado para ler** (`backlog.json` + `backlog.md` regenerado no commit) | a pessoa e o modelo leem a tabela compacta (tokens como hoje); o programa confere o JSON; o sabia-app lê o JSON | dois arquivos que podem divergir (alguém edita o `.md`); conflito de merge em dobro; o gerado precisa ser marcado e conferido (o `sabia gravar commit` já tem o gancho: `refazerMapa` regenera o mapa da migração em toda gravação, `cli/migracao/sincronia.mjs:1-4` — precedente exato) | **recomendada**, se a pessoa não precisa mais editar a tabela à mão |
| **2. JSON pretty, um arquivo por planejamento** (`backlog.json`, `sprints/2026/sprint-03.json`, `entregas.json`) | um formato; diff por campo (§0 caso B); próximo do sabia-app | +75% de bytes (§0.1); edição à mão hostil; reordenar = diff grande | se as ações do CLI cobrirem todas as escritas |
| **3. JSON Lines** (`backlog.jsonl`) | acréscimo resolve no rebase (§0); `+35%` só; uma linha = um item, como a tabela | linha longa, diff ruim de ler; sem `$schema` no arquivo; ferramentas de JSON não abrem | se o volume crescer (centenas de itens) e o append for dominante |
| **4. Um arquivo por item** (`itens/cor-ft-031.json`, a ordem num `ordem.json`) | quase zero conflito (cada pessoa mexe num arquivo); casa com a pasta da fatia (`fatias/<id>-<slug>/`, decisão 16) | a ordem/prioridade vira um arquivo à parte, ponto quente de conflito; ler o backlog = ler N arquivos (o painel lê tudo a cada pedido); muitos arquivos no git | se a ficha já carregar o estado do item (decisão de modelagem maior) |
| **5. Vínculos num arquivo à parte** (`vinculos.json`), qualquer formato para o resto | a sincronia escreve sem tocar no backlog (sem conflito com a priorização); isola o que é da empresa; desligar a integração = apagar um arquivo | uma junção a mais para ler o item; dois lugares para conferir | combinável com 0, 1 ou 2 |

Recomendação: **1 + 5** (JSON fonte, Markdown gerado só para leitura, vínculos à parte), **depois** de as escritas dos fluxos
passarem pelo CLI. Sem essa pré-condição, a alternativa **0** é a única que não aumenta o risco.

Sobre o histórico de entregas: é prosa curada (a frase "o que muda para quem usa" só entra com o "ok" da pessoa). Converter para
JSON (`{sprint, meta, resultado, grupos:[{tipo, itens:[{id, titulo, frase, epico, mr}]}]}`) é fácil (o parser `entregasDoHistorico`
já devolve isso, `cli/conferencia/documentos.mjs:52`) e útil para o sabia-app, mas o ganho é só para a migração; o `MR !n` vira
vínculo (ponto 20).

Sobre a sprint: Review e Retro são listas com microformato rico (votos, grupos, dono). São as partes que mais ganham com JSON
(o painel já lê e grava essas linhas, `cli/painel/cerimonia/`), e as que a pessoa menos edita à mão.

## 4. Custos (estimativa por evidência de tamanho; não é orçamento)

| Peça | Evidência | Ordem de grandeza |
|---|---|---|
| CLI: leitores do backlog/sprint | `tabela(…,"id")` em 13 lugares; `sprintsDe/lerSprint` concentram a sprint (`projeto/ciclo.mjs`) | médio: trocar `tabela()` por um `lerBacklog()` comum resolve a maioria |
| CLI: escritores | `editarTabela` em 8 arquivos; ações do painel (24) | médio |
| CLI: microformatos | `lerMotivo`, `rastroDe`, `lerDepende`, tags, retro/review | médio, mas vira **simplificação** (o JSON tira os parsers) |
| CLI: conferência | `conferencia.mjs` (regras do backlog e sprints) | médio: as regras de forma passam ao JSON Schema; as de negócio ficam |
| Painel | 4 telas tocam `ib`/`tarefas`; o resto lê `statusDoProjeto` | baixo |
| Fluxos | 117 arquivos citam os arquivos; 57 gravam editando a tabela; `sa-elm` 101 arquivos | **alto**: é o maior custo, e o de mais risco (o comportamento do LLM muda) |
| `sabia atualizar` | conversor novo + pacote de exemplo **com ELM** (hoje nenhum tem, 01 §1.4) | médio |
| sabia-app | depende do 02 | — |
| Testes | `CAB` de backlog Markdown repetido em ≥ 8 testes (`sabia.test.mjs`, `impedimentos.test.mjs`, `equipes.test.mjs`, `migracao.test.mjs`, `documentos.test.mjs`, `prova.test.mjs`) | médio |

## 5. Riscos (ordenados por impacto × probabilidade)

| # | Risco | Evidência | Mitigação |
|---|---|---|---|
| **R1** | **O modelo passa a editar JSON à mão nos fluxos** e erra (vírgula, campo fora do schema, ordem perdida), e cada leitura custa ~75% mais | 57 fluxos gravam editando a tabela (§0.1); +75% de bytes | fatia I2 antes de tudo: os fluxos chamam ações do CLI; o modelo nunca escreve o arquivo |
| **R2** | **Assimetria com o sabia-app**: o Sabiá generaliza (`vinculos`) e o app continua com `TE_IB`/`TE_TAREFAS_ELM`; a carga achata e perde os vínculos não-ELM; e a carga do app trava na versão 3.9.2 do formato | 03 §5 itens 1 e 8; `ProjetoLido.VERSAO` | decidir junto (D12): a tabela `VINCULO_EXTERNO` no app na mesma entrega, ou a generalização só depois do app |
| **R3** | **Perda na conversão da `obs` e da `Tarefas`** pelo `sabia atualizar` (texto livre, convenções com variação, Tarefas sem parser hoje); nenhum exemplo de atualização tem ELM | 01 §1.4, §2.3 | conversor que nunca descarta (o que não casa vai para `nota` ou para um vínculo `situacao: pendente` com o texto original); pacote de exemplo novo com ELM; relatório do que não casou |
| **R4** | **Conflito de merge pior em alguns casos** (array com objeto por linha; reordenação) e auto-resolução "por sorte de alinhamento" no JSON pretty | §0 | contrato de serialização + teste do rebase (I5); ou `juntarAcrescimos` semântico por id |
| **R5** | **Generalização prematura**: desenhar o registro para Jira/ADO/ServiceNow sem um segundo uso real; o desenho erra no que só o segundo adaptador revelaria (ex.: hierarquia de tarefas, estados por fluxo, ids compostos) | `docs/revisao/mercado.md:50-53` já avisou | manter o registro mínimo (o ELM descrito) e um sistema fictício nos testes; abrir para outro só com o projeto real (I9) |
| R6 | Fim da edição à mão contraria a ADR 0001 e o hábito de quem abre a tabela no editor | ADR 0001 | Markdown gerado só leitura (alternativa 1) ou manter edição com `conferir` (D1) |
| R7 | Big bang por projeto (ADR 0003): uma branch de item em andamento com o formato antigo precisa ser atualizada | ADR 0003, "Custo" | conversão só no planejamento (na branch base); as branches de item não levam o backlog (o planejamento vai direto na base, `commit-na-branch-base.md`) — **hipótese**: o custo é baixo; conferir se alguma branch de item carrega `backlog.md` |
| R8 | Leitura de outra equipe no remoto (`impedimentos.mjs:16`) durante a transição: uma equipe já em JSON, outra ainda em Markdown | 01 §1.1 | o `sabia atualizar` converte todas as equipes do projeto de uma vez (já percorre `equipes`) |
| R9 | Dado sensível em vínculo (título ou chave de incidente de cliente) indo ao git | template do histórico ("Dado de cliente não vai ao git") | `guardar_chave: false` por tipo no registro; só o id opaco |
| R10 | O segundo acoplamento (GitLab: `MR !n`, `perfil.json`, `mcp-gitlabpr`) fica cravado e o problema se repete | 01 §1.3; 05 §2 ponto 20 | tratar o MR como vínculo (I8) ou declarar explicitamente que GitLab é premissa |

## 6. Revisão depois do 02b

- **O motivo "migrar ao sabia-app" não sustenta, sozinho, a troca para JSON**: a carga do app já lê o Markdown 3.9.2 (03 §6.1).
  O JSON se justifica pelo que dá ao **próprio Sabiá** (conferência por schema, fim dos parsers de microformato, ações do CLI),
  não pela migração. Isso reforça a alternativa 0 (vínculo genérico ainda em Markdown) como primeiro passo e D15.
- **Novo risco R11 — carga do app desatualizada**: toda mudança de formato quebra a carga (versão travada em `3.9.2`, sem
  reimportação). Mitigação: cada fatia que muda formato (I4, I6-I8) leva junto a versão nova da carga no app, ou o projeto é
  carregado **antes** da atualização do Sabiá.
- R2 fica menor do que o previsto: o app não tem cliente do ELM (só registra pelo agente), então generalizar lá é só esquema +
  `sabia_informar_elm` → `sabia_informar_externo`.
