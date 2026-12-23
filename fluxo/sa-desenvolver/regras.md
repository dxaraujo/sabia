---
{"resumo": "Leitura de entrada e regras comuns aos fluxos da sa-desenvolver: autonomia, IA autopilot, subagentes e o loop do item."}
---
# Regras comuns da `sa-desenvolver`

Valem em todos os fluxos da skill.

Leia antes: `.sabia/sabia.md` (Projeto, Especificação, Comandos, Verificação de aceite, ELM, Regras aprendidas do repositório), as da equipe (`<planejamento>/regras-aprendidas.md`) e o
`.sabia/config/agentes.json` (`equipes`, `prefixo_branch`, `formato_spec`, `elm`). Sem o `.sabia/sabia.md` →
ofereça a `sa-setup.configurar` e pare.

- **CI e validação verde** ("CI verde", nos fluxos, é isto). A linha CI dos Comandos do `.sabia/sabia.md` diz se há CI e
  qual MCP o lê. Com CI: o pipeline do último commit da branch, e o baseline é o último da branch base. Sem CI
  declarado, ou com o MCP fora do ar: a suíte completa local pelos Comandos, com a saída na Evidência do MR, e o baseline
  é a suíte rodada antes de mexer. Vermelho do baseline não conta; nenhum teste verde pode ficar vermelho.
- **Autonomia** (no `status.md`; na trivial, no loop do item): IA supervisionada, IA autopilot ou manual, escolhida ao
  assumir e fixa até o fim. Os fluxos são os mesmos; muda onde se trabalha e quem decide. No manual, só a geração do
  código-fonte é da pessoa. Pedido de trocar no meio → diga isso e siga na atual.
- **Onde se grava**: o estado (`backlog.md`, linha da sprint) por commit direto na branch base; código e spec (delta,
  design, tasks, `research.md`, `status.md`, `CT.csv`) só na branch `<id>`, com MR.
- **Branch**: em dia por rebase, como no passo `sa-desenvolver.codificar.atualizar` e na trava `sem-force`.
- Fim de cada fluxo: ofereça seguir na mesma sessão quando é a mesma tarefa; pedido sobre outra tarefa → sugira uma
  sessão nova, sem impor.

## IA autopilot e vários repositórios

- **IA autopilot** (a sessão leva o item sozinha, na worktree, até o MR aberto): antes do primeiro passo nessa autonomia,
  leia [ia-autopilot.md](~/.sabia/framework/skills/sa-desenvolver/references/ia-autopilot.md): onde trabalhar, quem
  decide, quando parar, os limites, o disjuntor e a retomada.
- **Item em mais de um repositório** (a tabela Repositórios do `status.md`): leia
  [varios-repositorios.md](~/.sabia/framework/skills/sa-desenvolver/references/varios-repositorios.md).

## Subagentes

- O subagente é uma cópia do agente da sessão, de contexto novo, e recebe só o papel (`sa-pesquisar.pesquisar`,
  `sa-revisar.revisar`, `sa-verificar.verificar` ou `sa-desenvolver.codificar.tarefa`) e a pasta de trabalho (na IA
  autopilot, a worktree). Quem lança e o que ele pode mudar: trava `um-nivel-de-subagente`. Mudou outro arquivo → não
  faça commit, mostre o `git status` e trate como falha do subagente.
- Sem a ferramenta de subagente: a pesquisa e a tarefa rodam na própria sessão, registradas em Desvios (Tipo
  `subagente`); a revisão e a verificação param com `precisa da pessoa: sem subagente para <revisar | verificar>`.

## Loop do item

Em toda autonomia, a sessão principal registra o andamento só pelo CLI; nunca edite o `.sabia/local/loop-<id>.json`.

- Antes de cada passo dos fluxos do item: `npx sabia loop iniciar <id> --fluxo <skill.fluxo> --passo <passo>`, com
  `--tarefa <N.M | R<n>>` no passo `tarefa` e `--subagente <fluxo de papel | sa-desenvolver.codificar.tarefa>` no
  passo que lança um. O primeiro do item leva `--autonomia "<autonomia>"`.
- Depois do passo: `npx sabia loop fechar <id>`, com `--saida "<chave>"` quando ele sai por uma chave de `saidas` da
  definição do fluxo (a chave exata) e `--fecho "<linha>"` com a última linha da revisão (`ANALISE: …`, `VEREDITO: …`) ou
  da verificação (`VERIFICACAO: …`).
- Não se registram a entrada, o cadastro, o commit na branch base e as chamadas na mesma sessão (a `sa-elm`, a
  `sa-especificar.archive`): ficam dentro do passo que os chama. No `sa-desenvolver.iniciar`, o registro começa no passo
  `atribuicao`; o loop é apagado no `sa-desenvolver.encerrar.worktree`.
- Erro (saída 1) → mostre a mensagem e corrija a chamada (o passo, a chave).
