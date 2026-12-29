---
name: sabia
description: "Sabiá guide and router for the agent workflow (Kiro and opencode). Use when the person asks how the Sabiá flow works, which skill to use, or makes a request without naming a skill. Covers intake and triage, refinement (shaping with decisão de investimento, three amigos, slicing), sprint planning with WIP limits, development routes (trivial, rápida, complete) with AI supervised, AI autopilot or manual coding, merge request review by a developer other than the author, verification, archive and optional publication to IBM ELM through sa-elm. Routes each request to the right sa-* skill. Use when the user says \"como funciona o Sabiá\", \"qual o fluxo\", \"qual skill eu uso\", \"o que eu faço agora com isso\", \"Sabiá\"."
license: MIT
metadata:
  author: "Daniel Xavier Araújo"
---

# Sabiá — guia e roteador do fluxo

Alinhar antes e verificar depois. O agente escreve muito código rápido; o que limita o resultado é o alinhamento antes
e a verificação depois. Os requisitos ficam em `.sabia/planejamento/requisitos/` e, se o projeto quiser, no DOORS depois de implementados. Este guia não grava nada: explica e manda cada pedido para a
skill certa (tabela [O que dizer](#o-que-dizer)).

Configuração do projeto: `.sabia/sabia.md` (gerado pela `sa-setup`). Sem ele, comece por "configurar o Sabiá".

**As-built:** o `npx sabia instalar` compila as skills no projeto, em `.agents/skills/`, as mesmas para o Kiro e o
opencode, e elas vão para o git. O que o projeto customiza fica em `.sabia/fluxo/` e `.sabia/template/` e chega pelo
agente dono do fluxo.

## Fases e papéis

```
cadastro (qualquer pessoa ou skill) ─► triagem sa-triar.triar
  ├─ épico ───────► sa-refinar.moldar (pitch, decisão de investimento) ─► sa-prd.prd ─► sa-refinar.fatiar
  ├─ fatia · bug ─► sa-refinar.detalhar (ficha: regras · .feature CT-nnn · Artefatos afetados + requisitos) ─► elegível ─► sa-refinar.ajustar
  └─ sustentação ─► sa-atender.atender
ciclo sa-planejamento (inicial · sprint · review · retrospectiva; no modo kanban, só inicial) · daily sa-status.painel
desenvolvimento sa-desenvolver.iniciar ─► [sa-plano.plano] ─► sa-desenvolver.codificar ─► MR
revisão e aceite sa-verificar.verificar · sa-revisar.mr · [sa-verificar.revisao-humana] ─► sa-desenvolver.encerrar (merge)
  ─► sa-especificar.archive ─► "publicar no DOORS?" sa-elm.publicar
```

Não existe consolidação: o fechamento é o merge, o archive e a publicação.

- **Papéis** são booleanas no `equipe.json`. `desenvolvedor`: puxa item para desenvolvimento e revisa o MR de outro
  autor. `especificador`: aprova os requisitos; publicar no ELM o que já foi aprovado cabe a ele ou ao desenvolvedor que encerra. Quem tem `produto` é o dono da documentação e da especificação: pode também o que cabe ao `especificador`. `produto`: toma a decisão de investimento, ordena e aprova
  pitch e PRD. Cadastro, triagem, aprovação da ficha e revisão humana ficam abertos a qualquer pessoa da equipe.
- **Identidade** é o usuário do GitLab: o `usuario` do `equipe.json` é o autor do MR e o `@dono` no CODEOWNERS. O
  `elm_login` é opcional e só a `sa-elm` o lê.
- **Perfil desta máquina.** O `.sabia/local/perfil.json`, fora do git, diz quem está na sessão e de qual equipe é a
  conversa. Cada pessoa preenche o seu na primeira sessão, pela `sa-status.perfil` ("meu perfil"), e toda skill que não
  o acha começa por ela. Os campos, todos obrigatórios: `usuario` (o usuário do GitLab, o mesmo do `equipe.json`),
  `equipes` (as siglas das equipes da pessoa), `ativa` (a da conversa quando o pedido não diz qual) e `autonomia`
  (`IA supervisionada`, `IA autopilot` ou `manual`, a recomendada ao assumir uma tarefa). "Trabalhar na equipe
  `<sigla>`" troca a ativa. Sem agente: `npx sabia perfil --usuario <usuário> --equipes <sigla>,<sigla> --ativa
  <sigla> --autonomia "IA supervisionada"`.
- **Agentes.** A pessoa abre a sessão num dos dois principais: `sa-desenvolvedor` (desenvolvimento, plano, MR, revisão humana,
  Sustentação e archive) ou `sa-especificador` (refinamento, PRD, especificação, entrevista e planejamento; inclui as
  funções de produto). Triagem, status, este guia e as ofertas da `sa-elm` rodam nos dois. A pesquisa
  (`sa-pesquisar.pesquisar`), a revisão do agente (`sa-revisar.revisar`), a verificação (`sa-verificar.verificar`) e a
  tarefa de código (`sa-desenvolver.codificar.tarefa`) rodam num subagente de contexto novo, cópia do agente da sessão
  com a skill do papel. Só a sessão principal lança subagente; o subagente roda só o papel e não lança outro. A
  `sa-setup` e a `sa-elm.setup` rodam na sessão sem agente. A booleana do `equipe.json` continua conferida na
  pré-condição de cada skill.
- **Tipos e ids.** `tipo` ∈ {`épico`, `fatia`, `bug`, `sustentação`}. Séries: épico → `ep-nn`; fatia e bug →
  `ft-nnn`; sustentação → `<categoria>-nnn` (`AT` · `IM` · `BD` · `IN` · `OP` · `EX`). Fatia e bug têm `pai` `ep-nn`
  ou vazio. O próximo id é o maior da série no `backlog.md` + 1, lido depois do pull, e nunca muda: "vira épico" cria
  a linha `ep-nn` com a obs `veio de ft-nnn` e a ficha dele, com o pedido da FT, que fica `cancelada · virou ep-nn`.
- **Sigla no id.** Todo id nasce com a sigla da equipe na frente (a chave `equipes` do `agentes.json`):
  `<sigla>-<série>-<n>` (`cor-ft-031`, `cor-ep-04`, `cor-at-012`). Nos fluxos, `ft-nnn`, `ep-nn` e `<id>` são sempre o
  id completo. Tudo o que nasce do id leva o id completo:
  ficha e registro `<id>-<slug>.json`, branch `<prefixo><id>-<slug>`, pasta da fatia e pasta da spec `<id>-<slug>` em minúsculas, worktree
  `.sabia/local/wt/<id>`, commit e MR, a marca `<id> CT-nnn` no teste, os títulos no EWM, as atas
  `<sigla>-ata-<nn>` e a `origem <id>`.
- **Várias equipes e vários repositórios.** Opcionais. Várias equipes: cada uma com sigla, pasta de planejamento e
  branch base ([varias-equipes.md](references/varias-equipes.md)). Vários repositórios: um principal, com o `.sabia/` e as specs, e
  um MR por repositório que o item toca ([varios-repositorios.md](references/varios-repositorios.md)).
- **Status.** O `backlog.md` é o dono único. Fatia e bug: `nova` → `aceita` → `elegivel` → `em-andamento` →
  `concluida`; `em-revisao` não se grava, vem do MR aberto. Épico: `a-moldar` → `em-especificacao` (investir) → `fatiado` →
  `concluido`; fecha no merge da última fatia aberta (`sa-desenvolver.encerrar`). Sustentação: `nova` →
  `em-andamento` → `concluida`. De qualquer status não terminal, todo item pode ir a `impedida` (épico: `impedido`;
  algo de fora impede, com data "até" opcional; volta ao status anterior ao ser liberado) ou a `cancelada`
  (`cancelado`), com a coluna `motivo`; quem muda é quem tem `produto` ou o responsável da tarefa em curso
  (`sa-status.situacao`). Não há adiamento: adiar é impedir com data.
- **Modo e escopo.** O `acordos.json` de cada equipe tem o `modo`, `kanban` (sem sprint, review nem retrospectiva; o trabalho de cada item no `kanban.md`) ou `scrum` (com sprint), e o `escopo`, `aberto` ou `fechado`. O `npx sabia equipe` diz os dois e o arquivo das linhas do trabalho. "Scrum" na fala da pessoa é o `scrum`.
- **SLE.** O prazo esperado (SLE) fica na chave `sle` do `acordos.json`: `{"percentual": 85, "dias": 5}` quer dizer "85% dos itens em até 5 dias". O item em andamento com idade acima de `dias` vira aviso crítico no painel (`sa-status.painel`), nas pendências e no Quadro Kanban; a idade conta do início da tarefa principal, na linha da sprint (no modo kanban, do `kanban.md`). Sem a chave, não há aviso.
- **CI.** Opcional. A linha CI da seção Comandos do `.sabia/sabia.md` diz se o projeto tem CI e qual MCP lê o pipeline. Com CI, "validação verde" é o pipeline do último commit, contra o último pipeline da branch base; sem CI, é a suíte completa local, contra a suíte rodada antes de mexer. O teste que já estava vermelho no baseline não conta.
- **Prioridade e tamanho.** `prioridade` ∈ {`crítica`, vazio}: crítica é o item urgente, pela política do `acordos.json`;
  vazio segue a ordem das linhas. `tamanho` ∈ {`P`, `M`, `G`}: P = horas, M ≈ 1 dia, G = 2 a 3 dias. Maior que G é
  épico, e só o épico vai ao pitch e à decisão de investimento.
- **Trilhas.** Quem desenvolve escolhe pelo código: `trivial` (sem arquivo de spec, tudo no MR), `rapida` ou `completo`. A trilha anda com o tamanho: `trivial` e `rapida` são sempre `P`; `completo` é `M` ou `G`.
  O formato da spec vem do `formato_spec` do `agentes.json` (Kiro ou OpenSpec). Cada fatia e cada bug tem duas pastas com o mesmo nome, `<id>-<slug>` (`cor-ft-031-exportar-extrato`): a **pasta da fatia**, em
  `<planejamento>/fatias/`, com tudo o que é do Sabiá, e a **pasta da spec**, só com o que o Kiro ou o OpenSpec exige.
  No OpenSpec com `validar_spec`, o `openspec validate` reprova o plano antes da aprovação; o Kiro não tem validador.
- **Sustentação.** A categoria é confirmada antes de gravar a triagem e não se recategoriza depois. Quem atende puxa
  dentro da reserva de capacidade. A IA auxilia, e a pessoa declara o item resolvido (`sa-atender.atender`).
- **Estado na branch base.** As linhas do `backlog.md` e do `sprint-<nn>.md` (no modo kanban, do `kanban.md`) vão num commit pequeno, direto na branch base. Os documentos de planejamento (`pitch.md`, `prd.md`, fichas, requisitos) também vão
  direto na branch base. O MR leva o código, a spec e, da pasta da fatia, o `status.json`, o `research.md` e o `CT.csv`.

## Aprovações

| Quem | Aprova | Onde fica |
|---|---|---|
| `produto` (o P.O.) | decisão de investimento, pitch e PRD | `investimento` e `prd`, na ficha do épico; o que está em aberto bloqueia só o que depende dele |
| qualquer pessoa do `equipe.json` | a ficha (aprovada, o item fica `elegivel`) | `aprovado_por` e `aprovado_em` na ficha, de quem está na sessão |
| `especificador` | o texto de cada requisito; a publicação depois do merge (`sa-elm.publicar`) é dele ou do desenvolvedor que encerra | `verified` no começo do arquivo, pelo `npx sabia requisitos aprovar` |
| um `desenvolvedor`, de preferência ≠ autor | o MR (o CODEOWNERS indica o dono), com o CI verde e a evidência do verificador; a revisão de outro desenvolvedor é recomendada, não obrigatória: o autor pode aprovar e fazer o merge, dizendo no MR | o MR: o botão Aprovar ou, em GitLab sem ele, o 👍 do revisor |
| qualquer pessoa | a revisão humana, conforme o risco (`sa-verificar.revisao-humana`) | o MR |

O autor faz o merge com o CI verde, de preferência depois da aprovação de outro desenvolvedor (o que falta aparece em vermelho, e quem aceita seguir fica nos Desvios), sempre com squash: os commits da fatia entram na base como um só (no
projeto com Fast-forward merge, sem commit de merge). Durante o desenvolvimento, a branch se reconcilia com a base por
rebase e se publica com `--force-with-lease`; base que só mudou `<planejamento>/` não pede reconciliação.

## Autonomia

Autonomia de trabalho: IA supervisionada, IA autopilot ou manual, escolhida antes de começar e fixa até o fim daquele
trabalho. Codificação e especificação têm autonomias independentes, cada uma no seu agente.

- **Codificação** (ao assumir, na `sa-desenvolver.iniciar`; `autonomia` do `status.json`, e na trivial o loop do
  item): os três modos seguem os mesmos fluxos (`sa-desenvolver.iniciar`, `sa-plano.plano`, `sa-plano.replanejar`,
  `sa-desenvolver.codificar`, `sa-desenvolver.encerrar`) no `sa-desenvolvedor`. Muda só onde se trabalha e quem decide.
  IA supervisionada: na branch da pessoa, e a pessoa decide. Manual: só a geração do código-fonte é da pessoa; no
  "terminei", o fluxo segue da validação, com as mesmas validações.
- **IA autopilot da codificação:** a mesma sessão trabalha na worktree `.sabia/local/wt/<id>`, enquanto a pessoa segue
  na branch base. Onde o passo perguntaria, segue a recomendação e registra em Desvios; numa parada, grava o Retomar,
  faz commit e push da branch e para com "precisa da pessoa". Só o push da própria branch, o rebase dela e o MR dela
  dispensam o "sim"; sem merge, sem ELM (as ofertas ficam como "ELM a fazer") e sem gravar na branch base. Vale também
  na trilha trivial. Leva até o MR, que passa pela mesma revisão humana. A pessoa retoma um item parado com
  "autopilot `<id>`". As regras ficam em `sa-desenvolver` (seção IA autopilot).
- **Um item por sessão.** Cada item é uma sessão própria: mais de um item na IA autopilot são mais de uma sessão, ao
  mesmo tempo, até o `paralelo` do disjuntor.
- **Especificação** (ao detalhar a fatia com artefatos afetados, na `sa-refinar.detalhar`; `especificacao`
  da ficha): IA supervisionada, IA autopilot ou manual (só com os requisitos no ELM: o especificador altera direto no DOORS e avisa
  "alterei"; a skill sincroniza). É outro autopilot, do `sa-especificador`, com as regras do fluxo `sa-especificar.elm`: na IA
  autopilot, a edição dos requisitos vai a um subagente (`sa-especificar.elm.editar`) e a pessoa aprova.
- **Loop do item:** em toda autonomia, a sessão registra cada passo no `.sabia/local/loop-<id>.json` só pelo CLI
  (`npx sabia loop iniciar`, `fechar`, `mostrar`), com o vocabulário que já existe: o status do `backlog.md`, a Fase do
  `status.json`, os ids de fluxo e de passo, as chaves das saídas e o fecho da revisão e da verificação. No
  `sa-desenvolver.encerrar`, o resumo vai para a `execucao` do `status.json` (ou para a mensagem do squash, na
  trivial), e o loop é apagado.
- **Disjuntor** (chave `disjuntor` do `acordos.json`), só na IA autopilot: `tentativas`, `horas` (soma das durações
  dos passos), `reprovacoes` (reprovações seguidas da revisão ou da verificação, padrão 2) e `paralelo` (itens na IA
  autopilot ao mesmo tempo nesta máquina, padrão 1). Passou de um → o item para com "precisa da pessoa"; nos outros
  modos, o loop só registra.

## Princípios

1. **Alinhar antes de escrever** — até 5 perguntas por rodada, cada uma com recomendação. O agente busca os fatos, e a
   pessoa toma as decisões. Regra de negócio é decisão de uma pessoa.
2. **Cerimônia do tamanho** — pelas trilhas `trivial` · `rapida` · `completo` e pelo tamanho P · M · G.
3. **Fatias verticais** — cada fatia prova algo demonstrável e mantém os artefatos afetados.
4. **Verificação acima de geração** — backpressure em camadas: o trecho tocado a cada alteração e a suíte completa uma
   vez antes do MR, contra o baseline (do CI, se o projeto declara um; senão, da suíte local). A asserção que dura são os testes automatizados, marcados com o `CT-nnn`.
5. **Gerador ≠ avaliador** — a revisão do agente (`sa-revisar.revisar`) tem três eixos: spec · padrões · segurança. O
   aceite é da verificação (`sa-verificar.verificar`). As duas rodam num subagente de contexto novo, nunca na sessão
   que escreveu o código.
6. **Estado em disco** — o estado vive no `status.json` e no plano. Na mesma tarefa, segue na mesma
   sessão; para outra tarefa, sugere sessão nova.
7. **Autonomia gradual** — por item, escolhida por quem desenvolve, com disjuntor.
8. **Requisito num lugar só** — a ficha, o PRD e a spec citam o requisito; o texto mora no arquivo dele, no
   oficial. O épico aprovado o leva para lá, a fatia trabalha numa cópia e a devolve com o MR mesclado, e um requisito fica com uma
   fatia por vez. Com os requisitos no ELM, o implementado sobe ao DOORS e sai do projeto.
9. **Aprendizado composto** — a lição nasce nas `licoes_aprendidas` do `status.json` ou do registro de Sustentação. Na retrospectiva do
   ciclo, as escolhidas entram nas Regras aprendidas da equipe.
10. **Leia o código** — o MR traz o quê, o porquê, a evidência, o risco, o foco e os artefatos afetados. Nada é mergeado sem uma
    aprovação humana.

## O que dizer

Pedido que não nomeia skill → a linha que casa. Couber em duas → pergunte qual é a intenção.

| Quero… | Skill |
|---|---|
| configurar o Sabiá no projeto, os agentes, o formato da spec · resolver o que a atualização deixou · acrescentar outra equipe · customizar ou descustomizar um passo ou template · instalar, atualizar ou remover toolkit | `sa-setup` (`sa-setup.configurar` · `sa-setup.atualizar` · `sa-setup.equipe` · `sa-setup.customizar` · `sa-setup.toolkits`) |
| onde parei · minha próxima, o que eu faço agora · o estado de `<id>` · pendências (publicação pendente, fatia que espera outra pelo mesmo requisito) · lições aprendidas para a retrospectiva · fechar a sessão · impedir, liberar, cancelar em andamento ou devolver um item ao backlog · a situação dos requisitos · comentar um item · meu perfil nesta máquina, trocar de equipe | `sa-status` (`sa-status.painel` · `sa-status.item` · `sa-status.minha-proxima` · `sa-status.pendencias` · `sa-status.requisitos` · `sa-status.licoes-aprendidas` · `sa-status.fechar-sessao` · `sa-status.situacao` · `sa-status.comentar` · `sa-status.perfil`) |
| registrar uma demanda sem triar · triar a fila das linhas `nova` | `sa-triar` (`sa-triar.cadastrar` · `sa-triar.triar`) |
| ideia nova, pitch, decisão de investimento · refinamento conjunto, ficha, artefatos afetados e requisitos da fatia · fatiar o épico · editar, dividir ou cancelar um item pronto | `sa-refinar` (`sa-refinar.moldar` · `sa-refinar.detalhar` · `sa-refinar.fatiar` · `sa-refinar.ajustar`) |
| escrever o PRD do épico depois da decisão de investir, ou mudar o PRD | `sa-prd` (`sa-prd.prd` · `sa-prd.mudanca`) |
| os requisitos da fatia · protótipo de tela e aprovação do cliente · ATA de reunião (transcrição em `.sabia/local/reunioes/`) · archive da spec depois do merge · "documente a funcionalidade empréstimo" (os requisitos do que já existe) | `sa-especificar` (`sa-especificar.elm` · `sa-especificar.prototipo` · `sa-especificar.reuniao` · `sa-especificar.archive` · `sa-especificar.documentar`) |
| alinhar decisões em rodadas | `sa-entrevistar` (`sa-entrevistar.entrevistar`) |
| planejamento inicial (`equipe.json`, `acordos.json`) · projeto de escopo fechado inteiro, de um documento às sprints · atualização de versão · planejar a sprint, reabastecer, virada · review · retrospectiva com curadoria das Regras aprendidas | `sa-planejamento` (`sa-planejamento.inicial` · `sa-planejamento.projeto` · `sa-planejamento.atualizacao` · `sa-planejamento.sprint` · `sa-planejamento.review` · `sa-planejamento.retrospectiva`) |
| puxar, começar ou retomar, com trilha e autonomia · implementar e abrir o MR · mergear e fechar | `sa-desenvolver` (`sa-desenvolver.iniciar` · `sa-desenvolver.codificar` · `sa-desenvolver.encerrar`); autopilot é uma autonomia da `sa-desenvolver` |
| entender o código e devolver fatos, sem gravar | `sa-pesquisar` (`sa-pesquisar.pesquisar`) |
| design e tasks da fatia (no completo, com `research.md`), com os requisitos citados na spec · replanejar | `sa-plano` (`sa-plano.plano` · `sa-plano.replanejar`) |
| revisão do agente ou revisão do plano · revisar o MR de outro autor | `sa-revisar` (`sa-revisar.revisar` · `sa-revisar.mr`) |
| aceite de ponta a ponta, com a evidência no MR e o `CT.csv` · revisão humana | `sa-verificar` (`sa-verificar.verificar` · `sa-verificar.revisao-humana`) |
| atender um item de Sustentação (`AT` · `IM` · `BD` · `IN` · `OP` · `EX`) | `sa-atender` (`sa-atender.atender`) |
| criar o item ou a tarefa no ELM · finalizar ou cancelar a tarefa · lançar horas e relatórios · publicar no DOORS · bundle ou original de um requisito · visualização · "confere com o EWM" e "o DOORS mudou?" · "sincronize com o ELM" · importar do EWM · iteração · lint · configurar o ELM | `sa-elm` (`sa-elm.item` · `sa-elm.finalizar` · `sa-elm.horas` · `sa-elm.publicar` · `sa-elm.baixar` · `sa-elm.visualizar` · `sa-elm.conferir` · `sa-elm.sincronizar` · `sa-elm.importar-backlog` · `sa-elm.iteracao` · `sa-elm.lint` · `sa-elm.setup`) |
| explicar o fluxo, as fases, os papéis, as regras, várias equipes e vários repositórios | `sabia` (este guia) |

## Onde as coisas moram

| Caminho | O quê |
|---|---|
| `.sabia/sabia.md` | Resumo do fluxo · Equipes · Repositórios (com mais de um) · Projeto · Especificação · Comandos · Verificação de aceite · Sustentação · ELM · Desvios de toolkit · Tipos com skill de toolkit · Regras aprendidas (as do repositório) |
| `.sabia/config/` | `agentes.json` (as escolhas do projeto e a entrada do gerador), `elm/pa_<nome>.json` (da `sa-elm.setup`) e `elk/elk-<ambiente>.json` |
| `.kiro/agents/` · `.opencode/agents/` | os 2 agentes gerados (`sa-desenvolvedor` e `sa-especificador`) |
| `<planejamento>/` (a pasta da equipe; o `npx sabia equipe` diz qual) | `backlog.md` (id · título · tipo · status · prioridade · tamanho · responsável · pai · release · depende de · relator · ib · tags · motivo · obs · entrou_em · concluida_em), `acordos.json`, `equipe.json`, `regras-aprendidas.md` (as da equipe, gravadas pela curadoria da retrospectiva), `roadmap.md`, `cronograma.md` (só no escopo fechado: em que sprint ou semana cada item entra, e a linha de base), `cobertura.md` (só no projeto que saiu do Reversa: que regras do legado cada item cobre e as que não vão) e, com ele, `molde-migracao.md`, `confronto.md`, `extracao.json` e `mapa-migracao.md`, `provas/<id>.md` (migração e troca de versão), `atualizacao.md` (só na troca de versão), `historico-de-entregas.md`, `kanban.md` (só no modo kanban), `sprints/<AAAA>/sprint-<nn>.md` (Item · Trabalho · Responsável · Tarefas · iniciada_em · concluida_em), `fatias/ft-nnn-<slug>/` (a ficha, `ft-nnn-<slug>.json`; `requisitos/`; `prototipos/`; e, na branch do item até o merge, `status.json`, `research.md` e `CT.csv`), `epicos/ep-nn-<slug>/` (`pitch.md`; a ficha do épico, `ep-nn-<slug>.json`; `prd.md` a partir da decisão de investir), `prototipos/` (os do épico; os da fatia e do bug ficam na pasta da fatia), `atas/`, `sustentacao/<ID>-<slug>.json` |
| spec da fatia | `.kiro/specs/<id>-<slug>/` ou `openspec/changes/<id>-<slug>/`: só os arquivos da trilha. No OpenSpec, a arquivada fica em `openspec/changes/archive/<AAAA-MM-DD>-<id>-<slug>/` |
| requisitos | O oficial: `.sabia/planejamento/requisitos/<funcionalidade>/`, de todas as equipes, só para consulta; `_comum/`, o que várias funcionalidades usam; `codigo.json`, só com os requisitos no ELM, a ficha dos que já moram lá. As cópias: `requisitos/` na pasta do épico, até o PRD ser aprovado, e `<planejamento>/fatias/<id>-<slug>/requisitos/`, até o MR. `npx sabia requisitos situacao` diz onde está cada um |
| glossário · ADRs · bundle | O glossário é escolha do projeto (chave `glossario`): o GL do DOORS (`"doors"`, só com os requisitos no ELM), o `.sabia/glossario.md` (sem GL nos requisitos) ou nenhum. ADRs em `.sabia/adr/` (chave `adr`), `<sigla>-NNNN-<titulo>.md`, só para decisão que atravessa fatias. O bundle (chave `elm.bundle` do `agentes.json`) é a pasta local dos requisitos do ELM: uma só, opcional e nunca editada |
| `.sabia/fluxo/` · `.sabia/template/` | override esparso do projeto, pela `sa-setup.customizar`; nenhum agente escreve |
| `.sabia/local/` (fora do git) | `perfil.json` (quem está nesta máquina, as equipes, a ativa e a autonomia preferida), worktrees da IA autopilot (`wt/<id>`; em vários repositórios, `wt/<id>/<repositório>`), `loop-<id>.json` (o loop do item, gravado só pelo `npx sabia loop`), `repositorios.json` (o caminho deles nesta máquina), `reunioes/` e dados de cliente |

## Tipos de artefato

O catálogo é fechado ([references/tipos.md](references/tipos.md)): HF · UC · REG · MSG · EL · GL · RF · RNF · ET · CT · ATA. O
padrão de cada tipo é `requisitos/template-<tipo>.md`; a cópia do projeto em `.sabia/template/requisitos/` vale sobre ele. Artefato
que veio do ELM: `REG-2101`. O que nasceu no projeto: a funcionalidade e a sequência, `HF-emprestimo-04`, que não muda nem
quando ele ganha número no ELM.

| Tipo | Onde nasce |
|---|---|
| HF · UC · REG · MSG · EL · GL · RF · RNF | um arquivo por requisito, na pasta do épico pelo PRD (`sa-prd.prd`) ou na da fatia pelo refinamento (`sa-refinar.detalhar`); vai ao oficial com o PRD aprovado ou o MR mesclado. EL só com Telas = sim; UC só com Casos de uso = sim |
| ET | só as-built, publicada na finalização do desenvolvimento, nos projetos que mantêm ET |
| CT | cenários `CT-nnn` no `.feature` da pasta da fatia (a ficha diz o nome); o `CT.csv` é escrito só pela `sa-verificar.verificar` (pela skill do toolkit, quando o CT desvia), e cada linha liga ao `CT-nnn` marcado no teste automatizado |
| ATA | opcional, pela `sa-especificar.reuniao`; a decisão vale com quem e quando |

Um toolkit não cria tipo; num tipo desviável (⇢), a skill dele escreve o artefato
([references/passos.md](references/passos.md#tipos-com-skill-de-toolkit)).

## Fronteiras de fase

- Toda skill termina oferecendo "seguir para a próxima?" na mesma sessão, quando é a mesma tarefa. Para outra tarefa,
  sugere sessão nova.
- Nunca compactar no meio de uma fase.
- Mandar um item para a IA autopilot é decisão de quem desenvolve, ao assumir a tarefa (`sa-desenvolver.iniciar`), e
  vale até o fim dela.

## Regras de ouro

- **Falha de escrita:** nunca seguir como se tivesse gravado. Se a gravação falhar, diga o caminho e o que faltou e
  pare a fase.
- **Nada inventado:** tabela, coluna, regra e id se confirmam no código, no banco (só leitura) ou no ELM. Regra de
  negócio é decisão de uma pessoa, registrada com quem e quando.
- **Sim da pessoa:** push, merge, rebase, `curl`, `wget`, escrita no GitLab e escrita no ELM só com o "sim" da pessoa,
  na sessão principal do `sa-desenvolvedor` e do `sa-especificador`; os subagentes não fazem, e na IA autopilot só o push, o rebase e o MR da própria branch dispensam o "sim". Um "sim" vale para tudo o que a
  pergunta disse e não se pede de novo; o merge e cada escrita no ELM têm o seu. Nunca
  merge da branch base (`git merge origin/<base>`), `git pull` com merge, rebase interativo, `--force`,
  `--force-with-lease` fora da própria branch, `reset --hard` nem `--no-verify`. São regras do prompt: a ferramenta só
  aplica a capacidade (edita ou não).
- **Gravar na branch base:** estado e documentos de planejamento vão pelo commit direto na branch base. O código vai por MR, na
  branch `<id>`, reconciliada com a base por rebase. A branch base nunca ganha commit de merge: commit local sem
  publicar com o remoto à frente vai para cima dele por rebase, no commit direto na branch base. Com várias equipes, cada
  uma grava só na sua branch base e na sua pasta de planejamento, e o único merge aceito na base é o que vem da branch
  de integração.
- **MCPs:** o MR só pelo `gitlabpr`, nunca pelo `gh` nem pelo `glab`. O ELM só pelo MCP `elm`, e toda escrita no ELM
  passa pela `sa-elm`. Busca do vigente: o oficial (`.sabia/planejamento/requisitos/`) → specs arquivadas → pasta local → ELM ao vivo.
- **Dado de cliente** nunca vai para o git: fica em `.sabia/local/`. O agente não executa em ambiente de cliente nem
  responde ao cliente.

## Desvios de toolkit

Toolkit de apoio, de passo e de tipo, lidos do `agentes.json` e aplicados pelo gerador no prompt do agente que roda o
passo; a skill do passo vai também ao subagente dele: [references/passos.md](references/passos.md).
