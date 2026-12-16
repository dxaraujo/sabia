# Sabiá multiplanejamento, multirrepositório e permissões — levantamento da demanda

> Situação: levantamento, para decisão. Nada foi implementado. Base: Sabiá 2.4.2.

## 1. Pedido

Num **repositório único**, várias equipes trabalham no mesmo produto, cada uma com o **seu planejamento** Sabiá
(backlog, equipe, acordos, sprints, fichas, épicos) e a **sua branch base**. As branches base das equipes são
mescladas numa branch de integração que reúne as entregas de todas.

Objetivo: permitir N planejamentos no mesmo repositório **sem colisão** de ids, arquivos, branches, specs, commits,
marcas de teste e itens do ELM, e com o CLI, o painel, os agentes e o steering sabendo de qual equipe é cada coisa.

## 2. Premissas (da conversa)

| # | Premissa |
|---|---|
| P1 | Um repositório, um código. Cada equipe tem a sua branch base (ex.: `develop-cor`, `develop-pag`). |
| P2 | A branch de integração, que recebe o merge das bases das equipes, **não é escopo do Sabiá** (quem mescla, quando e como resolve conflito de código). |
| P3 | O ELM (DOORS Next e EWM) e a documentação oficial são **um só para todas as equipes** e ficam fora do git. |
| P4 | O projeto que já usa o Sabiá (hoje, uma equipe) passa para o formato com sigla **uma vez**: os arquivos pelo `sabia equipes migrar` e o histórico do git por um rebase combinado (6.11). Depois disso, não sobra id sem sigla; o CLI só lê o formato antigo para fazer a migração. |
| P5 | **Nesta versão, cada planejamento é independente.** Nenhum item, épico, sprint, regra ou fila liga uma equipe a outra. **Única exceção: o impedimento** (6.14): um item pode estar impedido por itens de outras equipes, e o painel confere se o impedimento já foi resolvido. Planejar integração entre itens de equipes diferentes fica para uma versão futura. |
| P6 | **Só o planejamento muda por equipe.** O resto é um só para o repositório: versão do Sabiá, skills, agentes, MCPs, customização, `sabia.md`, configuração e ELM. |
| P7 | **Preparar o Sabiá app.** Os documentos do Sabiá vão, no futuro, para um aplicativo. Por isso todos moram em `.sabia/` (inclusive os ADRs, 6.12) e todo id é único com a sigla, mesmo num projeto de uma equipe (Q11). |

## 3. Fora de escopo

- A estratégia de integração: merge das bases na branch de integração, *back-merge* da integração nas bases, release
  e conflito de código entre equipes.
- Qualquer ligação entre planejamentos além do impedimento (P5, 6.14): épico com fatias de várias equipes, dependência planejada entre itens, item que muda de equipe, fila comum. Fica para uma versão futura.
- Portfólio: uma visão de produto acima das equipes, com priorização entre elas.

## 4. Diagnóstico: o que hoje supõe um planejamento só

| Ponto | Hoje | Onde |
|---|---|---|
| Pasta do planejamento | A chave `produto` existe no `agentes.json`, mas o CLI ignora: `.sabia/planejamento` está fixo no código **20 vezes** | `cli/acoes.mjs:16`, `cli/documentos.mjs:11`, `cli/item.mjs:15`, `cli/status.mjs` (71, 89, 96, 136, 263, 283, 429), `cli/metricas.mjs:101`, `cli/cerimonia.mjs:106,152` |
| Fluxos, templates e skills | Citam `.sabia/planejamento/…` em ~60 arquivos | `fluxo/**`, `template/**`, `skills/sabia/SKILL.md`, `skills/sa-setup/**` |
| Próximo id | É o "maior da série no `backlog.md` + 1": dois backlogs geram a mesma `FT-031` | `skills/sabia/SKILL.md:51`, `skills/sa-triar/references/backlog.md:29`, `cli/acoes.mjs:227-229` |
| Formato do id | Regex `^[A-Z]{2,3}-\d+` (um id com a sigla da equipe não passa) | `cli/acoes.mjs:228`, `cli/item.mjs:16` (`ID_ITEM`), `cli/item.mjs:27` e `:148`, `cli/telas.mjs:207`; `pastasDaSpec` casa pelo prefixo `<id>-` (`cli/status.mjs:208-211`) |
| Branch base | **Uma** `branch_base` no `agentes.json`, e o quadro só grava nela | `cli/acoes.mjs:149-150` (`podeGravar`), `fluxo/commit-na-branch-base.md` |
| Agentes gerados | `{{BASE}}`, `{{PREFIXO_BRANCH}}` e `{{PRODUTO}}` ficam **gravados** nas regras de permissão | `skills/sa-setup/assets/agents/perfis.json:15,55-56`, `cli/agentes.mjs:458` |
| Steering | Um `.sabia/sabia.md`, ligado por `.kiro/steering/sabia.md` (`#[[file:.sabia/sabia.md]]`, `inclusion: always`) e pelo `instructions` do `opencode.json`. Os agentes têm `file://.kiro/steering/sabia.md` em `resources` | `fluxo/sa-setup/configurar/passos/ponteiros.md:10`, `cli/agentes.mjs:535` |
| Papéis | `equipe.json` é um só, e o usuário do git o identifica | `cli/acoes.mjs:120,143-144`, `cli/status.mjs:89,96` |
| Painel | Um servidor e um quadro, que lê um backlog | `cli/painel.mjs:1`, `cli/kanban.mjs` |

## 5. Mapa de colisões

Coluna **Quando** — *já*: colide desde o primeiro dia (o remoto é um só); *integração*: só colide quando as bases
se encontram na branch de integração, onde a colisão vira conflito de merge ou duas coisas com o mesmo nome;
*ELM*: colide no ELM compartilhado.

### 5.1 Identidade do item

| # | O que | Exemplo | Quando | Efeito |
|---|---|---|---|---|
| C1 | Id do item (`EP-nn`, `FT-nnn`, `AT-nnn`…) | as duas equipes criam `FT-031` | já | todo o resto colide por arrasto |
| C2 | Branch de trabalho `<prefixo><id>` | `feature/FT-031` das duas equipes | **já** (remoto único) | o push de uma cai na branch da outra, ou é recusado; `git rebase origin/<base>` na branch errada |
| C3 | Worktree do autopilot e loop | `.sabia/local/wt/FT-031`, `loop-FT-031.md` | já, na máquina de quem está nas duas equipes | uma worktree sobre a outra |
| C4 | MR no GitLab | título ou branch `FT-031`; o quadro acha o MR mesclado pelo id/branch (`cli/status.mjs:128,357`) | já | o card de uma equipe mostra o MR da outra como "mesclado" |

### 5.2 Spec e documentos da fatia

| # | O que | Exemplo | Quando | Efeito |
|---|---|---|---|---|
| C5 | Pasta da spec (Kiro) | `.kiro/specs/ft-031-<slug>/` | integração; já, se as bases trocam arquivos | duas specs na mesma pasta (o slug só às vezes salva) |
| C6 | Pasta da spec (OpenSpec) | `openspec/changes/ft-031-<slug>/`, `openspec validate ft-031-…` | integração | idem; o `validate` pega a pasta errada |
| C7 | Archive do OpenSpec | `openspec/changes/archive/<data>-ft-031-<slug>/` | integração | colide no mesmo dia; `pastasDaSpec` acha a arquivada da outra equipe |
| C8 | Arquivos de `elm/` provisórios | `FT031-01-HF-<slug>.md`; o id provisório `HF-FT-01` | integração e ELM | dois artefatos provisórios com o mesmo nome até a publicação |
| C9 | Fichas, épicos e registros | `fatias/FT-031-<slug>.md`, `epicos/EP-04-<slug>/`, `sustentacao/AT-012-…` | integração, se a pasta for a mesma | resolvido pela pasta por equipe (seção 6.3) |
| C10 | Atas | `atas/ATA-07-<data>-<assunto>.md` (a série é por pasta: `cli/documentos.mjs:180`) | integração, se a pasta for a mesma | duas `ATA-07` |
| C11 | Protótipos do épico | `prototipos/EP-04-*` | integração | idem C9 |

### 5.3 Código e git

| # | O que | Exemplo | Quando | Efeito |
|---|---|---|---|---|
| C12 | Mensagem de commit e do squash do MR | `feat(FT-031): …` | integração (histórico único) | o histórico não diz de qual equipe é; `git log --grep` traz as duas |
| C13 | Marca do cenário no teste (`ct_no_teste`) | `FT-031 CT-01` no nome ou comentário do teste | integração (código único) | rastreio ambíguo do `CT.csv` ao teste; uma busca acha os testes das duas |
| C14 | Commits diretos na base | os 3 arquivos de estado vão "direto na branch base" | integração | conflito no `backlog.md` e nos demais, se a pasta for a mesma |
| C15 | Regra "a base nunca ganha commit de merge" (resolvida pela Q2) | `fluxo/commit-na-branch-base.md`, `fluxo/travas.json` | integração | o *back-merge* da integração na base de uma equipe é um commit de merge: o Sabiá recusaria ou trataria como desvio. Precisa de decisão (seção 8) |

### 5.4 Arquivos do repositório que hoje são "do projeto"

