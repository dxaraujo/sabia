---
{"resumo": "Leitura de entrada e regras comuns aos fluxos da sa-desenvolver: autonomia, IA autopilot, subagentes e o loop do item."}
---
# Regras comuns da `sa-desenvolver`

Valem em todos os fluxos da skill.

Leia antes: `.sabia/sabia.md` (Projeto, Especificação, Comandos, Verificação de aceite, ELM, Regras aprendidas do repositório), as da equipe (`<planejamento>/regras-aprendidas.md`) e o
`.sabia/config/agentes.json` (`equipes`, `prefixo_branch`, `formato_spec`, `elm`). Sem o `.sabia/sabia.md` →
ofereça a `sa-setup.configurar` e pare.

- **CI e validação verde.** A linha CI da seção Comandos do `.sabia/sabia.md` diz se o projeto tem CI e qual MCP lê o
  pipeline. Com CI: vale o pipeline do último commit da branch, lido por esse MCP, e o baseline é o último pipeline
  da branch base. Sem CI declarado, ou com o MCP fora do ar: vale a suíte completa rodada localmente pelos Comandos,
  com a saída na Evidência do MR, e o baseline é a suíte rodada antes de mexer. Nos dois casos o teste que já estava
  vermelho no baseline não conta; nenhum teste verde pode ficar vermelho. Onde um fluxo diz "CI verde", leia
  "validação verde" por esta regra. Nenhum fluxo presume um CI que o `sabia.md` não declara.
- **Autonomia da codificação** (linha Autonomia do `status.md`; na trivial, no loop do item): IA supervisionada, IA
  autopilot ou manual, escolhida ao assumir e fixa até o fim da tarefa. Os três seguem os mesmos fluxos (`sa-desenvolver.iniciar`,
  `sa-plano.plano`, `sa-plano.replanejar`, `sa-desenvolver.codificar`, `sa-desenvolver.encerrar`); muda só onde se
  trabalha e quem decide. No manual, só a geração do código-fonte é da pessoa; o resto do fluxo segue igual.
  Pedido de trocar no meio → diga isso e siga na autonomia atual.
- **Trilha**: trivial (sem arquivo de spec, tudo no MR), rápida ou completo. Com artefatos afetados, nunca trivial.
- **Onde se grava**: as linhas do `backlog.md` e do `sprint-<nn>.md` só por commit direto na branch base; código,
  delta, design, tasks, `research.md`, `status.md` e `CT.csv` só na branch `<id>`, com MR. MR só para código.
- **Branch**: atualiza por rebase na branch base (`git fetch` e `git rebase origin/<branch_base>`), publicada com
  `git push --force-with-lease origin <branch>`, só a própria branch. Nunca merge da base na branch, rebase interativo nem
  `--force`. Se o que entrou na base desde a última reconciliação é só `<planejamento>/` (triagem, refinamento, cadastro, sprint), não reconcilie: esses arquivos não tocam o código da fatia.
- **ELM**: só com a chave `elm` do `agentes.json`; a skill só oferece a `sa-elm`, e a resposta não muda o fluxo.
- Nunca invente dado de work item, regra ou valor.
- Fim de cada fluxo: ofereça seguir na mesma sessão quando é a mesma tarefa; pedido sobre outra tarefa → sugira uma
  sessão nova, sem impor.

## IA autopilot

A sessão do `sa-desenvolvedor` leva o item sozinha, do fim do `sa-desenvolver.iniciar` até o MR aberto. O
`sa-desenvolver.iniciar` continua com a pessoa.

- **Onde.** Na worktree `.sabia/local/wt/<id>`, criada no `sa-desenvolver.iniciar.branch`, com a branch `<id>`. A pessoa
  continua na branch base da pasta do projeto: nunca troque a branch dela. Rode todo comando pela worktree
  (`cd <pasta> && <comando>` ou `git -C <pasta> …`) e leia e grave os arquivos pelo caminho dela. O `npx sabia` acha
  a raiz do projeto de dentro da worktree.
