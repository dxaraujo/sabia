# Mudanças

## 3.9.4

- **O planejamento da migração pelo Reversa passa a seguir a `migration/`.** Quando a extração do Reversa traz a pasta `migration/`, o Sabiá
  monta o projeto a partir do que ela decide. **Sem a `migration/`, nada muda.**
- **Só entra o que a `migration/` decide.** A regra que ela manda migrar, ou que espera decisão, entra; o catálogo da raiz só completa a regra
  que ela cita, e, de fora dela, só o `requirements.md` da unit. Os contextos vêm do `target_architecture.md`, a unit de cada `.feature` vem da
  tabela Fluxos cobertos do `parity_specs.md`, e cada tela traz as Transições de saída. O `questions.md` da unit não dá perguntas; o que só está
  nos Riscos e Lacunas vira pergunta. A Prioridade (MoSCoW) e os Requisitos Não Funcionais da unit são lidos, estes como candidatos a RNF.
- **Os épicos saem dos contextos, e as fatias têm quatro tipos:** fundação, especificação, implementação e paridade, cada um com o seu "pronto
  quando". O tamanho da fatia é medido pelos cenários, e a verificação (padrão ou reforçada) vem marcada, reforçada na integração externa e
  na sincronização com o legado. O `.feature` da fatia nasce com os cenários de `parity_tests/`, com a tag de origem e a do id da regra. A
  troca ganha as suas fatias, das seis do plano e dos passos do cutover, e o código morto do que não vai migrar vai a uma fatia do épico
  de paridade. O épico nasce com o pitch e o PRD, aprovados pelo "ok" de quem grava o cronograma; não há molde.
- **Os requisitos nascem na montagem,** no oficial e na spec base do OpenSpec, e toda fatia diz com `altera` o requisito que toca. O "Já
  existe" vira REG implementada, e a pergunta respondida vira REG com a fonte dela.
- **A release da migração é um marco:** a frase, a prova, os pré-requisitos, o portão (go / no-go) e a fonte, na ordem do fluxo do sistema
  novo; a troca leva as releases que a estratégia da migração pede. **Na migração, a release não tem mais o limite de 2 a 5.** A pergunta
  segura as fatias das regras que ela cita, e a regra da fatia sem cenário dá aviso na conferência.
- **O acompanhamento da migração conta cenários.** O burn-up, a previsão e o corte somam cenários; a release mostra "N de M cenários · P de F
  fatias prontas" e as regras sem fatia; a pergunta mostra a situação (aberta, vencida ou respondida), no painel e na planilha. A capacidade
  de revisão da equipe avisa quando a carga de um período passa dela, e a planilha ganha a aba Revisão e, na aba Itens, o tipo da fatia, o
  pronto quando e a verificação.
- **Novo: `sabia relatorio`,** o relatório para a direção, numa página só, pronta para imprimir ou salvar em PDF: quanto andou, o burn-up,
  as releases, o que foi entregue desde uma data (`--desde`), o que está pegando e as próximas, sem ids nem nomes da equipe. Com `--json`,
  sai o dado. No painel, o botão "Relatório para a direção", na tela Roadmap.
- **Campos novos, todos opcionais:** na ficha, `tipo_fatia`, `verificacao` e `nao_implementar`; na equipe, `revisoes_semana` (quantas revisões
  cada desenvolvedor faz por semana).
- **O `sabia requisitos novo` aceita `--fonte` mais de uma vez.**
- **A verificação reforçada nos fluxos:** na fatia com `verificacao: reforçada`, a revisão é dupla, a do MR e a revisão humana (a homologação);
  sem uma delas, o merge mostra 🔴. Na fatia de paridade, o lote de paridade vale no lugar da revisão humana.
- **O projeto já gravado com o molde,** quando a extração passa a ter a `migration/`, não é convertido: o agente mostra a diferença e decide
  com quem está na sessão se refaz o projeto ou acrescenta.
- A regra descartada com a Origem no `design.md` passa a ganhar a unit dela.
- A busca por um nome com hífen no alvo da migração não dá mais erro.

## 3.9.3

- **O painel e o `sabia tags --juntar` voltam a gravar.** Desde a 3.7.0, a ação alterava o arquivo e parava antes do commit. Se o seu `backlog.md` ficou
  alterado e sem commit, confira com `git diff` e faça o commit ou desfaça.
- **O Node mínimo passa a ser o 20.12.** A 3.9.2 já não abria no 18.
- As dependências foram para as versões mais novas: `@clack/prompts` 1.9.1 e `ws` 8.23.4.
- **O commit que falha não desfaz mais a alteração.** O painel avisa que os arquivos mudaram, que o erro foi na hora do commit, quais arquivos são e o
  que fazer. Vale para as ações do quadro e para o Publicar da review e da retrospectiva.
- **A ação que falha ao levar um requisito** devolve também os requisitos já alterados: antes, a ação seguinte era recusada por alteração pendente.
- **Segurança: o texto no lugar da data não vira HTML no painel.** No diálogo Liberar e na página do item, o "até" ou o "desde" escrito à mão no
  `backlog.md` entrava como veio na página.
- **O pedido que não é um endereço (`GET //`) não derruba mais o painel:** ele responde 400 e segue de pé.
- **No kanban, uma conclusão com data no futuro não derruba mais as abas do painel.**
- **O épico nasce com a ficha, com o pedido de quem o trouxe.** O cadastro pede o título, o pedido e quem pediu, no painel, na triagem, na moldagem e
  no `sabia projeto`, e o pitch passa a partir desse pedido. O item que vira épico leva o pedido, quem pediu, o IB e as tags. O épico antigo, sem
  pedido, segue funcionando: o `sabia planejamento conferir` só avisa. A busca de itens parecidos do quadro também olha o pedido.
