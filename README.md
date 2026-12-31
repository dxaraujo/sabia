# Sabiá

> *A IA levanta voo. O Sabiá garante o pouso.*

O agente escreve muito código e rápido. O que limita o resultado é o alinhamento antes e a verificação depois. O Sabiá
conduz cada demanda por sete disciplinas — triagem, refinamento, planejamento, especificação, desenvolvimento,
revisão e aceite, sustentação — com Kanban e WIP, Shape Up no épico, refinamento conjunto na fatia, TDD e MR revisado por
outro desenvolvedor. Do Sabiá fica só o que dá produtividade ou preserva o rastreio de requisitos; o resto segue o
mercado. Os requisitos ficam no projeto e, com IBM ELM, podem morar no DOORS Next depois de implementados.

Desenvolvido por Daniel Xavier Araújo.

```
demanda ─► cadastro (fluxo/cadastro.md; entrada direta sa-triar.cadastrar)   tipo ∈ épico · fatia · bug · sustentação
   └─► TRIAGEM ───────── sa-triar.triar                                    (qualquer pessoa)
        ├─ épico (a ficha, com o pedido) ─► REFINAMENTO sa-refinar.moldar: pitch.md ─► decisão de investimento (produto)
        │                  └─ investir ─► ESPECIFICAÇÃO sa-prd.prd: prd.md aprovado ─► sa-refinar.fatiar ─► ft-nnn
        ├─ fatia · bug ► REFINAMENTO sa-refinar.detalhar: ficha (regras · CT-nnn · Artefatos afetados) + requisitos ─► elegível
        │                  └─ sa-refinar.ajustar até alguém puxar
        └─ sustentação ► SUSTENTAÇÃO sa-atender.atender (AT · IM · BD · IN · OP · EX, dentro da reserva de capacidade)

PLANEJAMENTO ─────── sa-planejamento.inicial · .projeto · .sprint · .review · .retrospectiva · daily sa-status.painel
                     páginas do time: sabia painel (quadro · review · retrospectiva)      números: sabia metricas
                     no modo kanban: sem sprint, review nem retrospectiva; puxa-se pela ordem do backlog
DESENVOLVIMENTO ──── sa-desenvolver.iniciar ─► [sa-plano.plano] ─► sa-desenvolver.codificar ─► MR
                     trilha: trivial · rápida · completo       autonomia: IA supervisionada · IA autopilot · manual
REVISÃO E ACEITE ─── sa-verificar.verificar · sa-revisar.mr (de preferência desenvolvedor ≠ autor; recomendada, não obrigatória) · [sa-verificar.revisao-humana]
                     └─► sa-desenvolver.encerrar (merge) ─► sa-especificar.archive ─► [sa-elm.publicar]

estado (backlog.md · sprint-<nn>.md ou kanban.md) e documentos (pitch · prd · ficha · requisitos): commit pequeno direto na branch base
branch base: nunca ganha commit de merge; commit local sem publicar com o remoto à frente → git rebase origin/<base>, push sem --force
             (com várias equipes: a base da equipe, só com o planejamento dela; o merge que vem da integração é aceito)
MR: só para código, com o delta da spec, o design, as tasks e, da pasta da fatia, o status.json, o research.md e o CT.csv (em vários repositórios: um MR em cada um que o item toca)
ELM (borda, só com ELM configurado): sa-elm — a skill do trabalho oferece e nunca trava
```

**Mapa interativo do fluxo:** <https://dxaraujo.github.io/sabia/> — cada trilha é uma linha de metrô e cada skill uma
estação; a ficha ao lado mostra papel, agente, arquivos, chamadas ao ELM e as transições de cada passo. Fonte: branch
`gh-pages` deste repositório.

## Modo e escopo da equipe

Dois campos independentes no `acordos.json` de cada equipe, perguntados no planejamento inicial:

| Campo | Valores | O que muda |
|---|---|---|
| `modo` | `kanban` | sem sprint, review nem retrospectiva: a equipe puxa pela ordem do backlog, com vaga no WIP; o trabalho fica no `kanban.md`; as métricas são por semana; a lição aceita no fim do item vai direto às Regras aprendidas do `.sabia/sabia.md` |
| | `scrum` (o Scrum do Sabiá) | com sprint, review e retrospectiva; as métricas e a previsão são por sprint fechada |
| `escopo` | `aberto` | o backlog cresce sem fim marcado |
| | `fechado` | o trabalho é conhecido desde o início, com uma `meta` e, se houver, um `prazo`; item novo, bug e retrabalho ainda podem entrar; a tela Roadmap mostra o burn-up do projeto até 100% |

A release de cada item é a coluna `release` do `backlog.md`: mudar a coluna leva o item à outra release, sem editar o
`roadmap.md`. No escopo `aberto`, o início e o fim da release são declarados; no `fechado`, calculados pelos itens.

**Precedência:** a coluna `depende de` do `backlog.md` diz quem precisa terminar antes de cada item. O quadro mostra
"espera cor-ft-030", e um ciclo é recusado. No escopo `fechado`, o `npx sabia cronograma` distribui os itens que faltam pelas
sprints ou semanas até o fim, respeitando as precedências e a vazão da equipe, acha o **caminho crítico** (a sequência que,
se atrasar, atrasa o projeto) e grava o `cronograma.md`, com a **linha de base**: o plano do início, que não muda ao refazer.
Até haver histórico, valem a `vazao_inicial` e os `dias_por_tamanho` do `acordos.json`.

**O projeto fechado nasce inteiro:** a `sa-planejamento.projeto` lê um documento, uma lista ou o backlog que já existe, monta
com você o rascunho de todos os épicos e fatias, com o tamanho, a release e quem espera quem, e o `npx sabia projeto` o
transforma em backlog, roadmap e cronograma até o fim. Se não cabe no prazo, ele diz a vazão necessária, a data realista e o
que sairia do escopo. Depois, a sprint já abre com os itens previstos, e o item novo mostra o que faz com o fim antes de entrar.

A previsão de cada release é um Monte Carlo da vazão da própria equipe, com o farol contra o Fim (no escopo `aberto`): verde (85% de chance de
caber), amarelo (50%), vermelho (menos que isso) e cinza (menos de 3 sprints ou 4 semanas de histórico).

Seis projetos de exemplo, um por
combinação, um com quatro equipes e um de migração, com meses de uso: `node cli/exemplos.mjs <pasta>`, neste repositório.

O topo do painel mostra o tipo do projeto (`Scrum · Escopo fechado · prazo 02/04/2027`), e o clique leva à tela Projeto,
que explica o modo e o escopo.

## Fundamentos

| # | Princípio | Quem defende |
|---|---|---|
| 1 | Alinhar antes de escrever: entrevista em rodadas, com resposta recomendada; fatos o agente busca, decisões a pessoa toma | Matt Pocock (`grilling`), Anthropic (entrevista → spec), Dex Horthy (QRSPI), Andrej Karpathy (modelos não pedem esclarecimento) |
| 2 | Cerimônia do tamanho do trabalho | Birgitta Böckeler ("marreta para quebrar noz"), Anthropic ("se o diff cabe numa frase, pule o plano"), Horthy (~40% *oneshot*), Spec Kit |
| 3 | Spec é registro de decisão, sem caminho de arquivo; o que dura é glossário, ADR e — aqui — o ELM ou a especificação vigente | Pocock (`to-spec`), Böckeler (*spec-anchored*), Kent Beck e Martin Fowler (aprender durante a implementação) |
| 4 | Linguagem ubíqua num glossário usado no PRD, nos testes e no código | Pocock (`domain-modeling`), DDD |
| 5 | Fatias verticais (*tracer bullets*) que cabem numa janela de contexto nova, com critérios falsificáveis | Pocock (`to-tickets`), Horthy ("modelos amam planos horizontais"), Anthropic (uma funcionalidade por vez), Geoffrey Huntley (um item por loop) |
| 6 | Pesquisar → planejar → implementar, com compactação em arquivo e revisão humana do plano | Horthy (*Advanced Context Engineering*), Boris Cherny (comece no plan mode) |
| 7 | Desenhar a forma do programa antes do código (árvore de arquivos, assinaturas, árvore de chamadas) | Horthy (*Why Software Factories Fail*, 2026), Pocock (módulos profundos) |
| 8 | Teste primeiro, vermelho → verde, nos pontos de teste combinados | Beck, Simon Willison (*red/green TDD*), Karpathy ("dê critérios de sucesso, peça os testes primeiro"), Pocock (`tdd`) |
| 9 | Backpressure: compilar, testes e lint a cada passo; evidência em vez de afirmação | Huntley, Anthropic, Cherny ("dê ao agente como verificar o trabalho"), Willison ("first run the tests") |
| 10 | Proteger o oráculo: teste não se apaga nem se afrouxa | Anthropic (*long-running harnesses*), Beck ("o gênio trapaceando"), Karpathy (`autoresearch`) |
| 11 | Gerador ≠ avaliador; revisão em contexto isolado e em eixos separados; avaliador cético mas sem caçar gosto | Anthropic (*harness design*), Pocock (`code-review`), Cherny |
| 12 | Contexto isolado por fatia e estado em disco | Horthy (zona burra acima de ~40%), Pocock (*smart zone*), Huntley, Anthropic (*context engineering*) |
| 13 | Slider de autonomia: IA supervisionada, IA autopilot ou manual, escolhida por item por quem desenvolve; WIP limitado pela revisão humana | Karpathy ("Iron Man suits"), Pocock (AFK/HITL), Addy Osmani (*orchestration tax*), DORA 2025 |
| 14 | Leia o código: MRs pequenos, com caminho de leitura e evidência | Horthy ("read the dang code"), Willison, Osmani (*comprehension debt*), Thoughtworks Radar vol. 34 |
| 15 | Aprendizado composto: cada correção muda o ambiente — checagem determinística primeiro | Mitchell Hashimoto (*engineer the harness*), Cherny, Pocock (`retro`), Fowler (*guides & sensors*) |
| 16 | Conhecimento mantido por LLM, com *lint* de contradições | Karpathy (*LLM Wiki*) — aqui, o bundle do ELM + glossário + ADRs |
| 17 | Harness mínimo, revisto a cada modelo; segurança sem a "tríade letal" | Anthropic, Fowler (*Are Harnesses Worth the Cost?*), Willison |

