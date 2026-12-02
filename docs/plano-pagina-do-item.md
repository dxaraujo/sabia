# Plano — a página do item no Quadro Kanban

Plano de viabilidade e de implementação. Nada aqui está implementado. Telas de referência em
[`telas-pagina-do-item/`](telas-pagina-do-item/index.html). Versão alvo: **2.2.0**. Prazo: 1 dia.

## 1. Objetivo

Clicar num card do `sabia kanban` abre a página do item, `/item/<id>`: o cabeçalho com o próximo passo do fluxo num
botão, a ficha, a timeline, a barra com o que o item já guarda e, embaixo, um terminal que abre a CLI do agente (Kiro
ou opencode) já no agente dono do passo e com a frase de entrada. A pessoa não precisa lembrar qual skill, qual
agente nem qual frase: o quadro diz o passo e a quem cabe, e quem pode dispara.

O Sabiá não muda: a página só lê. Rodar pelo botão é o mesmo que a pessoa abrir a CLI ela mesma na pasta do projeto.

## 2. Decisões fechadas

| # | Decisão |
|---|---|
| 1 | Página própria, `/item/<id>`, aberta pelo clique no card, com link compartilhável e voltar ao quadro |
| 2 | Cabeçalho com id, tipo, situação, título e o botão do próximo passo; corpo Ficha \| Timeline; barra à direita; terminal (xterm.js) embaixo |
| 3 | A barra mostra só o que já existe no `backlog.md`, no `sprint-<nn>.md` e na ficha. Nenhum campo novo, e o git não é fonte. O responsável da tarefa em execução tem destaque: é quem comanda o botão |
| 4 | A timeline sai só do `backlog.md`, das sprints e da ficha (e da fase do `status.md`). A execução do terminal não é registrada |
| 5 | O botão respeita o papel: todos veem o passo e o dono; só dispara quem pode |
| 6 | Terminal só para quem abriu o quadro, na própria máquina. Pela rede, a página mostra sem terminal. O servidor monta o comando do estado do item; o cliente nunca manda comando |
| 7 | Kiro e opencode, em macOS, Windows e Linux/WSL. A cada disparo, a escolha rápida, com a última usada neste navegador marcada. Só aparecem as CLIs instaladas e que são alvo do projeto |
| 8 | Demonstração ao vivo para diretores; 1 dia de execução |
| 9 | **O Sabiá não instala o `node-pty`**: nem `dependencies`, nem `optionalDependencies`, nem instalação automática. A pessoa instala na máquina que roda o `sabia kanban`. O Sabiá detecta antes do uso, corrige só o `chmod +x` do `spawn-helper` e, sem o `node-pty` funcionando, o botão fica desabilitado com o link "Como habilitar o terminal". O link de instalação aponta para <https://github.com/microsoft/node-pty>. A detecção se refaz sem reiniciar o `sabia kanban` |

| 10 | Modo de abertura da CLI (TUI ou simples): o usuário escolhe vendo, no terminal da página. O servidor tem uma tabela de comandos por CLI e modo; a escolha rápida ganha o seletor TUI \| simples, lembrado no navegador. Depois da escolha, o padrão fica fixo e o seletor sai |
| 11 | **Sem worktree e sem mudança no Sabiá**: nada em `fluxo/`, `skills/`, `template/` nem nos agentes; tudo fica no CLI. Os botões de `sa-desenvolver.iniciar` e `.codificar` ficam habilitados, com aviso: o agente troca a branch da pasta do projeto e, até ela voltar à base, o quadro deixa de gravar e lê o estado daquela branch (o `podeGravar` de `cli/acoes.mjs`). A página mostra sempre quando a pasta não está na branch base |
| 12 | Quem dispara: o responsável da tarefa e, nos fluxos de ficha, pitch e PRD, também quem tem `produto` |
| 13 | Épico: a aba é **Documentos** (pitch e PRD, com o Aprovado de cada um) mais a lista das fatias filhas. Sustentação: o registro do atendimento |
| 14 | Impedido: a página libera direto, pela ação `liberar` do `/acao`, com as regras do quadro |
| 15 | Review na timeline: a data é o fim da sprint |
| 16 | A busca do PTY aceita `node-pty` e, depois, `@lydell/node-pty`. A mensagem aponta o GitHub do `microsoft/node-pty` e cita o `@lydell/node-pty` como alternativa para Linux e WSL |
| 17 | `ws` como dependência |
| 18 | O bloco Desenvolvimento da barra (Fase, Trilha, Autonomia, MR) fica |
| 19 | `docs/a-fazer.md`: tudo em Verificar, sem seção nova |

O xterm.js vai embutido no pacote do `sabia` (JS puro) e é servido pelo servidor local, sem CDN.

## 3. Fatos conferidos nesta máquina (macOS arm64, Node 24.21, npm 12.2)

| Fato | Resultado |
|---|---|
| `kiro-cli chat --agent <a> "<prompt>"` (2.37.0) | existe. O motor padrão é o V2; o README do Sabiá exige o V3. O comando leva `--agent-engine v3` |
| `opencode --agent` (2.2.6, a TUI padrão) | **não existe**: "Unrecognized flag: --agent in command opencode". A TUI padrão só tem `--prompt` |
| `opencode mini --agent <a> --prompt <p>` | funciona: aceitou um agente de `.opencode/agents/`, enviou o prompt sozinho, respondeu e seguiu aberto (conferido: vivo 30 s depois, até o teste encerrá-lo) |
| `OPENCODE_CONFIG_CONTENT='{"default_agent":"<a>"}' opencode --standalone --prompt <p>` | funciona: a TUI completa abre no agente, envia o prompt e mostra a resposta. Sem `--standalone` a variável é ignorada (quem lê a configuração é o serviço em segundo plano) |
| `opencode run --agent <a> <msg>` | existe, mas é a execução com uma mensagem; não foi testada como sessão interativa |
| `npm i -g node-pty` (1.1.0) | o npm bloqueia os scripts de instalação. No macOS o binário vem pronto em `prebuilds/darwin-arm64/`, mas o `spawn-helper` fica `644`: `spawn` falha com `posix_spawnp failed.` Depois de `chmod 755` no `spawn-helper`, funciona |
| `npm i -g node-pty` no Linux e no WSL (não conferido) | o 1.1.0 não traz binário de Linux: quem compila é o script de instalação, que o npm novo bloqueia. O aviso do próprio npm dá a saída: `npm i -g --allow-scripts=node-pty node-pty`, com python3, make e g++ já instalados |
| import de módulo global | `import("node-pty")` de outro pacote falha (`ERR_MODULE_NOT_FOUND`). `createRequire(<npm root -g>/_)("node-pty")` acha |
| instalar com o processo no ar | o resolvedor do Node **guarda a falha**: depois de um `require("node-pty")` que não achou, o mesmo processo segue sem achar, mesmo instalado. Carregar pelo caminho absoluto do `main`, só depois de o `fs.existsSync` ver o `package.json`, funciona no mesmo processo. Módulo que falhou ao carregar e foi consertado carrega de novo |
| `npm root -g` | a saída do npm mascara trechos que parecem segredo (um UUID no caminho virou `***`). Caso raro; a variável `SABIA_NODE_PTY` cobre |
| `@homebridge/node-pty-prebuilt-multiarch` 0.15.0 | tem script de instalação (`node scripts/prebuild.js \|\| node-gyp rebuild`): o npm novo bloqueia do mesmo jeito |
| `@lydell/node-pty` 1.1.0 | binário pronto para darwin, win32 e linux (x64 e arm64) por `optionalDependencies`, sem script; o `spawn-helper` já vem `755` e o `spawn` funcionou sem `chmod`. O `latest` dele é beta (1.2.0-beta.18). Linux não conferido aqui |
| `@xterm/xterm` 6.0.0 · `@xterm/addon-fit` 0.11.0 · `ws` 8.23.1 | JS puro, sem script de instalação. `lib/xterm.js` 489 KB, `css/xterm.css` 7 KB, `lib/addon-fit.js` 2 KB; o pacote do xterm ocupa 6 MB instalado (mapas) |
| `sa-desenvolver.iniciar` e `.codificar` (IA supervisionada e manual; lido) | trocam a branch do checkout (`git switch`). O quadro lê o `backlog.md` da árvore de trabalho e só grava na branch base |
| quem troca de branch em `fluxo/` (lido) | só três lugares: `sa-desenvolver.iniciar.branch` (`git switch -c`), `commit-na-branch-base` (vai à base e volta) e `sa-verificar.revisao-humana.branch` (`git checkout <id>`). A `sa-revisar.mr` só faz `git fetch`, sem checkout. A `sa-desenvolver.encerrar` mescla pelo MCP e grava na base |

Não conferido: Windows (ConPTY, shims `.cmd`), Linux e WSL; pedido de permissão e pergunta no `opencode mini`; o
`kiro-cli chat` com `--agent-engine v3` dentro de um PTY do `node-pty`.

## 4. Arquitetura