- **No épico, a Ficha, o Pitch e o PRD têm cada um a sua aba.** O Pitch e o PRD só aparecem quando o documento existe.
- **Cada fatia e cada bug tem a pasta própria,** `fatias/<id>-<slug>/`, como o épico: a ficha, o `status.json`, o `research.md`, o `CT.csv`, os
  `requisitos/` e os `prototipos/`. Na pasta do Kiro ou do OpenSpec fica só o que a ferramenta exige. O `sabia atualizar` leva os arquivos e refaz os
  links dos Markdown do projeto que apontam para eles; o caminho citado só no texto fica, com um aviso. O que lê os caminhos antigos fora do Sabiá
  (script, CI, o sabia-app) precisa mudar junto. A branch de um item em andamento também precisa ser atualizada: traga a branch base e rode o `sabia atualizar` nela.
- **Ao cancelar a fatia ou o bug, só a ficha fica na pasta dela.** O `status.json`, a pesquisa, o `CT.csv` e os protótipos saem da branch base junto com
  a pasta da spec, como antes. Se o item parece já mergeado (a pasta da spec está na base, ou a branch dele já está contida nela), o painel pede a
  confirmação, e a `obs` registra quem confirmou o cancelamento depois do merge.
- **Cancelar um item em andamento fecha o MR.** Na `sa-status.situacao`, com o "sim", o MR aberto fecha sem merge, com o motivo num comentário, e a
  worktree do autopilot sai. Apagar a branch e o loop continua com você: o fluxo e o painel passam os comandos prontos, com o nome da branch. Pede o
  `mcp-gitlabpr` 2.4.1, que o `npx sabia atualizar` leva.
- **Os cenários passam a ser escritos em Gherkin, no `<id>-<slug>.feature` da pasta da fatia,** em português (`# language: pt`), um por caso de
  teste com a tag `@CT-001`. A ficha só diz o nome do arquivo, no campo `cenarios`; o cenário que vem de um critério da história leva a tag
  `@HF-<id>:<h.n>` e os passos inteiros, e o que vale para vários dados usa um Esquema do Cenário com Exemplos. A HF continua como é. O caso de teste
  passa a ter três dígitos (`CT-001`), e o `CT.csv`, que não vai mais ao ELM, tem uma coluna por informação (`ct;cenario;requisito;resultado;obtido;massa;mr;responsavel;data`).
  O `npx sabia requisitos delta` escreve os cenários com GIVEN, WHEN e THEN e o texto em português, que é o que o `openspec validate --strict`
  aceita, e liga o `.feature`. O `sabia planejamento conferir` acusa o `.feature` que falta, o cenário sem a tag e o CT do `CT.csv` sem cenário.
  O `sabia atualizar` leva os cenários de cada ficha ao `.feature` (o que só citava a história ganha os passos dela), troca o `CT-01` por `CT-001` no
  planejamento e nas specs e converte o `CT.csv`; o código do projeto não muda, e o teste marcado com `CT-01` continua valendo. O que lê os cenários
  da ficha ou o `CT.csv` fora do Sabiá (script, CI, o sabia-app) precisa mudar junto.
- **Cancelar o item que não tem branch** (a sustentação, o bug que não começou) não mostra mais `git branch -D <branch>`.
- **A data precisa existir no calendário:** o cadastro da sustentação recusa `2027-02-31`, e o `sabia planejamento conferir` acusa a que já está gravada.
- As páginas iniciais da review e da retrospectiva não dão mais erro de script, e o `sabia -h` separa o comando da descrição.
- **No Windows:** o `sabia` roda na raiz do repositório quando a pasta temporária vem com o nome curto (`RUNNER~1`), a fonte com `@ref` acha a
  subpasta, e os caminhos mostrados saem com `/`.

## 3.9.2

- **O Sabiá só lê o formato da própria versão.** Saíram do CLI, do painel, das skills, dos templates e dos schemas tudo o que lia ou explicava
  formato antigo. No projeto de outra versão, o painel e os comandos param e mandam atualizar.
- **`sabia atualizar` leva de qualquer versão direto à última.** Antes de mudar, mostra os impactos e pede o sim. O que ele não resolve sozinho
  aparece em "Fica com você", e "resolver as pendências da atualização" (`sa-setup.atualizar`) acerta com a pessoa.
- **Saíram:** o `--versao` do `instalar` e do `atualizar` (use `npx sabia@<versão>`), o `desinstalar --global`, o `requisitos migrar`, o
  `migracao verificar` e a chave `ids_com_sigla`.
- **O id vale só completo**, com a sigla da equipe: `cor-ft-031`. Para `ft-031`, o `sabia entrada` responde qual é o certo.
- **A ficha, o status e o registro da sustentação são JSON**, cada um com o seu schema em `schemas/` (`fatias/<id>-<slug>.json`, `status.json` e
  `sustentacao/<id>-<slug>.json`). O campo sem conteúdo não aparece. O `sabia atualizar` converte os `.md` e diz o que não coube: a DoR sai, a
  Entrada e o Objetivo viram o Pedido, e a Fase e o tipo de desvio fora da lista passam para os de hoje. A branch de um
  item em andamento também precisa ser atualizada: traga a branch base e rode o `sabia atualizar` nela.
- **`sabia planejamento conferir` confere o conteúdo** das fichas, dos registros e dos status: o schema, o id, o tipo, quem aprovou e quem comentou. O
  título, o épico e o responsável diferentes do backlog só avisam. No item encerrado, tudo é aviso.