Fontes no fim deste arquivo.

## Skills

| Skill | Fluxos | Função |
|---|---|---|
| `sabia` | — | guia e roteador: disciplinas, papéis, aprovações, autonomia e qual skill usar |
| `sa-setup` | `configurar` · `atualizar` · `equipe` · `customizar` · `toolkits` | configura o projeto na sessão sem agente: alvos, comandos, branch base, formato da spec, toolkits e os 2 agentes; no fim, oferece configurar o ELM; leva o projeto à versão nova; acrescenta outra equipe; customiza um passo ou template; instala, atualiza e remove toolkit |
| `sa-status` | `painel` · `item` · `minha-proxima` · `pendencias` · `licoes-aprendidas` · `fechar-sessao` · `requisitos` · `situacao` · `comentar` · `perfil` | painel só leitura (WIP, vazão, idade contra o SLE do `acordos.json`, lead time, pendências de rastreio), estado de um `<id>`, a situação dos requisitos, a próxima tarefa, o fechamento da sessão e o perfil desta máquina (`.sabia/local/perfil.json`) |
| `sa-triar` | `cadastrar` · `triar` | cadastro sem triar e triagem da fila `nova`: duplicado, falta informação, adiar, cancelar, aceitar |
| `sa-refinar` | `moldar` · `detalhar` · `fatiar` · `ajustar` | pitch e decisão de investimento do épico; refinamento conjunto da fatia (ficha com regras, `CT-nnn`, artefatos afetados e o texto dos requisitos); fatiamento do PRD; ajuste do item pronto |
| `sa-prd` | `prd` · `mudanca` | PRD do épico depois da decisão de investir, aprovado pelo produto, com a aprovação na ficha do épico |
| `sa-especificar` | `elm` · `prototipo` · `reuniao` · `archive` · `documentar` | requisitos da fatia, protótipo de tela, ATA de reunião, archive da spec depois do merge e os requisitos do que o sistema já faz |
| `sa-entrevistar` | `entrevistar` | alinhamento em rodadas de até 5 perguntas, cada uma com recomendação |
| `sa-planejamento` | `inicial` · `projeto` · `sprint` · `review` · `retrospectiva` · `atualizacao` | equipe, acordos e roadmap; o projeto de escopo fechado inteiro; a sprint pela vazão, com a capacidade prevista gravada; a review (feedback de cada entrega, novas ideias e necessidades, repriorização do backlog, Histórico de Entregas e Métricas da sprint); a retrospectiva (pontos, agrupamento, votação, ações e lições aprendidas que viram Regras aprendidas); a troca de versão da stack |
| `sa-desenvolver` | `iniciar` · `codificar` · `encerrar` | assume a tarefa num passo (tamanho, trilha e autonomia), codifica com TDD e backpressure até o MR, faz o merge e fecha |
| `sa-plano` | `plano` · `replanejar` | pesquisa, decisões, design e tasks; cita os requisitos aprovados, sem reescrever |
| `sa-pesquisar` | `pesquisar` | pesquisa neutra e só leitura, num subagente de contexto novo; devolve fatos com arquivo:linha |
| `sa-revisar` | `revisar` · `mr` | revisão do agente, independente (critérios de revisão L do plano, C do código) e revisão do MR de outro autor |
| `sa-verificar` | `verificar` · `revisao-humana` | aceite de ponta a ponta com a evidência no MR e o `CT.csv`; revisão humana por risco |
| `sa-atender` | `atender` | Sustentação: um fluxo para as seis categorias |
| `sa-elm` | `regras` · `setup` · `item` · `finalizar` · `horas` · `importar-backlog` · `publicar` · `sincronizar` · `iteracao` · `conferir` · `lint` · `baixar` · `visualizar` | tudo o que fala com o IBM ELM (DOORS Next e EWM) |

Arquivos comuns em [`fluxo/`](fluxo/): `entrada.md` (a conferência do papel, do item e da branch, pelo `sabia entrada`), `cadastro.md` (o único
mecanismo de cadastro, que grava o tipo), `commit-na-branch-base.md` (commit pequeno de estado direto na branch base, pelo `sabia gravar`),
`travas.json` e `tipos.json` (catálogo fechado de artefatos). Templates dos documentos em [`template/`](template/).

## Agentes

Dois agentes por função, gerados pela `sa-setup` a partir do
[`catalogo.json`](skills/sa-setup/assets/agents/catalogo.json) e do `.sabia/config/agentes.json` do projeto, em
`.kiro/agents/sa-<nome>.json` e `.opencode/agents/sa-<nome>.md`. Nunca se editam à mão.

```
a pessoa escolhe ao abrir a sessão; a pré-condição de cada skill confere a booleana do equipe.json
├─ sa-desenvolvedor   escrita · sa-desenvolver · sa-plano · sa-pesquisar · sa-revisar · sa-verificar · sa-atender · sa-especificar.archive
│    subagente: cópia de si mesmo ── pesquisa · revisão · verificação · tarefa de código
├─ sa-especificador   escrita · sa-refinar · sa-prd · sa-especificar · sa-entrevistar · sa-pesquisar · sa-planejamento (inclui o produto)
│    subagente: cópia de si mesmo ── pesquisa · edição dos requisitos na IA autopilot da especificação
└─ nos dois: sa-triar · sa-status · sabia · ofertas da sa-elm
sessão sem agente: sa-setup e sa-elm.setup (as únicas que gravam o harness)
```

Os dois têm `mode: all`: rodam na sessão e como subagente de si mesmos. A pesquisa (`sa-pesquisar.pesquisar`), a
revisão do agente (`sa-revisar.revisar`), a verificação (`sa-verificar.verificar`) e a tarefa de código
(`sa-desenvolver.codificar.tarefa`) rodam num subagente de contexto novo, cópia do agente da sessão com a skill do
papel. Só a sessão principal lança subagente (trava `um-nivel-de-subagente`); o subagente roda só o papel, sem merge,
ELM nem gravação na branch base, e quem o lançou confere o `git status` antes e depois: na pesquisa e na revisão nada
muda; na verificação, só o `CT.csv` (curl e wget só à URL de teste); na tarefa, só os arquivos dela.

Os limites abaixo são travas em texto, no prompt e nas skills; o gerador não escreve regra de permissão por comando, arquivo
ou MCP.

| Capacidade | Ler | Editar | Comandos | MCP |
|---|---|---|---|---|
| `escrita` | tudo, menos segredos (`.env*`, `*.pem`, `*.key`, `~/.ssh`, `~/.aws`) | tudo, menos o harness: `.kiro/agents`, `.kiro/settings`, `.kiro/steering/sabia.md`, `.opencode`, `opencode.json`, `.sabia/config`, `.sabia/fluxo`, `.sabia/template` | livres; com o "sim": `git push`, `git merge`, `git rebase`, `curl`, `wget`; nunca: merge da branch base (`git merge origin/<base>`), `git pull` com merge, rebase interativo, `--force`, `--force-with-lease` fora da própria branch, `reset --hard`, `clean -f`, `--no-verify`, `sudo`, `kubectl`, `helm`, `terraform apply` | GitLab: leitura livre, abrir e mesclar MR com o "sim"; ELM: escrita só com a prévia e o "sim" (`sa-elm.regras`) |

No Kiro, os agentes levam só os nomes de capability; os limites por caminho e URL vão no prompt e nas skills. Detalhes
em [`skills/sa-setup/references/agentes.md`](skills/sa-setup/references/agentes.md).

## Autonomia de trabalho

IA supervisionada · IA autopilot · manual, escolhido antes de começar e fixo até o fim daquele trabalho.
Especificação e codificação têm autonomias independentes, cada uma no seu agente, com os seus fluxos e as suas regras.

| | IA supervisionada | IA autopilot | manual |
|---|---|---|---|
| **Codificação** (`sa-desenvolver.iniciar`; `autonomia` do `status.json`, e na trivial o loop do item) | o `sa-desenvolvedor` na branch da pessoa; a pessoa decide | o mesmo fluxo na worktree `.sabia/local/wt/<id>`: onde o passo perguntaria, o agente segue a recomendação e registra em Desvios; a pessoa segue na branch base | só a geração do código-fonte é da pessoa; no "terminei", o fluxo segue da validação com as mesmas checagens |
| **Especificação** (`sa-refinar.detalhar`; `especificacao` da ficha) | o `sa-especificador` edita o arquivo inteiro do requisito com o especificador | a edição vai a um subagente (`sa-especificar.elm.editar`) sem perguntas; o que não tem fonte vai ao Em aberto, e o especificador aprova | o especificador altera direto no DOORS e avisa "alterei"; a skill traz o texto (só com ELM) |

Na IA autopilot da codificação, os fluxos são os da IA supervisionada (`iniciar`, `plano`, `replanejar`, `codificar`,
`encerrar`), também na trilha trivial. Só o push da própria branch (sem `--force`; com `--force-with-lease` depois do
rebase), o rebase dela na branch base e abrir ou atualizar o MR dela dispensam o "sim"; merge do MR, ELM (as ofertas
viram "ELM a fazer" no Em aberto), gravar na branch base e rede seguem bloqueados. Numa parada, a sessão grava o
Retomar, faz commit e push da branch e para com "precisa da pessoa"; a pessoa resolve na worktree e manda
"autopilot `<id>`". O MR passa pela mesma revisão humana. Cada item é uma sessão: vários itens são várias sessões, ao
mesmo tempo até o `disjuntor.paralelo` do `acordos.json`.

