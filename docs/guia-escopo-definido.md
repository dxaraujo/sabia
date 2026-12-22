# Guia: projeto de escopo definido no Kanban do Sabiá

Como o mercado acompanha uma migração, uma reescrita ou uma release fechada com burn-up e previsão, e como isso
funciona no Sabiá. É o texto de referência da Fase 4 do [plano](plano-simplificacao.md).

## 1. Dois tipos de trabalho, um quadro só

| | Evolução contínua | Escopo definido |
|---|---|---|
| Exemplo | sustentação, produto que cresce sempre | migração de legado, reescrita, release com prazo |
| Pergunta da gestão | "quanto tempo leva um item?" | "quando termina?" e "vai dar no prazo?" |
| O que mostra | WIP, idade, cycle time, vazão | burn-up, previsão, farol |
| Tem fim? | não | sim: o escopo está todo verde |

O mercado não cria um quadro ou um processo à parte para o projeto. É assim no Jira (Version), no Linear (Project) e
no Flight Levels. A equipe trabalha num quadro Kanban só, e o projeto é **um agrupamento de itens com prazo**, que
ganha gráficos próprios. No Sabiá, é a **equipe com `"escopo": "definido"` no `acordos.json`** (ou `fechado`, o sinônimo); as releases do `roadmap.md` são os marcos.

## 2. Modo e escopo: dois campos da equipe

Cada equipe tem dois campos no `acordos.json`, independentes:

| Campo | Valores | O que muda |
|---|---|---|
| `modo` | `kanban` ou `scrumban` | com ou sem sprint, review e retrospectiva |
| `escopo` | `aberto` ou `definido` (`fechado` é sinônimo) | se há um escopo com prazo a queimar |

| | `aberto` | `definido` |
|---|---|---|
| `kanban` | fluxo: WIP, idade, cycle time, vazão; Monte Carlo por release | o fluxo, mais o **burn-up**, a linha de escopo, o Monte Carlo do que falta e o farol |
| `scrumban` | o Sabiá de sempre, com as métricas da sprint e as de fluxo | a sprint, mais o Monte Carlo do que falta e o farol, **sem burn-up** |

O burn-up só existe em `kanban` + `definido`: na sprint, quem acompanha o escopo é o planejamento dela.

- **No modo `kanban` (D16), não há sprint.** A equipe puxa o próximo item quando há vaga no WIP. A ordem vem do backlog. O quadro é um só, e
  o trabalho de cada item (quem, a tarefa do EWM, o início e o fim) fica no `kanban.md`.
- **Não há cerimônia.** Quem tem `produto` reordena o backlog quando precisa, e a equipe olha os gráficos no painel.
  Sem review nem retrospectiva: a lição aprendida é proposta no fim de cada item e, com o sim da pessoa, vai direto
  para as Regras aprendidas do `.sabia/sabia.md`.
- **A unidade de tempo das métricas é a semana**, contada pela data de conclusão de cada item (`concluida_em`). A
  previsão não depende de sprint fechada.
- **Os itens contam, sem pontos.** Uma fatia vale 1. O tamanho P/M/G serve para fatiar bem e para o P85 por tamanho,
  não para somar. O Kanban Guide e o Vacanti mostram que contar itens prevê tão bem quanto pontos, sem a estimativa.

## 3. Os dois gráficos do projeto

### 3.1 Queima das tarefas: fatias concluídas

Responde a "quanto do trabalho já saiu?". Cada fatia da release vale 1.

```
fatias
  40 ┤                               ┌──────────── escopo (40)
  36 ┤                ┌──────────────┘   ← degrau: 4 fatias novas em 10/11
  32 ┤━━━━━━━━━━━━━━━━┘
     │                                        ╱ P95
  24 ┤                                  ●   ╱  ╱ P85
     │                             ●  ╱  ╱  ╱ P50
  16 ┤                        ●        ╱ ╱
     │                   ●
   8 ┤         ●    ●
     │    ●
   0 ┼────┬────┬────┬────┬────┬────┬────┬────┬────┬────┬────
     s1   s2   s3   s4   s5   s6   s7   s8   s9   s10  s11  semana
                                          hoje      │ Fim (prazo)
```

- **Linha de cima (escopo):** o total de fatias da release. Ela **sobe em degrau** quando entra coisa nova. Nunca
  fica escondida: é a variação dela que mostra o crescimento do escopo (no Jira, é a área cinza do Version Report).
- **Pontos (feito):** as fatias concluídas até cada semana.
- **Leque (previsão):** a partir de hoje, as linhas P50, P85 e P95 do Monte Carlo (seção 4). O projeto termina
  quando a linha do feito encontra a do escopo.
- **Como ler:** a distância vertical é o que falta; a inclinação do feito é a vazão; se o escopo sobe mais rápido
  que o feito, o projeto não converge, e isso aparece no desenho antes de aparecer no prazo.

### 3.2 Completude do escopo: cenários verdes