- **A ficha do item migrado só cita:** saem o No sistema novo e o Não implementar, e entram os ids das regras, da casa do molde (`CASA-01`) e da pergunta
  (`PER-01`). O texto fica no `cobertura.md`, no `confronto.md` e no mapa. A ficha que diverge da cobertura ou cita o que não existe avisa, sem travar.
- **O épico ganha uma ficha em JSON**, `epicos/<id>-<slug>/<id>-<slug>.json`: o limite e a decisão de investimento, a aprovação do PRD, os requisitos, as
  decisões (uma numeração só no épico), o Em aberto, as mudanças do PRD e os comentários. O `pitch.md` e o `prd.md` ficam só com o texto, sem seção
  de nome cobrado. O `sabia atualizar` leva à ficha o que estava neles; o que ele não consegue ler fica no texto, com aviso. O `sabia planejamento
  conferir` confere a ficha, e avisa quando o texto traz algo que é dela.
- **`sabia loop resumo --json`** devolve a execução no formato do `status.json`.
- **Escopo fechado: por que a data mudou e o que fazer.** A previsão soma o crescimento do escopo desde a linha de base. A tela Roadmap lista o que
  entrou e o que saiu, com quem e por quê, e, quando a previsão passa do prazo, os itens que sairiam do escopo para caber. Quem cancela fica
  na `obs` do item.
- **A verificação do bug repete os passos da ficha**, um a um, e prova que o erro não acontece mais.
- **O cenário que só cita o requisito** (`HF-emprestimo-04 1.2`) aparece na página do item.
- **Migração: a prova cita um cenário que existe no item**, na ficha ou na spec. A frase solta deixa de contar e de encobrir uma falha, no mapa, no
  batimento e na virada. O cenário tirado do pedido, na trivial, passa a ser escrito na ficha.
- **A descoberta tem id** (`DES-01`), entra no mapa e no batimento e pede prova. O `sabia atualizar` põe o id nas que já existem.
- **O número da regra sem id é fixo:** fica guardado no `extracao.json`. Regra nova não muda mais o das outras, e o da retirada não volta.
- **A virada não trava mais:** ela mostra um farol e o que falta, do mais grave para o menos. Quem segue assim aceita o desvio, no painel ou por
  `sabia reversa batimento --aceitar`, e fica registrado quem aceitou, quando, o que sabia que faltava e o motivo. O comando sai sempre com 0.
- **O merge sem CI verde ou sem revisão nenhuma avisa em vermelho**, em vez de parar o encerrar. Quem aceita seguir fica nos Desvios (tipo `aprovação`), com
  o que faltava e o motivo. O que o GitLab do projeto exige continua valendo.
- **A reserva de capacidade estourada avisa:** qualquer pessoa da equipe puxa o atendimento assim mesmo, e a decisão fica na `obs`.
- **Avisos, sem travar:** na cobertura e na sincronia, a regra que o confronto ainda não
  comparou e o "já existe" sem quem aprovou.
- **O "já existe" guarda quando e quem aprovou**, como o "não vai", e o mapa ganha a coluna Situação no confronto.
- **Atualização de versão: `cenarios.md`** no lugar do `mapa-migracao.md` preenchido à mão. O `sabia atualizar` renomeia.

## 3.9.1

- **Os `tamanhos` dos acordos são números:** P em horas, M e G em dias (`{"P": 4, "M": 1, "G": 3}`), no lugar do texto livre. O `sabia atualizar`
  converte o texto que diz o número ("2–3 dias" vira 3; "horas", 4) e pede para conferir; o que não dá para ler fica com a equipe.
- **`sabia planejamento conferir` e `sabia gravar commit` conferem o que faltava** para o projeto entrar no aplicativo sem ajuste:
  - acordos: DoD, SLE, WIP, alertas, disjuntor e o começo da previsão;
  - equipe: membro repetido ou sem nome, horas por semana e ausências;
  - backlog: até 5 tags, `depende de` e quem impede, com item que existe e sem ciclo, e o item na sub-release;
  - roadmap: release repetida, datas, `Dentro de` e `Depende de`;
  - sprints e `kanban.md`: o cabeçalho, o item, o trabalho, o responsável e as datas de cada linha.
- **Horas inteiras:** as do disjuntor e as da semana de cada pessoa.

## 3.9.0

- **O planejamento segue as regras em qualquer caminho.** O `sabia gravar commit` recusa o que o commit traria fora das regras do `backlog.md`:
  item sem quem pediu, responsável fora da equipe, status que não é do tipo, impedimento sem data. Antes, só o painel conferia, e o que o agente
  escrevia no arquivo passava. O que já estava errado não segura um commit novo.
- **`sabia planejamento conferir`** mostra o que falta no backlog, na equipe e nos acordos, com o arquivo, o item e o motivo. São as regras da
  carga inicial do aplicativo: sem pendência, o projeto entra direto. No item encerrado, o campo que falta é só aviso.
- **`sabia atualizar`** preenche quem pediu com quem cadastrou, quando a `obs` diz, e lista o que ainda precisa da pessoa.
- **Limites dos acordos:** sprint de 1 a 5 semanas, reserva de 5% a 30% (de 5 em 5) e MR parado de 1 a 5 dias.

## 3.8.4

- **opencode no formato da V2.** Os MCPs saem em `mcp.servers`, e os agentes, com `permissions` (`subagent` no lugar de `task`), em vez do
  formato da V1, que o schema do opencode marca como descontinuado.
- **`sabia atualizar` converte o `opencode.json` da V1:** todos os servidores vão para `mcp.servers`, `enabled: false` vira `disabled: true`,
  `enabled: true` sai, e o `timeout` e o `oauth` passam aos nomes novos. O arquivo com comentários não é reescrito: sai um aviso. O opencode 1
  não lê o formato novo: atualize-o antes.
