# Backlog — `<planejamento>/backlog.md`

Uma tabela única, uma linha por item, com o título `# Backlog`. A ordem das linhas é a prioridade: o topo é o
próximo a puxar. O cadastro acrescenta no fim, quem tem a booleana `produto` reordena (`sa-refinar.ajustar`), e a
prioridade `crítica` é urgente. Célula sem valor fica vazia. Toda escrita vai por commit direto na branch base
(commit pequeno, push com o "sim"). O corpo do item é achado pelo id: não há coluna de link nem de sprint.

O backlog é o dono único do status do item: a sprint não guarda situação. As datas do trabalho (início e fim de cada tarefa) ficam na linha da sprint
(o template `sa-planejamento/sprint.md`): o início do item é o primeiro `iniciada_em` das linhas do trabalho
principal dele (fatia e bug: desenvolvimento; sustentação: atendimento; épico: especificação), e o lead time vai
desse início até o `concluida_em` do backlog.

```markdown
# Backlog

| id | título | tipo | status | prioridade | tamanho | responsável | pai | release | depende de | relator | ib | tags | motivo | obs | entrou_em | concluida_em |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| cor-ep-03 | Bloqueio de conta por tentativas | épico | fatiado | | | | | R2 | | ana.souza | 612010 | autenticacao | | | 2026-10-02 | |
| cor-ft-031 | Bloquear após 3 tentativas inválidas | fatia | impedida | | M | | cor-ep-03 | R2 | cor-ft-030 | ana.souza | | autenticacao | ambiente de homologação fora do ar · por externo: infra · desde 2026-11-11 · de elegivel | | 2026-10-12 | |
| cor-ft-034 | Erro 500 no login com senha vazia | bug | em-andamento | crítica | P | joao.lima | | | | externo: suporte | 4567 | autenticacao, legado | | | 2026-10-20 | |
| cor-ft-030 | Contador de tentativas inválidas | fatia | concluida | | M | ana.souza | cor-ep-03 | R2 | | ana.souza | | autenticacao | | | 2026-10-12 | 2026-11-06 |
| cor-at-012 | Extrair contas bloqueadas de outubro | sustentação | nova | | | | | | | externo: financeiro | | | | | 2026-11-03 | |
```

## Colunas

| Campo | Valores | Quem preenche |
|---|---|---|
| `id` | `ep-nn` (épico) · `ft-nnn` (fatia e bug) · `<categoria>-nnn` (sustentação: `AT` · `IM` · `BD` · `IN` · `OP` · `EX`), com a sigla da equipe na frente (`cor-ft-031`, `cor-ep-04`) | o cadastro comum e a `sa-elm.importar-backlog`: maior id da série da sigla + 1, contando as canceladas, lido depois do pull |
| `título` | o comportamento ou pedido em linguagem do negócio, numa linha; o `<slug>` dos arquivos sai daqui (até 5 palavras, kebab-case, minúsculas, sem acento) | quem cadastro; a `sa-triar.triar` e a `sa-refinar` ajustam |
| `tipo` | `épico` · `fatia` · `bug` · `sustentação` | o cadastro; a `sa-triar.triar` confirma; do EWM, Defeito → bug e Item de Backlog → fatia |
| `status` | abaixo, por tipo | cada fluxo, na sua transição |
| `prioridade` | `crítica` · vazio | o cadastro, só quando quem cadastra tem `produto` e marca urgente · `sa-triar.triar` · `sa-atender.atender` |
| `tamanho` | `P` (horas) · `M` · `G` (dias, na chave `tamanhos` do `acordos.json`) · vazio (épico e sustentação); maior que G é épico | `sa-triar.triar` · `sa-refinar.fatiar` · `sa-refinar.detalhar` |
| `responsável` | `usuario` do `equipe.json` · vazio | `sa-desenvolver.iniciar` (fatia e bug) · `sa-atender.atender` (sustentação) · `sa-prd.prd` (quem assume a especificação do épico) |
| `pai` | `ep-nn` · vazio (épico e sustentação: sempre vazio) | `sa-refinar.fatiar` · `sa-triar.triar` |
| `release` | o nome de uma release do `roadmap.md` (a que tem sub-releases, não: o item vai numa delas) · vazio. A fatia e o bug sem ela valem a do épico pai; a sustentação não precisa | quem tem `produto`: a `sa-planejamento.inicial` ou a página do item, no painel · `sa-refinar.fatiar` e o cadastro copiam a do épico |
| `depende de` | os ids que precisam terminar antes deste, separados por vírgula · vazio. Fatia, bug e épico (o épico vale por todas as fatias dele); a sustentação, não. Só do backlog da própria equipe: o que espera outra equipe é impedimento (`motivo`). Ciclo e id que não existe são recusados | `sa-refinar.fatiar` (o Depende de aprovado) · quem tem `produto` ou `especificador`, na página do item do painel ou pelo agente |
| `relator` | `usuario` do `equipe.json` · `externo: <área ou nome>` | o cadastro · `sa-elm.importar-backlog` |
| `ib` | só o número do IB no EWM · vazio | `sa-elm.item` · `sa-elm.importar-backlog` |
| `tags` | lista livre separada por `, ` (até 5; minúsculas, sem acento, kebab-case, até 30 caracteres), para todo tipo · vazio. Tag nova parecida com uma já gravada (`sabia tags --parecidas <tag…>`): mostre as parecidas e pergunte se usa uma delas ou cria a nova; nunca troque sozinho | o cadastro · qualquer pessoa da equipe (o painel ou o agente) · `sa-refinar.fatiar` sugere as do épico · juntar duas: `sabia tags --juntar <de> <para>` |
| `motivo` | só com o status `impedida`, `impedido`, `cancelada` ou `cancelado`; formato abaixo | quem impede ou cancela; fica vazia quando o item é liberado |
| `obs` | convenções abaixo, separadas por ` · `; o resto é texto livre | quem causa a anotação |
| `entrou_em` | AAAA-MM-DD: o dia em que o item entrou no backlog | o cadastro comum · `sa-elm.importar-backlog` |
| `concluida_em` | AAAA-MM-DD: o dia em que o item foi concluído | `sa-desenvolver.encerrar` · `sa-atender.atender` · quem fecha o épico |

