# Cartões do wizard — o que a pessoa vê

A setup é a porta de entrada do produto. Toda mensagem dela é um destes cartões, **copiado como está**: troque só
o que está entre `<…>`, apague as linhas marcadas `(se …)` quando a condição não vale e nunca invente ícone,
coluna ou formato. O que está entre `<…>` descreve o campo — **nunca é valor sugerido**: tudo vem do projeto, do ELM
ou da pessoa. `<a | b>` no cartão = escolha **uma** das opções (o `|` não vai para a tela). Tabela sem linha para mostrar → a linha `| — | nada a mostrar | ➖ |`, com `—` nas colunas que sobram, até o número de colunas da tabela; nunca linha em branco
como separador.

**Só o que é das ferramentas do time.** Linha, aviso ou valor de uma ferramenta fora dos `alvos` não aparece, nem com
➖: a linha cujo item termina em `(Kiro)` ou `(opencode)` sai quando a ferramenta não está nos alvos,
e os números das outras não mudam. `(se a sessão é do Kiro)` vale pela ferramenta desta sessão. Onde o cartão diz "a
ferramenta", use o nome da que está nos alvos.

## Legenda (fixa — só estes ícones)

| Uso | Ícones |
|---|---|
| Progresso das etapas | `●` feita · `◉` atual · `○` por vir |
| Status | ✅ ok · ⚠️ atenção · ❌ falhou · ⏸️ não testado (sempre com o motivo) · ➖ não se aplica |
| De onde veio o valor | 🔍 detectado · 📐 padrão do Sabiá · 🙋 você · 🧩 ELM |
| Seleção (primeira coluna da tabela) | `[✅]` marcado · `[ ]` desmarcado |
| Regra do agente | 🟢 livre · 🟡 pede o "sim" da pessoa · 🔴 não faz |
| Modo | ✨ configuração inicial · 🌱 projeto do zero (pasta vazia) · 🔄 atualização |

"✅" só com resposta real (comando que rodou, MCP que respondeu); falhou por rede ou credencial → ⏸️ com o motivo,
nunca "testado".

## Peças de todo cartão

**Cabeçalho** (primeira linha de toda mensagem de etapa; o progresso tem 9 posições):

```
## 🧭 Etapa <n> de 9 · <nome da etapa>
`<●●◉○○○○○○>` <uma frase: o que esta etapa decide>
```

**Pergunta** (última coisa da mensagem; **uma** por mensagem):

```
> ❓ **<pergunta>**
> `ok` aceita tudo · `<n>: <novo valor>` muda a linha <n> · `voltar` refaz a etapa anterior
```

Escolha numa lista → as opções numeradas logo acima da pergunta, a recomendada com `⭐ (recomendado)`.

**Fechamento** (uma linha, antes do cabeçalho da etapa seguinte):

```
✔ **<nome da etapa>** — <valor 1> · <valor 2> · <valor 3>
```

**Trabalhando** (uma linha antes de ler ou rodar várias coisas; nada de narrar cada ferramenta):

```
🔎 <Lendo o projeto | Rodando os comandos | Consultando o ELM>…
```

**Bloqueio** (algo impede seguir):

```
### ⚠️ <o que aconteceu, em uma frase>
| # | Opção | O que acontece |
|---|---|---|
| 1 | <corrigir agora> | <…> |
| 2 | <seguir sem> | <…> |
| 3 | parar aqui | nada é gravado |
```

## W0 · Boas-vindas e pré-checagem (passo `pre-checagem`)

```
## 👋 Configurar o Sabiá · <projeto>
<✨ configuração inicial | 🌱 projeto do zero — a pasta está vazia: eu pergunto o produto e a stack, e o esqueleto do código vira o primeiro item do backlog | 🔄 atualização da configuração de <data do sabia.md>>

O Sabiá organiza o trabalho do time em fatias pequenas: alinhar antes, teste primeiro com backpressure, revisão e
verificação independentes e o MR lido por uma pessoa. São **9 etapas**, e **nada é gravado antes da etapa 8**,
quando você confere tudo numa tela só.

| # | Etapa | O que decide |
|---|---|---|
| 1 | Projeto | tipo, stack, módulos e regras críticas (`## Projeto` do `.sabia/sabia.md`) |
| 2 | Comandos | compilar, testar, lint e cobertura, rodados uma vez (`## Comandos` do `.sabia/sabia.md`) |
| 3 | Git, GitLab e banco | branch base, MR, consulta ao banco |
| 4 | Especificação e ELM | formato da spec e validação dela, pasta do produto, ELM, glossário, Sustentação |
| 5 | Skills | o que o projeto já sabe fazer (toolkits) |
| 6 | Agentes | os extras de cada um dos 2 agentes |
| 7 | Regras e autonomia | capacidade e regras dos agentes, verificação de aceite e backpressure |
| 8 | Gravação | tudo numa tela; só então grava |
| 9 | Conferência | confere e diz o próximo passo |