- **Pastas de skills:** o `skills` da V1 (`paths` e `urls`) vira a lista da V2. Antes, o gerador de agentes o apagava.

## 3.8.3

- **Tarefa de prototipação.** `prototipação` é um trabalho próprio na sprint e no kanban, com responsável e datas, para quem faz só o protótipo. Conta na vazão. No ELM, as horas vão na tarefa ESP.
- **Quadro com a fase de especificação.** Entre o Sprint Backlog e o Elegível, o grupo Especificação: Aceita (espera), Em especificação e, com Telas = `sim`, Em prototipação. As raias saem da tarefa em curso; o status segue `aceita`. O WIP `aceita` conta o grupo. Especificação e Em andamento abrem recolhidos, com a etapa em cada card.
- **Épicos em vista própria.** Ao lado de Quadro e Lista. No quadro das fatias, do épico só entra a tarefa dele.
- **Uma aprovação só.** O "sim" da ficha aprova junto os requisitos e o protótipo, cada um pelo papel de quem aprova.
- **Base de protótipos.** `prototipos/base/` do planejamento: a casca, as telas de exemplo e o guia de onde parte o protótipo de cada fatia.
- **O protótipo chega a quem programa.** O plano, a codificação, a verificação e a revisão leem o protótipo da fatia.
- **O protótipo com ajuste pedido** aparece no card, além da versão que espera o cliente.
- **OpenSpec:** o delta gerado passa no `openspec validate --strict`. Antes, o título dentro do requisito e a falta do MUST o reprovavam, e a
  fatia travava no plano ou no archive.
- **Requisitos:** a cópia reescrita sem a linha `base` não segura mais a entrega depois do merge; a cópia editada sem aprovação deixa de aparecer
  como aprovada; com várias equipes, gravar numa branch base não mexe na marca dos itens das outras.
- **`sabia equipes adicionar`:** os requisitos oficiais ficam num lugar só. Antes, desciam para a pasta da primeira equipe, e a terceira era recusada.
- **Previsão da release:** a que ainda não abriu não termina mais antes do Início declarado.
- **WIP no Scrum:** a especificação conta só os itens da sprint, e não mais o Product Backlog inteiro. O percentual feito arredonda como o planejado.
- **Várias equipes:** o painel avisa quando os números vêm da branch base de outra equipe.
- **Menos perguntas para fazer a mesma coisa.** Onde havia vários "sim" seguidos, ficou um:
  - ao assumir, os avisos (fora da sprint, ficha sem aprovação, item que espera outro, WIP) abrem a lista das escolhas, e o mesmo "ok" cobre tudo;
  - ao concluir com o ELM, uma prévia só fecha a tarefa, comenta, liga os requisitos e fecha o item e o épico, se eram os últimos;
  - ao publicar os requisitos no DOORS, só a prévia pergunta, com a ata junto;
  - ao cancelar, a prévia já diz os requisitos que saem do projeto;
  - as lições do atendimento e as tags do épico saem numa tabela só.
- **Perguntas que saíram:** a revisão do PRD (o agente confere sempre), as pistas antes da pesquisa (só se ela não achar), a indexação da pasta do
  ELM, a linha da especificação na sprint, o item no ELM ainda no cadastro, "seguir agora?" para quem já pediu para trabalhar no item e o
  ELM ao impedir e ao liberar.
- **Sem a ferramenta de subagente, nada para:** a revisão e a verificação rodam na própria sessão, e o MR diz que não foram independentes.
- **Troca de branch sem pergunta** quando não há nada por gravar. Com alteração que não é do fluxo na árvore, continua parando.
- **As lições do Kanban** saem na mesma pergunta do merge.
- **`sabia gravar publicar` sem commit novo** diz que não há nada a publicar, em vez de "publicado".
- **Documento que falta não para o trabalho:** sem a ficha ou sem cenários, o plano e a verificação os tiram do pedido e dizem isso. Codificar sem o
  plano leva ao plano, em vez de parar. O autor que revisa o próprio MR recebe a recomendação e segue.
- **A fatia nasce sem aprovação** ao dividir o épico: quem a aprova é o refinamento, que a deixa elegível.

## 3.8.2

- **`sabia atualizar` com várias equipes:** diz as branches base que ainda estão com o Sabiá de antes, para levar a atualização até elas.
- **A fatia do `sabia projeto` nasce ligada ao requisito** que a Fonte dela cita, em Artefatos afetados. Antes, o requisito citado aparecia como
  fatia sem requisito.
- **Depois de concluir, a sessão fica na branch base** quando a branch da fatia já saiu do remoto. Antes, voltava à branch mesclada, e o painel
  mostrava o item ainda em andamento.
- O cadastro cria a ficha com a seção Pedido, a do modelo de hoje, e não mais Entrada.

## 3.8.1

- **O painel na ordem do trabalho:** Quadro, Entregas, Roadmap, Equipe, Backlog, Lições aprendidas, Acordos e Projeto, todas na mesma largura.
- **Entregas e Métricas viraram uma tela só:** o ritmo, o tempo de um item, os requisitos (no escopo fechado), onde o trabalho está parando e cada
  sprint, ou semana no `kanban`, com a meta, o previsto e as entregas. O endereço `#metricas` leva a ela; `sabia metricas` continua igual.
- **Roadmap responde se vamos terminar no prazo:** o burn-up, a previsão, a precedência dos itens e a conferência com o legado passaram para lá.
  No escopo aberto, a pergunta é quantos itens cabem até o Fim da release.
- **A precedência entre as releases é a do `roadmap.md`,** no campo `Depende de`, no escopo aberto e no fechado. A precedência dos itens não cria
  mais seta: quando o arquivo não a diz, ou diz ao contrário, vira aviso com o que escrever. No
  projeto que já tem precedências, o `sabia atualizar` preenche o campo.