## Status

| Tipo | Máquina | Quem grava |
|---|---|---|
| fatia e bug | `nova` → `aceita` → `elegivel` → `em-andamento` → `concluida` | `nova`: o cadastro · `aceita`: `sa-triar.triar` (ou `sa-refinar.fatiar`) · `elegivel`: `sa-refinar.detalhar` (ficha aprovada) · `em-andamento`: `sa-desenvolver.iniciar` · `concluida`: `sa-desenvolver.encerrar` |
| épico | `a-moldar` → `em-especificacao` → `fatiado` → `concluido` | `a-moldar`: o cadastro · `em-especificacao`: investir na `sa-refinar.moldar` · `fatiado`: `sa-refinar.fatiar` · `concluido`: `sa-desenvolver.encerrar`, no merge da última fatia aberta |
| sustentação | `nova` → `em-andamento` → `concluida` | `sa-atender.atender` |

Valem para todo tipo, de qualquer status não terminal:

| Status | O que é | Quem grava |
|---|---|---|
| `impedida` (épico: `impedido`) | algo de fora impede o item: outra equipe, ambiente, acesso, fornecedor, decisão externa, ou um "agora não" com data. Ao ser liberado, volta ao status anterior | `sa-status.situacao` (impedir, liberar) · `sa-triar.triar` (o "agora não") · a entrada comum (liberar) |
| `cancelada` (épico: `cancelado`) | o item não será feito | `sa-triar.triar` (`nova`) · `sa-refinar.ajustar` e `sa-refinar.moldar` (antes de iniciar) · `sa-atender.atender` (pedido retirado) · `sa-status.situacao` (em andamento) |

O Quadro Kanban (`sabia painel`) grava pela página, com as regras do fluxo dono de cada uma: o cadastro (**+ Novo
item**), a triagem do caso óbvio, a decisão de investimento, a aprovação do PRD e da ficha (e a retirada dela), assumir
o atendimento e a especificação do épico, concluir o atendimento e o item com o MR já mergeado, impedir, liberar,
cancelar, a entrada e a saída da sprint e a ordem.

Não há status de adiamento: adiar é impedir com a data "até". `em-revisao` é derivado do MR aberto e nunca se grava.
A elegível que perde a aprovação da ficha volta a `aceita`. O item que sai da sprint e estava `em-andamento` volta a
`elegivel` (sustentação: `nova`), na virada (`sa-planejamento.sprint`) ou no meio dela (`sa-status.situacao`).

## Coluna `depende de`

O item com alguém em aberto na coluna **espera**: o quadro mostra "espera cor-ft-030", e o status não muda. Não é
`impedida`, que é bloqueio de fora. Quem ele espera foi cancelado → a precedência deixa de contar, e o painel avisa
para rever. `npx sabia cronograma --validar` confere a coluna inteira. No escopo `fechado`, dela saem o caminho crítico
e o `cronograma.md` (o template `sa-planejamento/cronograma.md`). A ordem entre as releases é a do `roadmap.md`.

## Coluna `motivo`

```
impedida    <motivo> · por <quem>[, <quem>…] · desde AAAA-MM-DD · até AAAA-MM-DD · de <status anterior>
cancelada   <motivo> · desde AAAA-MM-DD
```