Responde a "quanto do comportamento pedido já funciona e está provado?". Cada cenário de aceite (`HF-2101/CT-01`)
vale 1 e só conta quando está **verde**: o teste com a marca do CT passou e a evidência está gravada.

```
CT
 180 ┤                          ┌─────────── escopo (180 CT)
 150 ┤━━━━━━━━━━━━━━━━━━━━━━━━━━┘
     │                                  ● verdes
 100 ┤                        ●  ●
     │                  ●  ●                ○ paridade (Dual Run ok)
  50 ┤         ●  ●              ○  ○
     │    ●          ○  ○  ○
   0 ┼────┬────┬────┬────┬────┬────┬────┬────
```

- Por que além das fatias? Uma fatia "concluída" pode cobrir poucos cenários, e uma fatia grande pode estar 80% verde
  antes de concluir. O CT verde é a medida que o Ron Jeffries chama de **Running Tested Features**: só conta o que
  roda e está testado.
- **Paridade (só em migração):** uma segunda linha com os CT marcados `paridade` que passaram no **Dual Run** (as
  mesmas entradas no legado e no sistema novo, com as saídas comparadas). É ela que libera o corte (cutover) de cada
  marco, seguindo o Strangler Fig do Fowler.
- **Escopo em CT:** sobe quando um requisito ganha um cenário novo ou quando uma fatia nova traz os seus.

### 3.3 Quando cada um vale mais

| Situação | Olhe primeiro |
|---|---|
| Começo do projeto, poucos testes ainda | queima das fatias |
| Meio e fim | completude dos CT |
| Antes de cada corte de marco | paridade |
| Conversa com a gestão | o farol e a data P85 (seção 5) |

## 4. A previsão: Monte Carlo em vez de média

A conta "o que falta ÷ vazão média" erra porque a vazão varia muito de uma semana para a outra, e a média esconde
isso. O mercado (Vacanti, Magennis, ActionableAgile, Nave) simula:

1. Pega a vazão real das últimas semanas, por exemplo: `3, 5, 2, 4, 6, 3, 4, 1, 5, 4` fatias por semana.
2. Simula o futuro sorteando uma dessas semanas de cada vez até zerar o que falta (por exemplo, 16 fatias). Uma
   rodada pode dar 4 semanas; outra, 7.
3. Repete 10 mil vezes e ordena os resultados.

```
rodadas que terminaram em…
 4 sem ███
 5 sem ██████████████
 6 sem ████████████████████  ← P50: metade termina até aqui
 7 sem ███████████
 8 sem █████                 ← P85: 85% terminam até aqui
 9 sem ██                    ← P95
```

- **P50** é "tão provável quanto cara ou coroa": não serve para prometer.
- **P85** é a data que se comunica para a gestão.
- **P95** é para quando errar o prazo custa caro, como numa data regulatória.

**Crescimento do escopo.** O escopo de um projeto real quase sempre cresce. A previsão do Sabiá mede quanto ele
cresceu até agora (pelos degraus) e soma a mesma taxa ao que falta. Assim o leque já considera "vai aparecer mais
coisa", como recomenda o Magennis (*split rate*).

**Pouco histórico.** Com menos de 3 semanas de conclusões, não há previsão: o farol fica cinza com o aviso "pouco
histórico".

## 5. O farol

| Cor | Regra | Leitura |
|---|---|---|
| 🟢 verde | P85 ≤ Fim | dentro do prazo com boa margem |
| 🟡 amarelo | P50 ≤ Fim < P85 | dá, mas é aposta; decidir o que cortar ou adiar |
| 🔴 vermelho | P50 > Fim | não dá com o escopo atual; renegociar o prazo ou o escopo |
| ⚪ cinza | menos de 3 semanas de dados | ainda não há base para prever |

O farol é **indicativo**: não bloqueia nada. Ele serve para a conversa "o que cortar para voltar ao verde?", e o
painel ajuda mostrando as fatias de menor prioridade da release cuja saída devolveria o P85 para antes do Fim.

## 6. Requisitos incrementais: o que surge no meio do caminho

No Kanban, **tudo o que é novo entra do mesmo jeito: vira um item triado**. O que muda é só se ele entra na release
ou não, e essa é uma decisão de reposição de quem tem `produto`, como qualquer outra.

| O que surgiu | Como entra | Efeito nos gráficos |
|---|---|---|
| Um cenário novo num requisito que já está no escopo (ex.: `HF-2101/CT-05`) | edição do requisito, que volta a `rascunho` e é aprovado de novo | escopo de CT sobe 1; fatias não mudam |
| Uma fatia nova de um épico da release (descoberta ao detalhar) | `sa-refinar.fatiar` ou cadastro, triada, com a release no item | escopo de fatias e de CT sobe: **degrau** |
| Uma fatia que se divide em duas | a fatia original fica com uma parte, a outra é um item novo | +1 fatia; os CT só se redistribuem |
| Um defeito de paridade (o sistema novo diverge do legado) | bug triado, ligado à release | +1 fatia e o CT de paridade continua vermelho até a correção |
| Algo novo que não é da migração (funcionalidade nova, pedido de outra área) | item triado normal, **sem** a release; passa pelo `sa-prd` se for grande | nenhum: vai para o fluxo contínuo |
| Algo que sai (o legado tinha, mas ninguém usa) | o item sai da release (ou é cancelado) | degrau para baixo |

