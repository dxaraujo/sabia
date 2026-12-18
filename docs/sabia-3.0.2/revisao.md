# Sabiá 3.0.2 — revisão do desenho antes da implementação

Revisão de 18/12/2026 dos fluxos, passos, templates, skills, schemas, README e CLI contra o desenho dos 2 agentes, do
fluxo único de desenvolvimento e do `loop-<id>.json`. Cada achado tem a proposta; os marcados **[decidir]** pedem a
escolha de quem mantém o Sabiá. As decisões tomadas estão na seção 7 e valem sobre o texto das seções anteriores.

## 1. O desenho

1. **Dois agentes:** `sa-desenvolvedor` e `sa-especificador`. Saem `sa-autopilot`, `sa-pesquisador`, `sa-revisor` e
   `sa-verificador`. Pesquisa, revisão, verificação e a tarefa de código rodam num subagente de contexto novo, que é uma
   cópia do agente principal com a skill do papel (`sa-pesquisar.pesquisar`, `sa-revisar.revisar`,
   `sa-verificar.verificar`, `sa-desenvolver.codificar.tarefa`). Só a sessão principal lança subagente; o subagente
   nunca lança outro.
2. **Fluxo único** de desenvolvimento para IA supervisionada, IA autopilot e manual. Muda só onde se trabalha (branch
   atual ou worktree `.sabia/local/wt/<id>`) e quem decide (a pessoa, ou a recomendação registrada em Desvios com a
   parada "precisa da pessoa"). Sai o fluxo `sa-desenvolver.autopilot`. Um item por sessão.
3. **`.sabia/local/loop-<id>.json`** em toda autonomia, gravado só pelo CLI (`npx sabia loop registrar`, lido por
   `npx sabia loop mostrar`), com o vocabulário que já existe: `status` do `backlog.md`, `fase` do `status.md`, ids de
   fluxo e passo, chaves de `saidas` e os fechos do revisor e do verificador. Durações e contagens são calculadas.
4. **Disjuntor** do `acordos.json`: `tentativas`, `horas` e `reprovacoes` (novo, padrão 2). Sai o `paralelo`.

## 2. Arquitetura dos agentes