- **Quem decide.** Onde o passo pergunta, siga a recomendação (a do passo, a do revisor) e registre em Desvios do
  `status.md` (Tipo `recomendação`). Pergunta que só pede uma pista, sem recomendação, siga sem ela. Os Pare se que
  dependem só do "sim" ou da escolha da pessoa num ponto em que o passo pergunta não acontecem: vale a recomendação.
- **Parada.** Os outros Pare se (decisão arquitetural ou irreversível, falta de aprovação, falha de ambiente, o
  disjuntor, a falta da ferramenta de subagente na revisão e na verificação): grave o Retomar, faça commit e push da
  branch e pare com `precisa da pessoa: <motivo>`, mais os Desvios e os Em aberto. Vale também quando a saída do Pare se
  volta a um passo: a volta é de quem retoma, e o passo fecha no loop com a chave `precisa da pessoa (IA autopilot): …`
  dele, de destino `fim`.
- **Limites.** Dispensam o "sim" só o push da própria branch (sem `--force`; `--force-with-lease` depois do rebase), o
  rebase dela na branch base e abrir ou atualizar o MR dela. Sem merge. Sem ELM: cada oferta vira uma linha
  `ELM a fazer: <a oferta>` em Em aberto, para o `sa-desenvolver.encerrar`. Sem gravar na branch base: o que se gravaria
  vai ao Em aberto como `cadastrar: <tipo> · <título> · origem <id>` (ou a linha que se gravaria), e a pessoa grava.
  Sem rede além do git da própria branch, da linha Dependências dos Comandos, das URLs de teste e das leituras do
  `gitlabpr` e do MCP do CI.
- **Disjuntor.** A chave `disjuntor` do `acordos.json` (`tentativas`, `horas`, `reprovacoes`, `paralelo`), contada pelo
  `npx sabia loop` desde a última retomada. O comando sai com 3 → o teto: pare como na Parada, com
  `precisa da pessoa: teto <chave>`. No `loop iniciar`, o 3 é o `paralelo` (já há esse número de itens na IA autopilot
  com passo aberto) ou o teto: siga a mensagem. No `paralelo`, diga isso e pare sem começar; no teto, pare como na
  Parada. Só vale na IA autopilot; nos outros modos, o loop registra e não para. O `sa-desenvolver.encerrar`, que é da
  pessoa, fica fora do disjuntor e do `paralelo`, e as horas dele e do `sa-desenvolver.iniciar` não contam no teto.
- **Fim.** No MR aberto, o `sa-desenvolver.codificar.avisar` mostra o resumo. A revisão do MR e o merge são da pessoa,
  pelo `sa-revisar.mr` e pelo `sa-desenvolver.encerrar`.
- **Retomada.** A pessoa resolve na worktree e diz "autopilot `<id>`": a sessão entra na worktree, abre o passo com
  `npx sabia loop iniciar <id> … --retomar` e segue do Retomar, pela Fase: `—` → `sa-plano.plano`; as outras, e a
  trivial → `sa-desenvolver.codificar`. A autonomia não troca. Sem esse pedido, um item parado não é retomado.
- **Trivial.** Sem `status.md`: a autonomia e a Fase ficam no loop (`npx sabia loop mostrar <id> --json`). O Retomar é
  o último commit (`<FT> registrar progresso`, com o próximo passo), e os Desvios e os Em aberto vão no resumo e na
  descrição do MR.
- **Vários repositórios.** Uma worktree por repositório, `.sabia/local/wt/<id>/<repositório>`, inclusive a do principal,
  que é a pasta de trabalho. Nos Comandos, o caminho do repositório vira o da worktree dele (`repos/frontend` →
  `../frontend`).

## Subagentes