| # | O que | Quando | Efeito |
|---|---|---|---|
| C16 | `.sabia/config/agentes.json` (`branch_base`, `produto`, `prefixo_branch`, `elm`) | integração | cada base com a sua `branch_base` → conflito certo no merge |
| C17 | `.kiro/agents/sa-*.json` · `.opencode/agents/sa-*.md` (gerados com `{{BASE}}`) | integração | conflito certo; o agente de uma equipe **nega** o push e o rebase na base da outra e libera os da sua |
| C18 | `.sabia/sabia.md` — seção **Regras aprendidas** | integração | as duas retrospectivas acrescentam linhas no mesmo trecho: conflito; `origem FT-031` ambígua |
| C19 | `.sabia/sabia.md` — Projeto, Comandos, Verificação de aceite, Sustentação | integração | é do repositório, deveria ser um só; se uma equipe roda a `sa-setup` e muda, a outra herda na integração |
| C20 | Ponteiro do steering (`.kiro/steering/sabia.md`, `instructions` do `opencode.json`) | — | com um `sabia.md` por equipe, o Kiro carrega **todos** (`inclusion: always`) ou só um; não há escolha por equipe |
| C21 | `.sabia/instalacao.json` e `.agents/skills/sa-*` (versão do Sabiá) | integração | se uma equipe atualiza o Sabiá na sua base, as skills compiladas e o hash entram em conflito, e as equipes rodam versões diferentes até a integração voltar — **resolvida pela P6/Q6**: uma versão e uma configuração só, alteradas no repositório e não por equipe |
| C22 | `.kiro/settings/mcp.json` · `opencode.json` | integração | idem C21 (versão fixa dos MCPs) — **resolvida pela P6/Q6**: uma versão e uma configuração só, alteradas no repositório e não por equipe |
| C23 | `.sabia/fluxo/` · `.sabia/template/` (customização) | integração | a customização de uma equipe vale para todas — **resolvida pela P6/Q6**: uma versão e uma configuração só, alteradas no repositório e não por equipe |
| C24 | ADRs (hoje `docs/adr/NNNN-…`) | integração | duas `0007-…`. Resolvida pela Q10 (sigla) e pela 6.12 (`.sabia/adr/`) |
| C25 | Glossário (`.sabia/glossario.md`, quando o projeto o escolhe: Q13) | integração | um arquivo só do repositório: duas equipes editando o mesmo termo dão conflito de texto, resolvido na integração. Com o GL no DOORS, não há arquivo no git |
| C26 | Especificação vigente (`openspec/specs/`) | integração | os archives das duas equipes fundem deltas no mesmo requisito; é conflito de conteúdo, como o de código (P2), mas é o Sabiá quem escreve |
| C27 | Bundle do ELM (`elm.bundle`, ex.: `docs/elm/<pa>/`) | — | **sem colisão** quando o bundle está fora do git, como neste projeto (Q4). Só colidiria se fosse versionado e baixado por equipes em datas diferentes |
| C28 | `.sabia/creditos/<usuario>.csv` | integração | o conflito de linhas já é resolvido pelo `merge=union` do `.gitattributes` (`fluxo/sa-setup/configurar/passos/gitignore.md`); falta só a coluna da equipe nos créditos de quem está em duas |

### 5.5 ELM (compartilhado, fora do git)

| # | O que | Exemplo | Efeito |
|---|---|---|---|
| C29 | Título do IB | `[FT-031] <título>` | dois IBs com o mesmo prefixo; `elm_listar_wi(titulo_prefixo)` traz os dois |
| C30 | Título da tarefa | `[DEV] FT-031 <título>` | idem |
| C31 | Iteração da sprint | `Sprint 12` (`sa-elm.iteracao`) | **sem colisão** (Q7): cada equipe tem a sua linha do tempo no EWM, e a `Sprint 12` de uma não é a da outra. O Sabiá só precisa criar a iteração na linha do tempo da equipe ativa |
| C32 | Time e categoria (`filedAgainst`) | `pa_<nome>.json` guarda **um** time (`skills/sa-elm/references/pa.md:42-45`) | os itens de todas as equipes caem no time de quem configurou |
| C33 | `sa-elm.importar-backlog` | importa defeitos e IBs do EWM | cada equipe tem o seu backlog no EWM (Q7): a importação lê o backlog e o time da equipe ativa, e não o da PA inteira |
| C34 | `sa-elm.conferir` | sprint × EWM | compara a sprint de uma equipe com os itens de todas |
| C35 | Publicação no DOORS | dois `elm/` mudando o mesmo requisito | o Sabiá já confere a versão de referência antes de publicar: **não é colisão nova**, mas o segundo a publicar vai ver "o DOORS mudou" com mais frequência |
| C36 | ELK (`.sabia/config/elk/elk-<ambiente>.json`) | horas e relatórios | o relatório de horas precisa do recorte por equipe |

### 5.6 Pessoas e papéis

| # | O que | Efeito |
|---|---|---|
| C37 | Pessoa em duas equipes | o `equipe.json` hoje é um só; quem está nas duas precisa estar em cada `equipe.json`, com papéis possivelmente diferentes (produto numa, desenvolvedor na outra) |
| C38 | `sa-status.minha-proxima` e `pendencias` | olham um backlog: a pessoa nas duas equipes não vê o todo, ou vê misturado |
| C39 | Item que muda de equipe | se o id leva a sigla, mudar de equipe muda o id (e a branch, a spec, os títulos no EWM) |
| C40 | Épico com fatias de equipes diferentes | o `pai` de uma fatia aponta para um `EP` de outro planejamento; o quadro e o fechamento do épico ("épico fechado na última fatia") supõem o mesmo backlog |

## 6. Proposta de solução

### 6.0 Desenho: um `.sabia/`, um `sabia.md`, N pastas de planejamento

Direção pedida: **uma pasta `.sabia/` só**, com a configuração, as skills, os agentes e o steering do repositório, e
**várias pastas de planejamento** dentro dela. O `sabia.md` vira o **steering do multiplanejamento**: diz quais
planejamentos existem, a pasta e a branch base de cada um e como saber qual está ativo.

```
.sabia/
├── sabia.md                 ← um só: Projeto · Comandos · … · Equipes (a tabela e a regra da equipe ativa)
├── config/agentes.json      ← um só: a chave equipes é a fonte de dados (6.1)
├── config/elm/pa_<nome>.json
├── instalacao.json
└── planejamento/
    ├── cor/                 ← backlog.md · equipe.json · acordos.json · sprints/ · fatias/ · regras-aprendidas.md …
    └── pag/
```

**É possível, e casa com o que o Sabiá já faz.** O `sabia.md` já traz tabelas que o gerador imprime a partir do
`agentes.json` (Desvios de toolkit, Tipos com skill de toolkit): a tabela **Equipes** segue o mesmo padrão. Os dados
ficam no `agentes.json`, que o CLI e o gerador leem sem interpretar Markdown, e a tabela fica no `sabia.md`, que o
agente lê no Kiro (`inclusion: always`) e no opencode (`instructions`). O ponteiro `.kiro/steering/sabia.md` não
muda: o Kiro continua carregando um arquivo só (resolve C20).

**O desafio não é o arquivo, é o agente escolher a pasta certa toda vez.** O texto do steering sozinho não basta,
porque o modelo pode errar a pasta ou escrever na de outra equipe. Por isso o desenho tem três travas:

1. **A resolução é determinística, no CLI, não no modelo.** Um comando novo, `npx sabia equipe`, responde à pergunta
   "qual equipe está ativa aqui?" pela ordem da 6.4 (id → branch → usuário) e imprime a sigla, a pasta, a branch
   base e o padrão de id. A regra do `sabia.md` manda o agente rodá-lo antes de ler ou gravar planejamento e usar o
   que ele devolve. Se o comando não decide, a pessoa escolhe.
2. **O caminho nos fluxos vira marcador.** Os passos deixam de dizer `.sabia/planejamento/backlog.md` e passam a dizer
   `<planejamento>/backlog.md`, com uma linha no topo do passo: "`<planejamento>` é a pasta da equipe ativa
   (`npx sabia equipe`)". As skills são compiladas uma vez por repositório (`.agents/skills/`), e não por equipe, por
   isso o marcador se resolve em tempo de uso, não na compilação.
3. **O commit confere a pasta.** O passo `commit-na-branch-base` recusa um commit na base da equipe X com arquivo em
   `<planejamento>` de outra equipe. Isso pega o erro do modelo antes do push.

Com uma equipe só, `<planejamento>` é `.sabia/planejamento`, sem subpasta (6.10). Todo projeto tem a chave `equipes`
(Q11); o projeto que ainda não a tem é lido como hoje só até rodar a migração (6.11).

### 6.1 Equipe como conceito, com sigla

Cada planejamento tem uma **sigla** (**3 a 5 letras** maiúsculas, única no repositório: `COR`, `PAG`, `CADAS`; decisão Q1). Ela é a chave de
tudo o que a equipe cria.

Os dados ficam numa chave nova do `.sabia/config/agentes.json`, igual em todas as bases (não colide na integração). A
`branch_base` e o `produto` saem da raiz e vão para cada equipe:

