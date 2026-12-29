---
inclusion: always
---

# Sabiá — <nome do projeto>

> Gerado pela `sa-setup` (Sabiá <x.y.z>) em <AAAA-MM-DD>. Para mudar: "atualizar a configuração do Sabiá".
> As escolhas dos agentes ficam no `.sabia/config/agentes.json`.

## Resumo do fluxo

Este repositório usa o fluxo **Sabiá** (skills `sa-*`): alinhar antes, verificar depois. Fatias verticais
pequenas, teste primeiro com backpressure, revisão e verificação do agente, em contexto isolado, MR revisado de preferência por um
desenvolvedor que não é o autor (recomendado, não obrigatório) e lido por uma pessoa antes do merge.

- Como funciona e qual skill usar: `sabia`. Demanda nova: `sa-triar`. Onde parei ou minha próxima: `sa-status`.
- Agentes: `sa-desenvolvedor` (desenvolvimento, plano, MR, revisão humana e Sustentação) e `sa-especificador`
  (refinamento, PRD, especificação, entrevista e planejamento). A pesquisa, a revisão, a verificação e a tarefa de
  código rodam num subagente, cópia do agente da sessão com a skill do papel; só a sessão principal lança subagente.
  A `sa-setup` e a `sa-elm.setup` rodam na sessão sem agente.
- Papéis são booleanas no `<planejamento>/equipe.json` (`desenvolvedor` · `especificador` · `produto`). A identidade é o usuário do GitLab, o `usuario` do `.sabia/local/perfil.json`.
- O estado (`backlog.md`, `sprint-<nn>.md` ou, no modo kanban, `kanban.md`) e os documentos de planejamento vão direto na branch base; o código, a pasta da
  spec e, da pasta da fatia, o `status.json`, o `research.md` e o `CT.csv`, na branch `<id>`. A ficha, os requisitos e os protótipos da pasta
  da fatia vão direto na base.
- Requisito: o oficial fica em `.sabia/planejamento/requisitos/<funcionalidade>/`, um só para todas as equipes, só para consulta. Quem o
  vai mudar trabalha numa cópia, em `requisitos/` na pasta do épico ou da fatia, e um requisito fica com uma fatia por vez. Só muda no agente `sa-especificador`, pela `sa-especificar.elm` ou pela `sa-prd`: nenhum outro agente, nem a sessão sem agente, o edita. Pedido de mudar um requisito → diga "editar os requisitos da ft-nnn" lá.
  A especificação tem autonomia própria na ficha, como a codificação: IA supervisionada, IA autopilot ou manual.
- Com a extração do Reversa (linha Documentação do legado): ela diz como o sistema é hoje e é só leitura. 🟢 é fato, 🟡
  se confere no código, 🔴 vai à pessoa; o código e o requisito aprovado vencem a extração.
- Nada inventado: sem fonte e sem a decisão de uma pessoa, fica em aberto. Nunca apague nem afrouxe teste.
- Dado de cliente nunca vai para o git: fica em `.sabia/local/`.

## Equipes

Antes do primeiro fluxo da sessão, rode `npx sabia perfil --json`. Com `"existe": false`, rode a `sa-status.perfil` e
só depois siga com o pedido. O perfil (`.sabia/local/perfil.json`, fora do git) diz quem está na sessão (`usuario`), as
equipes da pessoa, a `ativa` e a `autonomia` recomendada ao assumir uma tarefa. "Trabalhar na equipe `<sigla>`" troca a
ativa pela mesma skill.

Antes de ler ou gravar planejamento, rode `npx sabia equipe` (com `--id <id>`, se há item) e use a pasta que ele devolve
como `<planejamento>`. A equipe é a do pedido, a da sigla do id, a única do projeto ou a `ativa` do perfil. Não grave na
pasta de outra equipe. A tabela é a que o gerador imprime, do `agentes.json`.

| Sigla | Equipe | Pasta (`<planejamento>`) | Branch base | Id |
|---|---|---|---|---|
| `<sigla>` | <nome> | `<pasta>` | `<branch>` | `<sigla>-ft-nnn` |