| # | Achado | Proposta |
|---|---|---|
| A1 | O validador exige que o `dono` de cada fluxo seja um agente do `perfis.json` (`cli/compilar.mjs:198`), e o modo de chamada sai do dono (`modoChamada`, `:177`). `sa-pesquisar.pesquisar` é chamado pelos dois agentes. | O dono dos três fluxos de papel passa a ser o valor fixo `"subagente"`: roda na cópia de quem chama. O compilador mostra "(subagente)" e o gerador não exige agente. |
| A2 | Kiro e opencode usam o arquivo do próprio agente quando ele roda como subagente: a cópia herda a ferramenta de subagente e a escrita. | **[decidir]** (a) A regra vai no texto da skill do papel e no prompt; a sessão principal confere o `git status` antes e depois (revisão e pesquisa: nada muda; verificação: só o `CT.csv`). No opencode, o padrão `experimental.subagent_depth: 1` já impede o aninhamento. (b) O gerador grava um segundo arquivo técnico por agente, sem a ferramenta de subagente. Recomendo (a). |
| A3 | No opencode, o `sa-especificador` é `mode: primary` e já se lista como subagente de si mesmo (`perfis.json:40,57`): hoje a autopilot da especificação não roda no opencode. | Os dois agentes com `mode: all`. Corrige um defeito atual. |
| A4 | A skill `sa-pesquisar` não está na lista de nenhum dos agentes principais (`perfis.json:8-19, 42-52`), mas o plano, a Sustentação, o PRD, o detalhar, o fatiar e a entrevista a chamam. | As skills de papel (`sa-pesquisar`, `sa-revisar`, `sa-verificar`) entram nos dois agentes. |
| A5 | O Playwright só está no `sa-verificador` e no `sa-especificador` (`navegador.md:21,33`). | O Playwright passa ao `sa-desenvolvedor`. |
| A6 | Regras que hoje estão no prompt dos agentes removidos e são cobradas em testes: shell só leitura, "só o `CT.csv`", sem merge nem ELM, o bloco 🔎 do pesquisador, curl só nas URLs de teste. | Vão para o `SKILL.md` ou para o fluxo de cada papel. |
| A7 | Toolkits: os papéis `pesquisador`, `revisor` e `verificador` (`toolkit.schema.json:373-380`), os `criterios_revisao` (vão ao prompt do `sa-revisor`, `agentes.mjs:297`) e a `verificacao` (`:280`) perdem o destino e somem sem erro. O tipo `CT` exige o papel do dono de `sa-verificar.verificar.casos`. | O papel do toolkit passa a indicar a skill (o texto vai no `SKILL.md` compilado da skill do papel, não no prompt do agente). Os papéis continuam no schema do toolkit, com o mesmo nome. |
| A8 | Agente de toolkit num desvio de passo vira subagente (`agentes.mjs:355`), e o `batch-job` lança o `batch-step` (`agentes.mjs:337-345`). Com a tarefa já num subagente, seria aninhamento. | **[decidir]** O agente do toolkit passa a ser o subagente daquela tarefa (a sessão principal o lança no lugar da cópia), e o validador recusa `subagentes` em agente de toolkit. Quebra o toolkit que tiver subagentes. |
| A9 | Projetos existentes têm `agentes.sa-revisor`, `sa-verificador` e `sa-pesquisador` no `agentes.json` (gravados pelo `ligarSkill`); o gerador recusa chave de agente desconhecido (`agentes.mjs:387`). | Chaves obsoletas com aviso: o que tinham (skills, MCPs) passa ao `sa-desenvolvedor`; o `sa-autopilot` é descartado. |
| A10 | Nada apaga os agentes antigos: `tirarAgentesQueSairam` pula os `sa-*` (`sabia.mjs:1354`) e o `atualizar` não roda o gerador. | O gerador apaga `.kiro/agents/sa-{autopilot,pesquisador,revisor,verificador}.json` e os `.opencode/agents/*.md` iguais, se não foram alterados à mão (a mesma regra do ✎). |
| A11 | No Kiro V3, a chamada de ferramenta do subagente sem regra na sessão pai pede aprovação, e no headless é negada. | Fica para o disparo autônomo (fora da 3.1.0). Registrar como limite. |

## 3. Fluxo único de desenvolvimento