```json
{
  "equipes": [
    { "sigla": "COR", "nome": "Core",       "branch_base": "develop-cor", "planejamento": ".sabia/planejamento/cor",
      "elm": { "time": "<time no EWM>", "categoria": "<filedAgainst>",
               "linha_do_tempo": "<da equipe>", "backlog": "<iteração de backlog da equipe>" } },
    { "sigla": "PAG", "nome": "Pagamentos", "branch_base": "develop-pag", "planejamento": ".sabia/planejamento/pag",
      "elm": { "time": "…", "categoria": "…", "linha_do_tempo": "…", "backlog": "…" } }
  ],
  "integracao": "develop"
}
```

O gerador imprime a tabela no `sabia.md`:

```markdown
## Equipes

Antes de ler ou gravar planejamento, rode `npx sabia equipe` e use a pasta que ele devolve como `<planejamento>`.
Não grave na pasta de outra equipe. Sem resposta do comando, pergunte qual equipe.

| Sigla | Equipe | Pasta (`<planejamento>`) | Branch base | Id |
|---|---|---|---|---|
| COR | Core | `.sabia/planejamento/cor` | `develop-cor` | `COR-FT-nnn` |
| PAG | Pagamentos | `.sabia/planejamento/pag` | `develop-pag` | `PAG-FT-nnn` |
```

Todo projeto tem a chave `equipes`, com uma ou mais equipes, e toda equipe tem sigla (Q11). Sem a chave, o projeto
está no formato antigo e o CLI o lê como hoje só até a migração (6.11). A chave `integracao` só é aceita com duas
equipes ou mais (Q2).

### 6.2 Id com a sigla

`<SIGLA>-<série>-<n>`: `COR-FT-031`, `COR-EP-04`, `PAG-AT-012`. A série e a numeração continuam por backlog. Um
único ponto de mudança resolve C1–C8, C10–C13 e C29–C30, porque tudo deriva do id:

| Derivado | Fica |
|---|---|
| Branch | `feature/COR-FT-031` |
| Spec | `.kiro/specs/cor-ft-031-<slug>/` · `openspec/changes/cor-ft-031-<slug>/` (e o archive) |
| `elm/` provisório | `COR-FT031-01-HF-<slug>.md` · id provisório `HF-COR-FT-01` |
| Commit e MR | `feat(COR-FT-031): …` |
| Marca no teste | `COR-FT-031 CT-01` |
| EWM | `[COR-FT-031] <título>` · `[DEV] COR-FT-031 <título>` |
| Worktree | `.sabia/local/wt/COR-FT-031` |
| Regras aprendidas | `origem COR-FT-031` |

**O id diz a equipe:** qualquer pedido com id ("vamos trabalhar na COR-FT-031") resolve a equipe sem perguntar.

Alternativas avaliadas:

| Formato | A favor | Contra |
|---|---|---|
| `COR-FT-031` (recomendado) | ordena por equipe; lê-se bem; a série continua visível | id mais longo; regex muda em todo lugar |
| `FT-COR-031` | a série vem primeiro, como hoje | quebra a leitura "série-número"; ordena por série |
| `FTC031` / `FT-C031` | curto | sigla de uma letra estoura; ilegível (descartado: a sigla tem 3 a 5 letras) |
| Faixas de número por equipe | nenhuma mudança de código | frágil (a faixa estoura), o id não diz a equipe, não resolve C16–C28 |

### 6.3 Pastas: o que é da equipe e o que é do repositório

| Da equipe (`<planejamento>` = `.sabia/planejamento/` com uma equipe; `.sabia/planejamento/<sigla>/` com várias) | Do repositório (um só, igual em todas as bases) |
|---|---|
| `backlog.md`, `equipe.json`, `acordos.json`, `roadmap.md`, `sprints/`, `historico-de-entregas.md`, `fatias/`, `epicos/`, `prototipos/`, `atas/`, `sustentacao/` | `.sabia/sabia.md` (Projeto, Especificação, Comandos, Verificação, Sustentação, ELM, toolkits), `.sabia/config/agentes.json` (com a chave `equipes`), `.sabia/config/elm/`, glossário, ADRs (`.sabia/adr/`, 6.12), `openspec/specs/`, `.agents/skills/`, `.sabia/instalacao.json`, MCPs, customização |
| **Regras aprendidas da equipe**: `<produto>/regras-aprendidas.md` (resolve C18) | — |
| Créditos: `.sabia/creditos/<usuario>.csv` com a coluna `equipe` | — |

Assim, a pasta de uma equipe só é escrita na base dela, e as pastas nunca se cruzam na integração.

### 6.4 Equipe ativa

Ordem de resolução, a mesma no CLI, nas skills e no painel:

1. o **id** citado no pedido ou o da branch de trabalho atual (`feature/COR-FT-031` → `COR`);
2. a **branch atual** igual à `branch_base` de uma equipe;
3. o **usuário do git** presente em um só `equipe.json`;
4. a opção `--equipe <sigla>` do CLI;
5. senão, **pergunta** (nunca escolhe calado).

### 6.5 Steering (Kiro e opencode) — C19, C20

- `.sabia/sabia.md` continua **um só**, do repositório, e ganha a seção **Equipes** (6.0 e 6.1): a tabela gerada e a
  regra "rode `npx sabia equipe` antes de ler ou gravar planejamento".
- O ponteiro `.kiro/steering/sabia.md` não muda (`inclusion: always`).
- As regras aprendidas saem do `sabia.md` e vão para o arquivo da equipe. O `sa-revisor` e o `sa-plano` leem **as da
  equipe ativa e as do repositório**. Para o Kiro, dá para criar um ponteiro por equipe com `inclusion: fileMatch` em
  `.sabia/planejamento/<sigla>/**` ou `inclusion: manual` (`#sabia-cor`). Isso fica em aberto (Q12): o mais simples é a skill ler o
  arquivo pelo caminho, sem steering.

### 6.6 Agentes gerados — C16, C17

O gerador passa a produzir **um conjunto de agentes para o repositório**, com as regras de **todas** as bases:
`{{BASE}}` e `{{PREFIXO_BRANCH}}` viram listas (o gerador já trata `PREFIXO_BRANCH` como lista, `cli/agentes.mjs:458`).
Assim, `.kiro/agents/` é igual em todas as bases e não colide. A `branch_base` sai da raiz do `agentes.json` e vai
para cada equipe da chave `equipes`.

Risco: o agente de uma equipe ganha permissão de push e rebase na base da outra. Para mitigar, o passo
`commit-na-branch-base` confere a equipe ativa antes de trocar de base ou publicar.

A branch de integração (chave `integracao`, aceita só com duas equipes ou mais: Q2) entra no `deny` de push dos agentes `sa-*`:
nenhum passo do Sabiá grava nela. A ida da base para a integração e a volta da integração para a base (Q2a) são
pedidas numa conversa fora dos agentes do Sabiá (a sessão sem agente, ou o agente padrão do Kiro ou do opencode), onde
essas regras não se aplicam e vale o "sim" da pessoa. O *back-merge* que chega na base da equipe (Q2) não muda o passo Atualizar do
`commit-na-branch-base`: o commit local continua indo por `git rebase origin/<base>`, por cima do merge que já está no
remoto. A exceção vale só para a verificação "a base não tem commit de merge", que passa a aceitar o merge cujo segundo
pai vem de `origin/<integracao>`.

### 6.7 CLI e painel

| Comando | Comportamento |
|---|---|
| `sabia painel` | Um servidor, uma porta. Ganha um **seletor de equipe** no topo (rota `/<sigla>/…`; `/item/<id>` já resolve pela sigla). Abre na equipe ativa (6.4). O quadro é sempre de uma equipe. A visão consolidada é o **Roadmap de todas as equipes**, só leitura: as releases de cada equipe numa linha do tempo, com o avanço de cada uma (Q18). Todo comando que o painel copia leva o id completo (Q16). O quadro grava só na base da equipe exibida (`podeGravar` compara com a `branch_base` dela); na branch de outra equipe, o motivo diz qual é a base certa |
| Cadastro pelo quadro (`acoes.mjs` `criar`) | O próximo id é o da série **na pasta da equipe**, com a sigla; `pai` só aceita épico da mesma equipe (C40: ver Q3) |
| `sabia status` · `sabia metricas` | `--equipe <sigla>` (padrão: a ativa) e `--todas` (as métricas por equipe, lado a lado; sem somar vazão de equipes diferentes num número só) |
| Review e retrospectiva (`cerimonia.mjs`) | Por equipe: sprints, acordos, reserva de capacidade e histórico de entregas da pasta dela |
| `sabia agentes gerar` | Lê a chave `equipes` (6.6) e imprime a tabela Equipes no `sabia.md` |
| `sabia equipe` (novo) | Resolve a equipe ativa (6.4) e imprime sigla, pasta, branch base e padrão de id; `--json` para os scripts. É o que o steering manda o agente rodar |
| `sabia instalar` · `atualizar` | Inalterados; avisam quando há a chave `equipes` e a versão do Sabiá difere entre as bases (C21: ver Q6) |
| `sabia equipes` (novo) | `listar` · `adicionar <sigla>` (cria a pasta pelo template, a entrada na chave `equipes` e regera os agentes e a tabela do `sabia.md`) · `migrar <sigla>` (6.11) |
| `pastasDaSpec`, `fechamentoDe`, MR mesclado | Casam pelo id completo com a sigla (C4, C7) |
| Regex de id | Uma constante só, exportada (hoje são 5 regex diferentes: seção 4): `^(?:[A-Z]{3,5}-)?[A-Z]{2,3}-\d{1,5}$`, com a sigla opcional (os ids antigos não têm). A sigla não pode ser igual a uma série (`EP`, `FT`, `AT`…), o que as 3 a 5 letras já garantem para as séries de 2 letras |

