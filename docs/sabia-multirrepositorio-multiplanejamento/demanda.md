# Sabiá multirrepositório e multiplanejamento

> Demanda em planejamento. Todas as decisões estão tomadas. Nada foi implementado.
> Base: Sabiá 2.4.2. O plano de entrega (fatias, critérios de aceite, versões) está em
> [plano.md](plano.md).

## Sumário

1. [Resumo](#1-resumo)
2. [Premissas](#2-premissas)
3. [Fora de escopo](#3-fora-de-escopo)
4. [Conceitos](#4-conceitos)
5. [Estrutura de diretórios](#5-estrutura-de-diretórios)
6. [Como cada parte do Sabiá muda](#6-como-cada-parte-do-sabiá-muda)
7. [Migração](#7-migração)
8. [Decisões](#8-decisões)
9. [Questões em aberto](#9-questões-em-aberto)
10. [Fatiamento](#10-fatiamento)
11. [Impacto nos arquivos](#11-impacto-nos-arquivos)
- [Apêndice A — Diagnóstico do Sabiá de hoje](#apêndice-a--diagnóstico-do-sabiá-de-hoje)
- [Apêndice B — Mapa de colisões](#apêndice-b--mapa-de-colisões)
- [Apêndice C — Permissões: hoje, mercado e análise](#apêndice-c--permissões-hoje-mercado-e-análise)

## 1. Resumo

Hoje o Sabiá supõe **um planejamento e um repositório**: o `.sabia/` mora no repositório do código, com um backlog,
uma branch base e ids como `FT-031`. Esta demanda separa "onde mora o planejamento" de "onde mora o código" para
atender dois casos:

| Caso | Planejamentos | Repositórios | Exemplo |
|---|---|---|---|
| Hoje | 1 | 1 | uma equipe, um monorrepositório |
| **Multiplanejamento** | N | 1 | várias equipes no mesmo repositório, cada uma com o seu backlog e a sua branch base |
| **Multirrepositório** | 1 | N | backend e frontend em repositórios separados; a fatia vertical atravessa os dois |
| Os dois juntos | N | N | cada equipe tem a sua branch base em cada repositório |

Entram na mesma entrega, porque mexem nas mesmas peças:

- **Sigla em todo id**, mesmo com uma equipe: `COR-FT-031` (prepara o Sabiá app e evita migração futura).
- **Agentes em Markdown + capacidade**, sem as regras finas de permissão; a proteção forte vai para o GitLab.
- **ADRs e glossário dentro do `.sabia/`**, com o glossário como escolha do projeto.
- **Impedimento entre equipes**, a única ligação entre planejamentos.

## 2. Premissas

| # | Premissa |
|---|---|
| P1 | Um produto pode estar num repositório ou em vários. Cada equipe tem a sua **branch base em cada repositório** (ex.: `develop-cor`). |
| P2 | A branch de integração, que recebe o merge das bases das equipes e gera o binário de desenvolvimento, **não é escopo do Sabiá**: quem mescla, quando e como resolve o conflito de código. |
| P3 | O ELM (DOORS Next e EWM) é **um só para todas as equipes** e fica fora do git. |
| P4 | O projeto que já usa o Sabiá (hoje, só a PAB) passa para o formato novo no **`sabia atualizar` para a 3.0.0**: a sigla da equipe é obrigatória, e todos os ids do projeto passam a ter a sigla. O Sabiá não faz a troca: gera a orientação para o agente com tudo que precisa mudar, e a equipe decide quando e como (seção 7). |
| P5 | **Cada planejamento é independente.** Nenhum item, épico, sprint, regra ou fila liga uma equipe a outra. **Única exceção: o impedimento** (6.5). Planejar integração entre itens de equipes diferentes fica para uma versão futura. |
| P6 | **Só o planejamento muda por equipe.** O resto é um só: versão do Sabiá, skills, agentes, MCPs, customização, `sabia.md`, configuração, ADRs, glossário e ELM. |
| P7 | **Preparar o Sabiá app.** Os documentos do Sabiá vão, no futuro, para um aplicativo: todos moram em `.sabia/`, e todo id é único com a sigla. |

## 3. Fora de escopo

- A estratégia de integração: merge das bases na integração, *back-merge* da integração nas bases, release (P2, Q2a).
- Ligação entre planejamentos além do impedimento: épico com fatias de várias equipes, dependência planejada, item
  que muda de equipe, fila comum, portfólio acima das equipes (P5).
- Dependências e versões de pacotes entre repositórios: são configuração da equipe (R7).
- Outros harnesses além de Kiro e opencode (A4).
- Sigla única na organização: só quando existir o Sabiá app (Q14).

## 4. Conceitos

### 4.1 Equipe e sigla

Cada planejamento é de uma **equipe**, com uma **sigla** de **3 a 5 letras** maiúsculas, única no repositório
(`COR`, `PAG`, `CADAS`). Todo projeto tem ao menos uma equipe, e portanto uma sigla (Q11). **A sigla é para sempre**:
ela entra em branch, commit, título no EWM e teste, e a troca não é suportada; a setup avisa isso ao pedir.

### 4.2 Id com a sigla

`<SIGLA>-<série>-<n>`: `COR-FT-031`, `COR-EP-04`, `PAG-AT-012`. A série e a numeração continuam por backlog. Tudo o
que deriva do id ganha a sigla:

| Derivado | Fica |
|---|---|
| Branch | `feature/COR-FT-031` (a mesma em todos os repositórios tocados) |
| Spec | `.kiro/specs/cor-ft-031-<slug>/` · `openspec/changes/cor-ft-031-<slug>/` · archive `<data>-cor-ft-031-<slug>/` |
| `elm/` provisório | `COR-FT031-01-HF-<slug>.md` · id provisório `HF-COR-FT-01` |
| Commit e MR | `feat(COR-FT-031): …` |
| Marca no teste | `COR-FT-031 CT-01` |
| EWM | `[COR-FT-031] <título>` · `[DEV] COR-FT-031 <título>` |
| Worktree | `.sabia/local/wt/COR-FT-031/` |
| ADR · ata | `.sabia/adr/COR-0007-<titulo>.md` · `atas/COR-ATA-07-<data>-<assunto>.md` |
| Regras aprendidas | `origem COR-FT-031` |

Regex único, numa constante só (hoje são 5 diferentes, Apêndice A): `^(?:[A-Z]{3,5}-)?[A-Z]{2,3}-\d{1,5}$`. A sigla
é opcional na leitura só enquanto a migração do projeto não terminou (seção 7): a chave `ids_com_sigla` do
`agentes.json` vale para o projeto todo, é `true` obrigatório nos projetos novos e fica `false` no projeto que veio
do Sabiá 2 até a troca dos ids ser concluída. Com `false`, os ids antigos (`FT-031`) são lidos como da única equipe
do projeto; todo id novo já nasce com a sigla e continua a numeração da série (`FT-031` → `PAB-FT-032`). Com `true`,
o regex exige a sigla.

**Na conversa** (Q16), o agente pode aceitar o id curto (`FT-031`) quando resolve a equipe ativa com segurança; na
dúvida, pergunta. Todo comando copiado do painel já vai com o id completo. Em arquivo, commit, branch e EWM, sempre o
id completo.

### 4.3 Repositório principal

Um dos repositórios é o **principal**: guarda o `.sabia/` inteiro e as specs das fatias, e é onde o Kiro ou o
opencode é aberto. Pode ser **um repositório de produto, sem código, ou um dos repositórios de código** (R1). No
monorrepositório, o principal é o próprio repositório.

### 4.4 Equipe ativa

Toda leitura ou escrita de planejamento vai na pasta da **equipe ativa**. Quem decide é o comando `npx sabia equipe`,
de forma determinística, e não o modelo. A ordem:

1. a opção `--equipe <sigla>`, quando dada;
2. o **id** citado no pedido, ou o da branch de trabalho atual (`feature/COR-FT-031` → `COR`);
3. a **branch atual** igual à branch base de uma equipe;
4. o **usuário do git** presente em um só `equipe.json`;
5. com uma equipe só, ela;
6. senão, **pergunta** (nunca escolhe calado).

O comando imprime a sigla, a pasta de planejamento, a branch base em cada repositório e o padrão de id (`--json` para
scripts).

### 4.5 Configuração

Os dados ficam no `.sabia/config/agentes.json`, igual em todas as bases e repositórios (não colide na integração). A
`branch_base` e o `produto` saem da raiz:

```json
{
  "equipes": [
    { "sigla": "COR", "nome": "Core", "planejamento": ".sabia/planejamento/cor",
      "branch_base": "develop-cor", "branches_base": { "frontend": "dev-cor" } },
    { "sigla": "PAG", "nome": "Pagamentos", "planejamento": ".sabia/planejamento/pag",
      "branch_base": "develop-pag" }
  ],
  "integracao": "develop",
  "repositorios": [
    { "nome": "backend",  "caminho": ".",              "remoto": "<url-git>", "principal": true },
    { "nome": "frontend", "caminho": "repos/frontend", "remoto": "<url-git>" }
  ],
  "glossario": "doors",
  "adr": ".sabia/adr",
  "ids_com_sigla": true
}
```

| Chave | Regra |
|---|---|
| `equipes` | obrigatória, uma ou mais. Com uma equipe, `planejamento` é `.sabia/planejamento` |
| `equipes[].branch_base` · `branches_base` | a base da equipe; `branches_base` troca o nome num repositório (R6) |
| `integracao` | só é aceita com **duas equipes ou mais** (Q2) |
| `repositorios` | opcional; sem ela, um repositório só, o principal (`caminho: "."`) |
| `glossario` | `"doors"` (só com ELM) · `".sabia/glossario.md"` · `null` — escolha do projeto (Q13) |
| `adr` | padrão `.sabia/adr` |
| `ids_com_sigla` | do projeto, vale para todas as equipes. `true` obrigatório em projeto novo; `false` só no projeto que veio do Sabiá 2, até a migração terminar (seção 7). Quem vira para `true` é a equipe, à mão, até o M4; depois, a verificação da fatia 20 |

### 4.6 O `sabia.md` como steering

O `.sabia/sabia.md` continua **um só** e o ponteiro do Kiro (`.kiro/steering/sabia.md`, `inclusion: always`) não
muda. Ele ganha duas seções, impressas pelo gerador a partir do `agentes.json` (o mesmo padrão das tabelas de toolkit
de hoje):

```markdown
## Equipes

Antes de ler ou gravar planejamento, rode `npx sabia equipe` e use a pasta que ele devolve como `<planejamento>`.
Não grave na pasta de outra equipe. Sem resposta do comando, pergunte qual equipe.

| Sigla | Equipe | Pasta (`<planejamento>`) | Branch base | Id |
|---|---|---|---|---|
| COR | Core | `.sabia/planejamento/cor` | `develop-cor` | `COR-FT-nnn` |
| PAG | Pagamentos | `.sabia/planejamento/pag` | `develop-pag` | `PAG-FT-nnn` |

## Repositórios

O principal é `backend`: o `.sabia/`, o planejamento e as specs ficam nele. Os outros ficam no caminho abaixo, a partir
da raiz do principal; sem a pasta, rode `npx sabia repos clonar`. Todo comando de git de um repositório leva o
caminho dele (`git -C repos/frontend …`).

| Repositório | Caminho | Remoto | Branch base (por equipe) |
|---|---|---|---|
| backend (principal) | `.` | `<url-git>` | COR `develop-cor` · PAG `develop-pag` |
| frontend | `repos/frontend` | `<url-git>` | COR `dev-cor` · PAG `develop-pag` |
```

Com uma equipe, a seção Equipes tem uma linha; com um repositório, a seção Repositórios sai.

O texto do steering sozinho não garante a pasta certa. Por isso há três travas:

1. **A equipe ativa vem do CLI** (`npx sabia equipe`), não da inferência do modelo.
2. **Os passos usam o marcador `<planejamento>`** em vez de `.sabia/planejamento/…`, com uma linha no topo: "é a
   pasta da equipe ativa (`npx sabia equipe`)". As skills são compiladas uma vez por repositório, por isso o marcador
   se resolve no uso.
3. **O commit confere a pasta**: o `commit-na-branch-base` recusa arquivo do `<planejamento>` de outra equipe.

## 5. Estrutura de diretórios

### 5.1 Uma equipe, um repositório

O planejamento fica direto em `.sabia/planejamento/`, **sem subpasta**. Mesmo assim, itens, artefatos, commits,
branches, specs e ADRs já levam a sigla, e por isso a entrada de outra equipe não renomeia nada.

```
<repositório>/
├── .sabia/
│   ├── sabia.md                         steering; seção Equipes com 1 linha
│   ├── instalacao.json
│   ├── config/
│   │   ├── agentes.json                 equipes: [{ sigla: "COR", planejamento: ".sabia/planejamento", branch_base: "develop" }]
│   │   └── elm/pa_<nome>.json
│   ├── adr/COR-0007-<titulo>.md
│   ├── glossario.md                     só com glossario: ".sabia/glossario.md"
│   ├── creditos/<usuario>.csv
│   ├── local/                           fora do git: wt/COR-FT-031/ · loop-COR-FT-031.md · reunioes/ · repositorios.json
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
│   ├── agents/sa-*.json                 Markdown + capacidade (6.8)
│   └── specs/cor-ft-031-<slug>/         status.md · research.md · … · CT.csv · elm/
└── openspec/changes/cor-ft-031-<slug>/  (archive/2026-12-16-cor-ft-031-<slug>/)

branches: develop · feature/COR-FT-031 · bugfix/COR-FT-032 · hotfix/COR-FT-033
```

### 5.2 Várias equipes, um repositório

Muda só o que está em `planejamento/`:

```
<repositório>/
├── .sabia/
│   ├── sabia.md                         seção Equipes com 2 linhas
│   ├── config/agentes.json              equipes: COR → planejamento/cor · develop-cor
│   │                                             PAG → planejamento/pag · develop-pag
│   │                                    integracao: "develop"
│   ├── adr/COR-0007-<titulo>.md · adr/PAG-0001-<titulo>.md
│   └── planejamento/                    só subpastas de equipe, nenhum arquivo solto
│       ├── cor/                         backlog.md · equipe.json · regras-aprendidas.md · fatias/COR-FT-031-… …
│       └── pag/                         backlog.md · equipe.json · regras-aprendidas.md · fatias/PAG-FT-031-… …
├── .kiro/specs/cor-ft-031-<slug>/ · .kiro/specs/pag-ft-031-<slug>/
└── openspec/changes/cor-ft-031-<slug>/ · openspec/changes/pag-ft-031-<slug>/

branches: develop (integração) · develop-cor · develop-pag · feature/COR-FT-031 · feature/PAG-FT-031
```

Regra da pasta: ou `.sabia/planejamento/` tem os arquivos de **uma** equipe, ou **só subpastas** de equipe, nunca as
duas coisas (o CLI recusa a mistura). Specs, ADRs, branches e worktrees não ganham subpasta: a sigla no nome os separa.

### 5.3 Multirrepositório — o principal é de produto

```
produto/                                 ← repositório principal (sem código)
├── .sabia/ · .agents/skills/ · .kiro/ · opencode.json
├── .kiro/specs/cor-ft-031-<slug>/       a spec mora no principal (R3), com branch e MR próprios
└── repos/                               fora do git do principal (o caminho é o que o sabia.md disser)
    ├── backend/                         repositório próprio · branch feature/COR-FT-031
    └── frontend/                        repositório próprio · branch feature/COR-FT-031
```

### 5.4 Multirrepositório — o principal é de código

```
backend/                                 ← repositório principal (com código)
├── .sabia/ · .agents/skills/ · .kiro/
├── .kiro/specs/cor-ft-031-<slug>/       a spec vai no MR do backend, na branch feature/COR-FT-031
├── src/ …
└── repos/frontend/                      fora do git do backend · branch feature/COR-FT-031
```

Os outros repositórios funcionam melhor **dentro** da pasta do principal: lado a lado (`../frontend`), o Kiro e o
opencode pedem permissão a cada acesso fora da pasta aberta. O caminho é relativo ao principal e igual para todos;
quem o tiver em outro lugar grava o seu em `.sabia/local/repositorios.json` (fora do git), que vale naquela máquina.

## 6. Como cada parte do Sabiá muda

### 6.1 Planejamento e fluxos

| Ponto | Como fica |
|---|---|
| Pasta | Todos os passos usam `<planejamento>` (4.6); o CLI lê a pasta da equipe ativa |
| Cadastro e triagem | O próximo id é o da série na pasta da equipe, com a sigla; `pai` só aceita épico da mesma equipe (Q3) |
| Épicos, fatias, sprints, acordos, roadmap, histórico | Por equipe, na pasta dela (P5) |
| Sustentação | Por equipe, com a reserva de capacidade de cada uma (Q9) |
| Item que muda de equipe | O Sabiá não move: cancelar num backlog e cadastrar no outro (Q8) |
| Regras aprendidas | A retrospectiva grava em `<planejamento>/regras-aprendidas.md`; a skill lê o arquivo (sem steering por equipe); as que já estão no `sabia.md` ficam lá, como regras do repositório; o revisor e o plano cobram as duas (Q5, Q12) |
| Pessoa em duas equipes | Está em cada `equipe.json`, com os papéis de cada uma; a equipe ativa diz qual vale |
| Créditos | `.sabia/creditos/<usuario>.csv` ganha a coluna `equipe` (o `merge=union` já evita o conflito de linhas) |

### 6.2 Git: branches, base, integração e proteção

| Ponto | Como fica |
|---|---|
| Branch de trabalho | `<prefixo><SIGLA>-<série>-<n>`, igual em todos os repositórios tocados |
| Branch base | Uma por equipe em cada repositório (`branch_base`, com `branches_base` por repositório: R6) |
| Commit direto na base | Na base da equipe ativa, só com arquivos do `<planejamento>` dela (trava 3 da 4.6) |
| "A base nunca ganha commit de merge" | Continua valendo. **Exceção, só com `integracao` (duas equipes ou mais):** o merge cujo segundo pai vem de `origin/<integracao>` (o *back-merge*). O commit local continua indo por `git rebase origin/<base>`, por cima dele (Q2) |
| Ida para a integração e volta para a base | **Fora do fluxo do Sabiá**: uma conversa livre, em que a pessoa, ou o agente a pedido dela, mescla a base na integração e cada equipe atualiza a sua base a partir da integração. O Sabiá só tolera o resultado (Q2a) |
| Proteção | **Requisito conferido pela `sa-setup` no GitLab** (A2): branches base e de integração protegidas, sem push direto, sem force push, merge só por MR com aprovação. Sem ela, a setup avisa e o autopilot fica desligado |
| GitLab | Todos os repositórios no mesmo GitLab (R5) |

### 6.3 Spec, ADR e glossário

**Spec da fatia** — sempre no repositório principal (R3). Se o principal tem código, a spec vai na branch `<id>`
dele, no mesmo MR do código. Se a fatia não toca o código do principal, ou o principal é de produto, ele ganha a
branch `<id>` só com a spec, e o MR dela. A especificação vigente (`openspec/specs/`) é uma só; deltas de equipes
diferentes no mesmo requisito são conflito de conteúdo, resolvido na integração como o de código.

**ADRs** — saem de `docs/adr/` e vão para **`.sabia/adr/`**, com a sigla de quem os criou:
`.sabia/adr/<SIGLA>-NNNN-<titulo>.md`, NNNN = maior da sigla + 1 (Q10). O ADR continua sendo do repositório (P6); a
sigla diz a origem, não o alcance.

**Glossário** — onde mora é **escolha do projeto na `sa-setup`**, e não uma consequência do ELM (Q13):

| `glossario` | Quando | O que vale |
|---|---|---|
| `"doors"` | só com ELM | o GL do DOORS é o oficial; termo novo ou alterado entra nos artefatos afetados (`GL-<id>`) e vai ao DOORS, como hoje |
| `".sabia/glossario.md"` | com ou sem ELM | o arquivo é o oficial, um só do repositório; a entrevista grava nele; **nenhum** artefato GL é criado em `elm/` nem publicado |
| `null` | com ou sem ELM | sem glossário |

A pergunta recomenda `"doors"` com ELM e o arquivo sem ELM. Qualquer equipe edita o arquivo; o conflito de texto se
resolve na integração.

### 6.4 Ciclo de desenvolvimento no multirrepositório

| Ponto | Como fica |
|---|---|
| Clonar | `npx sabia repos clonar` (ou `atualizar`) clona ou atualiza os repositórios da lista nos caminhos do `sabia.md` |
| Quais repositórios | A ficha (Artefatos afetados) e o `research.md` dizem quais a fatia toca; o `status.md` guarda a lista, com a branch e o MR de cada um. Fatia que toca vários é o normal (R4) |
| Iniciar | Cria a branch `<prefixo><id>` em cada repositório tocado, a partir da base da equipe naquele repositório |
| Codificar | Backpressure por repositório: o `## Comandos` tem uma coluna por repositório (ou módulo dele) |
| Autopilot | Uma worktree por repositório tocado (`.sabia/local/wt/<id>/<repositório>`), com o sandbox do harness ligado (A3) |
| MR | Um por repositório tocado, cada um com os links para os outros MRs do item e para a spec |
| Encerrar | O Sabiá acompanha **todos** os MRs do item: o item só fica `concluida`, e o archive da spec só acontece, com todos mesclados. A ordem dos merges é da equipe (R7) |

### 6.5 Impedimento entre equipes (a única junção: P5)

Hoje a coluna `motivo` do item impedido aceita **um** `por` (`externo`, id ou usuário), e o Sabiá não confere se o
item que impede foi resolvido: só avisa pelo tempo e pela data `até` vencida.

| Ponto | Como fica |
|---|---|
| Lista no `por` | Vários valores, separados por vírgula: `por PAG-FT-012, PAG-EP-03, externo: infra` |
| Item de outra equipe | Válido; a sigla diz em qual planejamento procurar. Ao impedir, o Sabiá confere que o id existe lá |
| De onde vem o estado | Do `backlog.md` da outra equipe **na branch base dela no remoto** (`git fetch` e `git show origin/<base dela>:<planejamento dela>/backlog.md`): a cópia local pode estar velha ou nem existir |
| Revalidação | A cada montagem do painel, na `sabia status`, na `sa-status.painel` e nas `pendencias` |
| Resolvido | O item que impede está `concluida` (fatia, bug) ou `concluido` (épico); nada além disso (I3) |
| Avisos | **resolvido** (todos concluídos: "pode liberar") · **parcial** (quais faltam) · **cancelado** ("reveja o impedimento") · **não achado** · **sem conferir** (sem acesso ao remoto; não trava o painel) |
| Mesma equipe | A revalidação vale também para `por <id>` da própria equipe |
| Liberar | O Sabiá **só avisa**; quem libera é a pessoa (I1) |
| Na equipe que impede | Só um **aviso**, no card e na página do item que impede: "PAG-FT-012 foi citada como impedimento de COR-FT-031". Lido do backlog da equipe impedida no remoto, como na revalidação (I2) |
| O que o Sabiá não faz | Não grava nada no planejamento da outra equipe (P5) |

### 6.6 CLI

| Comando | Como fica |
|---|---|
| `sabia equipe` (novo) | Resolve a equipe ativa (4.4) e imprime sigla, pasta, bases e padrão de id; `--json` |
| `sabia equipes` (novo) | `listar` · `adicionar <sigla>` (cria a pasta pelo template, a entrada em `equipes`, regera agentes e `sabia.md`; na segunda equipe, desce a primeira para a subpasta; com `ids_com_sigla: false`, recusa e pede que a migração seja concluída antes (não existe legado com várias equipes)) |
| `sabia repos` (novo) | `clonar` · `atualizar` · `listar` |
| `sabia status` · `sabia metricas` | `--equipe <sigla>` (padrão: a ativa) e `--todas` (por equipe, lado a lado; sem somar vazão de equipes diferentes) |
| Review e retrospectiva | Por equipe: sprints, acordos, reserva e histórico da pasta dela |
| `sabia agentes gerar` | Gera os agentes em Markdown + capacidade (6.8) e as seções Equipes e Repositórios do `sabia.md` |
| `sabia instalar` · `atualizar` | Uma versão do Sabiá para o repositório (Q6); `atualizar` avisa quando a base atual está numa versão diferente da integração; na passagem para a 3.0.0, cadastra a sigla e gera a orientação da migração (seção 7) |
| Leitura de arquivos | Nenhum `.sabia/planejamento` fixo no código: tudo pela pasta da equipe ativa |

### 6.7 Painel

| Ponto | Como fica |
|---|---|
| Seletor de equipe | No topo (rota `/<sigla>/…`; `/item/<id>` resolve pela sigla). Abre na equipe ativa |
| Quadro | Sempre de **uma** equipe. Grava só na base da equipe exibida; fora dela, o motivo diz qual é a base certa |
| Visão consolidada | **Roadmap de todas as equipes**, só leitura: as releases de cada equipe numa linha do tempo, com o avanço (Q18). Não é um quadro |
| Comandos copiados | Sempre com o id completo (Q16) |
| Multirrepositório | O card e a página do item mostram um MR por repositório; "mesclado" só com todos |
| Impedimento | Os avisos da 6.5 no card e na página do item, na equipe impedida e na que impede |
| Glossário | O leitor mostra o arquivo quando ele é o escolhido (6.3) |
| Migração pendente | Com `ids_com_sigla: false`, um aviso no topo aponta para `.sabia/migracao-v3.md`; o resto funciona normalmente |

### 6.8 Agentes e permissões

Detalhes da análise no Apêndice C.

| Fica | Sai |
|---|---|
| Agente em **Markdown** (nome, descrição, prompt, skills) | `perfis.json` com os modelos `build` e `leitura` e as listas de comandos, caminhos e URLs |
| Uma **capacidade** por agente: `leitura` (pesquisador, revisor, verificador) ou `escrita` (desenvolvedor, especificador), traduzida para Kiro (`tools`) e opencode (`permission.edit: deny`) (A1) | Os marcadores `{{BASE}}`, `{{PREFIXO_BRANCH}}`, `{{EXECUTAR}}`, `{{URL_TESTE}}` nas regras |
| As travas em texto (`fluxo/travas.json`), no prompt e no `sabia.md` | A chave `elm.regras` (as tools do ELM ficam no padrão do harness: pedem confirmação) |
| A proteção no GitLab, conferida pela setup (A2) | As regras do autopilot por comando |
| O autopilot só com o sandbox do harness ligado (A3) | O `allow` de conforto (vira sugestão num guia curto por harness) |
| Só Kiro e opencode (A4) | — |

Consequência para o multiplanejamento e o multirrepositório: os agentes não levam branch base nem caminho, então são
**um conjunto só**, igual em todas as bases e repositórios (Q15, Q17).

### 6.9 ELM

| Ponto | Como fica |
|---|---|
| PA | `pa_<nome>.json` continua um só (P3) |
| Por equipe | Time, categoria (`filedAgainst`), backlog e iterações ficam no `pa`, em `ccm.equipes.<sigla>`, com uma ou com várias equipes; a linha do tempo é a do backlog (decidido na F12). São preenchidos pela `sa-elm.setup` uma vez por equipe (Q7) |
| IB e tarefa | Título com o id completo: `[COR-FT-031] …` · `[DEV] COR-FT-031 …` |
| Iteração | `Sprint <nn>` na linha do tempo da equipe, sem sigla no nome (Q7) |
| IB novo | Na iteração de backlog da equipe |
| Importar e conferir | Pelo backlog e pelo time da equipe ativa |
| Publicar no DOORS | Sem mudança de regra (a versão de referência já trata a concorrência); a mensagem cita a equipe |
| Horas e relatórios | Recorte por equipe |
| Bundle | Fora do git, uma cópia por máquina, sem mudança (Q4); a `sa-elm.setup` recomenda o bundle fora do git |
| GL | Só com `glossario: "doors"` (6.3) |

### 6.10 MCP `gitlabpr`

Entra nesta entrega (Q19): passa a receber o projeto do GitLab em cada chamada, tirado do `remoto` do repositório, em
vez de usar o `origin` do repositório aberto. Um token para todos, porque todos os repositórios estão no mesmo GitLab
(R5).

## 7. Migração

**Do Sabiá de hoje para o formato novo**, no `sabia atualizar` que leva o projeto à 3.0.0 (hoje, só a PAB usa o
Sabiá). Não existe legado com várias equipes: o projeto que vem do Sabiá 2 tem uma equipe só. Projeto sem a chave
`equipes`:

1. **A sigla é obrigatória.** O comando pede a sigla da equipe (3 a 5 letras) e não segue sem ela; com `-y`, exige
   `--sigla <SIGLA>`. Cria a chave `equipes` com ela e `"ids_com_sigla": false`; o planejamento continua em
   `.sabia/planejamento/`. Move os ADRs para `.sabia/adr/` e as Regras aprendidas da retrospectiva para
   `regras-aprendidas.md`; passa o time, o backlog e as iterações do `pa` do ELM para `ccm.equipes.<sigla>`, sem mudar
   valor; regera os agentes (6.8) e o `sabia.md`.
2. **Gera a orientação da migração** em `.sabia/migracao-v3.md`: um texto para o agente, com o levantamento de tudo
   que precisa ganhar a sigla, nada trocado ainda:
   - ids nos artefatos: backlog, fichas, épicos, registros, sprints, atas, `status.md`, pastas e arquivos das specs
     e ADRs (com a tabela `id antigo → id novo`);
   - nomes de arquivos e pastas a renomear;
   - o histórico do git: as mensagens de commit com ids antigos, para reescrever;
   - as branches remotas abertas;
   - os textos no ELM: títulos de IB e de tarefa no EWM (`sa-elm`);
   - as marcas `CT-nn` nos testes;
   - o que falta no `pa` do ELM (formato, equipe, time, categoria e backlog).
3. **A equipe decide quando e como fazer.** O Sabiá não troca os ids, não reescreve o histórico e não faz push.
   Enquanto a chave é `false`, o Sabiá funciona normalmente, os ids novos já nascem com a sigla, e o painel avisa que
   a migração está pendente.
4. **A chave vira `true` depois da troca.** Até o M4, a própria equipe vira a chave à mão, depois de seguir a
   orientação. A partir do M4 (fatia 20), o comando `sabia migracao verificar` (nome provisório) confere o repositório, o histórico e as branches remotas; a parte do ELM é conferida pela skill `sa-elm`; a chave só vira `true` com as duas partes certas.

Cuidados que a orientação traz para a reescrita do histórico, a única vez que se admite reescrever a base:

- operação **combinada e com todos parados**: MRs abertos mesclados ou fechados antes, ninguém com commit local por
  publicar;
- o push da base reescrita é com `--force-with-lease`, e a proteção do GitLab precisa ser aberta e fechada de novo
  para isso;
- depois, cada pessoa clona de novo (ou `git fetch` e `git reset --hard origin/<base>`) e apaga as worktrees de
  `.sabia/local/wt/`;
- os hashes citados em `status.md` e nos MRs antigos mudam: a orientação pede a tabela `hash antigo → hash novo`;
- as branches remotas antigas (`feature/FT-031`) são apagadas ou renomeadas no mesmo momento.

**De uma para várias equipes**, por `sabia equipes adicionar <sigla>`: na segunda equipe, o planejamento da primeira
desce para `.sabia/planejamento/<sigla>/` (`git mv`, um commit, sem reescrever histórico; o `git log --follow`
acompanha), e a pasta da nova nasce pelo template. Nenhum id muda.

**De um para vários repositórios**: a chave `repositorios` ganha os outros, e `sabia repos clonar` os traz.

## 8. Decisões

### Multiplanejamento

| # | Decisão |
|---|---|
| Q1 | Id `<SIGLA>-<série>-<n>` (`COR-FT-031`), sigla de 3 a 5 letras |
| Q2 | Branch de integração só com duas equipes ou mais (chave `integracao`); na base da equipe, o único commit de merge aceito é o que vem dela |
| Q2a | A ida para a integração e a volta para a base ficam fora do fluxo do Sabiá (conversa livre, pela pessoa ou pelo agente a pedido dela) |
| Q3 | Sem épico com fatias de várias equipes |
| Q4 | Bundle do ELM fora do git, sem mudança |
| Q5 | Regras aprendidas da retrospectiva são da equipe; as do `sabia.md` ficam como do repositório |
| Q6 | Uma versão do Sabiá para todas as equipes; só o planejamento muda (P6) |
| Q7 | Cada equipe tem, no EWM, time, linha do tempo e backlog próprios |
| Q8 | O Sabiá não move item entre equipes |
| Q9 | Sustentação por equipe |
| Q10 | ADR com a sigla: `.sabia/adr/<SIGLA>-NNNN-<titulo>.md` |
| Q11 | Sigla em todo projeto, mesmo com uma equipe; com uma equipe, sem subpasta |
| Q12 | A skill lê o arquivo de Regras aprendidas da equipe (sem steering por equipe) |
| Q13 | Glossário: escolha do projeto na setup (`"doors"` · `.sabia/glossario.md` · nenhum), com ou sem ELM |
| Q14 | Sigla única no repositório (na organização, só com o Sabiá app) |
| Q15 | Resolvida pela A1: proteção das branches no GitLab, não nos agentes |
| Q16 | O agente pode aceitar o id curto quando resolve a equipe com segurança; o painel copia sempre o id completo |
| Q17 | Resolvida pela A1: um conjunto só de agentes |
| Q18 | Quadro por equipe; visão consolidada = roadmap de todas as equipes, só leitura |
| Q19 | O MCP `gitlabpr` muda nesta entrega |

### Multirrepositório

| # | Decisão |
|---|---|
| R1 | O planejamento mora no repositório principal, de produto ou de código |
| R2 | O `sabia.md` (seção Repositórios) diz onde fica cada repositório e como acessá-lo |
| R3 | A spec da fatia mora no repositório principal |
| R4 | Fatia em vários repositórios é o normal; o Sabiá controla os vários MRs e só dá a entrega por feita com todos mesclados |
| R5 | Todos os repositórios no mesmo GitLab |
| R6 | A equipe não é dona de repositório: tem uma branch base em cada um |
| R7 | Dependências e versões de pacotes entre repositórios são configuração da equipe |

### Permissões

| # | Decisão |
|---|---|
| A1 | Agentes em Markdown + capacidade (`leitura` · `escrita`); saem as regras finas |
| A2 | Branches protegidas no GitLab como requisito conferido pela `sa-setup` |
| A3 | Autopilot só com o sandbox do harness ligado |
| A4 | Só Kiro e opencode |

### Impedimento entre equipes

| # | Decisão |
|---|---|
| I1 | O Sabiá só avisa que o impedimento foi resolvido; a pessoa libera |
| I2 | A equipe que impede recebe só um aviso de que o item dela foi citado como impedimento |
| I3 | Resolvido = o item que impede está `concluida` (fatia, bug) ou `concluido` (épico) |

### Execução

| # | Decisão |
|---|---|
| E1 | **Uma publicação só, a 3.0.0**, com os quatro marcos prontos. M1 (base), M2 (multiplanejamento), M3 (multirrepositório) e M4 (verificação da migração) são marcos internos, sem versão própria |
| E2 | Hoje só a PAB usa o Sabiá, e não existe legado com várias equipes. Na migração, todos os ids do projeto ganham a sigla (arquivos, nomes, histórico do git, branches remotas, ELM). O `sabia atualizar` só cadastra a sigla e gera a orientação em `.sabia/migracao-v3.md`; a equipe decide quando e como fazer (seção 7) |
| E3 | Na implementação, a máquina terá acesso ao repositório do `mcp-gitlabpr` (fatia 15) |
| E4 | A execução é documentada em Markdown no projeto, com **uma branch por fatia** (o plano) |
| E5 | A chave `ids_com_sigla` é do projeto: `true` obrigatório nos novos, `false` só no legado até a migração terminar. Com `false`, o Sabiá funciona e os ids novos já nascem com a sigla |
| E6 | Até o M4, a equipe vira a chave à mão. O M4 traz a verificação: comando do CLI, com a parte do ELM pela skill `sa-elm` |
| E7 | `sabia equipes adicionar` com `ids_com_sigla: false`, recusa e pede que a migração seja concluída antes (não existe legado com várias equipes) |
| E8 | O plano mora na branch `sabia3/integracao`, de onde partem as branches das fatias; o `main` só recebe a integração uma vez, na publicação da 3.0.0 |

## 9. Questões em aberto

Nenhuma. As últimas (I1 a I3) estão na seção 8.

## 10. Fatiamento

Cada fatia tem uma ficha em [`fatias/`](fatias/) e uma branch própria (plano, seção 4). Ordem de entrega. A **base** vem primeiro e já serve à equipe que usa o Sabiá hoje (com a migração dela); depois, as
duas trilhas podem andar em paralelo.

### Base

| # | Fatia | Depende de | Decisões |
|---|---|---|---|
| 1 | **Equipe, sigla e id:** chave `equipes` (uma equipe já), validação do `agentes.json`, regex único, `npx sabia equipe`, leitura do formato antigo | — | Q1, Q11, Q14, Q16 |
| 2 | **Agentes em Markdown + capacidade:** sai o motor de regras do gerador; a `sa-setup` confere a proteção no GitLab; autopilot só com sandbox | — | A1–A4, Q15, Q17 |
| 3 | **Nomes com a sigla:** cadastro e triagem (CLI e `fluxo/cadastro.md`), branch, spec, archive, `elm/` provisório, commit, marca de teste, worktree, ata, títulos no EWM | 1 | Q1, 4.2 |
| 4 | **ADRs em `.sabia/adr/`** com a sigla no nome | 1 | Q10 |
| 5 | **Glossário como escolha do projeto** na setup, com ou sem ELM | — | Q13 |
| 6 | **Migração no `sabia atualizar`:** sigla obrigatória; `ids_com_sigla: false`; a orientação `.sabia/migracao-v3.md` com tudo que a equipe precisa trocar; aviso no painel | 1, 3, 4 | P4, E2, E5, seção 7 |

### Multiplanejamento

| # | Fatia | Depende de | Decisões |
|---|---|---|---|
| 7 | **CLI pela pasta da equipe:** `status`, `metricas`, `cerimonia`, `item`, `documentos`, `acoes`; `--equipe` e `--todas` | 1 | 6.6 |
| 8 | **Fluxos e templates com `<planejamento>`;** `commit-na-branch-base` com a base da equipe, a trava da pasta e a exceção do merge da integração | 1 | Q2, Q2a |
| 9 | **Steering:** seções Equipes no `sabia.md`; Regras aprendidas por equipe | 1, 8 | Q5, Q12 |
| 10 | **`sabia equipes adicionar`:** subpastas, segunda equipe, chave `integracao` | 7, 8 | Q2, 5.2 |
| 11 | **Painel:** seletor de equipe, roadmap de todas as equipes, comandos com id completo, gravação pela base da equipe | 7 | Q16, Q18 |
| 12 | **ELM por equipe:** time, categoria, linha do tempo, backlog, importar, conferir, horas | 1 | Q7 |
| 13 | **Impedimento entre equipes:** `por` em lista, revalidação no remoto, os avisos na equipe impedida e na que impede, no painel, na `sabia status` e na `sa-status` | 7, 11 | P5, I1–I3 |

### Multirrepositório

| # | Fatia | Depende de | Decisões |
|---|---|---|---|
| 14 | **Repositórios:** chave `repositorios`, seção Repositórios no `sabia.md`, `sabia repos clonar · atualizar`, caminho por máquina em `.sabia/local/` | 1 | R1, R2 |
| 15 | **MCP `gitlabpr`** com o projeto em cada chamada | — | Q19, R5 |
| 16 | **Comandos e backpressure por repositório;** branch base da equipe por repositório (`branches_base`) | 14 | R6 |
| 17 | **Item em N repositórios:** iniciar com uma branch por repositório, `status.md` com a lista, worktrees, um MR por repositório, spec no principal, encerrar com todos mesclados | 14, 15, 16 | R3, R4, R7 |
| 18 | **Painel com N MRs** por item | 11, 17 | R4 |

### Verificação da migração

| # | Fatia | Depende de | Decisões |
|---|---|---|---|
| 20 | **Verificação da migração:** confere que nada ficou sem a sigla e só então vira `ids_com_sigla` para `true` (comando do CLI, com a parte do ELM pela skill `sa-elm`) | 6 | E6 |

### Fechamento

| # | Fatia | Depende de |
|---|---|---|
| 19 | **Documentação:** README, guia `sabia`, ajuda do CLI, referências da `sa-setup` | todas, a 20 inclusive |

## 11. Impacto nos arquivos

| Área | O que muda |
|---|---|
| CLI | `acoes.mjs`, `status.mjs`, `item.mjs`, `documentos.mjs`, `metricas.mjs`, `cerimonia.mjs`, `kanban.mjs`, `painel.mjs`, `telas.mjs`, `sabia.mjs`; `agentes.mjs` encolhe para um tradutor de frontmatter; novos módulos para equipes e repositórios |
| Fluxos | cerca de 50 passos com `<planejamento>`; `fluxo/cadastro.md`; `fluxo/commit-na-branch-base.md`; `fluxo/travas.json`; `sa-setup.configurar` (sigla, equipes, repositórios, glossário, proteção no GitLab); `sa-planejamento.inicial` e `.retrospectiva`; `sa-desenvolver` (N repositórios); `sa-elm.*` (equipe e GL); `sa-entrevistar` (glossário); `sa-status` (impedimento) |
| Templates e assets | `template/sa-planejamento/*`; `skills/sa-setup/assets/steering/sabia.md` (Equipes, Repositórios, sem as Regras aprendidas da equipe); `skills/sa-setup/assets/agents/` (sai o `perfis.json` com as regras; ficam os prompts e a capacidade) |
| Referências | `skills/sa-setup/references/agentes.md`, `wizard.md`; `skills/sa-triar/references/backlog.md` (`por` em lista); `skills/sabia/SKILL.md` |
| Schemas | validação do `agentes.json` (`equipes`, `integracao`, `repositorios`, `glossario`, `ids_com_sigla`) |
| Testes | casos de duas equipes e dois repositórios em `acoes`, `status`, `item`, `metricas`, `cerimonia`; `agentes.test` reescrito para o tradutor; `prova.test` (nenhum `.sabia/planejamento` fixo) |
| MCP | `mcp-gitlabpr`: o projeto em cada chamada · `mcp-elm` 4.2.0: `ccm.equipes` no `pa` e a equipe em cada chamada |
| Docs | README, ajuda do CLI |

---

## Apêndice A — Diagnóstico do Sabiá de hoje

### A.1 O que supõe um planejamento só

| Ponto | Hoje | Onde |
|---|---|---|
| Pasta do planejamento | A chave `produto` existe, mas o CLI a ignora: `.sabia/planejamento` está fixo no código **20 vezes** | `cli/acoes.mjs:16`, `cli/documentos.mjs:11`, `cli/item.mjs:15`, `cli/status.mjs` (71, 89, 96, 136, 263, 283, 429), `cli/metricas.mjs:101`, `cli/cerimonia.mjs:106,152` |
| Fluxos, templates e skills | Citam `.sabia/planejamento/…` em ~60 arquivos | `fluxo/**`, `template/**`, `skills/**` |
| Próximo id | "Maior da série no `backlog.md` + 1": dois backlogs geram a mesma `FT-031` | `skills/sabia/SKILL.md:51`, `cli/acoes.mjs:227-229` |
| Formato do id | 5 regex diferentes `[A-Z]{2,3}-\d+` | `cli/acoes.mjs:228`, `cli/item.mjs:16,27,148`, `cli/telas.mjs:207`; `pastasDaSpec` por prefixo (`cli/status.mjs:208-211`) |
| Branch base | Uma `branch_base`; o quadro só grava nela | `cli/acoes.mjs:149-150`, `fluxo/commit-na-branch-base.md` |
| Agentes | `{{BASE}}`, `{{PREFIXO_BRANCH}}`, `{{PRODUTO}}` gravados nas regras | `skills/sa-setup/assets/agents/perfis.json`, `cli/agentes.mjs:458` |
| Steering | Um `sabia.md`, ligado por `.kiro/steering/sabia.md` e pelo `instructions` do `opencode.json` | `fluxo/sa-setup/configurar/passos/ponteiros.md:10`, `cli/agentes.mjs:535` |
| Papéis | Um `equipe.json`; o usuário do git o identifica | `cli/acoes.mjs:120,143-144`, `cli/status.mjs:89,96` |
| ADRs | Em `docs/adr/NNNN-…`, NNNN = maior da pasta + 1 | `skills/sa-setup/references/agentes.md:45`, `fluxo/sa-desenvolver/codificar/passos/as-built.md:10` |
| Glossário | Com ELM, o GL do DOORS, sem escolha; o arquivo só sem ELM | `fluxo/sa-elm/setup/passos/gl.md`, `fluxo/sa-setup/configurar/passos/glossario.md` |
| Impedimento | Um `por`; o item que impede nunca é conferido | `skills/sa-triar/references/backlog.md:68-78`, `cli/acoes.mjs:300-312`, `cli/status.mjs:368-373` |

### A.2 O que supõe um repositório só

| Ponto | Hoje | No multirrepositório |
|---|---|---|
| Onde mora o `.sabia/` | na raiz do repositório do código | no repositório principal |
| Branch do item | uma, no repositório | uma por repositório tocado, com o mesmo nome |
| MR | um, com código, delta da spec, design e tasks | um por repositório tocado (e o da spec, se o principal não tiver código tocado) |
| `status.md` | uma branch e um MR | a lista de repositórios |
| Comandos | uma coluna por módulo, da raiz | uma coluna por repositório (ou módulo dele) |
| Encerrar | o MR mesclado → `concluida` | todos os MRs mesclados |
| Painel e `gitlabpr` | o projeto do `origin` | o projeto de cada repositório |
| Autopilot | uma worktree | uma por repositório tocado |
| Toolkits | pelo tipo do projeto | por repositório (stacks diferentes) |

## Apêndice B — Mapa de colisões

**Quando** — *já*: desde o primeiro dia (o remoto é um só); *integração*: quando as bases se encontram; *ELM*: no ELM
compartilhado.

| # | O que | Quando | Como fica |
|---|---|---|---|
| C1 | Id do item (`FT-031` nas duas equipes) | já | sigla no id (4.2) |
| C2 | Branch de trabalho `feature/FT-031` | já | sigla no id |
| C3 | Worktree e loop do autopilot | já (quem está em duas equipes) | sigla no id |
| C4 | MR achado pelo id/branch | já | sigla no id |
| C5 | Pasta da spec do Kiro | integração | sigla no id |
| C6 | Pasta da spec do OpenSpec e `openspec validate` | integração | sigla no id |
| C7 | Archive do OpenSpec | integração | sigla no id |
| C8 | `elm/` provisório | integração e ELM | sigla no id |
| C9 | Fichas, épicos, registros | integração | pasta por equipe |
| C10 | Atas `ATA-07` | integração | sigla no nome |
| C11 | Protótipos do épico | integração | pasta por equipe |
| C12 | Mensagem de commit | integração | sigla no id |
| C13 | Marca `CT-nn` no teste | integração | sigla no id |
| C14 | Commits diretos na base | integração | pasta por equipe + trava da pasta |
| C15 | "A base nunca ganha commit de merge" | integração | exceção do merge vindo da integração (Q2) |
| C16 | `agentes.json` com `branch_base` | integração | bases dentro de `equipes` (4.5) |
| C17 | Agentes gerados com `{{BASE}}` | integração | sem regras finas (A1) |
| C18 | Regras aprendidas no `sabia.md` | integração | arquivo por equipe (Q5) |
| C19 | Projeto, Comandos, Verificação no `sabia.md` | integração | um só, do repositório (P6) |
| C20 | Ponteiro do steering | — | um `sabia.md` só, com Equipes e Repositórios |
| C21 | Skills compiladas e `instalacao.json` | integração | uma versão (Q6) |
| C22 | MCPs | integração | uma versão (Q6) |
| C23 | Customização | integração | uma só (P6) |
| C24 | ADRs `0007` | integração | `.sabia/adr/<SIGLA>-NNNN` (Q10) |
| C25 | Glossário | integração | um arquivo só, quando escolhido; conflito de texto na integração (Q13) |
| C26 | Especificação vigente | integração | conflito de conteúdo na integração, como o código (P2) |
| C27 | Bundle do ELM | — | sem colisão: fora do git (Q4) |
| C28 | Créditos | integração | `merge=union` já resolve; coluna `equipe` |
| C29 | Título do IB | ELM | sigla no id |
| C30 | Título da tarefa | ELM | sigla no id |
| C31 | Iteração da sprint | — | sem colisão: linha do tempo por equipe (Q7) |
| C32 | Time e categoria | ELM | por equipe (Q7) |
| C33 | Importar backlog | ELM | pelo backlog da equipe (Q7) |
| C34 | Conferir sprint × EWM | ELM | pelo time da equipe |
| C35 | Publicar no DOORS | ELM | sem colisão nova (versão de referência) |
| C36 | Horas e relatórios | ELM | recorte por equipe |
| C37 | Pessoa em duas equipes | — | em cada `equipe.json`; a equipe ativa decide |
| C38 | `minha-proxima` e `pendencias` | — | pela equipe ativa; `--todas` |
| C39 | Item que muda de equipe | — | não suportado (Q8) |
| C40 | Épico com fatias de equipes diferentes | — | não suportado (Q3) |

## Apêndice C — Permissões: hoje, mercado e análise

### C.1 O que o Sabiá tem hoje

| Peça | Tamanho | O que faz |
|---|---|---|
| `skills/sa-setup/assets/agents/perfis.json` | 100 linhas | modelos `build` (39 comandos negados, 5 com pergunta) e `leitura` (18 liberados, 14 negados), harness e segredos negados, regras do autopilot |
| `cli/agentes.mjs` | 809 linhas | junta o `perfis.json` com o `agentes.json` e grava os agentes do Kiro e do opencode com os marcadores preenchidos |
| `cli/agentes.test.mjs` | 711 linhas | testes do gerador |
| `skills/sa-setup/references/agentes.md` | 111 linhas | esquema do `agentes.json` e das regras |

O próprio Sabiá admite (`LACUNAS`, `cli/agentes.mjs`): no **Kiro** não há regras por caminho, comando ou URL (os
limites já vão no prompt); no **opencode**, a negação do shell é por trecho e vaza (`grep -r` chega num `.env`).

### C.2 Como o mercado trata

| Framework ou ferramenta | Permissão por agente |
|---|---|
| BMAD-METHOD | agentes por papel, sem campo de permissão; a permissão é do host ("host-managed") |
| GitHub Spec Kit | comandos e regras de contexto por agente; nenhuma permissão própria |
| obra/superpowers | skills em Markdown e prioridade de instruções; sem regras de permissão próprias |
| Agent Skills | `allowed-tools` opcional e experimental; cada agente trata de um jeito |
| GitHub Copilot custom agents | `.agent.md` com uma lista `tools` (capacidades) |
| Claude Code subagents | campo `tools` (capacidades); o resto é a política da sessão |
| Codex CLI | `sandbox_mode` e `approval_policy` da sessão, sem regra por agente |
| wshobson/agents | transpila uma definição para cada harness e descarta o que ele não tem |

O padrão: o agente é um Markdown com, no máximo, uma lista de capacidades; a segurança forte é do harness (sandbox) e
do servidor (branch protegida).

### C.3 Onde cada proteção deveria morar

| O que o Sabiá protege hoje | Valor | Onde é mais forte |
|---|---|---|
| Push, force e merge na base; rebase interativo | alto (irreversível) | GitLab: branch protegida, MR com aprovação |
| Merge do MR pelo agente | alto | GitLab: aprovação obrigatória |
| Escrita no ELM | alto | o harness pede confirmação de tool de MCP por padrão: basta não liberar |
| Subagentes só leitura | alto e barato ("gerador ≠ avaliador") | capacidade no frontmatter |
| Não ler segredos | médio | sandbox do harness e `.gitignore` |
| Não editar o harness | médio | texto no prompt e o diff no MR |
| `curl` só nas URLs de teste | baixo | texto no prompt |
| Regras do autopilot | alto, porque roda sem pessoa | base protegida + aprovação no MR + sandbox do harness |
| `allow` de conforto | conforto | configuração de quem usa |

Riscos aceitos com a A1 e como ficam cobertos:

| Risco | Cobertura |
|---|---|
| O modelo desobedece o texto | o irreversível fica barrado no GitLab; o resto aparece no diff do MR |
| Mais pedidos de permissão | guia por harness com o que liberar |
| GitLab sem permissão para proteger branch | a setup avisa; o autopilot fica desligado |
| Autopilot sem pessoa | só com o sandbox ligado e a base protegida |

### C.4 Fontes

- [BMAD+ (host-managed)](https://cdn.jsdelivr.net/npm/bmad-plus@0.22.0/README.md)
- [BMAD agents](https://www.mintlify.com/bmad-code-org/BMAD-METHOD/reference/agents/overview)
- [GitHub Spec Kit](https://github.github.com/spec-kit/)
- [Agent Skills: especificação](https://agentskills.io/specification.md)
- [GitHub Copilot custom agents](https://docs.github.com/en/copilot/reference/custom-agents-configuration)
- [Codex: configuração](https://developers.openai.com/codex/config-reference)
- [Codex: sandbox](https://developers.openai.com/codex/concepts/sandboxing)
- [wshobson/agents](https://raw.githubusercontent.com/wshobson/agents/HEAD/AGENTS.md)
- [superpowers (Marc Nuri)](https://blog.marcnuri.com/superpowers-claude-code-skills-framework)
