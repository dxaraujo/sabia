# A fazer

## Verificar

- **Quadro Kanban:** o arrasto do card com o mouse (só eventos simulados e o menu do card foram exercitados) e o Safari
  (o Chrome e o Firefox foram conferidos).
- **Raias, cores e item novo do quadro:** num navegador de verdade, o Product Backlog (com a situação no card) e o Sprint Backlog (a raia
  de `nova`, com Aceita e Elegível ao lado), o grupo Épico (recolher, renomear, mover), o menu de cores no claro e no escuro, o arrasto do
  Product Backlog para o Sprint Backlog e o diálogo "+ Novo item" gravando num projeto real (commit e push); até aqui
  só os testes do `cli` e a sintaxe do script da página foram conferidos.
- **Transições sem agente:** num projeto real e num navegador de verdade, cada ação nova gravando (commit e push):
  aceitar, pedir informação, recusar/duplicado e adiar na triagem; investir e não investir (o `pitch.md`); aprovar o
  PRD; aprovar e tirar a aprovação da ficha (a DoR, com e sem ELM); assumir o atendimento (a reserva de capacidade) e a
  especificação do épico; concluir o atendimento e o item com o MR mesclado (com o GitLab e só pelo git). Os arrastos
  novos (Sprint Backlog → Aceita, Aceita ⇄ Elegível, A moldar → Em especificação, a sustentação nova → Iniciada, → Concluída) e os botões da página do item, com
  os motivos dos desligados. E um agente lendo depois o que o botão gravou (o Aprovado, a Decisão, a Resposta). Até
  aqui: os testes do `cli` e as duas páginas num DOM simulado.
- **Quem cadastrou, triou e refinou:** a anotação `cadastro | triagem | refinamento por <usuario> em <data>` na `obs`
  gravada por um agente de verdade (cadastro comum, `sa-triar.triar`, `sa-refinar.detalhar`, `.moldar` e `.fatiar`);
  até aqui só o texto dos passos mudou, e o painel grava o cadastro e a triagem. O bloco "Quem fez" e a timeline da
  página do item num projeto real.
- **Abas ELM e Spec da página do item:** num navegador de verdade, as duas abas e o leitor (o diálogo grande, a coluna
  de leitura, a rolagem, o claro e o escuro nas duas paletas, a tela estreita), o Esc e as setas com o foco dentro do
  leitor, e um projeto real com `elm/` (os três estados, a publicação renomeando o arquivo provisório) e com spec em
  Kiro e em OpenSpec (os arquivos de verdade no conversor de Markdown: lista aninhada, link e itálico saem como
  texto). A spec que só existe na branch publicada do item (`origin/<id>`, sem worktree e com a pasta na branch base)
  não aparece: só o que está em arquivo é lido. Até aqui: os testes do `cli` e a página num DOM simulado (jsdom).
- **Aguardando encerramento:** a detecção do MR mesclado contra um GitLab de verdade e, sem o GitLab, num repositório
  real (branch do item contida na base, ou já removida, com a Fase `pr-aberto`). Até aqui, só respostas simuladas.
- **O que falta no card concluído:** um projeto OpenSpec com spec por arquivar e um projeto com ELM e `Publicação: pendente`.
- **CI:** um projeto com um MCP de CI declarado no `.sabia/sabia.md`, lendo o pipeline e o baseline.
- **Fluxos novos num agente:** `sa-status.situacao` (impedir, liberar, cancelar, devolver) e as datas de início e fim
  das tarefas na sprint; até aqui só a estrutura foi validada (compilam e as referências existem).
- **Review e retrospectiva em etapas:** as páginas da review e da retrospectiva do `sabia painel` num navegador de verdade (e o botão Iniciar, com quem espera pela rede),
  com o time pela rede (só o servidor e a página simulada foram exercitados): o visual, o arrasto na repriorização do
  backlog e os popups. E os passos novos da `sa-planejamento.review` (`backlog`, `historico`, `metricas`) e o `fechar`
  da retrospectiva num agente; até aqui só a estrutura foi validada.
- **Telas do painel (desenho v1):** as oito telas (Equipe, Acordos, Entregas, Roadmap, Métricas, Lições aprendidas, Documentos e
  Projeto) foram refeitas pelo `docs/prototipos/kanban-documentos.html` (a v1, a completa), no lugar do desenho
  enxuto da v3: a linha da fonte no topo, os painéis com os cartões de número, um cartão por pessoa, os blocos por
  sprint e por release, o leitor das atas e do glossário e a ficha do projeto. Falta ver num
  navegador de verdade, no claro e no escuro e nas duas paletas: o visual contra o protótipo, a tela estreita (os
  cartões, a linha do tempo das ausências, a vazão por sprint, o leitor de documentos e as abas rolando), o seletor de
  sprint das Métricas, o filtro das Lições aprendidas e a troca de documento pela árvore. E num projeto real: o roadmap, as atas
  (frontmatter, participantes, decisões e encaminhamentos), o glossário, o `## Comandos` com mais de um módulo, as
  cópias em `.sabia/fluxo/` e `.sabia/template/`, o índice com backlog grande (hoje numa tabela só, sem filtro) e o
  plano e o `status.md` de um projeto OpenSpec (com `archive/`). Do protótipo ficou de fora o que o Sabiá não guarda:
  as sprints futuras na linha do tempo, o "sem impacto na vazão prevista", o SLE e o lead time de várias sprints
  (são por sprint), a data das personalizações e o quadro filtrado pelo responsável. Até
  aqui, só os testes do `cli`, a sintaxe do script da página e as abas num DOM simulado (jsdom), com um projeto de
  exemplo.
- **Página do item (2.2.0):** a página `/item/<id>` num projeto real: a ficha fora do template, o épico com PRD
  longo, a sustentação, a timeline de um item antigo (formatos anteriores da `obs` e da Review), a paleta Sabiá e a
  tela estreita. Com o GitLab: o autor do MR vindo de lá e o usuário do quadro pelo token.
- **Próximo passo do item:** cada caso da tabela do `cli/passo.mjs` contra o que a `sa-status.item` diz num agente,
  num projeto real; a aprovação do MR lida do GitLab (hoje a alternativa "O MR foi aprovado" aparece sempre para o
  autor), o MR fechado sem merge, a trava de artefato e o aceite humano pedido, que a página não vê; os desvios do
  `status.md` na timeline.
- **Terminal do item:** o Kiro (V3) além da primeira tela e o opencode com pedido de permissão,
  dentro do terminal da página; Windows (ConPTY, `opencode.cmd`, `kiro-cli`), Linux e WSL (o `node-pty` compilado e
  o `@lydell/node-pty`); o `spawn-helper` de outro dono (o `sudo chmod` que a página mostra); o `npm root -g` com o
  caminho mascarado pelo npm; a sessão que segue viva com a aba fechada, e quatro terminais abertos.
- **Modo da CLI:** as duas abrem com TUI e o Kiro com `--trust-workspace`; conferir num projeto real o Kiro V3 e o
  opencode TUI dentro do terminal da página, com o agente indo além da primeira tela.
- **Troca de branch pelo botão:** `sa-desenvolver.iniciar` e `.codificar` disparados da página num projeto real: o
  aviso antes, a faixa com a pasta fora da branch base e o quadro voltando a gravar depois do `git switch`.
- **Site:** as páginas alteradas a partir da 2.1.28, fora a do Quadro Kanban, e o mapa de linhas do início depois das
  trocas de texto; a página do Quadro Kanban com a página do item.