### 🖥️ Ambiente da máquina
| # | Ferramenta | Comando | Achado | Precisa? | Status |
|---|---|---|---|---|---|
| 1 | git | `git --version` | <versão | —> | sim | <✅ | ❌ instalar> |
| 2 | Node.js | `node --version` | <versão | —> | sim, 18+ | <✅ | ❌ instalar | ❌ <versão> é antiga — atualizar> |
| 3 | npm | `npm --version` | <versão | —> | sim | <✅ | ❌ vem com o Node> |
| 4 | uv | `uv --version` | <versão | —> | sim | <✅ | ❌ instalar> |
| 5 | uvx | `uvx --version` | <versão | —> | sim | <✅ | ❌ vem com o uv> |
| 6 | Kiro CLI (Kiro) | `kiro-cli --version` | <versão | —> | <sim | não, na IDE> | <✅ | ❌ instalar | ➖ sem ele, a conferência é só a do gerador> |
| 7 | opencode (opencode) | `opencode --version` | <versão | —> | sim | <✅ | ❌ instalar> |
| 8 | openspec | `openspec --version` | <versão | —> | só no OpenSpec | <✅ | ➖ obrigatório só se o formato for OpenSpec (etapa 4)> |
| 9 | node-pty | `npm ls -g --depth=0 node-pty @lydell/node-pty` | <versão | —> | não | <✅ | ➖ sem ele, o painel não abre o terminal do agente — `npm i -g node-pty`> |
| 10 | Chrome (Playwright) | Linux/WSL: `google-chrome --version` · macOS: `ls "/Applications/Google Chrome.app"` · Windows: `Test-Path "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"` | <achado | —> | não | <✅ | ➖ desejável com front-end: protótipo e verificação no navegador — `npx -y playwright@latest install chrome`> |

Nada desta tabela é gravado. As linhas da ferramenta fora dos alvos saem, como em todo cartão.

### Pré-checagem
| # | Item | Status |
|---|---|---|
| 1 | Repositório git | <✅ `<raiz>` | ❌ sem git — o fluxo depende de branch e MR> |
| 2 | Shell | <✅ bash/zsh | ✅ fish — comandos compostos vão em `bash -c '…'`> |
| 3 | Credenciais dos MCPs | ⏸️ o agente não lê as variáveis; o `gitlabpr` é testado na etapa 3 |
| 4 | Ferramentas do time | <só as dos alvos, separadas por ` · `: <ferramenta> ✅ 🔍 <onde detectou> | <ferramenta> ❌ fora do `.sabia/instalacao.json` — `npx sabia atualizar -a <ferramenta>`> (Kiro: só no motor v3 — a IDE ou `kiro-cli chat --agent-engine v3`) |
| 5 | Sabiá no projeto | <✅ <versão do instalacao.json> | ⚠️ os agentes foram gerados com o Sabiá <versão do agentes.json> e o projeto está no <versão> — regenerar os agentes> |

Na linha 4, as ferramentas fora dos alvos não aparecem; a pessoa acrescenta uma com `4: + <ferramenta>`.

> ❓ **Começamos pela etapa 1?**
> `ok` começa · `<n>: …` corrige um item da pré-checagem
```

## W0-B · Falta uma ferramenta obrigatória (passo `pre-checagem`)

Depois da tabela do ambiente, no lugar da pergunta do W0. Os comandos são os do sistema da pessoa, só das linhas com ❌:

```
### ⚠️ Faltam <git | Node 18+ | uv | …> nesta máquina — sem <eles | ele>, o Sabiá não roda
Sistema: <Linux | WSL (Ubuntu) | macOS | Windows>

| # | Ferramenta | Como instalar |
|---|---|---|
| <n> | <ferramenta> | `<comando do sistema>` <(pede senha de administrador: você roda)> |

| # | Opção | O que acontece |
|---|---|---|
| 1 | instalar agora ⭐ (recomendado) | rodo um comando por vez, mostrando antes; o que pede senha você roda; depois confiro de novo |
| 2 | eu instalo e aviso | espero o `pronto` e confiro de novo |
| 3 | parar aqui | nada é gravado |

> ❓ **Instalo agora?**
> `1` · `2` · `3`
```

Os comandos, por sistema (os mesmos da página Como começar do site):

| Ferramenta | Linux e WSL (Ubuntu, Debian) | macOS (Homebrew) | Windows (PowerShell) |
|---|---|---|---|
| git | `sudo apt install -y git` | `brew install git` | `winget install --id Git.Git -e` |
| Node.js e npm | `curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh \| bash` e, num terminal novo, `nvm install --lts` | `brew install node` | `winget install --id OpenJS.NodeJS.LTS -e` |
| uv e uvx | `curl -LsSf https://astral.sh/uv/install.sh \| sh` | `brew install uv` | `winget install --id astral-sh.uv -e` |
| Kiro CLI | `curl -fsSL https://cli.kiro.dev/install \| bash` | `curl -fsSL https://cli.kiro.dev/install \| bash` | o instalador de https://kiro.dev/downloads/ |
| opencode | `curl -fsSL https://opencode.ai/v2/install \| bash` | `brew install anomalyco/tap/opencode-v2` | o zip de https://opencode.ai/docs/, com a pasta no PATH |

Sem Homebrew no macOS → a pessoa o instala antes, pelo comando de https://brew.sh. Depois de instalar o Node ou o uv,
o PATH novo só vale num terminal novo: diga isso antes de conferir de novo, e confira com o caminho completo se
preciso (`~/.local/bin/uv`, `~/.nvm/versions/node/<versão>/bin/node`).

## W0-A · Modo atualização (passo `pre-checagem`)

No lugar da tabela de etapas do W0 (a pré-checagem continua):