Em toda autonomia, a sessão registra cada passo em `.sabia/local/loop-<id>.json`, só pelo CLI (`npx sabia loop
iniciar`, `fechar`, `mostrar`, `resumo`, `apagar`), com o vocabulário do fluxo: o status do `backlog.md`, a Fase, os
ids de fluxo e passo, as chaves das saídas e o fecho da revisão e da verificação. O disjuntor (`tentativas`, `horas`,
`reprovacoes`, `paralelo`) vale só na IA autopilot: passou de um, o item para. No encerrar, o resumo vai para a
`execucao` do `status.json` (ou para a mensagem do squash, na trivial), e o loop é apagado. O painel mostra o passo de cada
item e os parados (`parado em <fluxo>.<passo>: <saída ou teto>`).

## Várias equipes e vários repositórios

Os dois são opcionais e se combinam. Com uma equipe e um repositório, nada muda: só o id leva a sigla da equipe (`cor-ft-031`). A sigla tem de 3 a 10 letras e números, sempre em minúsculas e sem acento, e não muda depois.

| | O que muda | Como começar |
|---|---|---|
| **Várias equipes** no mesmo repositório | cada uma tem sigla, pasta de planejamento e branch base; a configuração, os ADRs e o código são comuns. A equipe da conversa é a do pedido, a da sigla do id, a única do projeto ou a `ativa` do perfil de cada pessoa (`.sabia/local/perfil.json`) | "adicionar a equipe …" (ou `npx sabia equipes adicionar`) · [guia](skills/sabia/references/varias-equipes.md) |
| **Vários repositórios** no mesmo produto | um é o principal, com o `.sabia/` e as specs; o item tem uma branch e um MR em cada repositório que toca, e só conclui com todos mesclados | a setup pergunta; depois, `npx sabia repos clonar` · [guia](skills/sabia/references/varios-repositorios.md) |

## Spec da fatia

O formato é decidido por projeto na `sa-setup`, que sempre pergunta Kiro (recomendado, padrão da empresa) ou
OpenSpec. Fica em `formato_spec` no `agentes.json` e na seção Especificação do `sabia.md`. A pasta é
`.kiro/specs/<id>-<slug>/` ou `openspec/changes/<id>-<slug>/`.

O OpenSpec exige o CLI [`openspec`](https://openspec.dev/docs/installation) (`npm install -g @fission-ai/openspec@latest`
ou `brew install openspec`) na máquina de quem planeja e arquiva: a setup cria a estrutura com
`openspec init --tools none` (sem as skills do OpenSpec, que disputariam o trabalho com o Sabiá) e o archive usa o
`openspec archive`. A setup pergunta também se o CLI valida a spec (`validar_spec` no `agentes.json`): com sim,
`openspec validate <id>-<slug> --strict` reprova o plano antes da aprovação, na volta do replanejar e antes do
MR. O Kiro não tem validador de spec em linha de comando (o `kiro-cli` só valida os agentes): a conferência da spec é
a da revisão do agente (`sa-revisar.revisar`), pelos critérios de revisão L, nos dois formatos.

| Trilha | Kiro | OpenSpec |
|---|---|---|
| `trivial` | nenhum arquivo de spec; tudo no MR | idem |
| `rapida` fatia | Quick Spec: `requirements.md`, `design.md`, `tasks.md` | `proposal.md` + delta + `tasks.md` |
| `rapida` bug | Bugfix Spec: `bugfix.md`, `design.md`, `tasks.md` | `proposal.md` + delta MODIFIED + `tasks.md` |
| `completo` | `requirements.md` → `design.md` → `tasks.md`, com a revisão do agente uma vez, no plano inteiro | `proposal.md` + delta + `design.md` + `tasks.md` |

A trilha anda com o tamanho: `trivial` e `rapida` são sempre `P`; `completo` é `M` ou `G`. A branch de trabalho leva o
prefixo do tipo do item, escolhido na setup (`prefixo_branch` do `agentes.json`): por exemplo `feature/` para fatia,
`bugfix/` para bug e `hotfix/` para a correção urgente (o bug de prioridade `crítica`), seguido do id completo e do
slug: `feature/cor-ft-031-exportar-extrato`. Todo id e tudo o que nasce dele (ficha, pasta da fatia, branch, pasta da spec, commit,
marca no teste, títulos no EWM, atas) leva a sigla da equipe.

O MR é revisado e aprovado, de preferência, por um desenvolvedor que não é o autor: o fluxo sempre recomenda, mas não
trava. Em todo item e em qualquer trilha, o autor pode aprovar e fazer o merge com a validação verde e a revisão e a
verificação do agente na Evidência do MR, dizendo no MR que entrou sem revisão de outro desenvolvedor. Sem a validação verde ou sem revisão nenhuma, o fluxo avisa em vermelho, e quem
aceita seguir fica registrado nos Desvios. A aprovação é lida no GitLab: o botão Aprovar, onde existe, ou o 👍 do revisor
no MR, onde o GitLab não tem aprovação (CE 10.x).

A pasta da spec tem só o que o Kiro ou o OpenSpec exige. O resto fica na **pasta da fatia**, `<planejamento>/fatias/<id>-<slug>/`: a ficha, os
`requisitos/`, os `prototipos/` e o `<id>-<slug>.feature`, com os cenários; na rápida e no completo, também o `status.json` e o `CT.csv`; no completo, o `research.md`. Nada se repete entre os arquivos, e o painel
avisa quando a spec, com a pesquisa, passa de 1.200 palavras na rápida ou 2.500 no completo. A spec cita cada requisito tocado e diz o
que muda; no OpenSpec, que exige o texto completo, o `npx sabia requisitos delta` monta o delta.

## Os requisitos

Um arquivo por requisito. O oficial é um só, para todas as equipes, e quem vai mudar um requisito trabalha numa cópia:

| Pasta | O que tem | Até quando |
|---|---|---|
| `.sabia/planejamento/requisitos/<funcionalidade>/` | o oficial | sempre; com os requisitos no ELM, até subir para lá |
| `epicos/<id>-<slug>/requisitos/` | os que o PRD cria ou muda | o PRD ser aprovado |
| `fatias/<id>-<slug>/requisitos/` | a cópia dos que a fatia cria ou muda | o MR ser aprovado e mesclado |

1. **O épico escreve.** Com o PRD aprovado, os requisitos vão ao oficial como "aprovado, falta implementar", sem esperar as fatias.
2. **A fatia copia do oficial** ao começar, e o oficial mostra com quem está. Texto mudado durante o código pede um novo ok.
3. **O MR mesclado devolve tudo junto**, como "implementado". A fatia fora de épico segue igual: o requisito novo nasce na pasta dela.
4. **Um requisito fica com uma fatia por vez.** A segunda que precisar mudá-lo espera a primeira terminar; citar não conta.

O id não muda (`HF-emprestimo-04`); o número do ELM entra num campo do arquivo. A regra é um assunto inteiro, e a história a cita pelo
id (`REG-2101`) em vez de copiá-la. Pergunte ao agente "qual a situação dos requisitos?" ou abra a aba Backlog, Requisitos, do painel:
em análise, falta implementar, em desenvolvimento ou implementado, com as fatias que alteraram cada um.

### O requisito e o código

O campo `codigo` do requisito guarda os arquivos que o cumprem. O agente o preenche no fim de cada item e o usa em três momentos, para
a mudança não escapar mesmo quando a ficha não citou o requisito:

| Momento | O que o agente faz |
|---|---|
| refinamento | procura pelo assunto, pelos termos e pela funcionalidade, e mostra o que achou |
| plano | `npx sabia requisitos de <arquivos>`: "este código cumpre a REG-2101, que não está na ficha" |
| antes do MR, também no bug e na trivial | `npx sabia requisitos conferir <id>` cruza o que mudou com os requisitos; o agente lê o diff e escreve a alteração pronta, e a pessoa só confere e aprova |

Nada disso trava, e sem nada achado não há pergunta. Arquivo renomeado ou apagado aparece como vínculo quebrado, com o comando que
o refaz (`npx sabia requisitos ligar`). O arquivo de outro repositório leva o caminho dele na frente (`repos/tela/src/…`).

### O requisito e o ELM

Com os requisitos no ELM, o implementado sobe no archive, com o "sim" da pessoa, e sai do projeto; sem o "sim", espera como "falta subir ao
ELM". O `codigo.json` do oficial guarda o número, a versão, o código ligado e as fatias do que já subiu. A próxima fatia que mudar o
requisito traz o texto de lá. A busca segue a ordem: projeto, pasta local do ELM (se a equipe escolheu ter uma) e ELM.

"Sincronize com o ELM" (`sa-elm.sincronizar`) mostra o que está diferente nos dois lados e faz só o que for aprovado: sobe, traz ou junta os
dois textos. O texto do ELM que desce com mudança de regra vem com a lista do código ligado a ele. Sobe quem encerra (desenvolvedor), o
especificador ou quem tem `produto`, só requisito já aprovado.

### Documentar o que já existe

Em sistema antigo ou sem documentação, peça "documente a funcionalidade empréstimo" (`sa-especificar.documentar`). O agente lê o código, a
extração do Reversa e os documentos antigos daquela funcionalidade, escreve as histórias, as regras por assunto, as mensagens e os termos,
cada condição com a origem e o código ligado, e leva a você só o que não deu para confirmar. O aprovado vai direto ao oficial, como implementado,
porque o código já existe. É uma funcionalidade por vez, e só quando alguém pede. A situação dos requisitos diz quantos documentos de
`docs/` parecem requisito e estão fora do padrão.