| # | Achado | Proposta |
|---|---|---|
| F1 | `entrada.md:56-58` para quando a branch está numa worktree ("espere a devolução do `sa-autopilot`"). A própria sessão da autopilot entra no `plano` e no `codificar` por passagem e pararia a si mesma. | Dentro da worktree `<id>`: siga. Fora dela: "`<id>` está na IA autopilot em `.sabia/local/wt/<id>`" e pare, salvo o `encerrar` (branch `nao`) e a pessoa que retoma depois de um "precisa da pessoa". |
| F2 | As regras de quem trabalha sem a pessoa estão no `briefing-autopilot.md`, que sai. | Vão para `fluxo/sa-desenvolver/regras.md`: seguir a recomendação e registrar em Desvios; no Pare se, gravar o Retomar, commit e push da branch e parar com "precisa da pessoa"; limites de push, rebase e MR; sem merge, sem ELM, sem gravar na branch base. `travas.json` (`sim-da-pessoa`) passa a apontar para elas. |
| F3 | `iniciar.seguir` leva a IA autopilot a `sa-desenvolver.autopilot`; `plano.seguir` não tem saída para a IA autopilot; `codificar.md:34` cita o pedido do `sa-autopilot`. | A IA autopilot segue as mesmas passagens que a supervisionada. `iniciar` cria o `loop-<id>.json` em toda autonomia. |
| F4 | Quem retoma o item parado: hoje o painel manda para `sa-desenvolver.autopilot` e o `sa-status.item` para `sa-desenvolver.codificar`. | A frase "autopilot `<id>`" (e a retomada comum) entra no `codificar` ou no `plano` pela Fase, abrindo uma tentativa nova. Sem o pedido da pessoa, um item parado não é relançado. |
| F5 | Retrabalho pelos comentários do MR na IA autopilot: o autopilot antigo só pegava item sem MR, e as conversas pedem o GitLab. | **[decidir]** A IA autopilot lê as conversas pelo `gitlabpr` e as transforma em tarefas `[R<n>]`; responder nas conversas fica para a pessoa. |
| F6 | A trilha trivial não tem `status.md`: a autonomia e a Fase ficariam só no loop, que é local. O autopilot antigo nunca pegava a trivial (`escolher.md:10`). | **[decidir]** IA autopilot só nas trilhas rápida e completo. Na trivial, IA supervisionada ou manual. |
| F7 | `codificar.avisar` → `encerrar` com "MR já aprovado": na IA autopilot o merge é da pessoa (`pr-lido-por-pessoa`). | Na IA autopilot, o fluxo termina no MR aberto, com o resumo (MR, Desvios, Em aberto, `cadastrar: …`) que o `autopilot.devolver` dava. |
| F8 | Ofertas do ELM no `plano.seguir` e no `codificar.avisar` na IA autopilot. | Não oferecer; anotar "ELM a fazer" (trava `elm-pela-sa-elm`) para o encerrar. |
| F9 | DDL (`codificar.banco`) na IA autopilot: o cadastro não grava sem a pessoa. | `cadastrar: sustentação BD · … · Bloqueia: tarefa N.M` em Em aberto e "precisa da pessoa". |
| F10 | Ferramenta sem subagente. | Pesquisa e tarefa: na própria sessão, registrado em Desvios. Revisão e verificação: "precisa da pessoa" (a trava `aceite-independente` proíbe fazer na mesma sessão). |
| F11 | `commit-na-branch-base` não roda de dentro de uma worktree (a branch base está aberta na raiz). | A IA autopilot nunca grava na branch base. O `encerrar` roda na raiz. |
| F12 | Volta da virada (o item volta a `elegivel` com a branch). | O mesmo `loop-<id>.json`, com uma tentativa nova do `iniciar`. A worktree removida é recriada no `iniciar.branch`. |
| F13 | Item em mais de um repositório: uma worktree e um MR por repositório. | `pasta` e `branch` do loop são as do principal; a tabela Repositórios do `status.md` guarda o resto. Um passo por passo do fluxo, não um por repositório. |
| F14 | Sessões paralelas: duas worktrees verificando disputam as URLs de teste e o `.sabia/local/logs/<módulo>.log`. | Log por item (`.sabia/local/logs/<id>/<módulo>.log`). Porta ocupada vira ⚠️ ambiente. |
| F15 | Trocar de autonomia depois do "precisa da pessoa": `regras.md:18` diz que não troca, `devolver.md:16` diz que pode seguir supervisionada. | A autonomia não troca. A pessoa resolve na worktree e manda "autopilot `<id>`". |
| F16 | A tarefa na IA supervisionada vai ou não para o subagente. | **[decidir]** Recomendo que vá, nos dois modos. O subagente devolve o desvio e a sessão principal pergunta. |

## 4. `loop-<id>.json`