- `por`: quem ou o que impede, um ou vários, separados por vírgula. Cada um é `externo: <área ou nome>`, um id ou um
  `usuario`: `por pag-ft-012, pag-ep-03, externo: infra`. Fica de fora no "agora não" da triagem.
- `até`: opcional. Vencida a data, a entrada comum libera o item sem perguntar.
- `de`: o status para o qual o item volta ao ser liberado.
- Ao liberar, a coluna fica vazia e a `obs` ganha `impedida <desde> a <fim>: <motivo>`.
- Cancelamentos com texto próprio: `duplicada de <id>`, `não investir: <motivo>`, `virou <id>`, `depois do projeto`, `fatias canceladas`,
  `épico cancelado`.

### Itens que impedem

O id no `por` pode ser de outra equipe do projeto: a sigla diz qual. O status dele é conferido, sem gravar nada no
planejamento dela:

- id da própria equipe → o `backlog.md` dela;
- id de outra equipe → o `backlog.md` da branch base dela **no remoto**, porque a cópia local pode estar velha:
  `git fetch --quiet origin` e `git show origin/<branch_base>:<planejamento>/backlog.md`, com a `branch_base` e o
  `planejamento` da equipe em `equipes` do `agentes.json`.

| Situação | O que dizer |
|---|---|
| todos `concluida` ou `concluido`, e nada além de itens no `por` | impedimento resolvido: pode liberar |
| só uma parte concluída | o que está concluído e o que falta |
| `cancelada` ou `cancelado` | reveja o impedimento |
| o id não está no backlog, ou a sigla não é de uma equipe | confira o impedimento |
| sem acesso ao remoto | não deu para conferir; o resto segue |

O Sabiá só avisa: o item continua impedido até a pessoa liberar. Na equipe que impede, o item citado mostra
"`<id>` foi citado como impedimento de `<id>`", lido do mesmo jeito no backlog da equipe impedida.

## Convenções da `obs`

| Texto | Quando |
|---|---|
| `falta: <pergunta> · para <relator>` | triagem sem informação suficiente; o item fica `nova` |
| `origem <id \| chamado <n> \| EWM <n> \| review <AAAA>/Sprint <nn> \| lint>` | item cadastrado a partir de outro item ou fonte (achado, desvio, DDL, desdobramento, verificação, review, importação, lint) |
| `veio de <id>[ v<N>]` | nasceu de outro: virar épico (a ficha do novo leva o pedido dele), dividir, juntar, mudança do PRD |
| `virou <id>` (também no `motivo`) | a linha antiga de uma troca de série ou de uma junção |
| `urgente: <porquê>` | o item é urgente (prioridade `crítica`): gravado pelo cadastro de quem tem `produto` ou pela triagem que confirma o pedido |
| `pedido como urgente por <usuario>: <porquê>` | quem cadastrou sem `produto` pediu urgência; a prioridade fica vazia até a `sa-triar.triar` decidir com quem tem `produto` |
| `cadastro por <usuario> em AAAA-MM-DD` | quem cadastrou o item (o relator é quem pediu); gravado pelo cadastro comum e pelo **+ Novo item** do painel |
| `triagem por <usuario> em AAAA-MM-DD` | quem decidiu a triagem (aceito, duplicado, recusa ou agora não), pela `sa-triar.triar`, pela `sa-refinar.fatiar` (a fatia nasce triada) ou pelo painel |
| `refinamento por <usuario> em AAAA-MM-DD` | quem conduziu o último refinamento: a `sa-refinar.detalhar` (fatia e bug) ou a `sa-refinar.moldar` (épico); a anotação anterior é trocada |
| `cancelamento por <usuario> em AAAA-MM-DD` | quem cancelou, pela `sa-status.situacao`; na triagem vale o `triagem por` |
| `impedida AAAA-MM-DD a AAAA-MM-DD: <motivo>` | o item foi liberado; o período impedido fica no histórico |
| `saiu da <AAAA>/Sprint <nn> em AAAA-MM-DD (<trabalho> · iniciada em <data> · <tarefas>)` | o item foi devolvido ao backlog no meio da sprint; guarda o que as tarefas abertas tinham |
| `reserva de capacidade estourada, <n> de <total>: <decisão> (<usuario>, AAAA-MM-DD)` | a reserva de capacidade do atendimento estourou, e quem decidiu o quê |
| `virada com farol <cor>, desvio aceito por <usuario> em AAAA-MM-DD` | o item da virada fechou com pendência; o que faltava está nos Desvios da virada do `cobertura.md` |

## Id estável

O id nunca muda. Troca de série (fatia ou bug ↔ épico ou sustentação, ou outra categoria) é linha nova com
`veio de <id>`, e a antiga fica `cancelada` com `virou <novo id>`. Push recusado porque a branch base andou: o id se
recalcula no commit direto na branch base.
