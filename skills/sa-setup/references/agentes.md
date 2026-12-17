# Agentes — o gerador e o `agentes.json`

Os agentes são **gerados**, nunca editados à mão. O comando `sabia agentes gerar` junta:

| Fonte | Onde | O quê |
|---|---|---|
| `perfis.json` | [../assets/agents/perfis.json](../assets/agents/perfis.json) | harness, segredos, os 2 modelos de permissão, a condicional banco e os 5 agentes |
| `sa-<nome>.md` | [../assets/agents/](../assets/agents/) | o prompt de cada um dos 5 agentes |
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
| `equipes` | `[{"sigla": "COR", "nome": "Core", "planejamento": ".sabia/planejamento", "branch_base": "<branch>", "branches_base": {"<repositório>": "<branch>"}, "elm": {"time", "categoria", "linha_do_tempo", "backlog"}}]` | as equipes do projeto, uma ou mais (Sabiá 3). `sigla`: de 3 a 5 letras maiúsculas, única no projeto, fora das séries do Sabiá (`EP`, `FT`, `AT`, `ATA`, `ADR`, `DEV`…), e para sempre: entra no id (`COR-FT-031`), na branch, no commit e no EWM. Com uma equipe, `planejamento` é `.sabia/planejamento`; com várias, uma subpasta por equipe, nenhuma dentro da outra. `branch_base` sem `origin/`; `branches_base` e `elm` são opcionais. A equipe ativa sai de `npx sabia equipe` |
| `ids_com_sigla` | `true` \| `false` | obrigatória com `equipes`. `true` no projeto novo: todo id leva a sigla. `false` só no projeto que veio do Sabiá 2, com uma equipe, até a migração dos ids terminar: o id antigo (`FT-031`) é lido como da equipe, e o novo já nasce com a sigla |
| `integracao` | `"<branch>"` | a branch de integração; só com duas equipes ou mais |
| `produto` | `".sabia/planejamento"` | Sabiá 2, sem `equipes`: a pasta do produto. Com `equipes`, sai da raiz |
| `branch_base` | `"<branch>"` | Sabiá 2, sem `equipes`: a branch base, sem `origin/`. Com `equipes`, sai da raiz (`equipes[].branch_base`) |
| `prefixo_branch` | `{"fatia": "<prefixo>", "bug": "<prefixo>", "urgente": "<prefixo>"}` | o prefixo da branch de trabalho, por tipo do item (ex.: `feature/`, `bugfix/` e, para o bug de prioridade `crítica`, `hotfix/`; `""` = sem prefixo). É sempre o que o projeto escolheu na `sa-setup`: nenhum fluxo traz prefixo fixo |
| `glossario` | `".sabia/glossario.md"` \| `null` | o glossário opcional (só sem GL do DOORS) |
| `adr` | `"docs/adr"` \| `null` | os ADRs opcionais |
| `elm` | `false` \| `{"pa": "<nome>", "bundle": "<caminho>", "regras": {"allow": [], "ask": [], "deny": []}}` | os dados da `sa-elm.setup`; as regras só entram com `elm` diferente de `false` |
| `toolkits` | `{"<nome>": {"pasta": ".sabia/toolkits/<nome>", "versao": "…", "sha": "…" \| null, "fonte": {…}}}` | os toolkits ligados, gravados por `sabia toolkits instalar`: a cópia no projeto (o manifesto na `pasta`, as skills na pasta de `pasta_skills`); `fonte` é de onde veio, para o `atualizar` |
| `pasta_skills` | ausente (= `.agents/skills`) \| `"por-alvo"` | para onde o `sabia toolkits` copia as skills dos toolkits: `.agents/skills/` (padrão; o Kiro IDE e o opencode leem sozinhos, o Kiro CLI pelo `skill://` de cada agente) ou uma cópia na pasta de cada alvo (`.kiro/skills/`, `.opencode/skills/`). Decidido na `sa-setup`; trocar e rodar `sabia toolkits instalar` refaz a cópia |
| `passos` | `[{"toolkit": "<nome>", "skill": "<caminho no toolkit.json>", "agente": true \| false}]` | as skills de toolkit com `passo`; `agente: true` gera o agente do toolkit |
| `agentes.<agente>.modelo` | `"<modelo>"` | o modelo, se não for o padrão |
| `agentes.<agente>.mcp` | `["<servidor>/<tool>" \| "<servidor>"]` | MCPs do projeto (banco: só a tool de consulta) |
| `agentes.<agente>.skills` | `["skill://~/.sabia/toolkits/<toolkit>/<versão>/skills/<skill>/SKILL.md"]` (com o prefixo `skill://`) | skills extras (de toolkit) |
| `agentes.<agente>.subagentes` | `[{"nome": "<agente>", "para": "<quando usar>"}]` | agentes do projeto como subagentes |