| # | Achado | Proposta |
|---|---|---|
| L1 | `saida` só aceita uma chave de `saidas`, mas quase todo "Pare se" de passo não tem chave. Exemplos: `iniciar.branch`, `iniciar.pasta`, `codificar.preparar`, `codificar.atualizar`, `codificar.mr`, `codificar.revisar` (AMBIENTE), `encerrar.ler-mr` (Draft), `plano.ler`, `plano.delta`, `replanejar.aprovar`, `revisar.escopo`, `verificar.roteiro`, `pesquisar.escopo` e os `aprovar` sem a booleana. | **[decidir]** Cada Pare se ganha a sua chave → `fim` (ou o passo de volta) na definição do fluxo. O loop fica completo e o grafo também. É a mudança mais extensa. |
| L2 | `subagente` da tarefa seria `sa-desenvolver.codificar`, igual ao fluxo pai. | `sa-desenvolver.codificar.tarefa`. Agente de toolkit: o nome dele. |
| L3 | `tarefa` não cobre `[R<n>]`, as tarefas acrescentadas pelo `validar` e pelo `verificar` nem a trivial. | `"N.M"`, `"R<n>"` ou `null`. |
| L4 | Passos incluídos (`cadastro`, `gravar`) e chamadas na mesma sessão (`sa-elm.*`, `sa-especificar.archive`). | Ficam dentro do passo que os chama: só os fluxos do item (`iniciar`, `plano`, `replanejar`, `codificar`, `encerrar`) e os subagentes de papel entram no loop. |
| L5 | Quais fechos contam como reprovação, e se o disjuntor vale fora da IA autopilot. | Contam `ANALISE: AJUSTAR`, `VEREDITO: REVISAR` e `VERIFICACAO: REJEITADO`; `AMBIENTE` para o fluxo e não conta. Zeram `OK`, `APROVADO`, `ACEITO` e o novo pedido da pessoa. O disjuntor só vale na IA autopilot; nos outros modos, o loop registra e não para. |
| L6 | Horas. | Soma de `fim − inicio` dos passos, nunca o tempo corrido (a espera do MR, da DDL ou da pessoa não conta). |
| L7 | Sessão que caiu deixa um passo com `fim: null`. | A tentativa nova não fecha o passo antigo; as horas contam só os passos fechados, e o `loop mostrar` aponta o passo interrompido. |
| L8 | "Devolvido" sai do vocabulário e colide com "devolver ao backlog" da `sa-status.situacao`. | O painel mostra "parado em `<fluxo>.<passo>`: `<saída ou teto>`". Sem palavra nova. |
| L9 | O `encerrar.worktree` apaga o loop e a retrospectiva perde os itens. | **[decidir]** O loop fica depois do encerrar (a limpeza é da pessoa, ou do `npx sabia loop limpar`). A retrospectiva lê os da máquina de quem conduz. |
| L10 | Validação: as skills compiladas não trazem o JSON dos fluxos. | O CLI valida contra o framework do pacote da versão instalada (`frameworkDoProjeto`), com os overrides do projeto (`resolverFluxo`). Dentro da worktree, grava na raiz (`raizDoPerfil`). |
| L11 | Especificação: a IA autopilot da `sa-especificar.elm` edita num subagente e a pessoa aprova; não há Fase nem worktree (o `elm/` vai na branch base). | **[decidir]** Entra no mesmo loop com `fluxo: "sa-especificar.elm"`, `fase: "—"`, o `status` do backlog e o subagente `sa-especificar.elm.editar`. A worktree não se aplica. |
| L12 | Sustentação (`sa-atender`) não tem autonomia, branch nem `status.md`. | Fora do loop na 3.1.0. A pesquisa dela passa à cópia com a skill do papel. |

## 5. Divergências que já existem