### O re-baseline sem burocracia

- **Ninguém escreve linha de re-baseline à mão.** O Sabiá reconstrói a linha de escopo a partir do histórico do git
  do `roadmap.md` (os itens da release) e de `requisitos/` (os CT): cada mudança no total vira um degrau, com a data,
  quanto mudou e o autor do commit.
- **O motivo é a mensagem do commit** que pôs ou tirou o item da release. Por exemplo:
  `roadmap: R3 recebe ft-114 (regra de arredondamento descoberta no detalhar)`.
- **O "ok" é o de sempre:** pôr um item na release já é uma decisão de quem tem `produto`, a mesma da triagem e da
  ordem do backlog. Não há aprovação extra.
- **O que o painel mostra:** cada degrau marcado no gráfico, com a lista "o que entrou e o que saiu desde o início",
  e o percentual de crescimento do escopo. Esse percentual alimenta a previsão (seção 4).

Por isso o Kanban não sofre com o incremento: o item novo é só mais um item triado. A diferença para o fluxo contínuo é
que, quando ele entra numa release de escopo definido, **o degrau aparece no gráfico**, e a gestão vê, sem esforço de
ninguém, por que a data se moveu.

## 7. O que é trava e o que é indicativo

| Trava (bloqueia) | Indicativo (só mostra) |
|---|---|
| DoD, CI verde, teste do CT, MR revisado, "sim" da pessoa no merge | burn-up de fatias e de CT, linha de escopo |
| as três checagens do `conferir`: requisitos aprovados, nenhuma pendência que bloqueie, nenhum artefato preso | Monte Carlo, farol |
| paridade aprovada para o corte do marco | idade, cycle time, vazão, SLE |
| WIP (suave: o urgente passa em 1) | tempo em revisão, retrabalho, regressões |

Regra geral do mercado: **trava é qualidade, métrica é conversa**. Métrica que vira meta acaba distorcida (lei de
Goodhart). Por isso nenhum gráfico deste guia bloqueia um fluxo.

## 8. Quem vê o quê no painel

| Público | Onde | O que vê |
|---|---|---|
| Equipe | Quadro | a etiqueta do projeto no card, a idade contra o P85, os bloqueios, os CT vermelhos do item |
| P.O. | Roadmap → a release | os dois burn-ups com os degraus, a paridade, o grafo com o caminho crítico, "o que cortar" |
| Gestão | Roadmap → Projetos e o `sabia roadmap` completo | um cartão por projeto: farol, P50/P85/P95 contra o prazo, marcos entregues, os 3 maiores riscos |

## 9. Um projeto do começo ao fim

1. **Planejar** (`sa-planejamento.projeto`, com Reversa em migração): inventário, release com prazo, marcos como
   sub-releases, um épico por unit, fatias com `Depende de`, lacunas como Pendências.
2. **Trabalhar:** a equipe puxa as fatias da release pelo quadro, junto com a sustentação, dentro da reserva de
   capacidade do projeto (`reserva_projeto_pct`).
3. **Toda semana (reposição):** quem tem `produto` olha o farol, decide o que entra ou sai da release e reordena.
   Os degraus aparecem sozinhos.
4. **A cada marco:** a paridade dos CT do marco fica verde, a pessoa aprova o corte e o marco é concluído.
5. **Fim:** o escopo está todo verde e a release é concluída. O histórico dos degraus fica como lição aprendida.

## Fontes

- Burn-up e linha de escopo: https://www.atlassian.com/agile/project-management/burn-up-chart ·
  https://support.atlassian.com/jira-software-cloud/docs/view-and-understand-the-version-report ·
  https://linear.app/docs/project-graph
- Running Tested Features: https://ronjeffries.com/xprog/articles/jatrtsmetric/
- Monte Carlo e crescimento de escopo: https://support.55degrees.se/space/SP/4303257603/Monte+Carlo%3A+When%3F ·
  https://medium.com/forecasting-using-data/chapter-8-estimating-what-else-scope-growth-dec308d7d37f ·
  https://www.infoq.com/articles/sizing-forecasting-scrum
- Kanban e métricas de fluxo: https://kanbanguides.org/the-kanban-guide/ ·
  https://prokanban.org/blog/the-kanban-pocket-guide-chapter-6-the-basic-metrics-of-flow
- Migração e paridade: https://www.martinfowler.com/bliki/StranglerApplication.html ·
  https://www.martinfowler.com/articles/patterns-legacy-displacement/feature-parity.html ·
  https://www.martinfowler.com/articles/uncovering-mainframe-seams.html
- Métricas e metas: https://dora.dev/guides/dora-metrics/