- **No escopo fechado, o `sabia projeto` preenche o `Depende de`** das releases pelas precedências dos itens, e avisa o requisito já escrito que
  ficou sem item, e por isso sem release.

## 3.8.0

Pede o `mcp-elm` 4.4.0. Vale por esta seção o que as versões 3.3 a 3.7 diziam sobre o lugar dos requisitos.

- **Um lugar oficial para os requisitos:** `.sabia/planejamento/requisitos/<funcionalidade>/`, um só para todas as equipes, com e sem ELM.
  `docs/requisitos/` deixa de existir.
- **O mesmo fluxo para toda fatia:** com o PRD aprovado, os requisitos do épico vão ao oficial como "falta implementar"; a fatia copia
  para `fatias/<id>/requisitos/` os que vai mudar e devolve todos juntos com o MR mesclado. Na fatia fora de épico, o requisito novo nasce na
  pasta dela.
- **Um requisito, uma fatia por vez:** a fatia reserva os que vai mudar ao começar, e a segunda espera. Ao dividir o épico, cada requisito vai
  a uma fatia só ou ganha um "depende de". Terminou, foi cancelada ou voltou ao backlog, libera sozinho.
- **Com os requisitos no ELM,** o implementado sobe no archive, com o "sim", e sai do projeto. O código ligado e as fatias ficam no
  `codigo.json`.
- **Cancelar depois do PRD aprovado:** o requisito novo sai do oficial e o alterado volta ao texto anterior, com o "sim".
- **A regra é citada inteira** (`REG-2101`), nunca uma condição dela. Cada requisito mostra as fatias que o alteraram, em ordem.
- **Configurar o ELM ficou à parte:** a `sa-setup` pergunta no fim se você deseja configurá-lo, e "configure o ELM" o faz a qualquer hora. As
  perguntas são separadas: itens de trabalho no ELM, requisitos no ELM, pasta local e qual pasta. Dá para usar só uma das partes. Projeto já
  configurado continua com as duas.
- **Subaba Requisitos mais simples** no painel: a situação, com quem está, as fatias que alteraram e quantas fatias estão sem requisito.
- **O menu do `sabia` mostra só o que a pessoa usa.** Os comandos dos agentes e do painel continuam, fora da lista, e `sabia <comando> -h` explica
  qualquer um.
- **Comandos dos requisitos:** entram `reservar`, `levar`, `desfazer` e `vigente`; sai o `mover`.

## 3.7.0

- **Os arquivos da migração em sincronia:** o `mapa-migracao.md` se refaz sozinho em toda gravação na branch base, do agente
  (`sabia gravar commit`) ou do painel, no mesmo commit. O `npx sabia reversa sincronia` confere a extração, o molde, o confronto, a
  cobertura, o cronograma, as fichas, as provas e o mapa uns com os outros e diz o que acertar. O agente mostra ao gravar e no
  "status". É aviso: nada para por causa dele.
- **Aba Migração no painel:** como os arquivos se ligam, o que está fora de sincronia, onde está cada regra do legado, o andamento por
  grupo e etapa, as perguntas, o que não vai e a tabela de todas as regras. Na atualização da linguagem ou do framework, a aba se
  chama Atualização, com os saltos, as decisões e os cenários.
- **Subaba Requisitos no Backlog:** onde está cada requisito, a versão, os itens, o código ligado e, com ELM, a comparação com ele.
- **Projeto de exemplo de migração:** `node cli/exemplos.mjs <pasta> --so migracao`, neste repositório.

## 3.6.0

- **"Documente a funcionalidade empréstimo"** (`sa-especificar.documentar`): para sistema antigo ou sem documentação, uma funcionalidade por
  vez. O agente lê o código, a extração do Reversa e os documentos antigos, escreve os requisitos com a origem de cada condição e o
  código ligado, e pergunta só o que não deu para confirmar. O aprovado vai direto a `docs/requisitos/`, sem item no backlog.
- **Projeto que veio do Reversa:** as regras são reunidas por assunto, e as conferidas no código se aprovam de uma vez.
- **Documentos antigos:** a situação dos requisitos avisa quantos estão fora do padrão, `sabia requisitos antigos` lista quais, e
  `sabia requisitos novo --arquivo` traz o texto com a origem anotada.
- **`sabia requisitos mover`** aceita também os requisitos aprovados, sem item, para o que documenta código que já existe.

- **Migração sem nada para preencher à mão:** ao encerrar o item, o agente anota nas Descobertas do `cobertura.md` a regra do legado que a
  extração não tinha, e a verificação do item da virada prova as regras que o sistema novo já cumpria (`provas/ja-existe.md`).
- **Correção:** no mapa da migração, a regra não achada no sistema novo não mostra mais o texto da busca como se fosse um lugar.

## 3.5.0

- **A situação dos requisitos compara com o ELM**, pela cópia baixada e com a idade dela: igual, falta subir, mais novo no projeto,
  mais novo no ELM ou mudou nos dois lados.
- **"Sincronize com o ELM"** (`sa-elm.sincronizar`): atualiza a cópia, mostra o que está diferente e sobe, traz ou junta só o que for
  aprovado. Nada sobe nem desce sem o "sim".
- **Comandos novos**: `sabia requisitos diferenca` (o que mudou em cada lado desde o último texto igual) e `sabia requisitos trazer`.
- **A cópia de trabalho tirada do bundle** guarda a data que o ELM dava, e a comparação não confunde mudança de forma com mudança de texto.

## 3.4.0