## Repositórios

O `.sabia/`, o planejamento e as specs ficam no principal, que é esta pasta. Os outros ficam no caminho da tabela, a partir da raiz
dele; quem os tem noutra pasta diz em `.sabia/local/repositorios.json`, e o `npx sabia equipe` mostra a desta máquina. Sem a pasta, rode
`npx sabia repos clonar`. Todo comando de git de um repositório leva o caminho dele (`git -C <caminho> …`). A tabela é a que o
gerador imprime, do `agentes.json`.

| Repositório | Caminho | Remoto | Branch base |
|---|---|---|---|
| <nome> (principal) | `.` | `<url-git>` | `<branch>` |
| <nome> | `<caminho>` | `<url-git>` | `<branch>` |

## Projeto

| Item | Valor | Fonte |
|---|---|---|
| Tipos | `<backend · batch · frontend · mobile · dados>` | `<arquivo>` |
| Stack | `<linguagem e versão, frameworks>` | `<arquivo>` |
| Situação | `do zero — o esqueleto é o primeiro item do backlog` (só no projeto do zero, até o esqueleto chegar) | `sa-setup` |
| Módulos | `<módulo: o que faz>` | `<pasta>` |
| Toolkits | `<tipo>: <toolkit> · <tipo>: nenhum>` (só quando algum tipo ficou sem toolkit) | `sa-setup` |
| Regras críticas | `<o que, violado, causa perda de dado, duplicidade ou falha em produção>` | `<fonte>` |

## Especificação

| Item | Valor |
|---|---|
| Formato da spec | `<kiro — .kiro/specs/<id>-<slug>/ | openspec — openspec/changes/<id>-<slug>/>` |
| Validação da spec | `<openspec validate <id>-<slug> --strict --no-interactive | só a revisão (sa-revisar.revisar)>` |
| REG com dados técnicos | `<não | sim>` |
| Telas | `<não | sim>` — sim: o quadro tem a raia Em prototipação, e o protótipo é aprovado com a ficha |
| Casos de uso | `<não | sim>` — sim: UC para o que o projeto já descreve em casos de uso; o novo, em HF |
| Documentação do legado | `<_reversa_sdd/ (Reversa) | não há>` — com a pasta: os agentes a leem como fonte do sistema de hoje, pelas regras do `reversa.md` da skill `sabia` |
| Glossário · ADRs | `<GL do DOORS | .sabia/glossario.md | não há>` · `<.sabia/adr/ | <outra pasta> | não há>` |

## Comandos

Base do backpressure em camadas: o trecho tocado a cada alteração, a suíte completa antes do MR e, quando o projeto
tem CI que um MCP lê, o pipeline do MR.

**CI:** `<não há | MCP <nome> — <tool> · como usar: <o que passar (job, branch ou commit) e o que ela devolve>>`

Com CI, os passos que precisam do resultado do pipeline (baseline, validar, revisão do MR, merge) o leem por esse MCP,
do jeito descrito aqui.

Uma coluna por módulo (os do `## Projeto`; um só módulo, uma coluna). Todo comando roda da raiz do repositório e leva o
módulo no próprio comando (`mvn -f backend/pom.xml …`, `npm --prefix frontend …`), sem `cd`. Baseline e suíte completa
rodam todas as colunas; o teste do trecho roda a coluna do módulo do arquivo alterado.

Com mais de um repositório, a coluna é `<repositório>` ou `<repositório>/<módulo>`, e o comando leva o caminho dele (`npm --prefix repos/frontend …`).
Baseline e suíte completa rodam as colunas dos repositórios que o item toca. Se o repositório está noutra pasta (a desta máquina, que o
`npx sabia equipe` mostra, ou a worktree da IA autopilot em `.sabia/local/wt/<id>`), troque o caminho no comando por ela.