## O que a setup instala no projeto

O `npx sabia instalar` põe o Sabiá no projeto, e a `sa-setup` grava o resto a partir de `skills/sa-setup/assets/`:

| Arquivo | O quê |
|---|---|
| `.agents/skills/sa-*` · `.agents/skills/sabia` | as skills compiladas no padrão Agent Skills: cada uma é uma pasta com o `SKILL.md` e as subpastas `references/` (os fluxos e os passos), `assets/` (templates e schemas) e `scripts/`, com cada link relativo ao arquivo que o tem, como em Markdown (no `SKILL.md`, `references/…` e, outra skill, `../<skill>/…`; num passo, `../pontos.md`, `../../../<skill>/SKILL.md`, com uma frase no topo que avisa isso) — as mesmas para o Kiro e o opencode, versionadas. Nada do Sabiá fica fora delas: o gerador de agentes, a customização e a `sabia rota` leem o framework que vem no pacote do `npx sabia` da versão instalada |
| `.kiro/settings/mcp.json` · `opencode.json` (em `mcp.servers`) | os MCPs do Sabiá (`gitlabpr`, `elm`) na versão fixa do `mcp.json`; o que a pessoa acrescentou ao servidor fica, e o arquivo mantém a forma em que foi escrito (o diff mostra só o que o Sabiá mudou) |
| `.sabia/instalacao.json` | a versão, os alvos, o hash de cada skill (a alterada à mão fica: ✎) e os MCPs que o Sabiá criou |
| `.sabia/sabia.md` (e o ponteiro `.kiro/steering/sabia.md` ou a entrada no `opencode.json`) | o steering do fluxo: resumo, Equipes, Repositórios (com mais de um), Projeto, Especificação, Comandos, Verificação de aceite, Sustentação, ELM, Desvios de toolkit, Tipos com skill de toolkit e Regras aprendidas (as do repositório) |
| `.sabia/config/agentes.json` | as escolhas do projeto (alvos, `formato_spec`, `validar_spec`, as equipes com a sigla, a pasta de planejamento e a branch base de cada uma, os repositórios, o prefixo da branch por tipo do item, ELM, toolkits, desvios e extras por agente) — a entrada do gerador |
| `.sabia/config/elm/pa_<nome>.json` · `.sabia/config/elk/elk-<ambiente>.json` | a project area do ELM (da `sa-elm.setup`) e a configuração do ELK |
| `.kiro/agents/sa-*.json` · `.opencode/agents/sa-*.md` | os 2 agentes, gerados pelo `sabia agentes gerar` |
| `.sabia/fluxo/` · `.sabia/template/` (só ao customizar) | override esparso de um passo ou template, criado pelo `npx sabia skills copiar` (a base e os links acertados); nenhum agente escreve |
| `<planejamento>/`: `.sabia/planejamento/`, ou `.sabia/planejamento/<sigla>/` com várias equipes | `backlog.md`, `equipe.json`, `acordos.json`, `roadmap.md`, `kanban.md` (modo `kanban`) ou `sprints/<AAAA>/sprint-<nn>.md`, `historico-de-entregas.md` e `regras-aprendidas.md` (as da equipe; modo `scrum`), `cronograma.md` (só no escopo `fechado`), `fatias/<id>-<slug>/` (a ficha, os requisitos que a fatia muda, os protótipos, o status, a pesquisa e o `CT.csv`), `epicos/ep-nn-<slug>/` (`pitch.md`, `prd.md`, a ficha do épico em JSON, `requisitos/` até a aprovação), `prototipos/`, `atas/`, `sustentacao/` — versionada |
| `<planejamento>/`, só na migração a partir do Reversa | `cobertura.md` (o destino de cada regra do legado), `molde-migracao.md` (os grupos em que elas se dividem), `confronto.md` (o que o sistema novo já faz, se ele já existe), `extracao.json` (a foto da extração), `mapa-migracao.md` (cada regra com o item, o lugar novo e a prova) e `provas/<id>.md` (o que cada item provou). O `sabia projeto` grava os cinco primeiros, e a verificação do item, as provas: ninguém os preenche à mão |
| `<planejamento>/`, só na troca de versão | `atualizacao.md` (o plano, escrito pela `sa-planejamento.atualizacao`), `mapa-migracao.md` (os cenários) e `provas/` |
| `.sabia/planejamento/requisitos/<funcionalidade>/` | os requisitos oficiais, de todas as equipes |
| `.sabia/adr/` · `.sabia/glossario.md` | os ADRs, `<sigla>-NNNN-<titulo>.md`, e o glossário, quando ele é o arquivo e não o DOORS |
| `.sabia/local/` (fora do git) | o `perfil.json` de quem usa a máquina (o usuário do GitLab, as equipes, a ativa e a autonomia preferida, pela `sa-status.perfil` ou o `npx sabia perfil`), as worktrees da IA autopilot (`wt/<id>`), o `loop-<id>.json` de cada item (gravado só pelo `npx sabia loop`), o caminho dos repositórios nesta máquina (`repositorios.json`), transcrições e dados de cliente |

## Toolkits

O fluxo não sabe programar em nenhuma stack: o conhecimento de Java, Spring Batch, Angular, React etc. vem de
**toolkits** — pacotes de skills mantidos fora do Sabiá, um por tipo de projeto ou stack. A `sa-setup` os procura
(`.sabia/toolkits/`, `~/.sabia/toolkits/`, powers instalados com `toolkit.json`, ou skills com `metadata.toolkit`),
detecta o tipo do projeto e **propõe, agente por agente**, as skills a ligar.

| Campo do `toolkit.json` | Vai para |
|---|---|
| `skills[].papeis` · `steering[].papeis` | `desenvolvedor` → `sa-desenvolvedor` · `especificador` e `produto` → `sa-especificador` · `pesquisador` → os dois · `revisor` e `verificador` → `sa-desenvolvedor` |
| `skills[].passo` | desvio de um passo do Sabiá pelo id; hoje a tarefa da codificação, `sa-desenvolver.codificar.tarefa`, no prompt do `sa-desenvolvedor` e no subagente da tarefa |
| `tipos` | a skill que escreve um tipo desviável do catálogo: `HF`, `UC`, `REG`, `MSG`, `EL`, `RF`, `RNF` e `ATA` → `sa-especificador`; `ET` as-built → `sa-desenvolvedor`; `CT` (linhas do `CT.csv`) → `sa-desenvolvedor`, na verificação |
| `criterios_revisao` | itens que se somam à revisão, no prompt do `sa-desenvolvedor` ("na revisão (`sa-revisar.revisar`)") |
| `verificacao` | texto de apoio à verificação, no prompt do `sa-desenvolvedor` ("na verificação (`sa-verificar.verificar`)") |
| `requer` | versão mínima do Sabiá (`{"sabia": "3.9.4"}`) |

Fluxo com passos é só do framework: o Sabiá não compila conteúdo de toolkit, e o toolkit não troca template do núcleo.
Contrato em [`skills/sa-setup/references/toolkits.md`](skills/sa-setup/references/toolkits.md) e schema em
[`toolkit.schema.json`](schemas/toolkit.schema.json).

## IBM ELM

Opcional. Tudo o que fala com o ELM é da `sa-elm`; as outras skills só oferecem e nunca param o fluxo por causa dele.
São duas partes, e cada projeto liga uma, as duas ou nenhuma:

| Itens de trabalho | Requisitos | Como funciona |
|---|---|---|
| sim | sim | tarefas, horas e sprint no EWM; requisitos no DOORS depois de implementados |
| sim | não | tarefas, horas e sprint no EWM; requisitos no projeto |
| não | sim | requisitos no DOORS; nenhuma oferta de tarefa, hora ou sprint |
| não | não | sem ELM, e nenhuma oferta aparece |

| Momento | Fluxo | O quê |
|---|---|---|
| no fim da setup, ou depois, com "configure o ELM" | `sa-elm.setup` | pergunta se os itens de trabalho ficam no ELM, se os requisitos ficam e se a equipe quer uma pasta local; grava o `pa` (no IB, Pontos de História e Descrição obrigatórios; em `transicoes`, o caminho de cada estado aberto até concluir, da pessoa ou do histórico), a chave `elm` do `agentes.json` e a seção ELM do `sabia.md`, e regenera os agentes |
| assumir · horas · concluir | `sa-elm.item` · `sa-elm.horas` · `sa-elm.finalizar` | o IB, sempre com os Pontos de História (sugeridos pelo tamanho, a partir do menor valor da faixa, e confirmados na prévia) e a Descrição (montada do documento do item: Pedido da ficha, Pedido do registro, Problema do pitch ou do PRD, ou o Pedido da ficha do épico sem eles; o IB antigo sem ela a recebe antes de concluir), e a tarefa `DEV` · `ESP` · `ATD` · `REV` (de quem revisa) no EWM; horas só por pergunta ou pedido. A pergunta vem em dois momentos da tarefa: ao assumir (criar no ELM) e ao concluir (finalizar, lançar as horas, comentar o resumo com o link do MR e, na última tarefa, fechar o IB e o do épico, num sim só). O "não" passa direto e não se repete |
| refinamento | `sa-elm.baixar` | o texto atual do DOORS para a cópia da fatia, com a versão de referência |
| depois do merge | `sa-elm.publicar` | de quem encerra (desenvolvedor) ou do especificador, só com arquivos já aprovados: confere a versão de cada artefato (mudou → avisa e pula) e cria os novos, com uma prévia e um "sim" para tudo (a ATA junto); o que subiu sai do projeto |
| a pedido | `sa-elm.importar-backlog` · `iteracao` · `conferir` · `lint` · `visualizar` | importar do EWM, iteração, "o DOORS mudou?", lint do bundle e visualização offline |