- **O requisito sabe qual código o cumpre.** O campo `codigo` guarda os arquivos, e o agente o preenche no fim de cada item.
- **A mudança de regra não escapa mais por falta de citação na ficha.** O agente procura no refinamento, no plano (`sabia requisitos
  de <arquivos>`) e antes do MR (`sabia requisitos conferir <item>`), também no bug e na trivial. O requisito ligado ao código que
  mudou e fora da ficha aparece primeiro; o agente escreve a alteração pronta, e a pessoa confere e aprova. Nada trava.
- **`sabia requisitos ligar`** anota ou troca o código de um requisito, sem mexer no texto nem na aprovação.
- **A situação dos requisitos** mostra o que está sem código ligado e o vínculo quebrado (arquivo renomeado ou apagado).
- **O critério C7 da revisão** passa a conferir isso pelo comando, e não só pelos requisitos que a ficha citou.

## 3.3.0

Pede o `mcp-elm` 4.3.0.

- **O requisito tem lugar fixo.** Em `<planejamento>/requisitos/`, o que falta aprovar ou codificar; em
  `docs/requisitos/<funcionalidade>/`, o que o sistema faz hoje. Vai para `docs/` quando o item termina, mesmo que ainda não tenha subido
  ao ELM. Vale com e sem ELM.
- **Os dados ficam no começo do arquivo**: funcionalidade, versão, quem aprovou, número no ELM e itens que mexem nele. Mudou o
  texto depois de aprovado, a aprovação cai sozinha. O id do requisito novo (`HF-emprestimo-04`) não muda mais.
- **Regra por contexto**: um arquivo por assunto, com as condições numeradas numa tabela, citadas como `REG-2101/R3`. As regras pequenas
  que já existem só são juntadas quando um item mexe nelas e alguém aprova.
- **O texto é escrito uma vez só.** O PRD, a ficha e a spec citam o requisito, e a ficha cita o cenário que já está na história. No
  OpenSpec, `sabia requisitos delta` monta a cópia que o formato exige.
- **"Qual a situação dos requisitos?"**: `sabia requisitos situacao` e a `sa-status.requisitos` respondem pelo projeto, por funcionalidade, por
  item ou por requisito, sem lista à parte.
- **Comandos novos**: `sabia requisitos novo | abrir | aprovar | mover | soltar | corpo | publicado | delta | migrar`.
- **A aba ELM do item virou Requisitos** e mostra também os que já estão em `docs/`.
- **`mcp-elm` 4.3.0**: a busca local lê também `docs/requisitos/`, e o requisito repetido fica com o do projeto.
- **Quem já usa**: o item em andamento termina no formato antigo (`elm/` da pasta da spec), e o PRD antigo continua valendo.
  `sabia requisitos migrar` mostra o que passaria ao novo e só grava com `--gravar`.

## 3.2.0

- **A DoR acabou.** O item fica `elegivel` quando alguém da equipe aprova a ficha. O checklist de 10 itens saiu da ficha, dos passos e do
  painel.
- **A ficha tem o tamanho do item.** P e bug: Pedido, Cenários e, se houver, Não muda. M e G: também Regras e Decisões. Requisitos tocados e
  perguntas só aparecem quando existem, e seção vazia não aparece. A Entrada e o Objetivo viraram o Pedido. A ficha antiga continua abrindo.
- **Duas paradas viraram aviso**, com ELM: planejar com requisito ainda sem aprovação e dois itens em aberto no mesmo requisito. O trabalho
  segue; a publicação já confere se o texto mudou no DOORS. O merge continua exigindo o requisito aprovado.
- **Avisos novos no cartão**, calculados pelo código: requisito sem aprovação, outro item no mesmo requisito, pergunta em aberto na ficha e
  pasta da spec acima do alvo. Nenhum trava.
- **Pasta da spec sem repetição**: o requisito mora no delta, o esperado no cenário, a decisão no desenho, e o resto cita pelo id. A trilha
  rápida não tem mais `research.md`; no completo, ele guarda só o que pesou numa decisão. O alvo é de 1.200 palavras na rápida e 2.500 no
  completo.

## 3.1.6

- **Menos texto para o agente ler**: assumir, planejar, codificar e encerrar uma fatia somavam 38.048 palavras de instrução, e agora
  somam 27.974. Nenhuma trava nem saída de fluxo saiu.
- **Dois comandos fazem o que era texto**: `sabia entrada` confere o item, o papel, a branch e a sprint, e `sabia gravar` faz o commit
  pequeno na branch base. Os dois dizem o que perguntar à pessoa e o comando a rodar depois do "sim"; só publicam com ele.
- **ELM só no início e no fim da tarefa**: ao assumir, "criar no ELM?"; ao concluir, "finalizar no ELM e lançar as horas?", e o sim também
  grava um comentário com o resumo e o link do MR. As ofertas do meio do caminho saíram. O "não" passa direto e não se repete. Quem
  revisa segue com a tarefa `REV`, numa pergunta só.
- **Passos juntados**: no assumir, branch, pasta e push ficam na `atribuicao`; no codificar, lições aprendidas e as-built ficam no `mr`;
  no encerrar, `conferir` fica no `concluir` e `seguir` no `worktree`; no plano, `validar` fica no `aprovar`. O id antigo continua aceito
  no loop já aberto, nos desvios de toolkit e na ordem dos passos inseridos. A cópia de um passo que foi juntado a outro deixa de valer,
  e o `sabia atualizar` avisa para onde levar o que ela mudou.

## 3.1.5

- **Fluxo acumulado (CFD)** na tela Métricas do `sabia painel`, nos modos `scrum` e `kanban`: dia a dia, quantas fatias e bugs há em cada
  etapa. A faixa que engorda mostra onde o trabalho está parando. Mostra 30 dias, 3 meses ou tudo; o clique na legenda esconde uma etapa,
  e a tabela traz os números por semana.