| # | Onde | O quê |
|---|---|---|
| D1 | `codificar/passos/retrabalho.md:17` e `tarefa.md:10` | A Fase `retrabalho` é trocada por `implementando` na primeira tarefa. |
| D2 | `codificar.md:32-35` | A retomada só aceita Fase `implementando` ou `retrabalho`; parada em `revisando` ou `verificando` cai em "não é deste fluxo". |
| D3 | `codificar/codificar.md:16` | O passo `revisar` não tem saída para `VEREDITO: AMBIENTE`, e o `verificar` tem. |
| D4 | `template/sa-desenvolver/status.md:40` | O Tipo de Desvio aceita só `plano · trilha · disjuntor · atribuição`, e outros passos gravam tipos fora da lista. |
| D5 | `template/sa-desenvolver/status.md:28` | O Estado da tabela Repositórios tem `— \| aberto`, e o `archive` grava `mesclado`. |
| D6 | `template/sa-desenvolver/status.md:64-66` | A lista "Gravado por" do Retomar está incompleta. |
| D7 | `fluxo/sa-especificar/archive/archive.md:7` | Falta a saída "Kiro: nada se move → `publicar`" que o passo `arquivar` usa. |
| D8 | `fluxo/sa-pesquisar/pesquisar/pesquisar.md` | Sem passo `entrada`, e a lista de quem chama não tem a `sa-refinar.detalhar`. |
| D9 | `sa-prd/mudanca/passos/fatias.md:12` | Manda a fatia `nova` à `sa-refinar.ajustar`, que só aceita `aceita` e `elegivel`. |
| D10 | `skills/*/SKILL.md` (descrições) | `sa-especificar` e `sa-prd` listam tipos de requisito incompletos; `sa-revisar` diz que o autor não revisa o próprio MR; `sa-refinar` diz que a ficha é aprovada pelo P.O. |
| D11 | `skills/*/SKILL.md` | `version: "2.1.37"` contra o `3.0.1` do `plugin.json`. |
| D12 | `fluxo/sa-setup/regras.md:26` e `configurar/passos/commit.md:11` | Ainda citam o `.gitattributes`, que nenhum passo grava mais. |
| D13 | `README.md:254` e `configurar/passos/pre-checagem.md:18` | O `uv` "para os scripts da `sa-status`" e "gera os agentes": a `sa-status` não tem mais scripts, e o gerador é o Node. O `uv` fica pela transcrição da `sa-especificar`. |
| D14 | `skills/sa-setup/references/wizard.md` (W9) | O cartão final não tem a linha do perfil que o `proximo.md` manda dizer. |
| D15 | `fluxo/sa-status/fechar-sessao/fechar-sessao.md:18` | "É o único fluxo da skill que grava"; também gravam o `perfil`, a `situacao` e o `comentar`. |
| D16 | `fluxo/sa-status/painel/passos/branches-e-status.md:10` | O dono da branch é o autor do primeiro commit (identidade do git), não o `usuario`. |
| D17 | `fluxo/sa-setup/configurar/passos/gitlab.md:14`, `sa-revisar/mr/passos/revisor.md:6` | A identidade ainda é "o usuário do GitLab da sessão", sem o perfil. |
| D18 | `fluxo/sa-setup/configurar/passos/perfis.md`, `regras-perfis.md`, `wizard.md` W6 | "Perfil" do agente e perfil da pessoa com o mesmo nome. **[decidir]** renomear os passos para `agentes-cartoes` e `regras-agentes`. |
| D19 | `README.md:140`, `skills/sabia/references/varias-equipes.md:23` | A ordem da equipe ativa omite "a única do projeto". |
| D20 | `fluxo/sa-elm/.../pontos.md:42` contra `regras-perfis.md:24` | "No autopilot, vale a sugestão da tabela" contra o ELM bloqueado no autopilot. |
| D21 | `skills/sabia/SKILL.md:118` contra `:121` | "Vários itens em sequência ou em paralelo" contra "não existe lote". |

## 6. O que muda, por área