Catálogo fechado de artefatos em [`fluxo/tipos.json`](fluxo/tipos.json): `HF` história de usuário, `UC` caso de uso, `RF` e `RNF` requisito funcional e não funcional, `REG` regra de negócio, `MSG` mensagem, `EL` especificação de layout
(só com Telas = sim), `GL` termo, `ET` especificação técnica (só as-built), `CT` caso de teste (cenários `CT-nnn` no
`.feature` da fatia, em Gherkin; o `CT.csv` da verificação) e `ATA`. Artefato novo ganha um id que não muda (`HF-emprestimo-04`). O MCP
`mcp-elm` lê o `pa` em `.sabia/config/elm/`, um só para todas as equipes, com o time, a categoria, o backlog e as iterações
de cada uma em `ccm.equipes.<sigla>`; tools, retornos e erros em
[`skills/sa-elm/references/mcp.md`](skills/sa-elm/references/mcp.md).

## Documentação do legado (Reversa)

Em projeto legado documentado pelo [Reversa](https://github.com/sandeco/reversa), a setup detecta a pasta da extração
(padrão `_reversa_sdd/`), grava a linha Documentação do legado na Especificação do `sabia.md` e liga os arquivos de
entrada que o projeto já tem (`AGENTS.md`, `CLAUDE.md`) como steering no Kiro e `instructions` no opencode. A extração
diz como o sistema é hoje e é só leitura: 🟢 conferido no código é fato, 🟡 é pista, 🔴 vai à pessoa; o código e o
requisito aprovado vencem. O que cada fluxo lê está em
[`skills/sabia/references/reversa.md`](skills/sabia/references/reversa.md).

Para trocar o sistema antigo por inteiro, a extração vira o projeto de escopo `fechado`: peça "planejar a migração do
legado". O `npx sabia reversa inventario` mostra as units, as regras, as decisões do Curator, as lacunas e o que não foi lido; o
`npx sabia reversa migracao`, o que o time de migração dele deixou. As regras se dividem numa **grade** de grupos e categorias (o
`molde-migracao.md`), que a pessoa escolhe: por processos ou por arquivos, na origem ou no destino. Casa vazia é pergunta, cada casa
vira um épico, e o molde serve à migração seguinte. O `npx sabia projeto` recusa o rascunho enquanto uma regra 🟢 não estiver num item, no "já existe" nem no
"não vai", com o motivo,
ou uma lacuna 🔴 não tiver dono. A ficha da fatia já nasce citando as regras do legado e as perguntas que a seguram. Fica
no planejamento o `cobertura.md`, e o `npx sabia reversa cobertura` avisa quando cancelar ou dividir um item deixa uma regra de
fora.

Quando o sistema novo já existe, parte das regras já está pronta nele. O confronto, uma tabela com a regra, o estado e o lugar no
código, diz quais: o inventário as conta à parte, a regra que já existe não vira item, e o
`mapa-migracao.md` mostra a situação de cada uma. Isso não vai ao backlog, à sprint nem ao quadro.

**Provar antes de desligar.** O `mapa-migracao.md`, gerado pelo `npx sabia reversa mapa`, liga cada regra ao lugar no legado, à decisão,
ao item, ao lugar no sistema novo e à prova. A verificação de cada item grava as provas, regra a regra, e o gráfico Conferência com o
legado mostra quanto já foi provado, à parte do burn-up. Na virada, o que falta aparece com farol, do mais grave para o menos (`npx sabia reversa batimento`).
Nada a impede: quem aceita seguir fica registrado, com a data e o que sabia que faltava.

**Tudo em sincronia.** Cada fato fica num arquivo só: a extração tem as regras; o molde, o grupo de cada uma; o confronto, o que já existe;
a cobertura, o destino; as provas, o que foi conferido. O mapa é a soma deles, calculada, e se refaz sozinho em toda gravação, do agente
ou do painel. O `npx sabia reversa sincronia` confere os arquivos entre si, com o backlog, o cronograma e as fichas, e diz o que acertar;
o agente mostra isso ao gravar e no "status". É aviso: nada para por causa dele.

**No painel, a aba Migração** mostra como os arquivos se ligam e o que está fora de sincronia, onde está cada regra, o andamento por
grupo e etapa, as perguntas com dono e prazo, o que não vai e cada regra com o lugar novo e a prova. Na atualização de versão ela se
chama Atualização e traz os saltos, as decisões e os cenários. Os requisitos têm a subaba deles no Backlog.

**Ida e volta.** Quando o Reversa atualiza a extração, o `npx sabia reversa atualizar` diz o que mudou e em quais itens, e a prova da
regra que mudou deixa de valer. O `npx sabia reversa devolver` faz o caminho contrário: as respostas, as diferenças e as regras que
faltavam, num texto para levar ao Reversa. O `npx sabia reversa anterior` mostra o que o mapa de outra migração ensina a esta.

## Atualização de versão

Subir a linguagem, o framework ou o servidor do mesmo sistema é outra migração: peça "atualizar o Java". A
`sa-planejamento.atualizacao` levanta o que muda, leva as decisões à pessoa e divide o trabalho em saltos que terminam com o sistema no
ar. O antes é retratado em cenários, e o depois se confere contra eles, com o mesmo gráfico, o mesmo
`npx sabia reversa batimento` e o mesmo farol da virada. O que procurar e os
comandos vêm do toolkit da stack (campo `atualizacao`).

## Planilha

O `npx sabia planilha` grava o projeto num `.xlsx`, com os números do painel, para quem não abre o painel. As colunas amarelas podem
voltar preenchidas: o `npx sabia planilha ler <arquivo>` mostra o que muda e só grava com `--gravar`.

## Relatório para a direção

O `npx sabia relatorio` grava uma página só (`.sabia/local/relatorio-<data>.html`), para imprimir ou salvar em PDF: o farol e o
prazo, quanto andou, o burn-up, as releases, o que foi entregue no período (`--desde <data>`), o que está pegando e as próximas.
Qualquer pessoa gera, quando precisar; o painel tem o mesmo, no Andamento. Não traz id de regra, de fatia nem nome de pessoa.

## Pré-requisitos

- Uma das ferramentas: Kiro IDE 1.x ou Kiro CLI 2.32+ no motor V3 (`--agent-engine v3`, obrigatório; na V2 o agente
  dá "Mode not found") ou opencode; repositório git no GitLab, com a branch base aceitando push (ex.: `develop`); e `uv`
  para o script de transcrição da `sa-especificar` (o gerador dos agentes é o Node do `npx sabia`). No opencode, shell e MCP ficam no padrão da ferramenta:
  ver [`harness-opencode.md`](skills/sa-setup/references/harness-opencode.md).
- MCPs do Sabiá (o `mcp.json` os sobe com `uvx`, numa versão fixa: cada versão do Sabiá roda com a versão dos
  MCPs com que foi testada; o `npx sabia atualizar` leva a nova versão ao `.kiro/settings/mcp.json` e ao `opencode.json`): [`mcp-gitlabpr`](https://pypi.org/project/mcp-gitlabpr/),
  que lista, lê (com as conversas e quem aprovou), abre e mescla os MRs — credencial nas variáveis de ambiente `GITLAB_API_URL` e
  `GITLAB_API_TOKEN` (e `GITLAB_CA_BUNDLE`, opcional); sem ela, o fluxo entrega título e descrição do MR, e a pessoa o abre; e
  [`mcp-elm`](https://pypi.org/project/mcp-elm/), que fala com o DOORS Next e o EWM e consulta também os requisitos do projeto e a pasta local do ELM. Cada schema fica no repositório dono: os do Sabiá em `schemas/` (a compilação copia cada um para os `assets/` da skill que valida com ele, na versão instalada), e o [`pa.schema.json`](https://raw.githubusercontent.com/dxaraujo/mcp-elm/main/schemas/pa.schema.json) no `mcp-elm`.
- Opcional: logs do ELK na Sustentação, pelo [`mcp-elk`](https://pypi.org/project/mcp-elk/), que fica fora do Sabiá. Instale o servidor na
  ferramenta com o nome `elk`, defina `ELK_USER`, `ELK_PASSWORD` e `ELK_URL_PROD` (opcionais: `ELK_URL_HOMOL`,
  `ELK_URL_DEV`, `ES_URL_<AMBIENTE>` e `ELK_CA_BUNDLE`), grave `.sabia/config/elk/elk-<ambiente>.json` e acrescente `"elk"` em `agentes.<agente>.mcp` de quem atende
  (`sa-desenvolvedor` e `sa-especificador`), na `sa-setup`.
- Opcional: IBM ELM — credencial nas variáveis de ambiente `ELM_SERVER`, `ELM_USER` e `ELM_PASSWORD` (e `ELM_CA_BUNDLE`, opcional);
  para a busca semântica, `ELM_PROVIDER_URL` e `ELM_PROVIDER_API_KEY`, com os modelos em `ELM_PROVIDER_EMBED_MODEL` (padrão
  `text-embedding-3-small`) e `ELM_PROVIDER_RERANK_MODEL` (opcional); e o `pa` gerado pela `sa-elm.setup`; MCP de
  consulta ao banco (somente leitura).
- Desejável com front-end (opcional): o MCP do Playwright (`@playwright/mcp`, pelo `npx`, com o Chrome da máquina), ligado
  no projeto pela `sa-setup` com o sim — o `sa-especificador` gera o protótipo em HTML, confere a navegação e captura as
  telas (as capturas ficam com a versão, em `prototipos/` da pasta da fatia), e o `sa-desenvolvedor`, na
  verificação, exercita as telas nos cenários CT-nnn. Sem ele, o protótipo é feito fora e a verificação do front-end segue o que a pessoa indicar.
- Com o formato OpenSpec: o CLI `openspec` (Node 22.20+ pelo npm, ou Homebrew).
- Toolkits da stack do projeto (opcional — sem eles os agentes dependem do steering e do código vizinho).

O passo a passo da máquina (Linux/WSL, Windows e macOS), a tabela de todas as variáveis dos MCPs e como defini-las em cada
sistema estão em [Como começar](https://dxaraujo.github.io/sabia/como-comecar.html).

## Primeiros passos

1. Na raiz do projeto, instale com o CLI (Node 20.12+): **`npx sabia instalar`**. O pacote do npm traz o Sabiá da mesma
   versão: ele pergunta as ferramentas do time (Kiro, opencode; `-a`
   as diz), **compila** as skills (fluxos, templates e skills do framework) em `.agents/skills/` — o Kiro e o opencode
   leem a mesma cópia — e grava os MCPs de cada ferramenta (`.kiro/settings/mcp.json`, `opencode.json`), registrando
   tudo em `.sabia/instalacao.json`. Faça o commit das skills, dos MCPs e do registro: quem clona já tem tudo. O
   instalar não pergunta toolkits e é só a instalação do zero: no projeto que já tem o Sabiá, ele não grava nada, mostra a
   versão instalada e a mais recente e manda ao `sabia atualizar`, que não pergunta nada além do sim. Acrescentar uma
   ferramenta: `npx sabia atualizar -a opencode` (as de antes ficam; tirar uma: `sabia desinstalar -a <ferramenta>`). Depois:
   `npx sabia atualizar` (a versão do `npx`: recompila e leva as versões novas dos MCPs; converte os
   arquivos do projeto ao formato da versão, e mostra antes o que muda), `npx sabia planejamento conferir` (o que falta no backlog, na equipe, nos
   acordos, no roadmap e nas sprints antes de levar o projeto ao aplicativo), `sabia desinstalar` (com
   `-a`, só os MCPs de uma ferramenta) e `sabia toolkits` — no terminal, um menu no mesmo visual do instalar (a lista, e instalar, atualizar, remover ou configurar o índice); em
   script, os subcomandos `[listar|instalar|atualizar|remover|indice]` (o índice público, com as receitas do ECC, vem no Sabiá; o da sua casa, configure com
   `sabia toolkits indice <url-git>`; `npm i -g sabia` deixa o comando `sabia`; `npx sabia` mostra o que a pessoa usa, e o resto quem chama são os agentes e o painel; o que
   falta na linha de comando vira pergunta no terminal, e `-y` responde sem perguntas, em script ou CI). As skills do
   repositório são a fonte, e o que roda é a compilação: não copie `skills/` deste repositório para o projeto. Para ver por onde um arquivo passa (o passo com desvio, o dono, o toolkit e as
   travas): `sabia rota <arquivo>`, ou `sabia rota <spec>/tasks.md#2.1` (pelos arquivos que a tarefa cita; sem casar,
   mostra o texto dela e os `para` dos desvios); o fluxo resolvido no projeto (tabela, grafo ASCII e Mermaid):
   `sabia rota --fluxo <skill.fluxo>`.
2. No projeto, na sessão sem agente, peça **"configurar o Sabiá"** e confirme as propostas (os padrões vêm marcados; uma
   confirmação por bloco). A setup começa conferindo a máquina (git, Node com npm, uv, a ferramenta), mostra o que
   tem e o que falta e oferece instalar. Cria os arquivos de orientação do agente que o projeto não tem
   (`product.md`, `tech.md` e `structure.md` no Kiro, `AGENTS.md` no opencode), sem reescrever os que existem. Numa
   **pasta vazia**, ela oferece o `git init` (só com o seu sim), pede a URL do projeto vazio no GitLab, pergunta o
   produto e a stack, e deixa escrita a demanda do esqueleto do código, que entra no backlog pela triagem depois da
   equipe criada e segue o fluxo normal; depois do merge dele, "atualizar a configuração do Sabiá" roda os Comandos.
3. Abra a sessão no `sa-especificador` ou no `sa-desenvolvedor`. Na primeira vez em cada máquina, o Sabiá pede o seu
   perfil (`sa-status.perfil`): o usuário do GitLab, as suas equipes, a ativa e a autonomia que você prefere, gravados em
   `.sabia/local/perfil.json`, fora do git. Depois, comece: **"nova demanda: …"** (a `sa-triar`
   registra e tria), **"minha próxima tarefa"** ou **"onde está a cor-ft-031?"** (a `sa-status` mostra o estado e oferece
   seguir), **"puxar a cor-ft-031"** (a `sa-desenvolver.iniciar` assume a tarefa) — ou **"onde parei?"**.
4. As páginas do time abrem com um comando só, **`sabia painel`**, no terminal de quem conduz, na branch base do
   projeto: ele mostra o link (`--rede` dá o link para o time abrir na rede local; Ctrl+C encerra) e as páginas são
   abas do mesmo endereço:
   - **Quadro**: o quadro do projeto. Quem é do `equipe.json` cadastra item (**+ Novo item**: o tipo, o pedido, quem pediu como
     relator, urgente com o porquê — quem tem `produto` grava a prioridade `crítica`, quem não tem deixa o pedido para
     a triagem —, o nº no EWM, o épico pai aberto, o item de origem, o esperado e os passos do bug, o prazo e a origem
     da sustentação, as tags, tudo conferido pelo servidor), impede (por um ou mais itens, áreas ou pessoas; o item pode ser de
     outra equipe, e o quadro avisa quando ele é concluído ou cancelado), libera,
     cancela, põe na sprint e ordena o backlog, com commit e push (se o commit falha, a alteração fica nos arquivos, e o
     aviso diz quais são e o que fazer), e faz sem agente as transições que são só a decisão
     de uma pessoa: a triagem do caso óbvio (aceitar, pedir informação, recusar ou marcar duplicado, adiar), as
     aprovações (de quem tem `produto`: investir ou não no épico e o PRD; de qualquer pessoa da equipe: a ficha,
     e tirar a aprovação dela), assumir (o atendimento, dentro da reserva de capacidade; a especificação do épico) e concluir (o
     atendimento, com a resposta; a fatia ou o bug com o MR já mesclado, por um desenvolvedor: o archive, a publicação
     e a worktree seguem na `sa-desenvolver.encerrar`). Cada uma grava o que o fluxo dono grava, no mesmo formato; a
     que não vale aparece desligada na página do item, com o motivo. O que produz conteúdo (pitch, PRD, ficha, plano,
     código) segue no agente. **Tags**: uma lista livre por item (até 5, de qualquer tipo, na coluna `tags` do
     `backlog.md`); quem é da equipe as dá no cadastro e as edita na página do item. A tag nova parecida com uma que já
     existe (a digitação, o plural, a ordem das palavras, o começo) mostra as parecidas e pergunta se usa uma delas ou
     cria a nova, e o servidor confere de novo. O checkbox **Tags** da barra mostra ou esconde os chips nos cards (o
     filtro **Tags ▾** e a busca valem do mesmo jeito); o clique no chip filtra, e o **Tags ▾** mostra os pares que
     parecem a mesma, com o **Juntar** (troca em todos os itens, num commit). Com `tags_no_mr` do `acordos.json` (ligado
     quando falta), as tags vão como labels no MR. O card mostra também a **release** do item (a do
     épico pai, na fatia), numa bandeirinha: cheia na release em curso, vazada nas que vêm depois. O filtro **Release ▾** escolhe uma ou mais releases, ou os
     itens sem release. O clique no card abre a **página do item**: a ficha (no épico, a ficha dele, que começa pelo pedido, com as fatias,
     e o pitch e o PRD em abas próprias, quando existem; na sustentação, o registro), na fatia e no bug as abas **Requisitos** (os que o item muda:
     o id, a ação e a versão de referência dos Artefatos afetados da ficha, e a situação; o artefato afetado sem arquivo também aparece) e **Spec** (os documentos da spec e da pasta da fatia, na pasta do
     projeto ou na worktree do item: pesquisa, proposta, requisitos, deltas, design, tarefas, status e o `CT.csv`),
     cada uma só quando há o que mostrar e com um leitor que abre o arquivo formatado (só leitura; acima de 200 KB,
     o leitor manda abrir no editor), a timeline, as tarefas com o responsável da que está em execução e o botão
     do próximo passo, que diz a ação e a quem cabe e abre o agente (Kiro ou opencode, os dois com a TUI) num
     terminal na própria página; o Kiro abre com `--trust-workspace`, que confia na pasta do projeto só naquela
     abertura, e as ferramentas seguem com as permissões do agente. O terminal só abre para quem rodou o `sabia painel`, na própria máquina; pela rede, a página só
     mostra. Os passos que trocam a branch da pasta (`sa-desenvolver.iniciar` e `.codificar`) avisam antes: até a
     pasta voltar à branch base, o quadro deixa de gravar. Antes de gravar, o quadro traz a branch base com
     `git pull --rebase`: o commit que ficou só na máquina vai para cima do remoto, sem commit de merge; se o
     rebase não fecha, ele é desfeito, nada é gravado e a página diz o erro.
     O terminal do item depende do [`node-pty`](https://github.com/microsoft/node-pty), instalado por você
     (`npm i -g node-pty`); o Sabiá não o instala, e a página diz o que falta.
     **As raias.** Entre o Sprint Backlog e o Elegível fica o grupo **Especificação**: *Aceita* (espera), *Em especificação* (a tarefa de
     especificação em curso) e, com Telas = `sim`, *Em prototipação* (a tarefa de protótipo em curso, que pode ser de outra pessoa). Com as duas em
     curso, o card fica em Em prototipação e diz quem está com cada uma. O status do item segue `aceita`: quem o leva a `elegivel` é a aprovação da
     ficha, com os requisitos e o protótipo no mesmo "sim". O WIP `aceita` do `acordos.json` conta o grupo inteiro. A vista **Épicos**, ao lado de
     Quadro e Lista, mostra os épicos pela etapa deles (A moldar, Em especificação, que é a do PRD, Fatiado, Concluída). Os dois grupos do quadro, Especificação e Em andamento, abrem recolhidos: uma raia só, com a
     etapa em cada card; a seta expande, e a escolha fica no navegador. No quadro das fatias, do
     épico só entra a tarefa: em curso, em Em especificação ou Em prototipação; terminada, em Concluída.
     **Protótipos.** `<planejamento>/prototipos/base/` guarda a casca, as telas de exemplo e o guia; o protótipo de cada fatia parte deles e fica em
     `prototipos/` da pasta da fatia, onde quem programa e a verificação o leem.
   - **Entregas**, **Roadmap**, **Equipe**, **Backlog**, **Lições aprendidas**, **Acordos** e **Projeto**: as
     telas de consulta, só leitura; cada aba aparece quando o projeto tem o arquivo dela, e cada tela começa pela
     linha da fonte (o arquivo e quem o altera). Equipe: a capacidade da sprint atual (pessoas, horas por semana, as
     ausências que caem na sprint e quem decide), um cartão por pessoa e a linha do tempo das ausências. Acordos: os
     limites do fluxo contra o quadro de agora (timebox, WIP, SLE e reserva de capacidade), a definição de pronto e os
     tamanhos com a mediana medida. 
     Entregas, **o que já entregamos e em que ritmo**: os itens por sprint, o tempo de um item e o previsto contra o feito (no
     `kanban`, por semana, e o que volta da revisão); no escopo fechado, os requisitos implementados, os aprovados que
     faltam implementar e os que falta aprovar; **onde o trabalho está parando**, com o que está pronto para começar, em
     andamento e impedido, dia a dia, pelo histórico do `backlog.md` no git; e, com os filtros por release e por tipo, uma linha por
     sprint, com a meta, os trabalhos feitos de previstos e, aberta, as entregas com o tempo de cada uma e o atalho para a
     review e a retrospectiva.
     Roadmap, **vamos terminar no prazo**: no escopo fechado, quanto está feito, quando termina, o ritmo contra o que o prazo pede e o
     burn-up (o percentual feito até 100%, o planejado pela linha de base, a previsão, que já conta o escopo crescendo como até
     aqui, e o prazo), o que sairia do escopo para caber no prazo e o que entrou e saiu, com quem e por quê; no aberto, por release com o Fim
     declarado, quantos itens cabem até a data, quantos há nela e quando terminam. Depois, as releases em **Calendário** (o padrão) ou
     **Quadro**. No Calendário, uma linha por release e sub-release, com a parte feita, as datas, as setas do `Depende de` do
     `roadmap.md`, o hoje, o prazo do projeto e, no escopo aberto, o farol; o clique no nome abre os itens. No Quadro, uma coluna por
     release com os itens dela, e a dos itens sem release. No fim, recolhido, **quem espera quem**: a precedência dos itens, com a
     folga de cada um e o caminho crítico em destaque. Lições aprendidas: as Regras aprendidas, com as da última
     retrospectiva marcadas, e as lições à espera da próxima. Backlog: a subaba Itens, com o `backlog.md` inteiro (busca, filtros
     por situação, urgente e tipo, `tag:<tag>` na busca, as tags e os documentos de cada item: o link leva à página dele, o que falta aparece
     apagado, e a release), e as subabas Atas (aprovação, participantes, decisões e encaminhamentos) e Glossário. Projeto: a ficha do `.sabia/config/agentes.json` (formato de spec, branch
     base, agentes e ELM), os comandos do `.sabia/sabia.md`, as personalizações do
     fluxo.
   - **No modo `kanban`**: o quadro não tem as raias Product Backlog e Sprint Backlog, a tela Equipe mostra as ausências
     das próximas 2 semanas, Entregas conta por semana, e não há Review nem Retrospectiva.
   - **Várias equipes**: o seletor do topo troca de equipe; cada uma tem o endereço dela (`/<sigla>/`), com o quadro, as telas e
     as cerimônias. `sabia painel --equipe <sigla>` abre direto na equipe; sem ele, a página inicial pergunta qual, num
     combo box com a `ativa` do perfil já marcada. O quadro grava só na
     branch base da equipe exibida. A opção **Todas as equipes** abre o Acompanhamento (o mesmo do `sabia roadmap`).
   - **Vários repositórios**: o card mostra quantos MRs do item já entraram (`MRs 1/2`), com o link de cada um, e a página do item, o
     estado de cada MR. Concluir só aparece com todos mesclados.
   - **Review**: a review da sprint, em etapas que o apresentador (quem abriu o painel, na própria máquina)
     libera: o feedback de cada entrega, as novas ideias e necessidades e a repriorização do backlog. Só o
     apresentador registra; os demais acompanham.
   - **Retrospectiva**: a retrospectiva, em etapas que o apresentador libera: pontos (cada pessoa vê só os
     seus), agrupamento, votação (cada pessoa vê só o seu voto), ações e lições aprendidas (Sim ou Não).
   - As duas cerimônias só começam no botão **Iniciar**, de quem abriu o painel, na máquina dele; quem já está na
     página entra sozinho quando começa.
   - Nas duas cerimônias, o seletor Sprint do topo abre as sprints passadas só para leitura (o que a seção delas
     guarda), como no quadro, mesmo sem a cerimônia ter começado; a aba Entregas do quadro tem o atalho para a review
     e a retrospectiva de cada sprint. A cerimônia em curso segue no servidor.
   - Nas duas cerimônias, o `sprint-<nn>.md` só muda no botão Publicar, com commit e push; depois, de volta ao agente,
     a `sa-planejamento.review` grava o Histórico de Entregas e as Métricas, e a `sa-planejamento.retrospectiva` leva
     as lições marcadas às Regras aprendidas da equipe (`<planejamento>/regras-aprendidas.md`).
   - **`sabia tags`**: as tags do backlog da equipe, com quantos itens usam cada uma e os
     pares que parecem a mesma; `--parecidas <tag…>` confere as novas (os agentes perguntam antes de gravar) e
     `--juntar <de> <para>` troca uma pela outra em todos os itens, num commit na branch base.
   - **`sabia roadmap`**: o **Acompanhamento**, a página gerencial, só leitura, de todas as equipes (`--rede` e
     `--porta` como no painel; padrão 4791, e 4781 com `--rede`); no `sabia painel`, é a opção **Todas as equipes** do
     seletor. Mostra o **Mês** (30 dias), a **Quinzena** (15) ou a **Semana** (7) até hoje, comparados com o período
     anterior do mesmo tamanho. Um cartão por projeto: no escopo fechado, o percentual feito e o planejado para hoje,
     o avanço no período, o prazo com a folga ou o atraso, a previsão e o quanto ela andou, e o ritmo; no aberto, o
     avanço da release atual. Em cada um, as entregas e o que pede atenção (passa do prazo, item parado por outra
     equipe, previsão que piorou, item que já pode ser retomado). No fim, o Gantt das releases de todas. Os dados são
     os da branch base de cada equipe no remoto (sem acesso, a equipe aparece "não atualizada", com o que a máquina
     tem). Com `--json`, o roadmap da equipe (`--equipe`, padrão a ativa), o que a aba Roadmap mostra; com `--json
     --todas`, o de todas, com os números do Acompanhamento: cada release com o avanço, o estado, o prazo (atrasada:
     passou do Fim sem a conclusão; em risco: a previsão depois do Fim) e a previsão; o épico sem fatias, no escopo
     fechado, pesa a mediana dos concluídos (≈). O `roadmap.md` só guarda o que a pessoa decide (os objetivos, as
     datas no escopo aberto e a conclusão, por quem tem `produto`), pela `sa-planejamento.inicial`; os itens estão na
     coluna `release` do backlog, que quem tem `produto` troca também na página do item (no épico, as fatias abertas
     vão junto). **Sub-releases:** a seção com `Dentro de | <release>` é uma sub-release (um nível só, com objetivos e
     datas próprios). A release dividida soma o avanço delas, fica com a previsão da última e só conclui depois de
     todas. No quadro, o filtro **Release ▾** fica em árvore.
   - **`sabia cronograma`**: as precedências e o cronograma do projeto de escopo fechado. Sem opção, mostra o plano: o que
     entra em cada sprint ou semana, o caminho crítico, o fim e se cabe no prazo. `--validar` confere a coluna `depende de`
     (ciclo, id que não existe) e se o cronograma ficou para trás, e sai com 1 se houver erro; vale também no escopo aberto.
     `--propor` faz o primeiro cronograma, e `--refazer` redistribui o que ainda não começou e diz o que mudou. Nada é
     gravado sem `--gravar`, que não faz commit. A linha de base só troca com `--nova-base`, por quem tem `produto`.
     `--abrir` mostra o que entra na sprint ou semana (os atrasados primeiro), e `--efeito <P|M|G|id>` diz o que um item
     faz com o fim do projeto (`+1 item · fim de 26/03/2027 para 02/04/2027`).
   - **`sabia planilha [arquivo.xlsx]`** e **`sabia planilha ler <arquivo.xlsx>`**: o projeto numa planilha (itens, cronograma, releases,
     perguntas e, na migração, o mapa e a conferência) e a volta dela. Só voltam a resposta, o dono e o prazo das perguntas, a
     prioridade e a release dos itens e quem aprovou o "não vai". O que mudou nos dois lados é conflito, e a pessoa escolhe
     (`--conflito planilha|projeto`). Só quem tem `produto` grava, sem commit.
   - **`sabia relatorio`**: o relatório para a direção, uma página para imprimir (`--desde <data>`, `--json`); só lê o projeto.
   - **`sabia reversa migracao`, `grade`, `mapa`, `batimento`, `atualizar`, `devolver` e `anterior`**: o resto da migração, na seção
     Documentação do legado. `mapa`, `batimento` e `atualizar` só escrevem com `--gravar`, sem commit; `grade` sai com 1
     se falta algo.
   - **`sabia reversa inventario [pasta]`** e **`sabia reversa cobertura`**: o que a extração do Reversa tem (units, regras
     🟢 🟡 🔴, perguntas, divergências; `--unit <nome>` mostra uma inteira; `--confronto <arquivo>` diz o que o sistema novo já faz) e se o projeto que saiu dela ainda cobre toda regra
     🟢. Só leem; a cobertura sai com 1 se falta algo.
   - **`sabia projeto <rascunho.md>`**: planeja o projeto de escopo fechado inteiro. Confere o rascunho (tamanho, pai,
     release, ciclo), mostra o plano e, com `--gravar`, escreve o backlog, o roadmap, as fichas curtas e o cronograma com
     a linha de base, sem commit. Só quem tem `produto` grava. `--inicio` diz quando a primeira sprint ou semana começa.
   - **`sabia entrada <id> --fluxo <skill.fluxo>`**: o que o agente confere antes de começar (o item, o status, o papel de quem
     está na sessão, a branch, a spec e a sprint), com o primeiro impedimento, se houver. Só lê.
   - **`sabia gravar preparar`, `commit`, `publicar` e `voltar`**: o commit pequeno na branch base, com o pull antes, o pull e o push
     de novo quando o remoto andou, os próximos ids e a volta à branch de antes. Só publica com o "sim". Nos dois, a saída é 0
     (pronto), 2 (há uma pergunta, com o comando a rodar depois do "sim") ou 3 (parou, com o motivo).
   - **`sabia metricas`**: as métricas da sprint e o histórico da equipe (vazão de cada sprint, média das três
     últimas, duração por tamanho), em JSON, calculados das sprints e do backlog; `--md` imprime a seção `## Métricas`
     da sprint, e `--cfd` acrescenta o fluxo acumulado, por dia. No modo `kanban`, só as de fluxo, por semana.

O `npx sabia atualizar` mostra antes os impactos da versão nova e, com o sim, faz tudo o que dá sem perguntar: as skills, os MCPs, os
arquivos do projeto no formato da versão nova, de qualquer versão que ele venha, os agentes e as seções geradas do `sabia.md`. No
fim, faz o commit (`sabia: atualizar para versão x.x.x`) só do que ele mesmo mudou, sem push, e lista em "Fica com você" só
o que não conseguiu resolver. O que você já tinha alterado fica fora do commit. Com algo já no `git add`, um merge ou rebase
pela metade, um gancho do repositório que recusa, ou com `--sem-commit`, ele não faz o commit e diz o que levar. Com várias equipes, diz
as branches base que ainda estão com o Sabiá de antes, para levar a atualização até elas. Atualizar um toolkit também regenera os agentes.

Não use o `/upgrade-agent` (nem `kiro-cli agent upgrade`) nos agentes `sa-*`: quem os gera é o `npx sabia
atualizar` (ou a setup).

## Como foi verificado

**Documentação oficial do Kiro**, lida inteira nas páginas `.md` de `kiro.dev/docs` em 14/10/2026 (powers, skills,
steering, custom agents e referência de configuração, subagentes, permissões, hooks, specs, workflows, CLI V3 e
migração), mais o schema do `plugin.json` (Agent Plugins) e a especificação Agent Skills.

Com o **Kiro CLI**: as skills do projeto entram nos agentes como `skill://.agents/skills/<skill>/SKILL.md`, e os MCPs
pelo `.kiro/settings/mcp.json` (`includeMcpJson`); o formato `.md` de agente não é carregado pela engine V2, por isso os agentes
do Kiro são JSON.

**Prova do núcleo**, só com fixtures sintéticas (`node --test` em `cli/`): o framework deste repositório validado, compilado e instalado num projeto para o Kiro e o opencode (as skills em `.agents/skills/` e os MCPs dos dois), com
o grafo de cada fluxo igual ao da definição do fluxo e todo link da saída resolvido; um projeto front+back com um toolkit de
especificação (HF ⇢ a skill dele, com o fluxo e o template do tipo) e um passo do Sabiá trocado no projeto; e um
projeto batch com o desvio da tarefa de job à skill do toolkit. Nos dois, os 2 agentes são gerados pelo
`sabia agentes gerar` sobre a instalação, e a `sabia rota` mostra o desvio e a origem de cada passo.

**A conferir num Kiro e num opencode reais:** o `.config.kiro` da pasta da spec em cada trilha; se o `sa-desenvolvedor` e o
`sa-especificador` (`mode: all`) rodam como subagente de si mesmos e se a cópia respeita o um nível só; e EARS em
português no Analyze Requirements.

## Limitações conhecidas e próxima versão

- **Não verificado numa PA real:** os tipos de artefato do DOORS Next para a `ATA` (Reunião) e a `EL` (Leiaute) — o
  nome, o `OT_` e os atributos obrigatórios de cada um (`elm_setup_descobrir`).
- **CI:** opcional. O `.sabia/sabia.md` declara se o projeto tem CI e qual MCP lê o pipeline; sem isso, a validação é a
  suíte completa local. O Sabiá não traz um MCP de CI.
- **A construir:** a busca da configuração do `mcp-elm` e do `mcp-elk` em `.sabia/config/<mcp>`.
- **Próxima versão:** o ELM como toolkit; toolkits oficiais (backend Java/Spring, Spring Batch, frontend
  Angular/React); e — quando o MCP do ELM suportar — atributos de requisito, links entre requisitos, módulos, change
  sets e baselines automáticos.

## Fontes (consultadas em 13 e 14/10/2026)

- Andrej Karpathy — *Software Is Changing (Again)*, YC AI Startup School, jun/2025 · *2025 LLM Year in Review*,
  dez/2025 · notas sobre programar com agentes, jan/2026 · [autoresearch](https://github.com/karpathy/autoresearch),
  mar/2026 · [LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f), abr/2026 · Sequoia AI
  Ascent, abr/2026
- Matt Pocock — [mattpocock/skills](https://github.com/mattpocock/skills) (v1.3.1, out/2026: `grilling`, `to-spec`,
  `to-tickets`, `tdd`, `code-review`, `triage`, `retro`) · *Software Fundamentals Matter More Than Ever*, AI Engineer
  Europe 2026 · dicas de Ralph, jan/2026
- Dex Horthy / HumanLayer — [12-factor agents](https://github.com/humanlayer/12-factor-agents) ·
  [Advanced Context Engineering](https://github.com/humanlayer/advanced-context-engineering-for-coding-agents) ·
  *No Vibes Allowed*, nov/2025 · *Everything We Got Wrong About RPI*, mar/2026 · *Why Software Factories Fail*, jul/2026
- Geoffrey Huntley — *Ralph Wiggum as a software engineer*, 2025 · [Ralph Playbook](https://github.com/ghuntley/how-to-ralph-wiggum), jan/2026
- Anthropic Engineering — *Effective context engineering for AI agents* (set/2025) · *Effective harnesses for
  long-running agents* (nov/2025) · *Demystifying evals for AI agents* (jan/2026) · *Harness design for long-running
  application development* (mar/2026) · [Claude Code best practices](https://code.claude.com/docs/en/best-practices)
- Boris Cherny — fios sobre o fluxo de trabalho com Claude Code, jan/2026
- Simon Willison — *The lethal trifecta* (jun/2025) · *Vibe engineering* (out/2025) · *Agentic Engineering Patterns* (2026)
- Kent Beck — *Augmented Coding: Beyond the Vibes* (jun/2025) · crítica ao SDD citada por Martin Fowler (jan/2026)
- Birgitta Böckeler / Martin Fowler — [Understanding Spec-Driven-Development: Kiro, spec-kit, and Tessl](https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
  (out/2025) · *Harness Engineering* (2026) · *Are Harnesses Worth the Cost?* (out/2026)
- Addy Osmani — *How to write a good spec for AI agents* (jan/2026) · *Comprehension debt* (mar/2026) · *Loop Engineering* (jun/2026)
- Mitchell Hashimoto — *My AI Adoption Journey* (fev/2026) · Armin Ronacher — *The Coming Loop* (jun/2026)
- Thoughtworks Technology Radar vol. 33 (nov/2025) e vol. 34 (abr/2026) · DORA *State of AI-assisted Software
  Development* 2025 · [GitHub Spec Kit](https://github.com/github/spec-kit)
- Kiro — [docs](https://kiro.dev/docs/) (powers, skills, custom agents, steering, specs, hooks, workflows),
  [kirodotdev/powers](https://github.com/kirodotdev/powers), [Agent Plugins](https://github.com/agentplugins/agent-plugins-spec),
  [Agent Skills](https://agentskills.io/specification)
- IBM — ELM 7.2 (dez/2025) · Engineering AI Hub 1.3/1.4 (MCP oficial, agente de geração de testes) · vocabulário
  [OSLC RM](https://github.com/oslc-op/oslc-specs)

## Para quem vai mexer no Sabiá

[ARCHITECTURE.md](ARCHITECTURE.md) (como o código se organiza e onde mexer), [CONTRIBUTING.md](CONTRIBUTING.md) (preparar, testar e lançar) e
[docs/adr](docs/adr/) (as decisões e o que elas custam).

## Licença

[MIT](LICENSE)