```
### 🔄 Configuração atual
| # | Etapa | Hoje | Mudou desde então |
|---|---|---|---|
| 1 | Projeto | <tipos · linguagem e versão · frameworks principais> | <➖ | ⚠️ <o que mudou no repositório>> |
| 2 | Comandos | <compilar · testes · cobertura> | <➖ | ⚠️ …> |
| 3 | Git, GitLab e banco | <base `<…>` · MR <…> · banco <…>> | <➖ | ⚠️ …> |
| 4 | Especificação e ELM | <`formato_spec` <· validada pelo `openspec`> · `<pasta>` · ELM <`pa_<nome>` | não>> | <➖ | ⚠️ …> |
| 5 | Skills | <n> skills · <n> agentes do projeto | <➖ | ⚠️ <n> novas: `<…>` · <n> sumiram: `<…>`> |
| 6 | Agentes | gerados com o Sabiá <versão do agentes.json> | <➖ | ⚠️ o seu é o <versão instalada> → regenerar> |
| 7 | Regras e autonomia | <Executar · URL de teste | ➖> | <➖ | ⚠️ …> |

> ❓ **O que muda?**
> `nada` só regenera os agentes · `<n>` refaz a etapa <n> · `<n>,<m>` refaz várias
```

## W1 · Projeto (passo `projeto`)