### 6.8 ELM — C29 a C36

- `pa_<nome>.json` continua um só (a PA é a mesma: P3, P6). Time, categoria, linha do tempo e iteração de backlog
  vêm da equipe ativa (chave `equipes`), preenchidos pela `sa-elm.setup` uma vez por equipe.
- IB e tarefa levam o id com a sigla no título (6.2).
- `sa-elm.iteracao`: cria `Sprint <nn>` na linha do tempo da equipe ativa, com o mesmo nome de hoje (Q7).
- IB novo vai para a iteração de backlog da equipe, e não para um `backlog` único.
- `sa-elm.importar-backlog` e `sa-elm.conferir` filtram pelo time ou pela categoria da equipe.
- `sa-elm.publicar`: sem mudança de regra. Ganha só a menção à equipe na mensagem de "o DOORS mudou".
- Horas e relatórios: recorte por equipe.
- Bundle (C27): fora do git, uma cópia por máquina, sem mudança (Q4).

### 6.9 Sigla sempre (Q11)

Todo projeto tem a chave `equipes`, com uma ou mais equipes, e **todo id nasce com a sigla**, mesmo com uma equipe
só. Passar de uma para várias equipes não renomeia nenhum id, branch, título no EWM ou marca de teste. É também o que
o Sabiá app precisa para juntar documentos de vários planejamentos.

A única diferença entre uma e várias equipes é **a pasta** (6.10): com uma equipe, o planejamento fica direto em
`.sabia/planejamento/`; com várias, cada equipe tem a sua subpasta.

| Ponto | Como fica |
|---|---|
| Projeto novo | A `sa-setup.configurar` pede a sigla (3 a 5 letras) e o nome da equipe. O planejamento fica direto em `.sabia/planejamento/`, **sem subpasta**: a subpasta só aparece quando entra a segunda equipe. Mesmo assim, itens, artefatos, commits, branches, specs e ADRs já levam a sigla no nome e no texto, e por isso a mudança de pasta não toca em nenhum deles |
| Ids | Sempre `<SIGLA>-<série>-<n>`; ADR `<SIGLA>-NNNN`; ata `<SIGLA>-ATA-<nn>`; `elm/` provisório com a sigla |
| Conversa | Dentro da equipe ativa, a pessoa pode dizer "FT-031", e o agente completa para `COR-FT-031`. Em arquivo, commit, branch e EWM vai sempre o id completo |
| A sigla é para sempre | Ela entra em branch, commit, título no EWM e teste: **trocar de sigla não é suportado**. A setup avisa isso ao pedir |
| Unicidade | Única no repositório. Para o Sabiá app, a chave do item é `repositório + id`; se o app juntar vários repositórios da mesma organização, vale recomendar sigla única na organização |
| Regra da Q2 | A exceção do merge vindo da integração depende da chave `integracao`, que só é aceita com duas equipes ou mais: com uma equipe, a base continua sem nenhum commit de merge |

### 6.10 Estrutura de diretórios

**Uma equipe (`COR`)** — o planejamento fica direto em `.sabia/planejamento/`:

```
<repositório>/
├── .sabia/
│   ├── sabia.md                         steering; seção Equipes com 1 linha
│   ├── instalacao.json
│   ├── config/
│   │   ├── agentes.json                 equipes: [{ sigla: "COR", planejamento: ".sabia/planejamento", branch_base: "develop", elm: {…} }]
│   │   └── elm/pa_<nome>.json
│   ├── creditos/<usuario>.csv
│   ├── local/                           fora do git: wt/COR-FT-031/ · loop-COR-FT-031.md · reunioes/
│   └── planejamento/
│       ├── backlog.md                   COR-EP-04 · COR-FT-031 · COR-AT-004 …
│       ├── equipe.json · acordos.json · roadmap.md · historico-de-entregas.md
│       ├── regras-aprendidas.md
│       ├── sprints/2026/sprint-12.md
│       ├── fatias/COR-FT-031-<slug>.md
│       ├── epicos/COR-EP-04-<slug>/     pitch.md · prd.md
│       ├── prototipos/
│       ├── atas/COR-ATA-07-2026-12-16-<assunto>.md
│       └── sustentacao/COR-AT-004-<slug>.md
├── .agents/skills/sa-*/                 uma versão do Sabiá (P6)
├── .kiro/
│   ├── steering/sabia.md                #[[file:.sabia/sabia.md]]
│   ├── agents/sa-*.json
│   └── specs/cor-ft-031-<slug>/         status.md · research.md · … · CT.csv · elm/
├── openspec/changes/cor-ft-031-<slug>/  (archive/2026-12-16-cor-ft-031-<slug>/)
└── .sabia/adr/COR-0007-<titulo>.md

branches: develop · feature/COR-FT-031 · bugfix/COR-FT-032 · hotfix/COR-FT-033
```

**Várias equipes (`COR`, `PAG`)** — muda só o que está em `planejamento/`; o resto é o mesmo de cima:

```
<repositório>/
├── .sabia/
│   ├── sabia.md                         seção Equipes com 2 linhas
│   ├── config/agentes.json              equipes: [COR → .sabia/planejamento/cor · develop-cor, PAG → .sabia/planejamento/pag · develop-pag]
│   │                                    integracao: "develop"
│   └── planejamento/                    só subpastas de equipe, nenhum arquivo solto
│       ├── cor/                         backlog.md · equipe.json · acordos.json · sprints/ · fatias/COR-FT-031-… · atas/COR-ATA-07-… …
│       └── pag/                         backlog.md · equipe.json · acordos.json · sprints/ · fatias/PAG-FT-031-… · atas/PAG-ATA-02-… …
├── .kiro/specs/cor-ft-031-<slug>/ · .kiro/specs/pag-ft-031-<slug>/
├── openspec/changes/cor-ft-031-<slug>/ · openspec/changes/pag-ft-031-<slug>/
└── .sabia/adr/COR-0007-<titulo>.md · .sabia/adr/PAG-0001-<titulo>.md

branches: develop (integração) · develop-cor · develop-pag · feature/COR-FT-031 · feature/PAG-FT-031
```

Regras da pasta: ou `.sabia/planejamento/` tem os arquivos de **uma** equipe, ou tem **só subpastas** de equipe,
nunca as duas coisas (o CLI recusa a mistura). Specs, ADRs, branches e worktrees não ganham subpasta: a sigla no nome
já os separa.

### 6.11 Migração

**De uma para várias equipes** (`sabia equipes adicionar <sigla>`): no primeiro acréscimo, o planejamento da equipe
que já existe desce para `.sabia/planejamento/<sigla>/` (um `git mv`, um commit, sem reescrever histórico; o
`git log --follow` acompanha), a chave `equipes` ganha a segunda equipe e a pasta dela nasce pelo template. Nenhum
id muda.

**Do Sabiá de hoje para o da sigla** (a equipe que já usa o Sabiá; acontece uma vez): `sabia equipes migrar <sigla>`
renomeia os ids nos arquivos do planejamento e das specs (`FT-031` → `COR-FT-031`), os nomes das fichas, épicos,
atas, pastas de spec e ADRs, e grava a tabela `id antigo → id novo` no commit. O que fica fora do repositório tem
passo próprio, com o "sim" da pessoa: branches abertas, títulos de IB e tarefa no EWM e as marcas `CT-nn` nos testes.

**Histórico do git (decisão de quem pede):** como hoje só uma equipe usa o Sabiá, a migração dela inclui também
reescrever as mensagens de commit do histórico com um rebase (`FT-031` → `COR-FT-031`), uma vez só. Depois disso não
sobra id sem sigla no projeto. Cuidados, porque é a única vez que o Sabiá admite reescrever a base:

- é uma operação **combinada e com todos parados**: MRs abertos mesclados ou fechados antes, ninguém com commit
  local por publicar;
- o push da base reescrita é com `--force-with-lease`, feito pela pessoa, fora dos agentes `sa-*` (que continuam
  proibidos de forçar push na base);
- depois, cada pessoa clona de novo (ou faz `git fetch` e `git reset --hard origin/<base>`) e apaga as worktrees de
  `.sabia/local/wt/`;
- os hashes citados em `status.md` e nos MRs antigos mudam: o commit de migração guarda a tabela
  `hash antigo → hash novo` ao lado de `id antigo → id novo`;
- as branches remotas antigas (`feature/FT-031`) são apagadas ou renomeadas no mesmo momento.

O `sabia equipes migrar` faz a parte dos arquivos e **imprime** o roteiro do rebase; quem executa o rebase e o push é
a pessoa.

### 6.12 ADRs dentro do `.sabia/`

Os ADRs saem de `docs/adr/` e vão para **`.sabia/adr/`**, ao lado do `glossario.md`: são documentos do Sabiá, um
conjunto só para o repositório (P6), e o Sabiá app os leva junto com o resto de `.sabia/`. Com a Q10, o nome fica
`.sabia/adr/<SIGLA>-NNNN-<titulo>.md`.