- **Já nasce com o passado do projeto**: lê as versões do `backlog.md` no git, e ninguém preenche nada. Numa cópia sem todo o histórico,
  começa onde ele começa e diz isso.
- **`sabia metricas --cfd`** acrescenta a série ao JSON. Sem a opção, a saída é a de antes.

## 3.1.4

- **As categorias da Sustentação são fixas no Sabiá**: `AT`, `IM`, `BD`, `IN`, `OP` e `EX`, com a mesma descrição em todo projeto. A setup
  não pergunta mais por elas.
- **Os exemplos são da equipe**: ficam na coluna Exemplos do projeto da seção Sustentação do `sabia.md`. O `sabia atualizar` refaz a
  tabela e mantém os que já estavam escritos.

## 3.1.3

Correções da **atualização de versão** (`sa-planejamento.atualizacao`), achadas ao levar um sistema de exemplo de Java 17 e Spring Boot 2.7 a
Java 25 e Spring Boot 3.5:

- **`sabia reversa batimento` confere também a atualização de versão**, pelos cenários do `mapa-migracao.md`. Antes, ele recusava o projeto sem a
  extração do Reversa, e a virada pedia justamente esse comando.
- **A linha `**Virada:**` do rascunho vale na atualização**: o `sabia projeto` cria o `mapa-migracao.md` com ela. Onde ela não serve, ele avisa,
  em vez de ignorá-la calado.
- **`sabia reversa mapa`** diz, na atualização de versão, que o mapa é escrito à mão, em vez de pedir o `cobertura.md`.
- **Cenário sem item segura a virada**: antes, ele sumia da conta.
- **O bug criado pelo `sabia projeto`** nasce com a Entrada de bug (passos, atual, esperado, reproduzido).
- **Aplicar a receita e ajustar são uma fatia só**, com a receita num commit próprio: só com ela, o sistema costuma não compilar. A biblioteca a
  converter vem antes.
- As decisões por confirmar vão à tabela Perguntas do rascunho e, dela, à ficha. Os ids dos cenários entram na ficha ao detalhar a conferência.

## 3.1.2

- **O `sabia atualizar` faz o commit no fim**, com a mensagem `sabia: atualizar para versão x.x.x`, só do que ele mesmo mudou e
  sem push. O que a pessoa já tinha alterado fica fora, e ele diz quais arquivos. Não faz o commit, e orienta como antes, quando já
  há algo no `git add`, um merge ou rebase pela metade, um gancho que recusa, agentes que não puderam ser regenerados ou
  `--sem-commit`.
- **`mcp-elm` 4.2.2**: a conexão com o ELM tenta o IPv4 antes do IPv6 e desiste em 10 s, em vez de travar 60 s numa rede em que o IPv6
  não roteia. O `sabia atualizar` leva a versão aos MCPs do projeto.

## 3.1.1

- **Prazo no meio da semana ou da sprint**: o fim do plano é o último dia útil do período, e não mais o domingo; o prazo na sexta
  cabe. Quando a sequência caberia e só o período inteiro não cabe, o `sabia projeto` diz isso, em vez de culpar as precedências.
- **A prova do mesmo dia em que a regra mudou no Reversa** deixa de valer, como a dos dias anteriores. A refeita depois, numa linha nova,
  vale.
- **`sabia cronograma` sem `--inicio`**: o plano gravado que ainda não começou parte da data dele, e não de hoje.

## 3.1.0

- **Modo da equipe** no `acordos.json`: `kanban` (sem sprint, review nem retrospectiva, com o trabalho no `kanban.md`) ou
  `scrum` (o Sabiá de sempre). O `sabia atualizar` grava `scrum` na equipe que já tem sprint e pergunta nas outras.
- **Escopo da equipe**: `aberto` ou `fechado`, este com `meta` e `prazo` (opcional). Os nomes `scrumban` e
  `definido` são aceitos na leitura.
- **O tipo do projeto no topo do painel** (`Scrum · Escopo fechado · prazo 02/04/2027`), explicado na tela Projeto.
- **Burn-up do projeto** na tela Entregas, no escopo `fechado`: o percentual feito por sprint ou semana até 100%, o planejado,
  a previsão, o prazo e os itens que entraram depois. 100% são as fatias e os bugs do backlog, sem os cancelados.
- **Escopo aberto só tem previsão com data**: a release com o Fim declarado ganha, em Entregas, o que falta, o que cabe e
  quando termina. Sem o Fim, não há previsão.
- **A release é uma coluna do backlog**: `release`, logo depois de `pai`. Mudar a coluna leva o item à outra release, sem
  editar o `roadmap.md`; a fatia sem ela vale a do épico. Quem tem `produto` a troca na página do item. O `sabia atualizar`
  passa a lista `### Itens` de cada release para a coluna e diz o que gravou. A release não tem mais tags; os itens têm.
- **Datas da release** declaradas no escopo `aberto` e calculadas pelos itens no `fechado`.
- **Roadmap em Calendário ou Quadro**: uma linha compacta por release, com a coluna dos nomes parada e os meses rolando de
  lado; o clique abre os itens. No Quadro, uma coluna por release. No quadro Kanban, a release é uma bandeirinha no card.
- **Acompanhamento**, a tela gerencial de todas as equipes, no lugar da página do `sabia roadmap` e na opção Todas as equipes
  do painel: por mês, quinzena ou semana, um cartão por projeto, com o avanço, o prazo, a previsão e o quanto ela andou, as
  entregas e os avisos, e o Gantt das releases de todas no fim.
