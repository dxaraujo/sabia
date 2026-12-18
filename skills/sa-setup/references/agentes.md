# Agentes — o gerador e o `agentes.json`

Os agentes são **gerados**, nunca editados à mão. O comando `sabia agentes gerar` junta:

| Fonte | Onde | O quê |
|---|---|---|
| `perfis.json` | [../assets/agents/perfis.json](../assets/agents/perfis.json) | os 6 agentes: descrição, `mode`, `capacidade`, skills e subagentes |
| `sa-<nome>.md` | [../assets/agents/](../assets/agents/) | o prompt de cada um dos 6 agentes |
| `agentes.json` | `.sabia/config/agentes.json` (projeto, versionado) | as escolhas do projeto |
| definições dos fluxos e `tipos.json` | o que vem no pacote do `npx sabia` da versão do `.sabia/instalacao.json` (nada dele fica no projeto; `--framework` troca) | o dono de cada fluxo, os passos com desvio e o passo que cria cada tipo |
| override | `.sabia/fluxo/` e `.sabia/template/` (projeto, esparso; harness) | o delta no prompt do agente que roda a skill do passo |

```bash
npx sabia agentes gerar --projeto <raiz>            # lista o que muda e mostra a tabela
npx sabia agentes gerar --projeto <raiz> --gravar   # grava
... --alvo kiro,opencode           # padrão: os alvos do agentes.json
... --framework <dir>              # padrão: o do pacote, na versão instalada (os testes passam outro)
```

Sai com código 1, sem gravar nada, se sobrou um `{{…}}`, se um caminho não existe ou é absoluto, ou se o override ou
um desvio de toolkit é recusado. Roda no passo `agentes` do `sa-setup.configurar` e no passo `regenerar` do
`sa-setup.customizar`.

As cópias da customização são do `npx sabia skills`, não do gerador:

```bash
npx sabia skills copiar sa-desenvolver.codificar.tarefa  # grava a cópia em .sabia/fluxo/ ou .sabia/template/: a base e o corpo compilado, com os links refeitos a partir da pasta dela (a que já existe fica)
npx sabia skills base sa-desenvolver.codificar.tarefa    # só imprime a base (o sha12 do original no framework), para gravar na cópia ao fundir
```

## `agentes.json`

Esquema fechado; chave desconhecida faz o gerador parar.