- **Fluxos:** `fluxo/sa-desenvolver/` (`regras.md`, `iniciar`, `codificar`, `encerrar`; sai `autopilot/`), `fluxo/sa-plano/`,
  `fluxo/entrada.md`, `fluxo/commit-na-branch-base.md`, `fluxo/cadastro.md`, `fluxo/travas.json`, os donos de
  `sa-pesquisar.pesquisar`, `sa-revisar.revisar` e `sa-verificar.verificar` (com `evidencia.md:13`, "um subagente por
  eixo", que sai), `sa-verificar.revisao-humana`, `sa-especificar.elm` (`editar`), as citações do `sa-pesquisador` em
  `sa-refinar`, `sa-prd`, `sa-entrevistar` e `sa-atender`, `sa-status` (`painel.autopilot`, `item`, `minha-proxima`,
  `pendencias`, `situacao`, `perfil`, `fechar-sessao`), `sa-planejamento` (`inicial.acordos`, `retrospectiva.dados`),
  `sa-setup.configurar` (`perfis`, `regras-perfis`, `autonomia`, `agentes`, `conferir`, `toolkits`, `formato-spec`,
  `especificacao`, `verificacao`, `navegador`).
- **Templates:** saem `sa-desenvolver/loop.md` e `briefing-autopilot.md`; mudam `sa-desenvolver/status.md` e `pr.md`,
  `sa-planejamento/acordos.md`, `requisitos/template-ct.md`, `sa-refinar/ficha.md`.
- **Skills e assets:** `perfis.json`; saem `sa-autopilot.md`, `sa-pesquisador.md`, `sa-revisor.md`, `sa-verificador.md`;
  mudam `sa-desenvolvedor.md`, `sa-especificador.md`, `steering/sabia.md`, `references/wizard.md`, `agentes.md`,
  `harness-kiro.md`, `harness-opencode.md`, `toolkits.md`; as descrições de `sa-desenvolver`, `sa-plano`, `sa-pesquisar`,
  `sa-revisar`, `sa-verificar`, `sa-status`, `sa-planejamento`; `skills/sabia/SKILL.md` e `references/passos.md`,
  `varios-repositorios.md`.
- **Schemas:** novo `loop.schema.json`; `acordos.schema.json` (`reprovacoes`, sai `paralelo`); `toolkit.schema.json`
  (texto dos papéis).
- **CLI:** `compilar.mjs` (`PAPEIS_DO_AGENTE`, `modoChamada`, validação do dono), `agentes.mjs` (gerador, remoção dos
  agentes antigos, chaves obsoletas, `CHAMADA`, papéis de toolkit), `sabia.mjs` (`loop registrar|mostrar`, `ligarSkill`,
  dica do perfil), `status.mjs` (leitura do loop), `passo.mjs` (caso `autopilot`), `telas.mjs` (disjuntor), um módulo
  novo `loop.mjs`, `package.json` e os testes de `agentes`, `compilar`, `prova`, `sabia` e `passo`.
- **Documentos:** `README.md` (seções Agentes e Autonomia de trabalho, "6 agentes", o mapeamento dos papéis de toolkit),
  `plugin.json` (descrição com "5 agentes").

## 7. Decisões (18/12/2026)

| Ponto | Decisão |
|---|---|
| A2 — impedir o subagente de lançar outro | Em aberto: falta decidir se entra uma trava no `fluxo/travas.json`. |
| A8 — agentes de toolkit | Saem. Só o `spring-batch` e o `spring-batch-pab` têm um (`spring-batch-job`, sem subagentes); os 21 `ecc-*`, o `java` e o `iara` não têm. A skill do toolkit passa a ir para o subagente da tarefa. |
| L1 — paradas no loop | Sim: cada Pare se ganha a sua chave na definição do fluxo. |
| F6 — trilha trivial | A IA autopilot vale também na trivial. Sem `status.md`, a autonomia e a Fase da trivial ficam no `loop-<id>.json`. |
| F5 — retrabalho na IA autopilot | Em aberto. |
| L9 — o loop depois do encerrar | Em aberto. |
| L11 — especificação | Dois autopilots diferentes, cada um do seu agente, com os seus fluxos e as suas regras: o do `sa-desenvolvedor` (desenvolvimento) e o do `sa-especificador` (especificação). |
| D18 — "perfil" com dois sentidos | Renomear os passos da `sa-setup.configurar` (`perfis`, `regras-perfis`). |
| F16 — tarefa no subagente na IA supervisionada | Sim, nos dois modos. |
| Itens por vez | Mais de um: o `paralelo` fica no `disjuntor`, e a pessoa pode começar dois itens ao mesmo tempo. Item 2 da seção 1 e o achado sobre o `paralelo` ficam revogados. |
| Versão | A 3.0.1 fecha com o perfil e a saída dos créditos. O desenho deste documento vai na 3.0.2. |