- **Precedência entre itens**: a coluna `depende de` do backlog, depois da `release`. O quadro mostra "espera ft-030"; quem tem
  `produto` ou `especificador` a edita na página do item. Um ciclo e um id que não existe são recusados.
- **`sabia cronograma`**, no escopo `fechado`: distribui o que falta pelas sprints ou semanas, com as precedências e a vazão,
  acha o caminho crítico e grava o `cronograma.md` com a linha de base. `vazao_inicial` e `dias_por_tamanho` no
  `acordos.json` valem até haver histórico. `--validar` confere as precedências nos dois escopos.
- **O projeto fechado nasce inteiro**: o fluxo `sa-planejamento.projeto` e o comando `sabia projeto` levam um documento, uma
  lista ou o backlog que já existe a todos os épicos, fatias, releases e sprints até o fim. Não cabendo no prazo, mostram a
  vazão necessária, a data realista e o que sairia do escopo.
- **A migração a partir do Reversa**: a extração vira o projeto inteiro. `sabia reversa inventario` mostra as units, as regras
  pela confiança, as perguntas e as divergências; o `sabia projeto` exige toda regra 🟢 num item, no "já existe" ou no "não vai", e toda
  lacuna 🔴 com dono. O confronto da extração com o sistema novo (`--confronto`) diz o que ele já faz de cada regra, e isso vai
  à ficha do item. O inventário aponta também as regras que só repetem outra, e o id curto (`EMP-01` por `BIB-EMP-01`) vale. Regra em lista de várias linhas e catálogo fora da raiz são vistos, e a marca
  própria da equipe vale pela legenda do arquivo. As fichas nascem com a conferência com o legado e as perguntas em aberto, e o `sabia reversa cobertura` avisa
  quando uma regra fica de fora depois.
- **O molde da migração**: `sabia reversa grade` divide as regras em grupos e categorias, por processos ou por arquivos, na origem
  ou no destino. A casa vazia é pergunta, cada casa vira um épico, e o `molde-migracao.md` serve à migração seguinte.
- **Tudo o que a extração traz**: as decisões do Curator em cada regra, os arquivos de `migration/` (`sabia reversa migracao`) e a
  lista do que não foi lido. O confronto por tema e a tabela em título também são lidos, e a regra cujo código mudou depois do confronto
  volta a "a conferir".
- **O mapa de-para e o batimento**: `sabia reversa mapa` liga cada regra ao legado, à decisão, ao item, ao sistema novo e à prova;
  `sabia reversa batimento` diz o que falta provar. As provas ficam em `provas/<id>.md`, gravadas na verificação. O item da linha
  `**Virada:**` não fecha com regra sem prova, salvo exceção aceita por quem tem `produto`.
- **O projeto da migração** pede o que vale quando os dois sistemas discordam, dá prazo a cada pergunta pelo cronograma, e a ficha
  ganha Não implementar, com as regras vizinhas que não vão.
- **Conferência com o legado**, um segundo gráfico em Entregas e no Acompanhamento: as regras provadas, à parte do burn-up e da previsão.
- **Ida e volta com o Reversa**: `sabia reversa atualizar` diz o que mudou na extração e em quais itens; `sabia reversa devolver` leva
  de volta o que o projeto descobriu; `sabia reversa anterior` mostra o que outra migração ensina.
- **`sabia planilha`**: o projeto num `.xlsx`, com os números do painel, e a volta dele com as respostas, sem dependência nova.
- **Atualização de versão** do mesmo sistema: o fluxo `sa-planejamento.atualizacao`, com saltos, ensaio e a conferência por cenários. O
  toolkit da stack traz a receita, no campo opcional `atualizacao` do `toolkit.json`.
- **A sprint abre pelo cronograma**: `sabia cronograma --abrir` traz os atrasados e os previstos. **O item novo mostra o efeito**
  no fim do projeto antes do "sim", na triagem: `sabia cronograma --efeito`.
- **O desenho das precedências** em Entregas, com a folga de cada item e o caminho crítico, e as setas entre as releases no
  Roadmap. O planejado do burn-up segue a linha de base, e a previsão nunca sai antes do fim do caminho crítico.
- **Filtros por release e por tipo** na tela Entregas.
- **Previsão por Monte Carlo** no roadmap, com a faixa P50 a P95 e o farol verde, amarelo, vermelho ou cinza;
  `previsao.a_partir_de` no `acordos.json` para deixar o começo do histórico de fora.
- **Métricas também por semana**: no `kanban`, o mesmo painel da sprint (vazão, lead time, SLE e entregas) conta por semana. A
  meta de cada sprint vira uma bolinha ao lado do nome. O tempo em revisão, o retrabalho, o cycle time e o envelhecimento
  ficam na `sabia metricas`.
- **`sabia equipe`** diz o modo, o escopo e o arquivo das linhas do trabalho.
- **Corrigido**: a review e a retrospectiva abriam em branco no `sabia painel` (defeito já presente na 3.0.11).
- **Cinco projetos de exemplo**, um deles com quatro equipes: `node cli/exemplos.mjs <pasta>`, neste repositório.

### Passar uma equipe de `scrum` para `kanban`

À mão, entre sprints, num commit só (a `sa-planejamento.inicial` conduz):

1. Troque o `modo` no `acordos.json` e tire `timebox_semanas` e `reserva_capacidade_pct`.
2. Junte as tabelas Itens de todos os `sprint-<nn>.md` num `kanban.md`. A linha que passou de uma sprint a outra fica uma
   só, com o primeiro `iniciada_em`.
3. Passe as linhas do `regras-aprendidas.md` para as Regras aprendidas do `.sabia/sabia.md`.
4. Apague `sprints/` e `regras-aprendidas.md`.