| Onde muda | Hoje |
|---|---|
| Padrão da chave `adr` do `agentes.json` | `"docs/adr"` (`skills/sa-setup/references/agentes.md:45`) |
| Wizard da setup (pergunta 5) | `docs/adr/` (`skills/sa-setup/references/wizard.md:293`) |
| Passo da setup | `fluxo/sa-setup/configurar/passos/glossario.md:2,13` |
| Passo que cria o ADR | `fluxo/sa-desenvolver/codificar/passos/as-built.md:10` (`docs/adr/NNNN-<titulo>.md`, NNNN = maior da pasta + 1) |
| Steering | `skills/sa-setup/assets/steering/sabia.md:53` |
| Guia | `skills/sabia/SKILL.md:157` |
| Testes | `cli/prova.test.mjs:61`, `cli/documentos.test.mjs:182` |

O caminho continua vindo da chave `adr`: o projeto que já tem ADRs em `docs/adr/` pode manter a chave apontando para
lá ou movê-los na migração (6.11), com `git mv`.

### 6.13 Glossário: escolha do projeto (Q13)

Hoje o ELM decide sozinho: com ELM, o glossário é o GL do DOORS e a `sa-setup` nem oferece o `glossario.md`
(`fluxo/sa-elm/setup/passos/gl.md`, `fluxo/sa-setup/configurar/passos/glossario.md`). Passa a ser uma **pergunta da
setup**, gravada na chave `glossario` do `agentes.json`:

| Valor de `glossario` | Quando | O que vale |
|---|---|---|
| `"doors"` | só com ELM | o GL do DOORS é o oficial; termo novo ou alterado entra nos artefatos afetados (`GL-<id>`) e vai ao DOORS pela `sa-especificar.elm` e pela `sa-elm.publicar`, como hoje |
| `".sabia/glossario.md"` | com ou sem ELM | o arquivo é o oficial; a entrevista grava o termo nele (template `sa-entrevistar/glossario.md`); **nenhum** artefato GL é criado em `elm/` nem publicado |
| `null` | com ou sem ELM | sem glossário |

Recomendação mostrada na pergunta: com ELM, `"doors"`; sem ELM, `".sabia/glossario.md"`.

| Onde muda | Hoje |
|---|---|
| `fluxo/sa-setup/configurar/passos/glossario.md` | oferece o arquivo só sem GL do DOORS; passa a perguntar sempre (com ELM, as duas opções) |
| `fluxo/sa-elm/setup/passos/gl.md` | anota que a setup não oferece o arquivo; passa só a dizer se a PA tem o tipo GL (a opção `"doors"` só aparece com ele) |
| `skills/sa-setup/references/agentes.md:44` · `wizard.md:292` | a chave `glossario` aceita `"doors"` |
| `fluxo/sa-entrevistar/entrevistar/passos/linguagem.md` | decide por "com ELM / sem ELM"; passa a decidir pela chave `glossario` |
| `fluxo/sa-prd/prd/passos/entender.md` · `escrever.md` e `sa-especificar.elm` | o tipo GL só entra nos artefatos com `glossario: "doors"` |
| `fluxo/sa-elm/publicar/passos/fonte.md` · `sa-elm.lint` | publicam e comparam o GL só com `"doors"`; com o arquivo, o lint compara os requisitos com o `glossario.md` |
| `skills/sa-setup/assets/steering/sabia.md:53` · `skills/sabia/SKILL.md:157` | o texto "GL no DOORS, onde há ELM" vira "o que a setup escolheu" |
| `cli/agentes.mjs` (validação) e o painel (aba Backlog, leitor do glossário) | aceitam `"doors"`; o leitor mostra o arquivo quando ele é o escolhido |

### 6.14 Impedimento entre equipes: o único ponto de junção (P5)

**Hoje:** o item impedido grava na coluna `motivo` do `backlog.md`
`<motivo> · por <externo: área ou nome | id | usuario> · desde … · até … · de <status anterior>`
(`skills/sa-triar/references/backlog.md:68-78`, `cli/acoes.mjs:300-312`). O `por` aceita **um** valor, e o Sabiá não
confere se o item que impede já foi resolvido: o painel só avisa pelo tempo (`impedimento_dias`) e pela data `até`
vencida (`cli/status.mjs:368-373`).

**Com o multiplanejamento:**

| Ponto | Como fica |
|---|---|
| Lista no `por` | O `por` passa a aceitar **vários** valores, separados por vírgula: `por PAG-FT-012, PAG-EP-03, externo: infra` |
| Item de outra equipe | Um id com a sigla de outra equipe é válido no `por`; a sigla diz em qual planejamento procurar. Ao impedir, o Sabiá confere que o id existe no backlog daquela equipe |
| De onde vem o estado do outro item | Do `backlog.md` da outra equipe **na branch base dela no remoto** (`git fetch` e `git show origin/<branch_base da equipe>:<planejamento dela>/backlog.md`), porque a cópia local da pasta da outra equipe pode estar velha ou nem existir na base da equipe ativa. O `status.mjs` já lê arquivos assim de outras branches (`cli/status.mjs:180-187`) |
| Revalidação | A cada montagem do painel (e na `sabia status`, na `sa-status.painel` e nas `pendencias`), cada id do `por` é conferido |
| Aviso: resolvido | Todos os itens do `por` concluídos (`concluida` · `concluido`) → aviso "impedimento resolvido: PAG-FT-012 concluída em 2026-12-10; pode liberar" |
| Aviso: parcial | Parte dos itens resolvida → o card mostra quais faltam |
| Aviso: cancelado | Item do `por` cancelado → aviso "PAG-FT-012 foi cancelada: reveja o impedimento" |
| Aviso: não achado | Id que não existe no backlog da equipe dele → aviso de atenção |
| Aviso: sem conferir | Sem acesso ao remoto (ou sem a branch da outra equipe) → "não deu para conferir o impedimento por PAG-FT-012", sem bloquear o painel |
| Liberar | **Continua com a pessoa**: o Sabiá avisa, não libera sozinho, e não grava nada no planejamento da outra equipe (P5) |
| Mesmo planejamento | A mesma revalidação vale para `por <id>` da própria equipe (hoje também não é conferido) |
| Multirrepositório | Sem diferença: todos os planejamentos ficam no repositório principal (R1) |

## 7. Impacto estimado

| Área | O que muda |
|---|---|
| CLI | `acoes.mjs`, `status.mjs`, `item.mjs`, `documentos.mjs`, `metricas.mjs`, `cerimonia.mjs`, `kanban.mjs`, `painel.mjs`, `telas.mjs`, `agentes.mjs`, `sabia.mjs` (novo `sabia equipes`); a resolução da equipe ativa num módulo novo (`equipes.mjs`) |
| Fluxos | cerca de 50 passos que citam `.sabia/planejamento` passam a dizer `<planejamento>` (6.0); `fluxo/cadastro.md` (id com sigla); `fluxo/commit-na-branch-base.md` (base da equipe); `sa-setup.configurar` (pergunta "mais de uma equipe?"); `sa-planejamento.inicial` (cria a pasta da equipe); `sa-planejamento.retrospectiva` (regras na pasta da equipe); `sa-elm.*` (time, categoria e iteração da equipe) |
| Templates e assets | `template/sa-planejamento/*`, `skills/sa-setup/assets/steering/sabia.md` (seção Equipes, sem as Regras aprendidas da equipe), `perfis.json` (bases em lista) |
| Schemas | A chave `equipes` na validação do `agentes.json` (`cli/agentes.mjs:19,417`); `equipe.schema.json` e `acordos.schema.json` sem mudança de forma |
| Testes | Casos de duas equipes em `acoes.test`, `status`/`item`, `metricas.test`, `agentes.test` (bases em lista), `prova.test` (nenhum `.sabia/planejamento` fixo fora da constante) |
| MCP `gitlabpr` | O projeto do GitLab em cada chamada (Q19, R5), em vez do `origin` do repositório aberto |
| Docs | README (tabela "O que a setup instala", "Onde as coisas moram"), `skills/sabia/SKILL.md`, ajuda do CLI |

## 8. Questões em aberto (decisão de quem pede)