- Só a sessão principal lança subagente; o subagente não lança outro. Ele é uma cópia do agente da sessão, de contexto
  novo, e recebe só o papel: os fluxos de papel `sa-pesquisar.pesquisar`, `sa-revisar.revisar` e
  `sa-verificar.verificar`, ou a tarefa de código (`sa-desenvolver.codificar.tarefa`), em toda autonomia. O pedido
  leva a pasta de trabalho (na IA autopilot, a worktree).
- `git status --porcelain` antes e depois de cada subagente: na pesquisa e na revisão, nada muda; na verificação, só o
  `CT.csv`; na tarefa, só os arquivos dela. Mudou outro arquivo → não faça commit, mostre o `git status` e trate como
  falha do subagente.
- Sem a ferramenta de subagente: a pesquisa e a tarefa rodam na própria sessão, registradas em Desvios (Tipo
  `subagente`); a revisão e a verificação param com `precisa da pessoa: sem subagente para <revisar | verificar>`
  (trava `aceite-independente`).

## Loop do item

Em toda autonomia, a sessão principal registra o andamento em `.sabia/local/loop-<id>.json`, na raiz do projeto, só
pelo CLI; nunca edite o arquivo.

- Antes de cada passo dos fluxos do item: `npx sabia loop iniciar <id> --fluxo <skill.fluxo> --passo <passo>`, com
  `--tarefa <N.M | R<n>>` no passo `tarefa` e `--subagente <fluxo de papel | sa-desenvolver.codificar.tarefa>` no
  passo que lança um. O primeiro do item leva `--autonomia "<autonomia>"`.
- Depois do passo: `npx sabia loop fechar <id>`, com `--saida "<chave>"` quando ele sai por uma chave de `saidas` da
  definição do fluxo (a chave exata) e `--fecho "<linha>"` com a última linha da revisão (`ANALISE: …`, `VEREDITO: …`) ou
  da verificação (`VERIFICACAO: …`).
- Não se registram a entrada comum, o cadastro comum, o commit direto na branch base e as chamadas na mesma sessão
  (a `sa-elm`, a `sa-especificar.archive`): ficam dentro do passo que os chama. No `sa-desenvolver.iniciar`, o registro
  começa no passo `atribuicao`.
- Erro (saída 1) → mostre a mensagem e corrija a chamada (o passo, a chave). O loop é apagado no
  `sa-desenvolver.encerrar.worktree`, depois que o resumo dele foi gravado.

## Item em mais de um repositório

Só vale com a seção Repositórios no `.sabia/sabia.md`. O `npx sabia equipe --id <id> --json` dá, de cada um, a pasta nesta máquina, o remoto
e a branch base da equipe.

- **Os repositórios do item** são os da tabela Repositórios do `status.md`. O principal está sempre nela: guarda a spec, o `status.md` e o
  `CT.csv`, e, sem código tocado nele, a branch dele leva só isso. A trilha trivial não tem `status.md`: ela serve para o item de um repositório
  só; se ele não é o principal, a branch do principal é publicada sem commit (é a atribuição) e não tem MR.
- **Em cada um:** onde um passo diz a branch, a árvore limpa, o `pull`, o rebase, o push, a validação ou o MR, faça em todos os do item, com
  `git -C <pasta>` e a branch base dele. A branch tem o mesmo nome em todos. Um "sim" pode valer para todos, se a pergunta os lista.
- **Commit:** o do código vai no repositório do arquivo; `tasks.md`, `status.md` e `CT.csv`, sempre no principal.
- **`gitlabpr`:** nos outros repositórios, passe `projeto` com o `remoto` dele (no `gitlab_criar_mr`, também a `origem`). O pipeline é o do projeto
  de cada um.
- **Loop:** um só por item, com a pasta e a branch do principal; um registro por passo do fluxo, não um por repositório.
- **Fim:** o item só fica `concluida`, e a spec só é arquivada, com todos os MRs mesclados.