`<agente>` ∈ `sa-desenvolvedor` · `sa-especificador` · `sa-pesquisador` · `sa-revisor` · `sa-verificador`.

## `perfis.json`

Fica em `assets/agents/perfis.json`. Contém `harness`, `segredos`, os 2 modelos de permissão (`build` e `leitura`)
com allow, ask e deny, a condicional banco e os 5 agentes, cada um com `permissao` (`build`: `sa-desenvolvedor` e
`sa-especificador`; `leitura`: `sa-pesquisador`, `sa-revisor` e `sa-verificador`), `mode` (`primary` | `subagent`),
as skills que roda e os subagentes que chama. O `sa-verificador` tem as liberações (Executar, curl na URL de teste,
`CT.csv`), e o `sa-desenvolvedor`, o bloco `autopilot`. As regras ELM não ficam aqui: vêm de `elm.regras` do
`agentes.json`.

- **Harness** (deny): `.kiro/agents`, `.kiro/settings`, `.kiro/steering/sabia.md`, `.opencode`, `opencode.json`,
  `.sabia/config`, `.sabia/fluxo` e `.sabia/template`. Liberados: `.kiro/specs`, `openspec/`, `.sabia/planejamento` e
  `.sabia/creditos`.
- **build:** ler e editar sem restrição por pasta; push, merge, rebase, curl e wget em ask; `--force-with-lease` só da
  própria branch em ask; merge da branch base, `git pull` com merge, rebase interativo, `--force`, `reset --hard`, `--no-verify` e destrutivos em deny; GitLab: leitura allow, escrita ask.
- **leitura:** ler allow, editar deny, comandos e MCP só de leitura.
- **autopilot** (o `sa-desenvolvedor` como subagente na worktree): o push da própria branch (sem `--force`), o rebase
  dela na branch base e abrir ou atualizar o MR dela; merge do MR, ELM e rede bloqueados.

## Saída

- **Kiro:** `.kiro/agents/sa-<nome>.json` para os 5 agentes, só com nomes de capability em `tools` (sem
  `toolsSettings` nem `allowedTools`). `sa-pesquisador` e `sa-revisor` não recebem escrita; os limites por caminho e
  URL (o `CT.csv` e a URL de teste do `sa-verificador`) ficam no prompt. Só no motor v3 (a IDE ou
  `kiro-cli chat --agent-engine v3`).
- **opencode:** `.opencode/agents/sa-<nome>.md`, com `mode` `primary` (`sa-desenvolvedor`, `sa-especificador`) ou
  `subagent` (`sa-pesquisador`, `sa-revisor`, `sa-verificador`) e `permission`.
- O que não tem tradução num alvo sai no fim da saída do gerador.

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
  `.kiro/agents/<toolkit>-<agente>.json` e `.opencode/agents/<toolkit>-<agente>.md`, com as permissões dele. Ver
  [toolkits.md](toolkits.md).
- **Regra de chamada:** chama **em linha** → roda o fluxo chamado e volta ao passo; chama **subagente** → chama o
  agente e continua com a resposta; **passa a** → o fluxo termina, diz a próxima e para.

## Testes

Os testes do gerador, no repositório do Sabiá, cobrem os
5 agentes × 2 formatos, com e sem `elm`, o bloco `autopilot`, as liberações do `sa-verificador`, o mapeamento 1:1 de
papéis e o agente de toolkit com as permissões do dono. Mudar uma regra é no `perfis.json`, com o teste; os projetos
pegam a mudança com "regenerar os agentes".