| Ação | `<módulo>` |
|---|---|
| Dependências | `<comando que instala as dependências na pasta (ex.: npm --prefix frontend ci) | —>` |
| Compilar | `<comando>` |
| Testes | `<comando>` |
| Teste do trecho (`{alvo}`) | `<comando com {alvo}>` |
| Lint | `<comando | —>` |
| Cobertura (gate) | `<comando · mínimo>` |

## Verificação de aceite

| Item | `<módulo>` |
|---|---|
| Executar | `<comando, da raiz e sem cd | job + parâmetros>` |
| URL de teste | `<url — nunca a de produção | não se aplica>` |

A verificação (`sa-verificar.verificar`) exercita a aplicação direto, por curl ou navegador; o curl dela vale só para as
URLs de teste. Com mais de um módulo, quem chama a verificação sobe cada Executar em segundo plano, na ordem das
colunas, e espera cada URL responder.

## Sustentação

Trabalho sem mudança no repositório. O que muda código ou configuração é fatia ou bug.
As categorias são fixas no Sabiá, e o `sabia atualizar` as refaz: a equipe só escreve na coluna Exemplos do projeto.

| Categoria | Descrição | Exemplos do projeto |
|---|---|---|
| `AT` | atendimento: chamado ou pedido do cliente, como consulta, extração ou explicação | — |
| `IM` | implantação: preparar e acompanhar a subida de versão | — |
| `BD` | banco de dados: script de correção ou carga, conferência de base | — |
| `IN` | infra: ambiente, acesso, certificado, pedido a outra equipe | — |
| `OP` | operação: rotina de produção, reprocessar job, incidente sem mudança de código | — |
| `EX` | apoio a outros times: ajuda que não vira código deste projeto | — |

## ELM

<escrita pela `sa-elm.setup` — Itens de trabalho: sim | não · Requisitos: sim | não · pa · ET as-built · Tarefas ·
Manual no DOORS Next. Sem ELM, a seção sai inteira.>

## Desvios de toolkit

Num passo que aceita desvio, a skill de um toolkit assume o trabalho; o Sabiá continua dono da revisão, do
backpressure e do commit. O agente que roda o passo já tem o desvio no prompt, e a skill vai ao subagente do passo;
esta tabela vale na sessão sem agente.

| Passo | Toolkit | Para | Skill |
|---|---|---|---|
| `<id do passo>` | `<nome>` <versão> | <quando usar> | `<skill>` |
<nenhum — sem skill de toolkit com `passo`, ou nenhuma ligada>

## Tipos com skill de toolkit

Num tipo desviável do catálogo, a skill de um toolkit, com o fluxo e o template do tipo, escreve o artefato no passo
de desvio do tipo; o Sabiá continua dono do catálogo, da revisão e da aprovação. Estas tabelas são as que o gerador
imprime.

| Tipo | Skill | Fluxo e template | Toolkit | Passo de desvio |
|---|---|---|---|---|
| `<sigla>` | `.agents/skills/<skill>/SKILL.md` | `<fluxo>` <com o template `<template>`> <ou — (as references da skill)> | `<nome>` <versão> | `<id do passo>` |
<nenhum — sem toolkit com `tipos`>

| Item de critério de revisão | Tipo | Severidade | Verificação | Toolkit |
|---|---|---|---|---|
| `<id>` | `<sigla>` | <BLOQUEANTE · IMPORTANTE · SUGESTÃO> | <verificação> | `<nome>` <versão> |
<nenhum — sem toolkit com `criterios_revisao`>

## Regras aprendidas

As do repositório: valem para todas as equipes, e só mudam a pedido de uma pessoa, com o "sim". As da equipe no
modo kanban ficam aqui também: o sim no fim do item grava. As de cada equipe no modo scrum ficam
no `<planejamento>/regras-aprendidas.md` dela, gravadas pela curadoria da `sa-planejamento.retrospectiva`. O plano
respeita as duas, e o revisor as cobra como itens dos critérios de revisão; as de outra equipe não valem. A `sa-setup`
preserva esta seção ao regravar o arquivo. Uma por linha:
`- <regra> · origem <ft-nnn | at-nnn…> · AAAA-MM-DD`.

<!-- Nenhuma regra ainda. -->