| # | Questão | Recomendação |
|---|---|---|
| Q1 | ✅ **Decidido:** `<SIGLA>-<série>-<n>` (`COR-FT-031`), com sigla de **3 a 5 letras** | — |
| Q2 | ✅ **Decidido:** sim, **só no modo multiplanejamento**. As bases das equipes entregam por merge numa branch de integração única, que gera o binário de desenvolvimento; ela é a chave `integracao` do `agentes.json`. O Sabiá não grava nela nem cobra regra dela (P2). Na base da equipe continua valendo "nunca commit de merge", com **uma exceção**: o merge que vem da branch de integração (o *back-merge*, para a equipe receber o que as outras entregaram). Sem a chave `equipes`, a regra fica como hoje, sem exceção | — |
| Q2a | ✅ **Decidido:** o *back-merge* existe e **fica fora do fluxo do Sabiá**. É uma conversa livre: a pessoa, ou o agente a pedido dela, mescla a base da equipe na integração, e cada equipe atualiza a sua base a partir da integração. O Sabiá não tem skill nem passo para isso; ele só **tolera o resultado** (o commit de merge vindo da integração no histórico da base, Q2) | — |
| Q3 | ✅ **Decidido (P5):** não. Cada equipe tem os seus épicos, e uma fatia só aponta para um épico da mesma equipe | — |
| Q4 | ✅ **Decidido:** sem mudança. O bundle fica fora do git (no `.gitignore` ou fora do repositório), e a `sa-elm.baixar` já trata esse caso: "bundle no `.gitignore` → sem commit" (`fluxo/sa-elm/baixar/passos/baixar-bundle.md:17`). Cada máquina tem a sua cópia, sem conflito na integração. No modo multiplanejamento, a `sa-elm.setup` passa a recomendar o bundle fora do git | — |
| Q5 | ✅ **Decidido (P5):** as Regras aprendidas da retrospectiva são da equipe (`<planejamento>/regras-aprendidas.md`). O que já está no `sabia.md` fica como regra do repositório, e o revisor cobra as duas | — |
| Q6 | ✅ **Decidido (P6):** uma versão do Sabiá para todas as equipes. A atualização é do repositório, não de uma equipe: entra uma vez e chega às bases pelo caminho da integração (Q2a). O `sabia atualizar` avisa se a base atual está numa versão diferente da integração | — |
| Q7 | ✅ **Decidido:** cada equipe tem, no EWM, o seu time, as suas iterações (linha do tempo) e o seu backlog. O Sabiá guarda os quatro por equipe na chave `equipes` e usa os da equipe ativa em toda chamada ao EWM. O nome da iteração não precisa de sigla | — |
| Q8 | ✅ **Decidido (P5):** o Sabiá não move item entre equipes. Se for preciso, são duas operações independentes: cancelar num backlog e cadastrar no outro | — |
| Q9 | ✅ **Decidido (P5):** a Sustentação é por equipe, com a reserva de capacidade de cada uma | — |
| Q10 | ✅ **Decidido:** ADR com a sigla de quem o criou: `.sabia/adr/<SIGLA>-NNNN-<titulo>.md` (a pasta muda: 6.12), NNNN = maior da sigla + 1 (hoje: maior da pasta + 1, `fluxo/sa-desenvolver/codificar/passos/as-built.md:10`). O ADR continua sendo do repositório (P6); a sigla diz a origem, não o alcance. Glossário: um só, do repositório | — |
| Q11 | ✅ **Decidido:** sigla em todo projeto, mesmo com uma equipe (6.9). Com uma equipe, o planejamento fica direto em `.sabia/planejamento/`; com várias, uma subpasta por equipe (6.10). A equipe que já usa o Sabiá migra uma vez (6.11) | — |
| Q12 | ✅ **Decidido:** a skill lê o arquivo de Regras aprendidas da pasta da equipe (sem steering por equipe); as regras que já estão no `sabia.md` ficam lá, como regras do repositório. O revisor e o plano cobram as duas | — |
| Q13 | ✅ **Decidido:** onde mora o glossário é **escolha do projeto na `sa-setup`**, não uma consequência automática do ELM (6.13). Com ELM, o projeto escolhe entre o GL do DOORS e o `.sabia/glossario.md`; sem ELM, só o `.sabia/glossario.md` (ou nenhum). O arquivo é um só, do repositório, como os ADRs; qualquer equipe edita, e o conflito de texto se resolve na integração | — |
| Q14 | ✅ **Decidido:** a sigla é única **no repositório**. Unicidade na organização só quando existir o Sabiá app | — |
| Q15 | ✅ **Resolvida pela A1:** sem regras finas, não há `deny` de push nos agentes. A branch de integração e as bases ficam protegidas no GitLab (A2); a conversa da Q2a acontece com o "sim" da pessoa | — |
| Q16 | ✅ **Decidido:** na conversa, o agente pode aceitar o id curto (`FT-031`) desde que resolva a equipe ativa com segurança (`sabia equipe`); na dúvida, pergunta. Todo comando copiado do painel já vai com o id completo (`COR-FT-031`). Em arquivo, commit, branch e EWM, sempre o id completo | — |
| Q17 | ✅ **Resolvida pela A1:** um conjunto só de agentes para o repositório, sem branch base gravada; não colide entre as bases | — |
| Q18 | ✅ **Decidido:** o quadro é sempre de uma equipe. A visão consolidada não é um quadro: é um **roadmap completo**, só leitura, com as releases de todas as equipes | — |
| Q19 | ✅ **Decidido:** o MCP `gitlabpr` entra nesta entrega: passa a receber o projeto do GitLab em cada chamada | — |
| I1 | 🟡 Quando o impedimento é resolvido, o Sabiá só avisa (a pessoa libera) ou libera sozinho? | só avisa |
| I2 | 🟡 O quadro da equipe que impede mostra, só leitura, "este item impede COR-FT-031"? | sim, na página do item e como um selo discreto no card |
| I3 | 🟡 "Resolvido" é o item que impede estar `concluida`/`concluido`, ou precisa de algo além (MR mesclado na integração, release)? | `concluida`/`concluido` |

## 9. Fatiamento sugerido

| Fatia | Entrega | Resolve |
|---|---|---|
| 1 | Chave `equipes` no `agentes.json` (com sigla, também para uma equipe) + `npx sabia equipe` (6.4) + regex único de id com sigla; o projeto sem a chave continua lido como hoje até a migração | base de tudo |
| 2 | Cadastro e triagem com id `<SIGLA>-…` na pasta da equipe (CLI e `fluxo/cadastro.md`) | C1, C9, C10 |
| 3 | CLI lê a pasta da equipe: `status`, `metricas`, `cerimonia`, `item`, `documentos`; `--equipe`/`--todas` | C38, seção 4 |
| 4 | Painel: seletor de equipe, visão consolidada só leitura, `podeGravar` pela base da equipe | painel |
| 5 | Fluxos e templates com `<planejamento>`; `commit-na-branch-base` com a base da equipe e a trava da pasta (6.0) | C14 |
| 6 | Agentes com várias bases; `branch_base` sai do `agentes.json` | C16, C17 |
| 7 | Steering do multiplanejamento: seção Equipes gerada no `sabia.md`; Regras aprendidas por equipe | C18, C19, C20 |
| 8 | Nomes derivados do id: branch, spec, archive, `elm/` provisório, commit, marca de teste, worktree | C2–C8, C12, C13 |
| 9 | ELM por equipe: título, iteração, time/categoria, filtros de importar e conferir, horas | C29–C36 |
| 10 | `sabia equipes adicionar · migrar` + README e guia | 6.11, 6.10 |
| 11 | ADRs em `.sabia/adr/` com a sigla no nome (independente das outras; pode entrar a qualquer momento) | C24, Q10, 6.12 |
| 13 | Impedimento por lista de itens, inclusive de outras equipes, com a revalidação e os avisos no painel, na `sabia status` e na `sa-status` | P5, 6.14 |
| 12 | Glossário como escolha do projeto na setup (`"doors"` · `.sabia/glossario.md` · nenhum), com ou sem ELM (independente das outras) | Q13, 6.13 |


---

# Parte 2 — Multirrepositório (polirrepositório)

> Situação: análise com as questões R1 a R7 decididas. Mesma entrega da Parte 1.

## 10. Pedido

Algumas equipes não usam monorrepositório: os módulos, os pacotes e as bibliotecas do produto ficam em
**repositórios separados** (multirrepositório ou polirrepositório). O Sabiá precisa funcionar quando **um
planejamento cuida de vários repositórios**.

As duas demandas são o mesmo problema visto dos dois lados:

| Caso | Planejamentos | Repositórios |
|---|---|---|
| Hoje | 1 | 1 |
| Multiplanejamento (Parte 1) | N | 1 |
| Multirrepositório (Parte 2) | 1 | N |
| Os dois juntos | N | N (cada equipe cuida de alguns) |

Hoje o Sabiá supõe que **o planejamento e o código moram no mesmo repositório**. Separar "onde mora o planejamento" de
"onde mora o código" é a base comum das duas partes, e por isso faz sentido entregá-las juntas.

## 11. O que hoje supõe um repositório só

| Ponto | Hoje | No multirrepositório |
|---|---|---|
| Onde mora o `.sabia/` | na raiz do repositório do código | precisa de um lugar comum aos N repositórios |
| Branch do item | uma, `<prefixo><id>`, no repositório | uma por repositório tocado, com o mesmo nome |
| MR | um, com código, delta da spec, design e tasks | um por repositório tocado, mais o da spec |
| Spec da fatia | `.kiro/specs/…` ou `openspec/changes/…` no repositório do código | precisa de um repositório "dono" |
| `status.md` | uma branch e um MR | a lista de repositórios, com a branch, o MR e o estado de cada um |
| Comandos e backpressure | `## Comandos`, uma coluna por módulo, com comandos que rodam da raiz | o módulo vira repositório; o caminho de cada um muda |
| Encerrar | o MR mesclado → `concluida` | todos os MRs mesclados (a ordem é da equipe: R7) |
| Painel | acha o MR mesclado pela branch, num projeto do GitLab | consulta N projetos do GitLab |
| MCP `gitlabpr` | o projeto do `origin` | o projeto de cada repositório |
| Autopilot | uma worktree em `.sabia/local/wt/<id>` | uma worktree por repositório tocado |
| Marca `CT-nn` nos testes | no repositório do código | espalhada pelos repositórios; o `CT.csv` precisa saber de qual é cada teste |
| Agentes e permissões | caminhos e `git push` de um repositório | caminhos e pushes dos N repositórios |
| Toolkits | detectados pelo tipo do projeto | detectados por repositório (stacks diferentes) |
| Kiro e opencode | abrem o repositório | precisam abrir um lugar que enxergue todos os repositórios |