### 4.1 Arquivos

| Arquivo | O quê |
|---|---|
| `cli/item.mjs` (novo) | `itemDoProjeto`, `lerFicha`, `lerDocumento`, `timelineDe`, `paginaItem`, `clienteItem`, `CSS_ITEM` |
| `cli/passo.mjs` (novo) | as tabelas `PASSOS`, `ALTERNATIVAS` e `AGENTES`, `proximoPasso`, `passoPorCaso`, `quemPode` |
| `cli/terminal.mjs` (novo) | a tabela `COMANDOS` (CLI × modo), `MODO_PADRAO`, `ESCOLHER_MODO`, `comandoDe`, `clisDoProjeto`, `detectarPty`, `ligarTerminal` (sessões, bilhetes, WebSocket) |
| `cli/kanban.mjs` | `servirQuadro` ganha as rotas do item e o `upgrade`; `cliente()` ganha o clique no card; o `fechar` encerra as sessões |
| `cli/status.mjs` | sem mudança: a página usa o que ele já exporta (`statusDoProjeto`, `sprintsDe`, `tabela`) |
| `cli/acoes.mjs` | `usuarioDaMaquina` devolve também `desenvolvedor` e `especificador` |
| `cli/sabia.mjs` | o comando `kanban` detecta o node-pty na subida (`q.item.aquecer()`); a ajuda do `sabia kanban` cita a página do item e a `SABIA_NODE_PTY`. `temComando` e `comandoOpencode` ficam onde estão: o `terminal.mjs` procura os comandos com o `exec` que recebe |
| `cli/package.json` | `version` 2.2.0; `files` + `item.mjs`, `passo.mjs`, `terminal.mjs`; `dependencies` + `@xterm/xterm` 6.0.0, `@xterm/addon-fit` 0.11.0, `ws` 8.23.1 (versões exatas). **Sem `node-pty`** |
| `cli/item.test.mjs`, `cli/passo.test.mjs`, `cli/terminal.test.mjs` (novos) | `node --test`, com projeto sintético em pasta temporária, como o `sabia.test.mjs` |

`fluxo/` não vai no pacote do CLI (`files`): a tabela de passos é estática em `cli/passo.mjs`, e quem a confere contra
`fluxo/` é o teste, que roda no repositório.

### 4.2 Rotas novas do `servirQuadro`

| Rota | Quem | O quê |
|---|---|---|
| `GET /item/<id>` | todos | a página do item (HTML único, JSON em `<script id="dados">`, como o quadro). Id fora do padrão `^[A-Za-z]{2,3}-\d{1,5}$` ou fora do backlog → 404 com o link de volta |
| `GET /item/<id>/dados.json` | todos | o JSON do item (o mesmo embutido). A página o relê depois que a sessão do terminal termina e no "Verificar de novo" |
| `GET /vendor/xterm.js` · `/vendor/xterm.css` · `/vendor/addon-fit.js` | todos | os arquivos do pacote, achados com `createRequire(import.meta.url).resolve("@xterm/xterm/package.json")`. Lista fechada de três nomes; `cache-control: max-age=3600` |
| `POST /terminal/abrir` | só local, com `x-sabia-token` e `Origin` igual à própria origem | corpo `{ "id": "FT-031", "cli": "kiro", "cols": 120, "rows": 16 }`. O servidor recalcula o passo, confere a permissão, monta o comando e abre a sessão (ou devolve a que já existe). Resposta `{ ok, sessao, bilhete, comando }`; `bilhete` vale uma conexão, por 30 s |
| `GET /terminal/ws?b=<bilhete>` (Upgrade) | só local | o WebSocket da sessão (4.7) |
| `POST /terminal/encerrar` | só local, com token | `{ "id": "FT-031" }`: encerra a sessão do item |

Pela rede, `terminal` vai `{ disponivel: false, motivo: "rede" }` no JSON e as rotas `/terminal/*` respondem 403, como o
`/acao` hoje.

### 4.3 Os dados do item — `itemDoProjeto`

```js
/** O item da página: o card da `sabia status`, as tarefas dele em todas as sprints, a ficha (ou o pitch e o PRD, ou
 *  o registro), a timeline e o próximo passo. Só lê. */
export function itemDoProjeto({ projeto, id, exec, agora, usuario, local, terminal })
// → { versao: 1, sabia, projeto, gerado_em, usuario, local,
//     item,          // o card de statusDoProjeto().quadro.itens, sem mudança, + relator, obs, coluna_nome
//     tarefas,       // [{ sprint, aberta, trabalho, responsavel, tarefas, iniciada_em, concluida_em, lead_time_dias, em_curso }]
//     em_curso,      // { usuario, nome, trabalho, desde } | null — o responsável da tarefa em execução
//     filhas,        // épico: [{ id, titulo, status, coluna_nome }]
//     documento,     // { tipo: "ficha"|"epico"|"registro", arquivo, ...lerFicha() } | null
//     timeline,      // [{ dia, quem, texto, nota, fonte }]
//     passo,         // proximoPasso(): 4.5
//     clis,          // [{ id: "kiro"|"opencode", nome, agente_ok }]
//     terminal,      // { disponivel, motivo, detalhe, de_onde, versao, comando_chmod }
//     pessoas }
```

- Chama `statusDoProjeto` uma vez (como o quadro) e pega o card pelo id; não repete regra de coluna, aviso nem `pode`.
- `tarefas` sai de `quadro.sprints` (todas as sprints, já lidas). `em_curso` é a mesma regra do `status.mjs` e do
  `acoes.mjs`: a linha com `iniciada_em`, sem `concluida_em` e com Responsável; sem ela, o `responsável` do item.
- `relator` e `obs` vêm da linha do `backlog.md` (`tabela(texto, "id")`), que o card hoje não leva.
- Documento do item, pela pasta de `status.mjs` (`.sabia/planejamento`), achado pelo id no começo do nome:
  fatia e bug → `fatias/<ID>-*.md` (aba **Ficha**); épico → `epicos/<ID>-*/pitch.md` e `prd.md` (aba **Documentos**:
  os dois, cada um com o seu Aprovado, e a lista das fatias filhas, com a situação e o link de cada uma);
  sustentação → `sustentacao/<ID>-*.md` (aba **Registro**). Sem arquivo → `documento: null`, e a aba diz o que falta.
- `pasta`: `{ branch, base, na_base }`, a branch da pasta do projeto: fora da base, a página mostra a faixa de aviso.

### 4.4 O parser da ficha — `lerFicha(texto)`

Um parser só para os três formatos (são o mesmo esqueleto: título, linhas `**Campo:** valor` e seções `## `).

```js
// → { titulo, aprovado: { usuario, data, anuencia } | null,
//     campos: { Tipo, Pai, "Especificação", Categoria, ... },        // as linhas **X:** do topo, separadas por " · "
//     secoes: [{ titulo, html }],                                     // na ordem do arquivo; seção vazia fica de fora
//     regras: [{ n, texto, fonte }], cenarios: [{ n, titulo, dado, quando, entao }],
//     em_aberto: [{ pergunta, para, bloqueia }],                      // tabela(…, "Pergunta")
//     decisoes: [{ n, decisao, porque, quem, quando, fonte }],        // tabela(…, "D-nn")
//     dor: [{ ok, texto }] }
```

- `aprovado`: `**Aprovado:** <usuario> · AAAA-MM-DD[ · anuência de <usuario>]`; `—` → `null`.
- `secoes[].html` sai de um conversor pequeno, `mdParaHtml` (parágrafo, lista, `- [x]`, tabela, `**negrito**`, `` `código` ``),
  que escapa tudo antes (`esc`) e não aceita HTML do arquivo. A página desenha Regras, Cenários, Em aberto, Decisões
  e DoR pelos campos estruturados e o resto pelo `html`.
- Reaproveita `tabela`, `celulas` e `semValor` de `status.mjs`.

### 4.5 A timeline — `timelineDe`

As fontes só têm data (AAAA-MM-DD), sem hora. A timeline agrupa por dia, do mais novo para o mais antigo; no lugar da
hora, a coluna da direita diz de onde o fato foi lido. Dentro do dia, a ordem é fixa: cadastro, decisão, aprovação,
início de tarefa, impedimento, liberação, saída da sprint, fim de tarefa, review, conclusão.