| Campo | Formato | O quê |
|---|---|---|
| `alvos` | `["kiro", "opencode"]` | as ferramentas do time |
| `sabia` | `"<versão>"` | a versão do Sabiá com que o projeto foi configurado; diferente da instalada → aviso |
| `formato_spec` | `"kiro"` \| `"openspec"` | o formato da spec (`.kiro/specs/` ou `openspec/changes/`) |
| `validar_spec` | `true` \| `false` (padrão `false`) | só no OpenSpec: o `openspec validate <change> --strict` roda no plano, no replanejar e antes do MR; `true` com o Kiro faz o gerador parar |
| `equipes` | `[{"sigla": "cor", "nome": "Core", "planejamento": ".sabia/planejamento", "branch_base": "<branch>", "branches_base": {"<repositório>": "<branch>"}}]` | as equipes do projeto, uma ou mais (Sabiá 3). `sigla`: de 3 a 5 letras, em minúsculas (como todo id do Sabiá), única no projeto, fora das séries do Sabiá (`EP`, `FT`, `AT`, `ATA`, `ADR`, `DEV`…), e para sempre: entra no id (`cor-ft-031`), na branch, no commit e no EWM. Com uma equipe, `planejamento` é `.sabia/planejamento`; com várias, uma subpasta por equipe, nenhuma dentro da outra. `branch_base` sem `origin/`; `branches_base` é opcional. O time, a categoria e o backlog do EWM não ficam aqui: estão no `pa`, em `ccm.equipes.<sigla>`. A equipe ativa sai de `npx sabia equipe` |
| `ids_com_sigla` | `true` \| `false` | obrigatória com `equipes`. `true` no projeto novo: todo id leva a sigla. `false` só no projeto que veio do Sabiá 2, com uma equipe, até a migração dos ids terminar: o id antigo (`ft-031`) é lido como da equipe, e o novo já nasce com a sigla |
| `integracao` | `"<branch>"` | a branch de integração; só com duas equipes ou mais |
| `repositorios` | `[{"nome": "backend", "caminho": ".", "remoto": "<url-git>", "principal": true}, {"nome": "frontend", "caminho": "repos/frontend", "remoto": "<url-git>"}]` | só com mais de um repositório; sem a chave, o projeto é o repositório atual. Exatamente um `principal`, com `caminho` `"."`: guarda o `.sabia/` e as specs. O `caminho` dos outros é relativo à raiz dele e igual para todos; de preferência dentro dela, porque o Kiro e o opencode pedem permissão a cada acesso fora da pasta aberta. O `remoto` não leva usuário nem senha. A base da equipe em cada um é a `branch_base`, ou a de `branches_base`. O caminho de uma máquina só vai em `.sabia/local/repositorios.json`, fora do git: `{"frontend": "~/codigo/frontend"}` |
| `produto` | `".sabia/planejamento"` | Sabiá 2, sem `equipes`: a pasta do produto. Com `equipes`, sai da raiz |
| `branch_base` | `"<branch>"` | Sabiá 2, sem `equipes`: a branch base, sem `origin/`. Com `equipes`, sai da raiz (`equipes[].branch_base`) |
| `prefixo_branch` | `{"fatia": "<prefixo>", "bug": "<prefixo>", "urgente": "<prefixo>"}` | o prefixo da branch de trabalho, por tipo do item (ex.: `feature/`, `bugfix/` e, para o bug de prioridade `crítica`, `hotfix/`; `""` = sem prefixo). É sempre o que o projeto escolheu na `sa-setup`: nenhum fluxo traz prefixo fixo |
| `glossario` | `"doors"` \| `".sabia/glossario.md"` \| `null` | onde mora o glossário, escolha do projeto: `"doors"` = o GL do DOORS (só com ELM); o arquivo = o oficial, um só do repositório, com ou sem ELM (nenhum GL em `elm/`); `null` = sem glossário |
| `adr` | `".sabia/adr"` (o padrão, sem a chave) \| `"<outra pasta>"` \| `null` | os ADRs opcionais: `<sigla>-NNNN-<titulo>.md`, com a sigla da equipe que decidiu e NNNN = o maior da sigla + 1 (`pab-0007-banco-de-filas.md`); `null` = o projeto não usa |
| `elm` | `false` \| `{"pa": "<nome>", "bundle": "<caminho>"}` | os dados da `sa-elm.setup`; com `elm` diferente de `false`, os agentes recebem o MCP `elm`. `elm.regras` (Sabiá 2) é descontinuada: gera aviso e é ignorada |
| `toolkits` | `{"<nome>": {"pasta": ".sabia/toolkits/<nome>", "versao": "…", "sha": "…" \| null, "fonte": {…}}}` | os toolkits ligados, gravados por `sabia toolkits instalar`: a cópia no projeto (o manifesto na `pasta`, as skills na pasta de `pasta_skills`); `fonte` é de onde veio, para o `atualizar` |
| `pasta_skills` | ausente (= `.agents/skills`) \| `"por-alvo"` | para onde o `sabia toolkits` copia as skills dos toolkits: `.agents/skills/` (padrão; o Kiro IDE e o opencode leem sozinhos, o Kiro CLI pelo `skill://` de cada agente) ou uma cópia na pasta de cada alvo (`.kiro/skills/`, `.opencode/skills/`). Decidido na `sa-setup`; trocar e rodar `sabia toolkits instalar` refaz a cópia |
| `passos` | `[{"toolkit": "<nome>", "skill": "<caminho no toolkit.json>", "agente": true \| false}]` | as skills de toolkit com `passo`; `agente: true` gera o agente do toolkit |
| `agentes.<agente>.modelo` | `"<modelo>"` | o modelo, se não for o padrão |
| `agentes.<agente>.mcp` | `["<servidor>/<tool>" \| "<servidor>"]` | MCPs do projeto (banco: só a tool de consulta) |
| `agentes.<agente>.skills` | `["skill://~/.sabia/toolkits/<toolkit>/<versão>/skills/<skill>/SKILL.md"]` (com o prefixo `skill://`) | skills extras (de toolkit) |
| `agentes.<agente>.subagentes` | `[{"nome": "<agente>", "para": "<quando usar>"}]` | agentes do projeto como subagentes |

`<agente>` ∈ `sa-desenvolvedor` · `sa-especificador` · `sa-pesquisador` · `sa-revisor` · `sa-verificador`.
`agentes.<agente>.permissao` (Sabiá 2) é descontinuada: gera aviso e é ignorada.