## 12. Proposta: o repositório principal

Um dos repositórios é o **principal**: ele guarda o `.sabia/` inteiro (`sabia.md`, configuração, planejamento, ADRs,
glossário, skills) e as specs das fatias. Pode ser **um repositório de produto, sem código, ou um dos repositórios de
código** (R1). A ferramenta (Kiro ou opencode) é aberta nele.

O `sabia.md` ganha a seção **Repositórios**: quais são, onde ficam na máquina e como acessá-los (R2). Segue o mesmo
padrão da seção Equipes (6.1): os dados ficam na chave `repositorios` do `agentes.json`, e o gerador imprime a tabela
no `sabia.md`, que é o que o agente lê.

**Exemplo 1 — o principal é um repositório de produto:**

```
produto/                                 ← repositório principal (sem código)
├── .sabia/
│   ├── sabia.md                         seções Equipes e Repositórios · Comandos: uma coluna por repositório
│   ├── config/agentes.json              equipes: […] · repositorios: […]
│   ├── planejamento/                    (ou planejamento/<sigla>/ com várias equipes)
│   └── adr/COR-0007-<titulo>.md
├── .agents/skills/ · .kiro/ · opencode.json
├── .kiro/specs/cor-ft-031-<slug>/       a spec mora no principal (R3)
└── repos/                               fora do git do principal (o caminho é o que o sabia.md disser)
    ├── backend/                         branch feature/COR-FT-031
    └── frontend/                        branch feature/COR-FT-031
```

**Exemplo 2 — o principal é o repositório do backend:**

```
backend/                                 ← repositório principal (com código)
├── .sabia/ · .agents/skills/ · .kiro/
├── .kiro/specs/cor-ft-031-<slug>/       a spec vai no MR do backend, na branch feature/COR-FT-031
├── src/ …
└── repos/frontend/                      fora do git do backend · branch feature/COR-FT-031
```

A configuração ganha a chave `repositorios`:

```json
{
  "repositorios": [
    { "nome": "backend",  "caminho": ".",              "remoto": "<url-git>", "principal": true },
    { "nome": "frontend", "caminho": "repos/frontend", "remoto": "<url-git>" }
  ]
}
```

E o gerador imprime no `sabia.md`:

```markdown
## Repositórios

O principal é `backend`: o `.sabia/`, o planejamento e as specs ficam nele. Os outros ficam no caminho abaixo, a partir
da raiz do principal; sem a pasta, rode `npx sabia repos clonar`. Todo comando de git de um repositório leva o
caminho dele (`git -C repos/frontend …`).

| Repositório | Caminho | Remoto | Branch base (por equipe) |
|---|---|---|---|
| backend (principal) | `.` | `<url-git>` | COR `develop-cor` · PAG `develop-pag` |
| frontend | `repos/frontend` | `<url-git>` | COR `develop-cor` · PAG `develop-pag` |
```

O monorrepositório de hoje é o caso de um repositório só, o principal (`caminho: "."`), e a seção sai do
`sabia.md`. Assim há um caminho só no código, como na Q11.

| Ponto | Como fica |
|---|---|
| Caminho na máquina (R2) | O caminho é relativo à raiz do principal e igual para todos. Quem tiver o repositório em outro lugar grava o seu em `.sabia/local/repositorios.json` (fora do git), que vale sobre o do `sabia.md` naquela máquina |
| Clonar | `npx sabia repos clonar` (ou `atualizar`) clona ou atualiza os repositórios da lista nos caminhos do `sabia.md` |
| Spec (R3) | Sempre no principal. Se o principal tem código, a spec vai na branch `<id>` dele, no mesmo MR do código. Se a fatia não toca o código do principal (ou o principal é de produto), o principal ganha a branch `<id>` só com a spec, e o MR dela |
| Item | A ficha (Artefatos afetados) e o `research.md` dizem quais repositórios a fatia toca; o `status.md` guarda a lista, com a branch e o MR de cada um |
| Iniciar | Cria a branch `<prefixo><id>` em cada repositório tocado, a partir da branch base da equipe naquele repositório |
| Codificar | Backpressure por repositório, com os comandos da coluna dele no `## Comandos` |
| MR (R4) | Um por repositório tocado, cada um com os links para os outros MRs do item e para a spec |
| Encerrar (R4) | O Sabiá acompanha **todos** os MRs do item: o item só fica `concluida`, e o archive da spec só acontece, com todos mesclados. A ordem dos merges é da equipe (R7) |
| Painel | O card mostra um MR por repositório; "mesclado" só com todos |
| GitLab (R5) | Todos os repositórios no mesmo GitLab (o mesmo servidor), com o mesmo token. O `gitlabpr` recebe o projeto em cada chamada, tirado do `remoto` do repositório |
| Várias equipes (R6) | Nenhuma equipe é dona de um repositório: **cada equipe tem a sua branch base em cada repositório** (`develop-cor` no backend e no frontend), e a fatia vertical atravessa os repositórios que precisar |
| Dependências entre pacotes (R7) | Fora do Sabiá: versão de biblioteca, publicação de pacote e ordem de merge são configuração da equipe (pipeline, build). O Sabiá só garante que todos os MRs do item foram mesclados |
| Id com sigla | Resolve a colisão de branch entre repositórios e equipes: `feature/COR-FT-031` é a mesma em todos |

Para a R6, a branch base sai da equipe e passa a valer por repositório. Na chave `equipes`, `branch_base` continua
sendo o padrão da equipe, e `branches_base` (opcional) troca o nome num repositório:

```json
{ "sigla": "COR", "branch_base": "develop-cor", "branches_base": { "frontend": "dev-cor" } }
```

## 13. Questões do multirrepositório

| # | Questão | Decisão |
|---|---|---|
| R1 | Onde mora o planejamento? | ✅ No **repositório principal**, que pode ser de produto ou de código |
| R2 | Como os repositórios ficam na máquina? | ✅ Descrito no `sabia.md` (seção Repositórios): onde fica cada um e como acessá-lo; caminho relativo ao principal, igual para todos, com exceção por máquina em `.sabia/local/` |
| R3 | Onde mora a spec da fatia? | ✅ No **repositório principal**, seja de produto ou de código |
| R4 | Fatia que toca vários repositórios? | ✅ Sim, é o normal (fatia vertical em backend e frontend). O Sabiá controla os vários MRs, em repositórios separados, e só dá a entrega por feita com todos mesclados |
| R5 | Mesmo servidor de git? | ✅ Sim: todos os repositórios no mesmo GitLab (o Sabiá usa só GitLab) |
| R6 | Várias equipes e vários repositórios? | ✅ A equipe não é dona de um repositório: tem uma branch base em cada repositório e faz fatias verticais que atravessam vários |
| R7 | Dependências e versões de pacotes entre repositórios? | ✅ Configuração da equipe, fora do Sabiá |

## 14. Uma entrega só

A base é comum às duas partes e entra primeiro: a sigla nos ids, a chave `equipes`, a chave `repositorios`, o comando
que resolve a equipe ativa e o regex único. Depois, as duas trilhas podem andar em paralelo:

| Trilha | Fatias |
|---|---|
| Base | sigla e regex · `equipes` · `repositorios` (um repositório só = o principal) · `sabia equipe` |
| Multiplanejamento | as fatias 2 a 11 da seção 9 |
| Multirrepositório | chave `repositorios` e seção Repositórios no `sabia.md` · `sabia repos clonar` · Comandos por repositório · branch base da equipe por repositório · branch e worktree por repositório · `status.md` com a lista · MR por repositório e o encerrar com todos mesclados · spec no principal · painel com N MRs · `gitlabpr` com o projeto por chamada · agentes com os caminhos e pushes dos repositórios |

A trilha do multirrepositório é a maior das duas, porque muda o ciclo de desenvolvimento (várias branches e MRs por
item), e não só onde as coisas moram.

---

# Parte 3 — Revisão das permissões dos agentes

> Situação: A1 a A4 decididas. Entra na mesma entrega, porque muda o gerador de agentes que as
> Partes 1 e 2 já iam mexer (C16, C17, Q15, Q17).

## 15. O que o Sabiá tem hoje

| Peça | Tamanho | O que faz |
|---|---|---|
| `skills/sa-setup/assets/agents/perfis.json` | 100 linhas | 2 modelos de permissão (`build`: 39 comandos negados, 5 com pergunta; `leitura`: 18 liberados, 14 negados), harness e segredos negados, regras do autopilot, liberações por agente |
| `cli/agentes.mjs` | 809 linhas | junta o `perfis.json` com o `agentes.json` e grava `.kiro/agents/*.json` e `.opencode/agents/*.md`, com os marcadores `{{BASE}}`, `{{PREFIXO_BRANCH}}`, `{{EXECUTAR}}`, `{{URL_TESTE}}` preenchidos |
| `cli/agentes.test.mjs` | 711 linhas | os testes do gerador |
| `skills/sa-setup/references/agentes.md` | 111 linhas | o esquema do `agentes.json` e das regras |
| Chave `elm.regras` | — | regras `allow`/`ask`/`deny` das tools do ELM, gravadas pela `sa-elm.setup` |