| Evento | Fonte | Regra |
|---|---|---|
| `<relator>` cadastrou o item (nota: `origem …`, `veio de …`) | `backlog.md` | `entrou_em`, `relator`, `obs` |
| item impedido / liberado, com motivo, por quem e os dias | `backlog.md` | `obs`: `impedida <d1> a <d2>: <motivo>` → dois eventos |
| item impedido (em curso), cancelado | `backlog.md` | `motivo` (`lerMotivo`): `desde`, `por`, `até`, `de` |
| saiu da sprint | `backlog.md` | `obs`: `saiu da <sprint> em <data> (…)` |
| reserva de capacidade estourada: decisão | `backlog.md` | `obs`: `… (<usuario>, <data>)` |
| `<responsável>` iniciou / concluiu `<trabalho>` (com os dias) | `sprint-<nn>.md` | cada linha do item, em toda sprint: `iniciada_em`, `concluida_em` |
| `<quem>` aprovou a ficha / o pitch / o PRD | ficha · `pitch.md` · `prd.md` | `Aprovado` |
| `<quem>` decidiu `D-nn`: `<decisão>` (nota: por quê, fonte) | ficha · `pitch.md` · `prd.md` | tabela Decisões, `Quem` e `Quando` |
| feedback da review, `— por <quem>` | `sprint-<nn>.md` | linha `- <id> · …` da `## Review`; ideia que virou o item: `(… <id>)` no fim. Dia: o `fim` da sprint |
| lição do ciclo com `origem <id>`; `cancelada <id> (<motivo>)` na linha `Backlog:` | `sprint-<nn>.md` | `## Retro` e `## Review` |
| item concluído (lead time) | `backlog.md` | `concluida_em` |
| Fase atual, com o Retomar (primeiro da lista, no dia de hoje) | `status.md` | só no item em andamento; sem data própria |
| desvio (`Data`, `Tipo`, `O quê`) | `status.md` | tabela Desvios; fica para o fim da fila (fatia 3) |

Nome de pessoa: `quadro.pessoas[usuario] ?? usuario`. `externo: <área>` fica como está. Quem não é pessoa (liberação
sem autor, fase) aparece como "sistema", sem nome.

### 4.6 O próximo passo — `cli/passo.mjs`

A máquina de `fluxo/sa-status/item/passos/*.md` em código, na mesma ordem dos passos de caso: o primeiro que casa decide.

```js
export const PASSOS = [ { caso, quando(item, ctx), fluxo, rotulo, quem, prompt } … ];
export function proximoPasso(item, ctx)   // ctx: { tarefas, em_curso, documento, mr, usuario, equipe, local, terminal, clis }
// → { caso, fluxo, agente, rotulo, prompt, cabe: { regra, texto, usuarios: [..] },
//     dispara: { ok, motivo },               // motivo ∈ papel · rede · fora-da-equipe · sem-terminal · sem-cli · autopilot
//     alternativas: [{ fluxo, agente, rotulo, prompt, dispara }] } | null
// em cli/terminal.mjs:
export function comandoDe({ cli, modo, agente, prompt, arquivo })   // → { arquivo, args: [..], env: {..}, mostra, modo }
```

**Tabela de casos** (o `<id>` entra no lugar do exemplo; o agente é o `dono` do fluxo):

| # | Caso (passo da `sa-status.item`) | Estado | Fluxo | Agente | Botão | Prompt enviado | Cabe a |
|---|---|---|---|---|---|---|---|
| 1 | `terminal` | concluída ou cancelada, nada a fechar | — | — | sem botão: "Item concluído" / "Item cancelado" | — | — |
| 2 | `terminal` | concluída, falta publicar no ELM (`falta`) | `sa-elm.publicar` | `sa-especificador` | Publicar no ELM | `publicar a FT-031` | `especificador` |
| 3 | `impedida` | `impedida` · `impedido` | — (ação `liberar` do `/acao`) | — | Liberar o item | sem agente: abre o modal Liberar do quadro (motivo, por quem, desde quando, para onde volta) e grava com commit e push | `produto` ou o responsável da tarefa em curso (o `pode` do card), na branch base e com a árvore limpa |
| 4 | `triagem-e-refinamento` | fatia ou bug `nova` | `sa-triar.triar` | `sa-especificador` | Triar | `triar a FT-031` | qualquer pessoa da equipe |
| 5 | `triagem-e-refinamento` | fatia ou bug `aceita` | `sa-refinar.detalhar` | `sa-especificador` | Refinar a ficha | `refinar a FT-031` | o responsável da tarefa de especificação; sem ele, qualquer pessoa da equipe. E quem tem `produto`, que aprova |
| 6 | `desenvolvimento` | `elegivel` | `sa-desenvolver.iniciar` | `sa-desenvolvedor` | Puxar para desenvolvimento | `pegar a FT-031` | o responsável da tarefa de desenvolvimento; sem ele, qualquer `desenvolvedor` |
| 7 | `desenvolvimento` | em andamento, coluna `iniciada` · `implementando` · `revisando` · `verificando` · `retrabalho`, ou devolvido pelo autopilot | `sa-desenvolver.codificar` | `sa-desenvolvedor` | Retomar a codificação (retrabalho: Corrigir os achados do MR) | `retoma a FT-031` | o responsável da tarefa em curso |
| 8 | `desenvolvimento` | em andamento, Autonomia `IA autopilot`, sem devolução | — | — | desabilitado: "No autopilot: espere a devolução" | — | — |
| 9 | `desenvolvimento` | coluna `pr-aberto` | `sa-revisar.mr` | `sa-desenvolvedor` | Revisar o MR | `revisa o MR da FT-031` | `desenvolvedor` ≠ autor |
| 10 | `desenvolvimento` | coluna `encerramento` (MR mesclado sem concluir, ou falta arquivar a spec) | `sa-desenvolver.encerrar` | `sa-desenvolvedor` | Encerrar o item | `fecha a FT-031` | o responsável do item (o autor) |
| 11 | `epico` | `a-moldar` | `sa-refinar.moldar` | `sa-especificador` | Moldar o épico | `moldar o EP-04` | o responsável da tarefa de especificação; sem ele, qualquer pessoa da equipe. E quem tem `produto`, que aprova |
| 12 | `epico` | `em-especificacao`, `prd.md` sem Aprovado | `sa-prd.prd` | `sa-especificador` | Escrever o PRD | `escrever o PRD do EP-04` | idem |
| 13 | `epico` | `em-especificacao`, `prd.md` aprovado | `sa-refinar.fatiar` | `sa-especificador` | Fatiar o PRD | `fatiar o EP-04` | idem |
| 14 | `epico` | `fatiado` | — | — | sem botão: a barra lista as fatias, cada uma com o link e o passo dela | — | — |
| 15 | `sustentacao` | sustentação `nova` ou `em-andamento` | `sa-atender.atender` | `sa-desenvolvedor` | Atender | `atender o AT-012` | `nova`: qualquer pessoa da equipe; `em-andamento`: o responsável |
| 16 | nenhum casou (status fora do framework, `sem-dados`) | — | `sa-status.item` | `sa-desenvolvedor` | Ver o estado no agente | `FT-031` | qualquer pessoa da equipe |

Os casos 6 e 7 **trocam a branch da pasta do projeto** (`troca_branch: true` no passo). O botão fica habilitado, e
o diálogo antes do disparo avisa: "O agente vai trocar a branch desta pasta para a do item. Até a pasta voltar à
`<base>`, o quadro deixa de gravar e mostra o estado daquela branch." Com a pasta fora da base, toda página do item
mostra a faixa "A pasta do projeto está na branch `<x>`: o quadro só grava na `<base>`".

Alternativas (o menu "⋯" ao lado do botão), só as que o estado permite:

| Estado | Alternativa | Prompt | Cabe a |
|---|---|---|---|
| `pr-aberto` | `sa-desenvolver.encerrar` — "O MR foi aprovado: encerrar" | `o MR da FT-031 foi aprovado` | o autor. Com o GitLab, só aparece se o MR está aprovado (ver abaixo); sem ele, aparece sempre, e o fluxo confere |
| qualquer não terminal | `sa-status.item` — "Ver o estado no agente" | `FT-031` | qualquer pessoa da equipe |

Todo prompt é uma frase do `quando` do fluxo, com o id trocado. São só letras, números, espaço, hífen e `!`: sem aspas
nem caractere de shell.

**Quem pode (`quemPode`)**. A regra de cada caso devolve os usuários a quem o passo cabe e se o usuário da máquina é
um deles:

- `responsavel-em-curso`: `em_curso.usuario`.
- `responsavel-ou-papel(trabalho, booleana)`: a linha aberta daquele trabalho na sprint aberta tem Responsável → só
  ele; não tem → quem tem a booleana (`nenhuma` = qualquer membro ativo do `equipe.json`).
- `…-ou-produto` (confirmado): nos casos 5, 11, 12 e 13 (ficha, pitch e PRD), quem tem `produto` também dispara, mesmo com
  responsável na tarefa: a aprovação desses documentos é dele, dentro do próprio fluxo. O texto do botão diz os dois:
  "Cabe a Bia Lima (responsável da especificação) ou a quem tem produto (Ana Souza), que aprova".
- `desenvolvedor-nao-autor`: quem tem `desenvolvedor` e não é o autor do MR. O autor é o do MR aberto no GitLab
  (`mrs_aguardando.itens[].autor`); sem o GitLab, o `responsável` do item (a `sa-desenvolver.iniciar` grava quem puxou).
- `produto-ou-em-curso`: o `pode` que o card já traz.
- `papel(booleana)`: quem tem a booleana.