```
## 🧭 Etapa 1 de 9 · Projeto
`◉○○○○○○○○` Entendi o projeto assim — confira.

| # | Item | Valor | Fonte |
|---|---|---|---|
| 0 | Repositórios | <só este | `<nome>` (principal) · `<nome>` em `<caminho>` · …> | 🙋 |
| 1 | Tipos | <tipos detectados — tabela de toolkits.md; com mais de um repositório, `<repositório>: <tipo>`> | 🔍 <sinal e arquivo onde apareceu> |
| 2 | Stack | <linguagem e versão · frameworks · banco> | 🔍 <arquivo de build> |
| 3 | Módulos | <único | lista dos módulos> | 🔍 <arquivo de build> |
| 4 | Testes e cobertura | <framework de teste · ferramenta de cobertura e gate | sem cobertura> | 🔍 <arquivo de build> |
| 5 | Steering de produto (Kiro) | <✅ `.kiro/steering/product.md` | 📐 não há — eu crio na etapa 8 | ➖ o `AGENTS.md` vale como steering> | 🔍 |
| 6 | Steering de tecnologia (Kiro) | <✅ `.kiro/steering/tech.md` | 📐 não há — eu crio na etapa 8 | ➖ o `AGENTS.md` vale como steering> | 🔍 |
| 7 | Steering de estrutura (Kiro) | <✅ `.kiro/steering/structure.md` | 📐 não há — eu crio na etapa 8 | ➖ o `AGENTS.md` vale como steering> | 🔍 |
| 7b | `AGENTS.md` (opencode) | <✅ existe | ✅ `CLAUDE.md`, que o opencode lê no lugar | 📐 não há — eu crio na etapa 8> | 🔍 |
| 8 | Regras críticas | <1. … 2. … | nenhuma além do steering> | 🔍 <tech.md> |
| 9 | IA já configurada | <✅ `AGENTS.md` · `.kiro/steering/*.md` · <outros arquivos de instrução de agente> | ❌ não há> — o que houver é lido como fonte e continua valendo como steering de base; o Sabiá não o altera e só cria o que falta | 🔍 |

> ❓ **Está certo?**
> `ok` aceita tudo · `<n>: <novo valor>` muda a linha <n> · steering → `<n>: <arquivo>` (usar um que já existe), `<n>: gerar` (crio também o trio do Kiro ao lado do `AGENTS.md`) ou `<n>: nenhum` (não crio)
```

## W1-Z · Projeto do zero (passo `projeto`, modo 🌱)

Uma pergunta por mensagem, nesta ordem, e no fim o W1 com a fonte 🙋 em todas as linhas e a linha
`| 0 | Situação | do zero — o esqueleto é o primeiro item do backlog | 📐 |` no topo:

```
## 🧭 Etapa 1 de 9 · Projeto
`◉○○○○○○○○` 🌱 A pasta está vazia: conte o projeto — <n> de 6.

| # | Pergunta | Resposta |
|---|---|---|
| 1 | O que o sistema faz e para quem | <resposta | …> |
| 2 | Objetivos e o que fica fora | <resposta | …> |
| 3 | Tipo | <backend · batch · frontend · mobile · dados | …> |
| 4 | Stack: linguagem, framework, banco e versões | <resposta | …> |
| 5 | Módulos planejados | <único | lista | …> |
| 6 | Regras críticas que já se sabem | <lista | nenhuma ainda | …> |

(na pergunta 4) Sugestões, a recomendada com ⭐: <a `stack` dos toolkits instalados, se houver> · <o padrão de mercado do tipo, com a versão LTS>

> ❓ **<a pergunta da vez>**
> responda em texto · `voltar` refaz a anterior
```

## W2 · Comandos (passo `comandos`)

Duas mensagens: a proposta (Status `⏸️ ainda não rodado`) e, depois do `ok`, o mesmo cartão com o resultado
**de cada comando rodado** e a pergunta `> ❓ **Fecho os comandos assim?**`. `pular` → Status `⏸️ você pulou`.

```
## 🧭 Etapa 2 de 9 · Comandos
`●◉○○○○○○○` Backpressure em camadas: o trecho tocado a cada alteração, a suíte completa antes do MR.

| # | Ação | Módulo | Comando | Status | Fonte |
|---|---|---|---|---|---|
| 1 | Dependências | <módulo> | `<… | —>` | <✅ <tempo> | ❌ <erro em uma linha> | ⏸️ ainda não rodado | ➖> | 🔍 <arquivo de onde veio> |
| 2 | Compilar | <módulo> | `<comando do projeto, da raiz, com o módulo nele>` | <…> | <…> |
| 3 | Testes | <módulo> | `<…>` | <…> | <…> |
| 4 | Teste do trecho tocado | <módulo> | `<… -Dtest={alvo} …>` | <…> | <…> |
| 5 | Lint | <módulo> | `<… | não há>` | <… | ➖> | <…> |
| 6 | Cobertura e gate | <módulo> | `<…>` · <gate> | <…> | <…> |

Com mais de um módulo, uma linha por ação e módulo, numeradas em sequência (`2a` e `2b` não: `<n>` aponta uma linha
só); a tabela `## Comandos` grava uma coluna por módulo. Com mais de um repositório, o módulo é `<repositório>` ou `<repositório>/<módulo>`.

> ❓ **Rodo os comandos uma vez para confirmar?** (recomendado — backpressure que não roda não é backpressure)
> `ok` roda · `pular` segue sem rodar · `<n>: <novo comando>` troca um
```

## W3 · Git, GitLab e banco (passos `git`, `gitlab` e `banco`)

```
## 🧭 Etapa 3 de 9 · Git, GitLab e banco
`●●◉○○○○○○` Para onde vão as branches, como o MR é aberto e como o agente consulta o banco.

| # | Item | Valor | Status | Fonte |
|---|---|---|---|---|
| 1 | Branch base | `<branch>` | ✅ | 🔍 <sinal: origin/HEAD · destino dos merges · única remota> |
| 2 | Push na branch base | o estado e os documentos de planejamento vão direto nela | <✅ aceita | ⚠️ protegida — diga outra branch base> | 🔍 |
| 3 | Prefixo das branches | fatia `<prefixo>` · bug `<prefixo>` · urgente `<prefixo>` | ✅ | 🔍 <branches remotas> · ⭐ `feature/`, `bugfix/` e `hotfix/` sem padrão no repositório |
| 4 | Padrão de commit | `<padrão>`, com o id completo (`feat(cor-ft-031): …`; o id do WI só com `id_no_commit: true` no `acordos.json`) | ✅ | 🔍 <git log> |
| 5 | MR | <MCP `gitlabpr` | entregar título e descrição> | <✅ respondeu | ⏸️ sem rede — testo de novo na etapa 9 | ❌ sem credencial> | 🔍 |
| 5b | Merge do MR | sempre com squash · recomendado no projeto do GitLab: *Fast-forward merge* (1 commit por item) e squash *Allow* ou *Encourage*, em Settings → Merge requests — quem administra o projeto liga; sem o Fast-forward, entra o squash mais o commit de merge | ➖ | 📐 |
| 6 | Banco (só consulta) | <`<servidor>/<tool>` | não há> | <✅ | ⏸️ …> | 🔍 <arquivo de MCP onde está> |
| 7 | Branch base nos outros repositórios | <➖ um só | a mesma em todos | `<nome>`: `<branch>` · …> | <✅ | ➖> | 🙋 |

> ❓ **Está certo?**
> `ok` aceita tudo · `<n>: <novo valor>` muda a linha <n> · `5: entregar título e descrição` segue sem o MCP

(se a branch base for ambígua) mostre os candidatos **antes** desta tabela e pergunte só isso:

| # | Branch | Sinal |
|---|---|---|
| 1 | `<branch>` ⭐ (recomendado) | <sinal mais forte: destino de <n> dos últimos <m> merges> |
| 2 | `<outra>` | <origin/HEAD> |

> ❓ **Qual é a branch base?**
> `<n>` escolhe · `<branch>` diz outra
```

## W4 · Especificação e ELM (passos `formato-spec` a `sustentacao`, com o `navegador`)

```
## 🧭 Etapa 4 de 9 · Especificação e ELM
`●●●◉○○○○○` Onde a spec e o produto moram, quem valida a spec e se o projeto usa o ELM.

| # | Item | Valor | Fonte |
|---|---|---|---|
| 1 | Formato da spec | <Kiro ⭐ (`.kiro/specs/`, padrão da empresa) | OpenSpec (`openspec/changes/`; exige o CLI `openspec`)> | <📐 | 🙋> |
| 1b | Validação da spec | <Kiro: só a revisão (`sa-revisar.revisar`; o `kiro-cli` não valida spec) | OpenSpec: `openspec validate <change> --strict` ⭐ no plano, no replanejar e antes do MR | OpenSpec: só a revisão (`sa-revisar.revisar`)> | <📐 | 🙋> |
| 2 | Equipe | <`<sigla>` — <nome> (todo id nasce `<sigla>-ft-…`; não muda depois) | as do `agentes.json`> | <🙋 | 🔍> |
| 2b | Pasta do produto | `.sabia/planejamento` — backlog, épicos, fatias, sprints, Sustentação, ATAs, protótipos | <🔍 existe | 📐> |
| 3 | Usa ELM | <sim — `pa_<nome>` (da `sa-elm.setup`) | não> | <🧩 | 🙋> |
| 4 | Glossário | <GL do DOORS ⭐ com ELM | `.sabia/glossario.md` (será criado) ⭐ sem ELM | não há> | <🧩 | 🙋> |
| 5 | ADRs | <`.sabia/adr/` ⭐ | `<outra pasta que já existe>` | não há> | <🔍 | 📐 | 🙋> |
| 6 | REG com dados técnicos | <não ⭐ | sim> | 📐 |
| 7 | Telas | <sim ⭐ (projeto `frontend`; o protótipo só vale aprovado pelo cliente) | não ⭐> | <🔍 tipos da etapa 1 | 📐> |
| 8 | Casos de uso | <não ⭐ | sim (o que o projeto já descreve em UC; o novo, em HF)> | 📐 |
| 9 | Playwright (opcional) | <sim ⭐ — o `sa-especificador` gera e confere o protótipo, o `sa-desenvolvedor` exercita as telas na verificação | não — protótipo feito fora | ➖ sem front-end nem telas> | <🙋 | ➖> |

### Sustentação
| # | Categoria | Descrição | Exemplo |
|---|---|---|---|
| 1 | `AT` atendimento | <…> | <…> |
| 2 | `IM` implantação | <…> | <…> |
| 3 | `BD` banco de dados | <…> | <…> |
| 4 | `IN` infra | <…> | <…> |
| 5 | `OP` operação | <…> | <…> |
| 6 | `EX` apoio a outros times | <…> | <…> |

> ❓ **Está certo?**
> `ok` aceita tudo · `<n>: <valor>` muda a linha <n> · `S<n>: <descrição> · <exemplo>` muda uma categoria
```

"Usa ELM" é perguntado antes do cartão, numa mensagem só (`> ❓ **Usa ELM?**`). Com sim, a `sa-elm.setup` roda com os
cartões dela e devolve os dados; a linha 3 mostra o `pa` que ela gravou.

## W5 · Skills (passo `toolkits`)

```
## 🧭 Etapa 5 de 9 · Skills
`●●●●◉○○○○` O que já existe para os agentes usarem. Na próxima etapa você escolhe, agente por agente.

| # | Skill | Para quê | Origem | Toolkit | Papéis | Autor | Stack |
|---|---|---|---|---|---|---|---|
| 1 | `<nome da skill>` | <início da description> | <projeto | usuário | power `<nome>`> | <`<nome>` 🔍 detectado | `<nome>` · tipo `<tipo>` (sugerido) | `<nome>` ↳ customiza `<branch_base>` <versão> | —> | <`<skills[].papeis>` | —> | <`<autor.nome>` (<autor.area>) | —> | <`<stack>` 🔍 casa | `<stack>` | —> |

Pasta das skills dos toolkits: <`.agents/skills/` 📐 padrão | `.kiro/skills/` e `.opencode/skills/` (por alvo) 🙋> — o
`sabia toolkits` copia para ela as skills dos toolkits; vai para o git com o projeto.

(se há toolkit com `customiza`) Logo abaixo da tabela, uma linha por cópia: `↳ <cópia> customiza <branch_base> <versão>, por <autor.nome> (<autor.area>): <mudanças>`
— com a branch base também presente, `<branch_base>` fica fora (substituído pela cópia); base mais nova que a versão da cópia → ⚠️.

(só se alguma skill traz `passo`) Desvios de toolkit — a skill assume um passo do Sabiá que aceita desvio; ligados na próxima etapa:

| # | Toolkit | Passo | Para | Skill |
|---|---|---|---|---|
| 1 | `<toolkit>` <versão> | <`sa-desenvolver.codificar.tarefa` | ❌ `<id>` não aceita desvio> | <quando usar> | `<skill>` |

(se o toolkit traz `agentes` ou `passo.agente`) `⚠️ <toolkit>: agente de toolkit descontinuado — a skill vai ao subagente que roda o passo`

(só se algum toolkit traz `tipos`) Tipos com skill de toolkit — a skill do toolkit, com o fluxo e o template do tipo,
escreve o tipo no passo de desvio dele (coluna Desviável do catálogo):

| Tipo | Skill | Fluxo e template | Toolkit | Passo de desvio |
|---|---|---|---|---|
| `<sigla>` | `<skill>` | `<fluxo>` <com o template `<template>`> <ou — (as references da skill)> | `<toolkit>` <versão> | `<id do passo>` |

Ligar ao projeto — um toolkit de tipo por linha (marcado o detectado; desmarcado o sugerido):

| | # | Toolkit | Tipos |
|---|---|---|---|
| <[✅] | [ ]> | <n> | `<toolkit>` <versão> <🔍 detectado | (sugerido)> | `<sigla>` · … |

Agentes do projeto (podem virar subagentes dos agentes principais):

| # | Agente | Para quê | Status |
|---|---|---|---|
| 1 | `<nome do agente>` | <início da description> | <✅ | ⚠️ tem campo `hooks` — a IDE ignora> |

<o bloco Fluxos (W5-F)>

> ❓ **Falta alguma skill ou agente que eu não achei?**
> `ok` segue · `<caminho>` acrescenta · `pasta: por-alvo` ou `pasta: .agents` · (se há toolkit de tipo) `toolkit <n>: sim` liga · `toolkit <n>: não` desliga
```

## W5-F · Fluxos (passo `toolkits`)

Na mesma mensagem do W5, antes da pergunta; também no C4 ("o que este projeto mudou?"):

```
### 🔀 Fluxos — o que este projeto customizou
| # | Ponto | Mudança | Arquivo | Base |
|---|---|---|---|---|
| 1 | `<skill>.<fluxo>.<passo> | <skill>/<nome>.md>` | <trocado | inserido depois de `<passo>` | removido | template trocado> | `<.sabia/fluxo/… | .sabia/template/…>` | <✅ igual à do Sabiá instalado | ⚠️ a base mudou desde a cópia — compare e funda à mão | ➖ inserido ou removido | ❌ <sem `branch_base` | não é passo nem template do Sabiá> — o gerador recusa> |

Nada customizado → a linha `| — | o Sabiá como vem | — | — | ➖ |`. Para mudar: "customizar …", "descustomizar …".
```

## W6 · Um agente (passo `agentes-papeis`) — dois cartões, um por mensagem

```
## 🧭 Etapa 6 de 9 · Agentes — <n> de 2 · `sa-<nome>`
`●●●●●◉○○○` <o agente em uma frase: ex. "leva a fatia de elegível ao merge">

**Já vem do catálogo:** <as skills do agente no `catalogo.json`> · principal e subagente de si mesmo · escrita
**Papéis em subagente:** <`sa-desenvolvedor`: pesquisa, revisão, verificação e a tarefa de código | `sa-especificador`: pesquisa e, na IA autopilot da especificação, a edição de `elm/`> — numa cópia de contexto novo, com a skill do papel; o subagente não lança outro

| | # | Skill extra | Para quê · origem |
|---|---|---|---|
| <[✅] | [ ]> | 1 | `<nome da skill>` | <início da description> · <projeto | usuário | toolkit `<nome>` 🔍> |

| | # | MCP | Acesso |
|---|---|---|---|
| <[✅] | [ ]> | <n> | `<servidor>/<tool>` | 🟢 só consulta |
| <[✅] | [ ]> | <n> | `playwright` | 🟢 servidor inteiro (só `sa-especificador` e `sa-desenvolvedor`, com o sim da etapa 4) |

Subagentes: a cópia do próprio agente, `[✅]` fixa, e os agentes do projeto, desmarcados
| | # | Subagente | Para quê |
|---|---|---|---|
| [✅] | <n> | `sa-<nome>` | os papéis acima, cada um num contexto novo |
| [ ] | <n> | `<agente do projeto>` | <início da description> |

(só no agente que roda um passo com desvio de toolkit da etapa 5)
| | # | Desvio de toolkit | Para |
|---|---|---|---|
| <[✅] | [ ]> | <n> | `<skill>` · toolkit `<nome>` | <quando usar> |

| Item | Valor |
|---|---|
| Modelo | padrão da ferramenta |

> ❓ **Confirma o `sa-<nome>`?**
> `ok` · `tirar 3,5` · `pôr 7` · `só 1,2` · `nenhuma skill` · `modelo: <nome>`
```

Linhas numeradas em sequência pelas tabelas, para "tirar 3,5" valer em qualquer uma. No desvio, `pôr <n>` liga a
skill, que vai também ao subagente que roda o passo. Toda opção aparece, marcada ou não: marcadas primeiro. Depois de um ajuste, mostre o cartão de novo antes de pedir o "ok" do agente.

## W7 · Regras e autonomia (passos `agentes-regras`, `verificacao` e `autonomia`)

```
## 🧭 Etapa 7 de 9 · Regras e autonomia
`●●●●●●◉○○` O que cada agente pode fazer sozinho e o que sempre passa por uma pessoa. A ferramenta só aplica a capacidade (edita ou não); o resto são regras no prompt de cada agente.

| # | Item | Valor | Fonte |
|---|---|---|---|
| 1 | escrita (`sa-desenvolvedor`, `sa-especificador`) | 🟢 ler e editar · 🔴 harness e segredos · 🟡 push, merge, rebase, curl, wget, `--force-with-lease` da própria branch, escrita no GitLab · 🔴 merge da branch base, rebase interativo, `--force`, `reset --hard`, `--no-verify` | 📐 fixo |
| 2 | Subagente de papel (cópia do agente) | 🟢 só o papel recebido · 🔴 lançar outro subagente, merge, ELM, branch base · pesquisa e revisão: nada muda no `git status` · verificação: 🟢 Executar, curl na URL de teste e só o `CT.csv` · tarefa: só os arquivos dela | 📐 fixo |
| 3 | IA autopilot do desenvolvimento (`sa-desenvolvedor`, na worktree `.sabia/local/wt/<id>`) | o mesmo fluxo · 🟢 a recomendação no lugar da pergunta, registrada em Desvios · 🟢 push da própria branch (com `--force-with-lease` depois do rebase), rebase dela na branch base, abrir ou atualizar o MR · 🔴 merge do MR, ELM, branch base e rede · parada → "precisa da pessoa" | 📐 fixo |
| 4 | ELM | <🟢 leitura · 🟡 escrita na sessão principal, com a prévia · 🔴 nos subagentes e na IA autopilot (vira `ELM a fazer`) | ➖ sem ELM> | <🧩 | ➖> |
| 5 | IA autopilot da especificação (`sa-especificador`) | a edição de `elm/` vai ao subagente · 🟡 a pessoa aprova | 📐 fixo |
| 6 | Executar · URL de teste | <por módulo: `<módulo>` `<comando>` · `<url>` (uma linha por módulo que sobe, ex.: 6 back-end, 6b front-end) | `<job e parâmetros>` · ➖> | <🔍 | 🙋> |
| 7 | Backpressure | trecho tocado a cada alteração · suíte completa antes do MR · o pipeline, se o projeto declara CI | 📐 fixo |
| 8 | Disjuntor da IA autopilot | `tentativas` · `horas` · `reprovacoes` (padrão 2) · `paralelo` (padrão 1: itens ao mesmo tempo nesta máquina, uma sessão cada) — no `acordos.json` (`sa-planejamento.inicial`) | 📐 |

(se o projeto é `backend` ou `frontend` e a URL de algum módulo não está no repositório)
> ❓ **Qual é a URL do ambiente de teste de <módulo>?** (nunca a de produção; uma pergunta por módulo que falta)

(senão)
> ❓ **Está certo?**
> `ok` · `6: <comando> · <url>`
```

## W8 · Gravação (passos `steering` a `gitignore`)

```
## 🧭 Etapa 8 de 9 · Gravação
`●●●●●●●◉○` Tudo numa tela. Nada foi gravado ainda.

### Projeto
| Item | Valor |
|---|---|
| Projeto | <nome> · <tipos> · <stack> |
| Comandos | compilar `<…>` · testes `<…>` · cobertura `<…>` (<✅ rodados | ⏸️ não rodados>) |
| Git | base `<…>` · prefixo fatia `<…>` · bug `<…>` · urgente `<…>` · commit `<…>` · MR <…> |
| Especificação | `<formato_spec>` <· validada pelo `openspec`> · `.sabia/planejamento` · ELM <`pa_<nome>` | não> |
| Fluxos | <➖ o Sabiá como vem | <n> customizações — bloco Fluxos da etapa 5 (<n> ⚠️ base mudou)> |

### Agentes
<a tabela que o gerador imprimiu (sem `--gravar`), colada como está — mesmas colunas, mesma ordem>

### Arquivos
| Arquivo | Ação |
|---|---|
| `.sabia/sabia.md` | <criar | alterar — diff abaixo (Regras aprendidas preservadas) | manter> |
| `.sabia/config/agentes.json` | <criar | alterar> · `"sabia": "<versão instalada>"` |
| `.kiro/agents/sa-*.json`, os 2 (Kiro) | <criar | alterar — diff abaixo> <· apagar os antigos: `<sa-autopilot · sa-pesquisador · sa-revisor · sa-verificador>`> |
| `.kiro/steering/sabia.md`, ponteiro do `sabia.md` (Kiro) | <criar | manter> |
| `.kiro/steering/product.md` · `tech.md` · `structure.md` (Kiro) | <criar — conteúdo abaixo | ➖ já existe | ➖ o `AGENTS.md` vale como steering> |
| `AGENTS.md` na raiz (opencode) | <criar — conteúdo abaixo | ➖ já existe> |
| `.opencode/agents/sa-*.md`, os 2 (opencode) | <criar | alterar — diff abaixo> <· apagar os antigos: `<sa-autopilot · sa-pesquisador · sa-revisor · sa-verificador>`> |
| `opencode.json` com `.sabia/sabia.md` em `instructions` (opencode) | <criar | acrescentar | manter> |
| `playwright` em `.kiro/settings/mcp.json` (Kiro) · na chave `mcp` do `opencode.json` (opencode) | <acrescentar | ➖ já ligado | ➖ sem o Playwright> |
| `.sabia/planejamento/` | <criar `backlog.md` e as pastas | acrescentar <…> | manter> |
| `openspec/` (`openspec init --tools none`, OpenSpec) | <criar | ➖ já existe> |
| `.gitlab/merge_request_templates/Default.md` | <criar | ➖ já existe> |
| `<glossário>` | <criar | manter | ➖ não há> |
| `.gitignore` | <acrescentar `.sabia/local/` · <`/<caminho>/` de cada repositório> | manter> |
| `CODEOWNERS` | <➖ existe | sugestão abaixo — o time grava> |

(se a sessão é do Kiro) O Kiro pede confirmação para cada arquivo em `.kiro/agents` — se recusar um
por engano, diga `regravar <arquivo>`.

> ❓ **Gravo tudo?**
> `ok` grava · `<item>: <mudança>` ajusta antes · `parar` sai sem gravar
```

## W9 · Conferência e pronto (passos `conferir`, `commit` e `proximo`)

```
## 🧭 Etapa 9 de 9 · Conferência
`●●●●●●●●◉` Conferindo o que foi gravado.

| # | Verificação | Status |
|---|---|---|
| 1 | Agentes gerados = os combinados (tabela do gerador) | <✅ | ❌ <diferença>> |
| 2 | `kiro-cli agent validate` e `agent list`: os 2, sem os antigos (Kiro) | <✅ | ❌ <agente: campo> | ➖ sem kiro-cli> |
| 3 | `opencode debug agents` lista os `sa-*` (opencode) | <✅ | ❌ <agente que falta>> |
| 4 | Comandos do `.sabia/sabia.md`, um a um | <✅ <comando> <tempo> · … | ❌ <primeiro que falhou: erro em uma linha> | ⏸️ não rodado> |
| 5 | GitLab responde (`gitlab_listar_mrs`) | <✅ | ⏸️ <motivo> | ➖> |
| 6 | `pa` do ELM válido (`elm_status`) | <✅ | ❌ <faltando> | ➖ sem ELM> |
| 7 | Caminhos citados no `sabia.md` e no `agentes.json` existem | <✅ | ❌ <caminho>> |
| 8 | Ferramentas que varrem a raiz ignoram `.sabia/local/` | <✅ | ⚠️ <ferramenta>> |
| 9 | Workspace confiável (Kiro) | <✅ | ⚠️ confie no workspace para carregar agentes e skills> |
| 10 | `openspec list` acha `openspec/`; com validação, `openspec validate --all` (OpenSpec) | <✅ | ⚠️ <spec antiga reprovada> | ❌ <erro> | ➖ Kiro> |
```

Depois, numa mensagem só:

```
## ✅ Sabiá pronto · <projeto>
`●●●●●●●●●`

| Quero… | Diga | Agente |
|---|---|---|
| montar equipe e acordos | "monta o planejamento" | `sa-especificador` |
| registrar uma demanda nova | "nova demanda: …" | qualquer um |
| começar o que é meu | "minha próxima" ou "vamos trabalhar na <id>" | o do seu papel |
| saber onde parei | "onde parei?" | qualquer um |

### Próximo passo
<1. **Monte o planejamento** (`sa-planejamento.inicial`): equipe e acordos. | 1. **Nova demanda: …** (`sa-triar`).>

Na primeira sessão num agente desta máquina, cada pessoa preenche o perfil (`sa-status.perfil`: o usuário do GitLab, as equipes, a ativa e a autonomia preferida, em `.sabia/local/perfil.json`, fora do git); a skill que não o acha começa por ele.

### Commit
`<git add … && git commit -m "<padrão de commit, com a descrição configurar o Sabiá>">`

> ❓ **Faço o commit?**
> `ok` commita · `não` deixa para você
```

## C1 · Customizar — achar o ponto

```
## 🔀 Customizar · <o pedido, em poucas palavras>
Achei o ponto assim — confira.

| # | Passo | Travas | Saídas |
|---|---|---|---|
| 1 | `<passo>` | <travas | —> | <saídas | —> |
| 2 | `<passo>` 👉 | <…> | <…> |

**<skill>.<fluxo>.<passo>** · <resumo do passo>

(se há mais de um candidato) as opções numeradas logo acima da pergunta, a melhor com `⭐ (recomendado)`.

> ❓ **É este o ponto?**
> `ok` · `<n>` escolhe outra linha · `<id>` diz o ponto
```

## C2 · Customizar — a forma

```
## 🔀 Customizar · `<skill>.<fluxo>.<passo>`

| # | Forma | O que acontece |
|---|---|---|
| 1 | trocar o passo | cópia inteira em `.sabia/fluxo/<skill>/<fluxo>/passos/<passo>.md`, com a `branch_base`, para você editar |
| 2 | inserir um passo depois deste | `.sabia/fluxo/<skill>/<fluxo>/passos/<novo>.md` com as quatro seções + `inserir` no `<fluxo>.md` do projeto |
| 3 | remover o passo | <`remover` no `<fluxo>.md` do projeto | ➖ não removível — trava `<id>`> |
| 4 | trocar o template `<skill>/<nome>.md` | <cópia em `.sabia/template/<skill>/<nome>.md`, com a `branch_base` | ➖ o passo não usa padrão> |

As travas do fluxo continuam valendo em qualquer forma.

> ❓ **Qual forma?**
> `<n>` · `<n>: <id do passo novo>` (inserir) · `parar` sai sem gravar
```

## C3 · Customizar — regenerar

Também no "descustomizar" (a coluna Ação diz "apagar").

```
## 🔀 Customizar · `<skill>.<fluxo>.<passo>`

| Arquivo | Ação |
|---|---|
| `<.sabia/fluxo/… | .sabia/template/…>` | <criado — diff contra o original abaixo | alterado | apagar> |
| `<.sabia/fluxo/<skill>/<fluxo>/<fluxo>.md>` | <`inserir` · `remover` | apagar — ficou vazio | ➖> |
| `<.kiro/agents/<dono>.json · .opencode/agents/<dono>.md>` | <alterar — o delta no prompt, diff abaixo | manter> |

(se o gerador avisou) `⚠️ <aviso do gerador>`
(se o gerador recusou) o cartão de bloqueio com a mensagem dele — nada é gravado.

> ❓ **Gravo?**
> `ok` regenera os agentes · `editar` volta ao arquivo · `parar` deixa o override sem regenerar
```

## C4 · O que este projeto mudou?

```
## 🔀 O que este projeto mudou · <projeto>
<o bloco Fluxos (W5-F)>

<por linha: o diff do override contra o original compilado — trocado, padrão; o arquivo inteiro — inserido>

> ❓ **Quer mudar algo?**
> `ok` · `customizar <n>` · `descustomizar <n>` · `fundir <n>` (base ⚠️)
```

## T1 · Toolkits — o índice (fluxo `toolkits`, passo `indice`)

```
## 🧩 Toolkits · índice
<Só o índice público, que vem no Sabiá (as receitas do ECC) | Nenhum índice cadastrado — o público foi tirado>. Os
toolkits da sua casa estão no índice dela; com ele cadastrado, a lista junta os dois.

> ❓ **Qual o endereço do índice da sua casa?**
> `<url git ou pasta>` cadastra · `seguir` fica com o que há · `parar` sai
```

## T2 · Toolkits — o que fazer (fluxo `toolkits`, passo `listar`)

```
## 🧩 Toolkits · <instalar | atualizar | remover | os que existem> · <projeto>

| | # | Toolkit | Mais recente | No projeto | Para quê | Autor |
|---|---|---|---|---|---|---|
| <[✅] | [ ]> | <n> | `<nome>` <🔍 casa com o projeto | tipo `<tipo>`> | <versão | —> | <versão | —> | <descrição> | <autor.nome (autor.area) | —> |

(se há cópia) `↳ <cópia> customiza <base> <versão>` logo abaixo da base; as duas nunca marcadas juntas.

> ❓ **<Instalo | Atualizo | Removo> os marcados?**
> `ok` · `<n>: sim` · `<n>: não` · `<n>@<versão>` (uma versão anterior) · `parar` sai sem mudar nada
```

Só a lista ("quais existem?"): a tabela sem a coluna de marcação e sem a pergunta.

## T3 · Toolkits — o resultado (fluxo `toolkits`, passo `resultado`)

```
## ✅ Toolkits · <projeto>

| Toolkit | Antes | Agora | Skills ligadas |
|---|---|---|---|
| `<nome>` | <versão | —> | <versão | removido> | `<skill>` → `<agente>`, … |

(se o CLI avisou) `⚠️ <aviso>`

| Arquivo | Mudança |
|---|---|
| `<.sabia/config/agentes.json · .sabia/toolkits/<nome>/ · .agents/skills/<skill>/ · .kiro/agents/… · .opencode/agents/… · .sabia/sabia.md>` | <+n −m> |

> ❓ **Faço o commit `sabia: toolkits <nome> <versão>, …`?**
> `ok` commita · `push` commita e envia · `não` deixa para você
```

Já no projeto (sem nada a trazer): `✅ Os toolkits deste projeto já estão nele: vêm com o git.`, sem a pergunta.