O que o próprio Sabiá já admite (`LACUNAS`, `cli/agentes.mjs`):

- **Kiro:** "sem regras por caminho, comando ou URL nos agentes: os limites vão no prompt". No Kiro, quase tudo já é
  **texto**: as regras finas só valem de fato no opencode.
- **opencode:** a negação do shell é por trecho do comando: `grep -r`, glob ou variável chegam a um `.env` sem citá-lo;
  e o autopilot roda com as permissões do supervisionado.

## 16. Como o mercado trata

| Framework ou ferramenta | Permissão por agente |
|---|---|
| **BMAD-METHOD** | Agentes em YAML por papel, sem campo de permissão; a permissão é do host ("host-managed: your tool supplies the model, permissions, command execution") |
| **GitHub Spec Kit** | Grava comandos e regras de contexto por agente; nenhuma permissão própria |
| **obra/superpowers** | Skills em Markdown e prioridade de instruções (AGENTS.md, CLAUDE.md, GEMINI.md acima das skills); sem regras de permissão próprias |
| **Agent Skills** (padrão das skills que o Sabiá já segue) | `allowed-tools` é opcional e **experimental**, e cada agente o trata de um jeito |
| **GitHub Copilot custom agents** | `.agent.md` com uma lista `tools` (capacidades); sem a lista, todas as ferramentas |
| **Claude Code subagents** | campo `tools` (capacidades) no frontmatter; o resto é a política de permissão da sessão |
| **Codex CLI** | `sandbox_mode` e `approval_policy` **da sessão** (`read-only`, `workspace-write`, `danger-full-access`), sem regra por agente no framework |
| **wshobson/agents** (multi-harness) | transpila uma definição só para cada harness e **descarta** o que o harness não tem (no Codex, tira o `tools`) |

O padrão do mercado:

1. **O agente é um Markdown** com nome, descrição, instruções e, no máximo, uma lista de capacidades (ler, editar,
   shell, MCP). Ninguém mantém regras por padrão de comando ou caminho no framework.
2. **A segurança forte é do harness** (sandbox e aprovação da sessão) **e do servidor** (branch protegida, MR com
   aprovação), e não do prompt nem de regras do framework.
3. Os frameworks que funcionam em vários harnesses ficam no **menor denominador comum** e descartam o resto.

## 17. Análise: o que cada regra protege e onde a proteção deveria morar

| O que o Sabiá protege hoje | Valor real | Onde é mais forte e portátil |
|---|---|---|
| Push, `--force` e merge na branch base; rebase interativo | **Alto** (irreversível) | **GitLab**: branch protegida (sem push direto, sem force push, merge só por MR com aprovação). Vale para pessoas e para qualquer harness |
| Merge do MR pelo agente | Alto | GitLab: aprovação obrigatória no MR; o MCP `gitlabpr` pede confirmação |
| Escrita no ELM (DOORS, EWM) | Alto | O próprio harness: tool de MCP não liberada pede confirmação por padrão em todos eles. Basta o Sabiá **não liberar** |
| Subagentes só leitura (pesquisador, revisor, verificador) | **Alto** e barato: sustenta "gerador ≠ avaliador" (fundamento 11) | Capacidade no frontmatter (`tools` só de leitura), que todo harness com subagente entende |
| Não ler segredos (`.env`, chaves) | Médio | Sandbox do harness e o `.gitignore`; a regra por caminho já vaza (`LACUNAS`) |
| Não editar o harness (`.kiro/agents`, `.sabia/config`) | Médio | Texto no prompt e revisão do MR (o diff aparece); o servidor não deixa passar sem aprovação |
| `curl` do verificador só nas URLs de teste | Baixo | Texto no prompt |
| Regras do autopilot (push só da própria branch, sem merge, sem ELM, sem `curl`) | Alto, mas só porque roda sem pessoa | Branch protegida + aprovação no MR (o dano possível fica na branch do item) + sandbox do harness (`workspace-write`, sem rede) |
| Comandos liberados para não perguntar (o `allow` do modelo `leitura`) | Conforto, não segurança | Configuração de quem usa, no harness |

Custo de manter: o gerador e os testes (~1.500 linhas), um tradutor por harness (hoje só Kiro e opencode), as
`LACUNAS` a explicar, e as colisões C16 e C17 do multiplanejamento: os agentes levam `{{BASE}}` gravado e por isso
colidem entre as bases das equipes.

## 18. Recomendação

**Tirar as regras finas e ficar com Markdown e capacidade.** Remover tudo, até a capacidade, não é o melhor: o
"só leitura" dos subagentes é a única regra barata, portátil e que sustenta um fundamento do Sabiá.

| Fica | Sai |
|---|---|
| Agente como **Markdown** (nome, descrição, prompt, skills) | `perfis.json` com os modelos `build` e `leitura`, as listas de comandos, caminhos e URLs |
| Uma capacidade por agente: **`leitura`** (pesquisador, revisor, verificador) ou **`escrita`** (desenvolvedor, especificador), traduzida para o campo de cada harness (`tools` no Kiro, Claude Code e Copilot; `permission.edit: deny` no opencode; descartada onde não existe) | Marcadores `{{BASE}}`, `{{PREFIXO_BRANCH}}`, `{{EXECUTAR}}`, `{{URL_TESTE}}` nos agentes |
| As **travas em texto** (`fluxo/travas.json`), no prompt e no `sabia.md`, como já é no Kiro | A chave `elm.regras` (as tools do ELM ficam no padrão do harness: pedem confirmação) |
| **Requisitos de servidor**, conferidos pela `sa-setup`: branch base protegida no GitLab, sem force push, merge só por MR com aprovação | As regras do autopilot por comando (ficam o texto, o sandbox do harness e a proteção do servidor) |
| Um guia curto por harness: "como rodar o autopilot no sandbox" e "o que liberar para perguntar menos" (opcional, da pessoa) | O `allow` de conforto (vai para o guia, como sugestão) |

Ganhos:

- **Portabilidade:** com o agente em Markdown e uma capacidade, gerar para Claude Code, Codex, Gemini, Cursor ou
  Copilot vira tradução de frontmatter, não um novo motor de regras.
- **Multiplanejamento e multirrepositório mais simples:** sem a branch base gravada nos agentes, C16, C17, Q15 e Q17
  deixam de existir. Os agentes são os mesmos em todas as bases e repositórios.
- **Proteção mais forte onde importa:** a branch protegida no GitLab vale para qualquer harness, qualquer modelo e
  qualquer pessoa. A regra no prompt, não.
- **Menos código:** o gerador encolhe para um tradutor de frontmatter; a maior parte das ~1.500 linhas sai.

Riscos e como ficam cobertos:

| Risco | Cobertura |
|---|---|
| O modelo desobedece o texto e roda algo que a regra negaria | O que é irreversível fica barrado no servidor; o resto aparece no diff do MR, que uma pessoa lê |
| Mais pedidos de permissão no dia a dia (o `allow` de conforto sai) | O guia por harness diz o que liberar; é escolha de quem usa |
| Projeto com GitLab sem permissão para proteger branch | A `sa-setup` avisa e registra; o Sabiá funciona, sem a garantia do servidor |
| Autopilot sem pessoa | Só roda com o sandbox do harness ligado e a base protegida; sem isso, a `sa-desenvolver` não oferece o autopilot |

## 19. Questões das permissões

| # | Questão | Recomendação |
|---|---|---|
| A1 | ✅ **Decidido:** Markdown + capacidade (`leitura` · `escrita`); saem as regras finas (comandos, caminhos, URLs, marcadores, `elm.regras`, regras do autopilot) | — |
| A2 | ✅ **Decidido:** a branch base protegida no GitLab (sem push direto, sem force push, merge só por MR com aprovação) é requisito conferido pela `sa-setup`; sem ela, aviso e o autopilot desligado | — |
| A3 | ✅ **Decidido:** o autopilot só roda com o sandbox do harness ligado | — |
| A4 | ✅ **Decidido:** só Kiro e opencode, nesta entrega e sem plano de outros harnesses por ora. O formato em Markdown + capacidade continua sendo o que facilitaria, se um dia entrar | — |

Fontes da seção 16: [BMAD (BMAD+, host-managed)](https://cdn.jsdelivr.net/npm/bmad-plus@0.22.0/README.md) ·
[BMAD agents](https://www.mintlify.com/bmad-code-org/BMAD-METHOD/reference/agents/overview) ·
[Spec Kit](https://github.github.com/spec-kit/) ·
[Agent Skills, especificação](https://agentskills.io/specification.md) ·
[GitHub Copilot custom agents](https://docs.github.com/en/copilot/reference/custom-agents-configuration) ·
[Codex, configuração](https://developers.openai.com/codex/config-reference) ·
[Codex, sandbox](https://developers.openai.com/codex/concepts/sandboxing) ·
[wshobson/agents](https://raw.githubusercontent.com/wshobson/agents/HEAD/AGENTS.md) ·
[superpowers (Marc Nuri)](https://blog.marcnuri.com/superpowers-claude-code-skills-framework).