`dispara.ok` exige, além de caber: página local (`local`), usuário no `equipe.json`, `terminal.disponivel` e ao menos
uma CLI (o caso 3, Liberar, pede só o `gravacao.ok` do quadro). Sem um deles o botão fica desabilitado, e o texto diz o primeiro motivo, nesta ordem: `rede`,
`fora-da-equipe`, `papel` (com os nomes de quem pode), `sem-cli`, `sem-terminal` (com o link "Como habilitar o
terminal"). O servidor refaz a mesma conta no `POST /terminal/abrir`; o botão desabilitado é só o aviso.

`usuarioDaMaquina` passa a devolver `{ usuario, nome, produto, desenvolvedor, especificador }` (hoje só os três
primeiros). O `pode` do card não muda.

**O que a prosa distingue e o `statusDoProjeto` não vê**:

| Caso da prosa | No plano |
|---|---|
| MR aprovado com CI verde × esperando revisão | não lido na 2.2.0: a alternativa "O MR foi aprovado: encerrar" aparece sempre para o autor, e a `sa-desenvolver.encerrar` confere a aprovação e o CI. A leitura da aprovação no GitLab foi ao `a-fazer` |
| `prd.md` aprovado | leitura nova: `lerFicha(prd.md).aprovado` |
| MR fechado sem merge | não detectado: o item segue em `pr-aberto` pela Fase. Quem abre o agente cai na entrada do fluxo, que mostra. Vai ao `a-fazer` |
| Trava de artefato | não calculada na página. O fluxo disparado para na própria entrada. Vai ao `a-fazer` |
| Aceite humano pedido | não detectável. A `sa-verificar.revisao-humana` fica fora da página na 2.2.0 |
| Em andamento sem branch publicada | cai no caso 7, do responsável; a entrada do fluxo resolve |
| `elegivel` com branch (voltou na virada) | cai no caso 6 |
| Liberar | a página usa o `/acao` do quadro (`{ tipo: "liberar", id }`), com o mesmo modal e as mesmas regras (`preparar` e `executar` de `acoes.mjs`); depois de gravar, a página recarrega. Não passa pelo terminal: funciona sem `node-pty` |

**Sincronia com `fluxo/`** — `cli/passo.test.mjs`, lendo `../fluxo` do repositório:

1. todo `fluxo` da tabela e das alternativas existe (`fluxo/<skill>/<fluxo>/<fluxo>.md`);
2. o `agente` da tabela é o `dono` do frontmatter desse fluxo;
3. o `prompt`, com o id do exemplo, está no `quando` do frontmatter (a frase é do fluxo, não inventada);
4. todo `sa-x.y` citado em `fluxo/sa-status/item/passos/{terminal,impedida,triagem-e-refinamento,desenvolvimento,epico,sustentacao}.md`
   está na tabela ou numa lista `FORA` do teste, com o motivo ao lado (hoje: `sa-refinar.ajustar`, `sa-status.situacao`
   e `sa-verificar.revisao-humana`);
5. a booleana de `cabe` não é mais frouxa que o `papel` do passo `entrada` do fluxo.

Fluxo renomeado, dono trocado ou caso novo na prosa quebra o teste.

### 4.7 Terminal — `cli/terminal.mjs`

**CLIs do projeto (`clisDoProjeto`)**: alvo em `alvos` do `.sabia/config/agentes.json` (padrão `["kiro"]`) **e** comando
achado (`kiro-cli`; `opencode` no PATH ou o do app, `comandoOpencode()`) **e** o arquivo do agente do passo no projeto
(`.kiro/agents/<agente>.json`; `.opencode/agents/<agente>.md`). Nenhuma → `dispara.motivo = "sem-cli"`, com o que falta.
Uma só → a escolha não aparece. A última usada fica em `localStorage["sabia-cli"]`.

**Comando por CLI (`comandoDe`)** — sempre `argv` em lista, sem shell:

| CLI | Modo | Comando |
|---|---|---|
| Kiro | `tui` (padrão) | `kiro-cli chat --tui --agent-engine v3 --trust-workspace --agent <agente> "<prompt>"` |
| Kiro | `simples` | `kiro-cli chat --agent-engine v3 --trust-workspace --agent <agente> "<prompt>"` (o mesmo, sem `--tui`; ver a nota) |
| opencode | `tui` (padrão) | `opencode --standalone --prompt "<prompt>"`, com `OPENCODE_CONFIG_CONTENT={"default_agent":"<agente>"}` no ambiente (contorno aceito pelo usuário: a TUI não tem `--agent`) |
| opencode | `simples` | `opencode mini --agent <agente> --prompt "<prompt>"` |

A tabela é `COMANDOS` em `cli/terminal.mjs`, com `MODO_PADRAO` (o modo de cada CLI quando o cliente não escolhe) e
`ESCOLHER_MODO` (com `true`, o diálogo do disparo mostra o seletor TUI | simples, lembrado em
`localStorage["sabia-modo-cli"]`). Decidido depois da comparação: as duas CLIs abrem com TUI (`MODO_PADRAO`) e
`ESCOLHER_MODO = false`, então o seletor sai e o modo pedido pelo cliente é ignorado. O cliente manda só `cli`; o
comando continua saindo do servidor. O Kiro abre com `--trust-workspace` (decisão do usuário): a pasta do projeto é
confiada só naquela abertura, sem a pergunta "Trust this workspace?", e nada é gravado em `~/.kiro`. Sem
`--trust-tools` nem `--trust-all-tools`: as permissões das ferramentas são as do agente.

Nota do Kiro (conferido no `kiro-cli` 2.37.0, num PTY do node-pty): o `--tui` existe na raiz (`kiro-cli --help`:
"Launch chat in TUI mode") e no `chat` ("Use the new terminal UI"). No motor V3, com e sem `--tui` a abertura foi
idêntica byte a byte até a pergunta "Trust this workspace?" (não respondida na conferência: o "sim" grava em
`~/.kiro`). O `--legacy-ui` é recusado com o V3 ("Conflicting options: --legacy-ui cannot be used with
--agent-engine=v3"), e sem o V3 os agentes do Sabiá não abrem. Ou seja: hoje o Kiro só tem um modo de verdade, e o
"simples" dele fica na tabela à espera da comparação do usuário além da pergunta de confiança.

`cwd` = a raiz do projeto. Ambiente = o do `sabia kanban`, mais `TERM=xterm-256color` e `COLORTERM=truecolor`.

**Detecção do node-pty (`detectarPty`)**

```js
export async function detectarPty({ projeto, exec, env = process.env, forcar = false })
// → { disponivel: true,  motivo: null, de_onde: "<pasta do pacote>", origem: "env"|"projeto"|"global"|"sabia", versao }
//   { disponivel: false, motivo: "nao-encontrado" | "falhou-ao-carregar" | "spawn-falhou" | "sem-permissao",
//     detalhe, de_onde, comando_chmod }
```

1. **Onde procura**: primeiro o `node-pty` em todos os lugares abaixo, na ordem; depois o `@lydell/node-pty` nos
   mesmos lugares (ele traz o binário no pacote `@lydell/node-pty-<platform>-<arch>`, ao lado, e o `spawn-helper` já
   vem com permissão). Cada candidato achado passa pelos passos 2 a 4, e **vale o primeiro que passa no teste de
   spawn**: um `node-pty` instalado e quebrado (o caso do Linux sem compilador) não esconde um `@lydell` que funciona.
   Se nenhum passa, o motivo mostrado é o do primeiro candidato. Os lugares:
   `SABIA_NODE_PTY` (a pasta do pacote ou a `node_modules` que o contém) → `<projeto>/node_modules` →
   `npm root -g` (rodado uma vez por processo, com o `exec`; no Windows, `npm.cmd`) → a `node_modules` do próprio
   `sabia` (`createRequire(import.meta.url)`, para quem instalou os dois lado a lado). Cópia aninhada dentro de outro
   pacote global não conta: só olha `<raiz>/node-pty` e `<raiz>/@lydell/node-pty`. O JSON diz qual foi (`pacote`).
2. **Carrega sem o resolvedor do Node**: `fs.existsSync(<pasta>/package.json)`, lê o `main` e faz
   `require(<caminho absoluto do main>)`. O resolvedor guarda a falha e deixaria o processo cego para a instalação
   feita depois (fato conferido).
3. **`chmod` do `spawn-helper`**: se `<pasta>/prebuilds/<platform>-<arch>/spawn-helper` (ou `build/Release/spawn-helper`)
   existe sem bit de execução, `fs.chmodSync(…, 0o755)`. É o único arquivo da instalação da pessoa em que o Sabiá toca.
   Se o `chmod` falha (`EPERM`: o arquivo é de outro usuário, como na instalação global feita com `sudo`) →
   `motivo: "sem-permissao"` e `comando_chmod: "sudo chmod +x <caminho>"` (sem `sudo` quando o dono é a própria
   pessoa). O dono do arquivo sempre consegue o `chmod`, mesmo com a pasta só leitura. No Windows não há `spawn-helper`.
4. **Teste mínimo**: `pty.spawn(process.execPath, ["-e", "process.stdout.write('ok')"])`, esperando `ok` e saída 0 em
   até 3 s. Falhou → `spawn-falhou`, com a mensagem em `detalhe`.
5. **Cache curto**: o sucesso vale enquanto não mudam o `mtime` do `package.json` e o modo e o dono do `spawn-helper`
   (três `stat`, baratos; assim um `chmod -x` ou um `chown` derruba o cache); a falha vale 5 s. Se o `spawn` de uma
   sessão falha no `POST /terminal/abrir`, o cache cai e a resposta leva o `terminal` novo, para a página mostrar o
   motivo. `GET /item/<id>` e
   `/dados.json` chamam a detecção (barata com o cache); "Verificar de novo" pede `/item/<id>/dados.json?verificar=1`
   (detecção com `forcar`): se passou a `disponivel`, a página recarrega (o xterm só entra no HTML com o terminal
   disponível); senão, o diálogo mostra o motivo novo. Assim o botão habilita sem reiniciar o `sabia kanban`. Na subida do servidor a detecção roda uma vez, e o log diz o
   resultado numa linha.

**Sem terminal**: o botão fica desabilitado, mostrando o passo e o dono, com o link "Como habilitar o terminal". O
clique abre um diálogo (tela `item-terminal-indisponivel.html`) com: o motivo detectado; o comando `npm i -g node-pty`;
a nota "no Linux e no WSL, instale antes o compilador (veja o README do node-pty) e use
`npm i -g --allow-scripts=node-pty node-pty`, porque lá o pacote é compilado na instalação"; com `sem-permissao`, o `chmod`
exato; onde foi achado; a linha "No Linux e no WSL, sem compilador: `npm i -g @lydell/node-pty@1.1.0`, que traz o
binário pronto"; o link <https://github.com/microsoft/node-pty>; e o botão "Verificar de novo". Ficha, timeline
e barra funcionam normalmente.

**Sessão**

- Um terminal por item: `sessoes: Map<id, { pty, passo, cli, comando, buffer, clientes, iniciada_em, saiu }>`. Até 4
  sessões vivas no servidor; a quinta é recusada com o nome das abertas.
- `POST /terminal/abrir` com sessão viva do item devolve a mesma (a página recarregada reanexa). `buffer` guarda os
  últimos 256 KB da saída e é reenviado a quem conecta.
- A aba fechada não mata a sessão (a pessoa pode ter recarregado). A sessão acaba quando: o processo sai; a pessoa
  clica em Encerrar (`SIGHUP`; 3 s depois, `SIGKILL`; no Windows, `pty.kill()`); o `sabia kanban` fecha (`fechar()`
  encerra todas; também no `process.on("exit")`).
- O `fechar()` também derruba os sockets do WebSocket (`ws.terminate()` em cada cliente): o `closeAllConnections()`
  do `node:http` não alcança conexão promovida, e sem isso o `fechou` não resolve. Entra no teste.
- Quando o processo sai, o servidor manda `saiu`, a página mostra "Sessão encerrada (código n)" e relê
  `/item/<id>/dados.json`: se o passo mudou, o cabeçalho e a timeline se atualizam.

**Protocolo do WebSocket** (`ws`, `noServer`, ligado no `server.on("upgrade")`)

| Sentido | Quadro | Conteúdo |
|---|---|---|
| servidor → página | texto | `{"t":"inicio","id":"FT-031","cli":"kiro","agente":"sa-desenvolvedor","comando":"kiro-cli chat …","cols":120,"rows":16,"retomada":false}` |
| servidor → página | binário | a saída crua do PTY (o `buffer` primeiro, na reanexação) |
| servidor → página | texto | `{"t":"saiu","codigo":0,"sinal":null}` · `{"t":"erro","mensagem":"…"}` |
| página → servidor | texto | `{"t":"e","d":"<teclas>"}` (até 64 KB) · `{"t":"r","cols":132,"rows":18}` · `{"t":"fim"}` |

Resize: `FitAddon.fit()` no `ResizeObserver` da área do terminal (com espera de 100 ms) manda `r`; o servidor limita a
20–400 colunas e 5–200 linhas e chama `pty.resize`. Ping do `ws` a cada 30 s.

**Segurança**

- `/terminal/*` só de endereço local (`LOCAIS`), mesmo com `--rede`.
- `POST`: `x-sabia-token` e `Origin` **obrigatório** e igual a `http://<host>` (no `/acao` de hoje o `Origin` é
  opcional; aqui não).
- Upgrade: endereço local; `Origin` obrigatório e igual à própria origem; `Host` numa lista fechada
  (`127.0.0.1:<porta>`, `localhost:<porta>`, `[::1]:<porta>`), contra DNS rebinding; `bilhete` de uso único, de 30 s,
  preso à sessão. O token da página não vai na URL.
- O cliente manda só `id` e `cli`. O id é validado pelo padrão e contra o `backlog.md`; `cli` é um de dois valores; o
  comando sai da tabela `PASSOS`. Nenhum texto do cliente, do backlog ou da ficha entra no `argv` além do id validado.
- O servidor recalcula o passo e a permissão no `abrir`. Sem `shell: true`.
- As CLIs rodam com as permissões do agente gerado pelo Sabiá: o terminal não dá à pessoa nada que ela já não tenha
  ao abrir a CLI na pasta.

**Windows e WSL (não conferidos)**

- Windows: o `node-pty` usa ConPTY (Windows 10 1809+) e traz binário pronto. O `opencode` instalado pelo npm é um
  shim `.cmd`: `spawn` direto não o executa. `comandoDe` acha o executável com `where`; se termina em `.cmd` ou `.bat`,
  roda `cmd.exe /d /s /c "<arquivo> <args entre aspas>"`. Os prompts não têm caractere especial do `cmd` (o teste
  garante), então a citação é simples. O `kiro-cli` no Windows: conferir se há binário nativo.
- WSL: o `sabia kanban` roda dentro do Linux, e o `node-pty` é o do Linux (compila; precisa de python3, make e g++). O
  navegador do Windows chega por `localhost:<porta>`; conferir se o endereço remoto visto pelo servidor é local (a
  mesma condição que a gravação do quadro já usa).

### 4.8 A página — `paginaItem` e `clienteItem`

Mesmo padrão do quadro: HTML único, `<script>(${tema})()</script>`, `<style>${CSS}${CSS_ITEM}</style>`, o JSON em
`<script id="dados">` e `<script>(${clienteItem})()</script>`. O xterm entra por `<script src="/vendor/xterm.js">` só
quando `local` e `terminal.disponivel`.

- **Topo**: o do quadro; "Quadro Kanban" vira link para `/`.
- **Cabeçalho** (`.item-cab`): "‹ Quadro"; o selo do tipo (cor do tipo), o id, o selo da situação (nome da coluna, do
  `kanban.json`), urgente e o link do MR; o título; os avisos do card. À direita: o botão do passo (`.btn.pri.grande`),
  o menu "⋯" das alternativas e, embaixo, "Próximo passo: `<fluxo>` · agente `<agente>`" e a frase de a quem cabe.
- **Corpo** (`.item-corpo`): à esquerda, as abas Ficha | Timeline (épico: Documentos | Timeline; sustentação: Registro | Timeline) (`.seg`, guardada em `localStorage`); à direita, a
  barra (`.item-barra`): Responsável da tarefa em execução (com o avatar; "comanda o botão"), Tarefas na sprint (uma
  por linha, com início, fim e dias; a tarefa do EWM), Item (sprint, prioridade, tamanho, pai com link, relator, IB,
  entrou em, idade ou lead time), Desenvolvimento (Fase, Trilha, Autonomia, MR — só em andamento), Ficha (Aprovado,
  DoR n de m, cenários, Em aberto que bloqueia, arquivo) e, no épico, Documentos (o Aprovado do pitch e o do PRD).
  As fatias do épico ficam no corpo, na aba Documentos.
- **Terminal** (`.term`): preso ao fundo; recolhido até a primeira sessão; cabeçalho com a CLI, o agente, o id, o
  tamanho e os botões Recolher e Encerrar. Tema do xterm pelos tokens (fundo escuro nos dois modos).
- **Liberar** (item impedido): o botão abre o modal Liberar, o mesmo do quadro (o código do modal sai de `cliente()`
  para uma função que as duas páginas usam), e grava pelo `/acao`.
- **Disparo**: clique no botão → com duas CLIs, o popover "Abrir o agente com" (Kiro | opencode, a última marcada, o
  comando à vista) → `POST /terminal/abrir` → WebSocket → foco no terminal. Com uma CLI, vai direto.
- **`/vivo`**: a página do item também escuta; servidor fechado → "O quadro foi encerrado".

Telas: [`item-fatia-desenvolvimento.html`](telas-pagina-do-item/item-fatia-desenvolvimento.html),
[`item-mr-revisao-outro-usuario.html`](telas-pagina-do-item/item-mr-revisao-outro-usuario.html),
[`item-epico.html`](telas-pagina-do-item/item-epico.html),
[`item-epico-fatiado.html`](telas-pagina-do-item/item-epico-fatiado.html),
[`item-pela-rede.html`](telas-pagina-do-item/item-pela-rede.html),
[`escolha-kiro-opencode.html`](telas-pagina-do-item/escolha-kiro-opencode.html),
[`item-terminal-indisponivel.html`](telas-pagina-do-item/item-terminal-indisponivel.html),
[`item-impedido-liberar.html`](telas-pagina-do-item/item-impedido-liberar.html). O segundo `<style>` de cada
uma é o `CSS_ITEM` proposto (só tokens do quadro).

### 4.9 Mudanças no cliente do quadro (`cliente()` em `kanban.mjs`)

- O id do card vira `<a class="id" href="/item/<id>">`: link de verdade (foco, Enter, abrir em outra aba).
- Clique em qualquer ponto do card navega: no `quadro.addEventListener("click")` que já existe, depois dos testes de
  `.dobra`, `.card-btn` e `.menu-btn`: `const ca = e.target.closest(".cartao"); if (ca && !e.target.closest("a,button")) location.href = "/item/" + encodeURIComponent(ca.dataset.card);`.
- O arrasto não muda: o navegador não dispara `click` depois de um `drag`. O menu "⋯" e o link do MR ficam de fora
  pelo `closest("a,button")`.
- Na vista Lista, a célula do id vira o mesmo link.
- `.cartao{cursor:pointer}`; o card arrastável segue com `cursor:grab`.
- Vale também pela rede (a página do item só mostra).

## 5. Fatias de implementação

Ordem pensada para a demonstração: ao fim de cada fatia há algo que se mostra. Cerca de 10 h. As fatias 7 e 8
(worktree e mudanças de fluxo) saíram do plano; a 9 guarda o número.

| # | Fatia | Tempo | Mostra |
|---|---|---|---|
| 0 | Prova das CLIs e dependências | 30 min | os quatro comandos rodando num PTY |
| 1 | Página do item só leitura: rota, cabeçalho, barra, clique no card | 1 h 30 | clicar no card e ver o item |
| 2 | Ficha, Documentos do épico (com as fatias) e Registro | 1 h 15 | o documento desenhado |
| 3 | Timeline | 1 h | a história do item |
| 4 | Próximo passo e permissão (sem terminal); Liberar pelo `/acao` | 2 h | o botão com o passo e o dono; o comando para copiar; liberar um impedido |
| 5 | Terminal: detecção (`node-pty` e `@lydell/node-pty`), sessão, WebSocket, xterm, escolha da CLI e do modo | 2 h | o agente abrindo pelo botão |
| 6 | Terminal indisponível, pela rede, "Verificar de novo" | 45 min | o diálogo "Como habilitar" |
| 9 | Projeto de demonstração, ensaio, README, versão, `a-fazer` | 1 h | o roteiro inteiro |

**Fatia 0 — prova.** Feita. Num PTY do `node-pty` global, na pasta do projeto de demonstração: os dois comandos do
Kiro (ver a nota em 4.7) e os dois do opencode (`--standalone` com o `default_agent` e `mini --agent`): os quatro
abrem e seguem vivos; o opencode aplicou o agente e respondeu nos dois modos. Dependências instaladas com versão
exata (`ws` 8.23.1, `@xterm/xterm` 6.0.0, `@xterm/addon-fit` 0.11.0), sem `node-pty` no `package.json` nem no lock.

**Fatia 1 — página só leitura.**
Aceite: `GET /item/FT-001` devolve a página com o card do `statusDoProjeto` embutido; id inexistente → 404 com o link
de volta; id fora do padrão → 404; o card do quadro leva o `<a href="/item/…">`; pela rede a página abre; `/vivo` segue.
Testes (`item.test.mjs`, projeto sintético como o do teste do kanban): `itemDoProjeto` devolve `item` igual ao card da
`sabia status`; `tarefas` com as linhas de duas sprints; `em_curso` pela linha iniciada e, sem ela, pelo responsável
do item; a página traz `<title>FT-001 · …`, o token e o JSON; `paginaHtml` do quadro traz `href="/item/FT-001"`.

**Fatia 2 — ficha.**
Aceite: a aba Ficha mostra Aprovado, Entrada, Regras, Cenários, Não muda, Artefatos afetados, Em aberto, Decisões e
DoR do template; o épico tem a aba Documentos, com o pitch e o PRD (o Aprovado de cada um) e a lista das fatias
filhas, com a situação e o link; a sustentação tem a aba Registro; sem arquivo, a aba diz o que falta.
Testes: `lerFicha` sobre o exemplo de `template/sa-refinar/ficha.md` (extraído do bloco ```` ```markdown ````), do
`pitch.md`, do `prd.md` e do `registro.md`: `aprovado`, 2 regras, 2 cenários, 1 em aberto, 2 decisões, DoR 9 de 10;
`Aprovado: —` → `null`; anuência; `mdParaHtml` escapa `<script>`; seção vazia não aparece.

**Fatia 3 — timeline.**
Aceite: os eventos da tabela 4.5 aparecem agrupados por dia, do mais novo para o mais antigo, com a fonte à direita.
Testes: `timelineDe` com um item que tem `entrou_em`, `obs` com `impedida A a B`, duas linhas de sprint, ficha com
Aprovado e duas decisões, linha de Review e `concluida_em`: a lista esperada, na ordem; item impedido em curso; item
cancelado; data inválida é ignorada; nome pelo `equipe.json`.

**Fatia 4 — próximo passo e permissão.**
Aceite: cada estado da tabela 4.6 mostra o botão, o fluxo, o agente e a quem cabe; quem não pode vê o botão
desabilitado com os nomes de quem pode; o menu "⋯" traz as alternativas; sem terminal ainda, o clique mostra o
comando para copiar (é o plano B da demonstração); o item impedido tem "Liberar o item", que abre o modal do quadro e
grava pelo `/acao` (sem terminal), só para quem tem `produto` ou é o responsável da tarefa em curso.
Testes (`passo.test.mjs`): os cinco testes de sincronia com `fluxo/`; uma linha por caso (1 a 16) com o item mínimo e
o passo esperado; `quemPode` para cada regra (responsável, sem responsável + papel, desenvolvedor ≠ autor com e sem
GitLab, produto, fora da equipe, pela rede); `comandoDe` para kiro, opencode e Windows com `.cmd`; todo prompt casa
`/^[\p{L}\p{N} !-]+$/u`; `usuarioDaMaquina` com as cinco chaves.

**Fatia 5 — terminal.**
Aceite: com o `node-pty` instalado, o botão abre a CLI no agente, com o prompt; o teclado e o resize funcionam;
recarregar a página reanexa com o histórico; Encerrar mata o processo; Ctrl+C no `sabia kanban` encerra as sessões;
com duas CLIs aparece a escolha, com a última marcada.
Testes (`terminal.test.mjs`), com um `pty` falso injetado (`ligarTerminal(server, { pty })`; o teste não depende do
`node-pty` instalado): `abrir` sem token → 403; `Origin` ausente ou de fora → 403; pedido não local → 403; id fora do
backlog → 400; usuário sem papel → 403 com os nomes; sucesso → `comando` igual ao `comandoDe`, e o `spawn` falso
recebeu `arquivo`, `args` e `cwd` esperados; upgrade sem bilhete, com bilhete usado, com `Host` estranho → recusado;
`e` chega ao `write`, `r` ao `resize` (com os limites); a saída vira quadro binário; segunda conexão recebe o `buffer`;
`fim` chama `kill`; `fechar()` do servidor mata as sessões e, com um WebSocket aberto, o `fechou` resolve; a quinta sessão é recusada. `detectarPty` com pastas
temporárias: não encontrado; achado pela `SABIA_NODE_PTY`, pelo projeto e pelo "global"; só o `@lydell/node-pty` instalado → achado; os dois → vale o `node-pty` (um `exec` falso de
`npm root -g`); instalado depois da primeira busca, no mesmo processo → achado; `spawn-helper` `644` → vira `755`;
`chmodSync` que lança `EPERM` (fs injetado) → `sem-permissao` com o `comando_chmod`; cópia aninhada não conta. Um teste com o `node-pty` de
verdade roda só se a detecção o achar (`test.skip` caso contrário).

**Fatia 6 — indisponível e rede.**
Aceite: sem `node-pty`, botão desabilitado + "Como habilitar o terminal" + diálogo com o motivo, o comando, a nota do
Linux, o link do GitHub e "Verificar de novo"; instalar com o quadro aberto e clicar em "Verificar de novo" habilita o
botão; pela rede, sem terminal e com a faixa "pela rede, a página só mostra".
Testes: o JSON pela rede traz `terminal.motivo: "rede"` e `dispara.motivo: "rede"`; a falha da detecção expira (relógio
injetado); o HTML sem terminal não pede `/vendor/xterm.js`.

**Fatia 9 — fechar.** Projeto de demonstração (seção 8), ensaio do roteiro, README, `package.json` 2.2.0, `a-fazer`,
`node --test` verde em `cli/`.

O que sai primeiro se o prazo apertar, nesta ordem: desvios do `status.md` na timeline; a leitura de aprovação do MR
no GitLab; a reanexação com `buffer`.

## 6. Roteiro de teste manual do terminal

Na máquina do usuário: macOS arm64, Node 24 pelo nvm, `node-pty` 1.1.0 global já funcionando. `<proj>` é o projeto de
demonstração (seção 8). Abra o quadro uma vez e deixe aberto: `sabia kanban --projeto <proj>`. A pasta do pacote:

```sh
PTY="$(npm root -g)/node-pty"          # aqui: ~/.local/share/nvm/v24.21.0/lib/node_modules/node-pty
HELPER="$PTY/prebuilds/darwin-arm64/spawn-helper"
```

| # | Situação | Provocar | O que aparece | Desfazer |
|---|---|---|---|---|
| a | `node-pty` ausente | `npm rm -g node-pty`; recarregue `/item/FT-031` | botão "Retomar a codificação" desabilitado, com o passo e o dono; link "Como habilitar o terminal"; no diálogo: "O que falta: o node-pty não foi encontrado", `npm i -g node-pty`, a nota do Linux/WSL, o link do GitHub e "Verificar de novo". Ficha, timeline e barra normais; sem a área do terminal | `npm i -g node-pty` (ver c) |
| b | instalado, `spawn-helper` sem permissão | `chmod -x "$HELPER"`; recarregue | o Sabiá corrige sozinho: o botão segue habilitado e `ls -l "$HELPER"` volta a mostrar `x` (o dono do arquivo sempre consegue o `chmod`). Para ver o motivo na tela, o arquivo precisa ser de outro usuário: `sudo chown root "$HELPER" && sudo chmod -x "$HELPER"` → botão desabilitado; no diálogo: "o node-pty carregou, mas não consegue abrir um processo (posix_spawnp failed)", com `sudo chmod +x <caminho>/prebuilds/darwin-arm64/spawn-helper` | `sudo chown "$(id -un)" "$HELPER" && chmod +x "$HELPER"`; "Verificar de novo" |
| c | instalar com o quadro aberto | sem o pacote (situação a), com o diálogo aberto, noutro terminal: `npm i -g node-pty`; clique em "Verificar de novo" | a página recarrega sozinha, o botão habilita e a área do terminal aparece, **sem reiniciar** o `sabia kanban`. O `spawn-helper` recém-instalado chega `644` (o npm bloqueia o script): o Sabiá aplica o `chmod` nessa mesma verificação | — |
| d | usuário sem papel para o passo | `git -C <proj> config user.email joao.lima@exemplo.com`; reinicie o `sabia kanban` (o usuário é lido na subida); abra `/item/FT-034` (MR dele) | botão "Revisar o MR" desabilitado; embaixo: "Cabe a um desenvolvedor que não seja o autor do MR (João Lima): Caio Reis ou Rui Prado". Sem link de habilitar (o motivo é o papel). Em `/item/FT-031` (do Caio): "Cabe a Caio Reis, responsável da tarefa de desenvolvimento" | `git -C <proj> config user.email caio.reis@exemplo.com`; reinicie |
| e | pela rede | `sabia kanban --projeto <proj> --rede`; abra o link da rede noutro aparelho (ou `http://<ip da máquina>:4780/item/FT-031` no mesmo) | a faixa "Pela rede, a página só mostra"; botão desabilitado com o passo e o dono; sem menu, sem terminal; `curl -X POST http://<ip>:4780/terminal/abrir` → 403. No `http://127.0.0.1:4780/item/FT-031` da mesma máquina, tudo habilitado | Ctrl+C e `sabia kanban` sem `--rede` |

Para a busca dos dois pacotes: com o `node-pty` removido, `npm i -g @lydell/node-pty@1.1.0` e "Verificar de novo" →
habilita, e o diálogo (ou o rodapé) diz que achou o `@lydell/node-pty`; com os dois instalados, vale o `node-pty`.
Desfazer: `npm rm -g @lydell/node-pty`.

Para o aviso da branch: "Puxar para desenvolvimento" na FT-036 → o diálogo mostra o aviso da troca de branch. Com a
pasta fora da base (`git -C <proj> switch -c teste`), toda página do item mostra a faixa e o quadro fica só leitura.
Desfazer: `git -C <proj> switch develop && git -C <proj> branch -D teste`.

Com `GITLAB_API_TOKEN` definido, o usuário do quadro é o do GitLab, não o do git: para a situação d, rode sem as
variáveis do GitLab. Confira também, uma vez: a variável (`SABIA_NODE_PTY="$PTY" sabia kanban …` com o pacote movido
para outra pasta) e a sessão que sobrevive ao recarregar a página.

## 7. Riscos e plano B

| Risco | Efeito | O que fazer |
|---|---|---|
| O fluxo disparado troca a branch da pasta (`sa-desenvolver.iniciar`, `.codificar`) | o quadro passa a ler o `backlog.md` da branch do item e fica só leitura | decisão do usuário: o botão fica habilitado, com o aviso antes do disparo e a faixa na página enquanto a pasta está fora da base. Na demonstração, esses passos por último |
| Várias sessões e o `/acao` gravam na mesma cópia da base | um commit de estado de uma sessão pega arquivo que outra deixou pela metade; o quadro fica "há alteração pendente" enquanto uma sessão edita | o `commit-na-branch-base` já exige árvore limpa, pull e commit só dos caminhos do fluxo; o `/acao` recusa com a árvore suja. Na demonstração, uma sessão gravando por vez |
| `node-pty` falha na máquina da demonstração | sem terminal | conferir a situação c na véspera. Plano B: o clique mostra o comando para copiar e colar num terminal ao lado (a fatia 4 já entrega) |
| O Kiro V3 pede "Trust this workspace?" na primeira vez em cada pasta | a demonstração para numa pergunta que não é do Sabiá | resolvido: a página abre o Kiro com `--trust-workspace`, que confia na pasta só naquela abertura |
| Windows: shim `.cmd`, ConPTY, `kiro-cli` | não abre | não conferido: a demonstração roda em macOS. Vai ao `a-fazer` |
| Rede e modelo lentos ao vivo | o agente demora | abrir as sessões antes da reunião: a sessão sobrevive ao recarregar, e o histórico volta |
| A tabela de passos envelhece | botão aponta o fluxo errado | os testes de sincronia quebram quando `fluxo/` muda |
| A ficha fora do template | seção mal desenhada | o parser nunca falha: o que não reconhece vira texto da seção |
| xterm.js pesa no pacote (6 MB instalado) | `npx sabia` baixa mais | aceitável; alternativa futura: copiar só os três arquivos para `cli/vendor/` no release |

## 8. Roteiro da demonstração

**Projeto de demonstração** (`credito-app`, repositório git local com `origin` num bare ao lado, branch `develop`, o
Sabiá configurado com os dois alvos e os agentes gerados; sem ELM). Equipe: Ana Souza (produto), Bia Lima
(especificador), Caio Reis, João Lima e Rui Prado (desenvolvedores). Quem apresenta é o `caio.reis` no git.
Sprint aberta: `2026/Sprint 04`. Uma sprint anterior com Review. Sem as variáveis do GitLab (o usuário é o do git, e
o autor do MR é o responsável do item). Os itens em andamento têm a branch `<ID>` publicada no bare, com o
commit da `iniciar` (a pasta da spec e o `status.md`): o quadro lê o `status.md` de `origin/<ID>`. `.sabia/local/` no `.gitignore`. O projeto
nasce de um script (`montar-demo.mjs`, fora do pacote e do repositório), que também o refaz depois do ensaio.

Para subir, com o código do repositório (o projeto fica fora dele, na pasta temporária da sessão):

```
node /private/tmp/claude-501/-Users-dxaraujo-Pessoal-sabia/16dca6db-01ac-4767-a45e-95084262ded2/scratchpad/montar-demo.mjs
node /Users/dxaraujo/Pessoal/sabia/cli/sabia.mjs kanban --projeto /private/tmp/claude-501/-Users-dxaraujo-Pessoal-sabia/16dca6db-01ac-4767-a45e-95084262ded2/scratchpad/demo-sabia
```

O primeiro comando cria ou refaz o projeto (e confere a coluna e o caso de cada item); o segundo mostra o link do
quadro. Para ver a página como outra pessoa: `git -C <demo> config user.email bia.lima@exemplo.com` (ou
`ana.souza@…`, `joao.lima@…`) e **reiniciar** o `sabia kanban` (o usuário é lido na subida). Para comparar os quatro
modos do terminal: na FT-038, "Outras ações" (⋯) → "Consultar o item" (a `sa-status.item` só lê), escolher Kiro ou
opencode e TUI ou simples, "Abrir no terminal". Antes de cada combinação nova, **Encerrar**: com um terminal vivo no
item, a página volta a ele e avisa que a escolha nova não valeu. O item tem um terminal só; até quatro itens ao mesmo
tempo (uma combinação por item também serve: FT-038, FT-037, FT-036 e AT-012).

| Item | Estado | Mostra |
|---|---|---|
| FT-038 | fatia `nova` | "Triar" → `sa-triar.triar` no `sa-especificador` |
| FT-037 | fatia `aceita`, ficha só com a Entrada | "Refinar a ficha" |
| FT-036 | fatia `elegivel`, ficha aprovada, sem responsável | "Puxar para desenvolvimento" e a escolha Kiro \| opencode |
| FT-031 | fatia em andamento, Fase `implementando`, do Caio; ficha completa; timeline cheia (impedimento liberado, review, decisões) | a página inteira e "Retomar a codificação" |
| FT-034 | bug, Fase `pr-aberto`, MR do João | "Revisar o MR" habilitado para o Caio (desenvolvedor ≠ autor) |
| FT-033 | fatia `pr-aberto`, MR do Caio | o mesmo botão desabilitado: "você é o autor" |
| FT-030 | fatia `concluida` | sem botão; a timeline completa, com o lead time |
| FT-040 | fatia `impedida` vinda de em-andamento, tarefa em curso do Caio | "Liberar o item" habilitado: o modal, commit e push, sem agente |
| FT-039 | fatia `impedida`, com "até" | o mesmo botão desabilitado para o Caio: cabe a quem tem produto |
| EP-05 | épico `a-moldar` | "Moldar o épico" |
| FT-032 | fatia em andamento, MR já mesclado na base | "Encerrar o item" (`sa-desenvolver.encerrar`), na raia Aguardando encerramento |
| FT-035 | fatia em andamento no autopilot, do João | "No autopilot: espere a devolução", desabilitado |
| EP-06 | épico `em-especificacao`, PRD aprovado | "Fatiar o épico" (para o Caio, desabilitado: cabe à Bia ou a quem tem produto) |
| AT-011 | sustentação em andamento, do Rui | "Atender" desabilitado: cabe ao Rui; a aba Registro com a Atividade |
| EP-04 | épico `em-especificacao`, pitch aprovado, PRD sem Aprovado, tarefa da Bia | "Escrever o PRD" desabilitado para o Caio: cabe à Bia |
| EP-03 | épico `fatiado` | a aba Documentos: pitch e PRD aprovados e as fatias, cada uma com a situação e o link |
| AT-012 | sustentação `nova` | "Atender" |

**Sequência (10 min)**

1. `sabia kanban`: o quadro. Clique na FT-031.
2. A página: cabeçalho, ficha (regras, cenários, DoR), aba Timeline (do cadastro à fase de hoje, com a fonte de cada
   fato), barra (o responsável da tarefa em execução).
3. O botão "Retomar a codificação": o passo, o agente e a quem cabe. Clique: o terminal abre o Kiro no
   `sa-desenvolvedor` com "retoma a FT-031"; antes, o diálogo avisa da troca de branch. Responder a uma pergunta do agente.
4. Voltar ao quadro; FT-036: "Puxar para desenvolvimento", a escolha Kiro | opencode; abrir no opencode e
   cancelar na primeira pergunta.
4b. FT-039: "Liberar o item" → o modal, "Gravar e enviar", e o item volta à raia de onde veio.
5. FT-034: "Revisar o MR" habilitado. FT-033: desabilitado, "você é o autor". EP-04: cabe à Bia.
6. Pela rede: o mesmo item no celular ou noutro notebook, sem terminal.
7. Se houver tempo: "Como habilitar o terminal" (com `SABIA_NODE_PTY=/nao/existe`) e o "Verificar de novo".

Passos que não trocam a branch: triar, refinar, revisar o MR, PRD, atender e liberar. `iniciar` e `codificar` trocam:
ao vivo, só até a primeira pergunta, ou por último (`git switch develop` devolve a pasta à base).

## 9. O que vai para o `docs/a-fazer.md`

Tudo em **Verificar** (o arquivo não ganha seção nova):

- **Página do item:** num navegador de verdade, o clique no card sem quebrar o arrasto e o menu; o Safari; a página
  pela rede; o Liberar pela página.
- **Terminal do item:** Windows (ConPTY, `opencode.cmd`, `kiro-cli`), Linux e WSL (o `node-pty` compilado e o
  `@lydell/node-pty` com binário pronto; o endereço local visto do navegador do Windows); o `opencode mini` com pedido
  de permissão e pergunta; o `kiro-cli` V3 dentro do PTY; o `npm root -g` com caminho mascarado pelo npm.
- **Próximo passo:** cada caso da tabela num projeto real, contra o que a `sa-status.item` diz no agente; a aprovação
  do MR lida do GitLab de verdade; o MR fechado sem merge e a trava de artefato, que a página ainda não vê.
- **Troca de branch pelo botão:** o aviso antes do disparo e a faixa da página com a pasta fora da base, num projeto
  real; os desvios do `status.md` na timeline; a aprovação do MR lida do GitLab.
- **Modo da CLI:** a comparação TUI × simples do Kiro e do opencode no terminal da página, para fixar o padrão.
- **Site:** a página do Quadro Kanban com a página do item.

## 10. README e versão

- `cli/package.json`: `2.2.0`; `description` e `files` com os três módulos; as três dependências. O commit segue o
  padrão do repositório: `2.2.0: a página do item no Quadro Kanban — …`.
- README, em "Primeiros passos", item 4, no `sabia kanban`: o clique no card abre a página do item (ficha, timeline,
  as tarefas e o responsável da tarefa em execução) com o botão do próximo passo, que diz o fluxo e a quem cabe e
  abre o agente (Kiro ou opencode) num terminal na própria página, só para quem abriu o quadro na própria máquina.
  E uma linha: "O terminal do item depende do `node-pty`, instalado por você (`npm i -g node-pty`); o Sabiá não o
  instala, e a página diz o que falta. No Linux e no WSL ele é compilado na instalação: veja o README do node-pty."
- README, "Pré-requisitos": Node 18+ segue valendo para o CLI; o terminal do item pede o `node-pty` (opcional).
- Ajuda do `sabia kanban` (`sabia.mjs`): uma linha sobre a página do item e a variável `SABIA_NODE_PTY`.
- O site (`gh-pages`) fica para depois: vai ao `a-fazer`.

## 11. Fora do escopo da 2.2.0

Editar a ficha na página; gravar qualquer coisa pelo item; registrar a execução do terminal; mais de um terminal por
item; terminal pela rede; outras CLIs; instalar o `node-pty`; a `sa-verificar.revisao-humana` pela página; worktree
e qualquer mudança em `fluxo/`, `skills/`, `template/` ou nos agentes.

## 12. Decisões do usuário depois da implementação

1. **Modo de abertura:** Kiro e opencode com TUI; o seletor saiu (`ESCOLHER_MODO = false`).
2. **"Trust this workspace?" do Kiro V3:** a página passa `--trust-workspace`.
3. **`plugin.json`:** fica na 2.2.0 junto com o `cli/package.json` (o teste exige as duas iguais), num commit só com a
   validação da spec no OpenSpec.
4. **Diálogos:** o do disparo e o "Como habilitar o terminal" redesenhados para monitor Full HD (680 px, texto de 15 px,
   CLI em cartões, o aviso com ícone; o disparo não mostra o comando de inicialização, e o "como habilitar" mostra os comandos de instalação em blocos de terminal com Copiar). A demonstração
   valida as telas; a apresentação é num projeto real.

## 13. Estado da implementação (2.2.0)

Feito: as fatias 0 a 6 e a 9. `cd cli && npm test`: 156 testes verdes (131 antes; `passo.test.mjs` 8,
`terminal.test.mjs` 10, `item.test.mjs` 7). Diferenças para o texto acima:

- A página é montada no servidor (`paginaItem`); no navegador rodam só as abas, os diálogos e o terminal.
- O diálogo do disparo aparece sempre (mesmo com uma CLI só): é nele que ficam o comando, o seletor de modo e o
  aviso da troca de branch.
- A sessão do item segue viva com a aba fechada ou recarregada; a página recarregada volta ao mesmo terminal.
- Os desvios do `status.md` e a leitura da aprovação do MR no GitLab não entraram: estão no `a-fazer`.
- Códigos do `POST /terminal/abrir`: 403 sem o token, sem a Origem, de outra origem, com outro Host ou pela rede; 404 para id fora do backlog; 400
  para caso, CLI ou modo que não são do item; 409 para quem não pode disparar o passo (com o motivo).
- "Publicar no ELM" não tem item no projeto de demonstração (ele não tem ELM); o caso está nos testes.
- No Windows, o `opencode.cmd` não foi tratado (o `spawn` direto de `.cmd` não foi conferido): está no `a-fazer`.