## `perfis.json`

Fica em `assets/agents/perfis.json`: os 6 agentes, cada um com `descricao`, `mode` (`primary` | `subagent` | `all`),
`capacidade`, as skills que roda e os subagentes que chama. Não há regras de permissão: os limites finos (harness,
segredos, git destrutivo, rede, autopilot) são travas em texto no `sa-<nome>.md`.

- **escrita** (`sa-desenvolvedor`, `sa-especificador`, `sa-autopilot`): edita; o resto fica no padrão do harness. O
  `sa-autopilot` só grava o `.sabia/local/loop-<id>.md` e a worktree (regra do prompt).
- **leitura** (`sa-pesquisador`, `sa-revisor`, `sa-verificador`): não edita; o `sa-verificador` grava só o `CT.csv`
  da spec. Os três têm shell, limitado pelo prompt.

## Saída

- **Kiro:** `.kiro/agents/sa-<nome>.json`, só com nomes de capability em `tools`: `read`, `write` (escrita e o
  `sa-verificador`), `shell`, `subagent` (quem chama subagentes) e `@gitlabpr`, `@elm` (com ELM) e os MCPs do projeto.
  Só no motor v3 (a IDE ou `kiro-cli chat --agent-engine v3`).
- **opencode:** `.opencode/agents/sa-<nome>.md`, com `mode` e `permission` mínima: `edit: deny` na leitura (no
  `sa-verificador`, liberado só o `CT.csv`), `task` com os subagentes, `skill` com as skills dele e
  `external_directory` com `~/.sabia/*` liberado. MCPs e shell ficam no padrão do opencode.
- O que liberar para perguntar menos está nos guias [harness-kiro.md](harness-kiro.md) e
  [harness-opencode.md](harness-opencode.md).

## O prompt

As skills instaladas são compiladas e não sabem do projeto. O que o projeto mudou chega pelo prompt, montado depois
do `sa-<nome>.md`:

- **Delta do override**, no agente que roda a skill do passo: passo trocado (leia o `.sabia/fluxo/…` no lugar do da
  skill), passo inserido (o arquivo e depois de qual) e passo removido. Template trocado vai a todos os agentes.
- **Recusa** (código 1): arquivo que não é passo nem template do Sabiá; cópia sem `branch_base`; operação que não é `inserir`
  nem `remover`; `remover` de passo com trava; `inserir` com id inválido, repetido, `depois` inexistente ou sem o
  arquivo.
- **Aviso:** a `branch_base` da cópia difere do original atual → compare e funda à mão.
- **Toolkit:** `skills[].papeis` e `steering[].papeis` mapeiam 1:1 (desenvolvedor → `sa-desenvolvedor`,
  especificador e produto → `sa-especificador`, pesquisador → `sa-pesquisador`, revisor → `sa-revisor`, verificador →
  `sa-verificador`). Tipos HF, UC, REG, MSG, EL, RF e RNF → `sa-especificador`; ET as-built → `sa-desenvolvedor`; critérios de revisão →
  `sa-revisor`; `verificacao` → `sa-verificador`. O desvio da codificação é `sa-desenvolver.codificar.tarefa`. Um
  agente de toolkit (`agentes[]`, ligado em `passos[].agente`) vira subagente do dono do passo, em
  `.kiro/agents/<toolkit>-<agente>.json` e `.opencode/agents/<toolkit>-<agente>.md`, com a capacidade do dono. Os marcadores `{{BASE}}`, `{{PREFIXO_BRANCH}}`,
  `{{PRODUTO}}`, `{{EXECUTAR}}` e `{{URL_TESTE}}` no prompt do toolkit viram texto que aponta para o `sabia.md`. Ver
  [toolkits.md](toolkits.md).
- **Regra de chamada:** chama **em linha** → roda o fluxo chamado e volta ao passo; chama **subagente** → chama o
  agente e continua com a resposta; **passa a** → o fluxo termina, diz a próxima e para.

## Testes

Os testes do gerador, no repositório do Sabiá, cobrem os 6 agentes × 2 formatos, a capacidade, o agente sem branch
nem URL do projeto, as chaves descontinuadas, as travas em texto, o mapeamento 1:1 de papéis e o agente de toolkit com
a capacidade do dono. Os projetos pegam a mudança com "regenerar os agentes".
