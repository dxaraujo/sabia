# IA autopilot

_Vale quando a linha Autonomia do `status.md` (na trivial, o loop do item) diz `IA autopilot`. Leia antes do primeiro passo do item nessa autonomia._

A sessão do `sa-desenvolvedor` leva o item sozinha, do fim do `sa-desenvolver.iniciar` até o MR aberto. O
`sa-desenvolver.iniciar` continua com a pessoa.

- **Onde.** Na worktree `.sabia/local/wt/<id>`, criada no `sa-desenvolver.iniciar.atribuicao`, com a branch `<id>`. A pessoa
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
