# A fazer

## Verificar

- **Quadro Kanban:** o arrasto do card com o mouse (só eventos simulados e o menu do card foram exercitados) e o Safari
  (o Chrome e o Firefox foram conferidos).
- **Raias, cores e item novo do quadro:** num navegador de verdade, o Product Backlog e o Sprint Backlog com a
  situação no card, o grupo Épico (recolher, renomear, mover), o menu de cores no claro e no escuro, o arrasto do
  Product Backlog para o Sprint Backlog e o diálogo "+ Novo item" gravando num projeto real (commit e push); até aqui
  só os testes do `cli` e a sintaxe do script da página foram conferidos.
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
