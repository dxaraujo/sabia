# Revisão da área desenvolvimento, plano, revisão, verificação, atendimento e pesquisa (Sabiá 3.0.3)

Nada foi editado no repositório (`git status` limpo no fim). Caminhos relativos a `/Users/dxaraujo/Pessoal/sabia/`. "Simulado" = confirmado chamando `cli/loop.mjs`, ou git, num projeto descartável no scratchpad. Os testes do repositório não foram rodados.

Abreviações: `cod/` = `fluxo/sa-desenvolver/codificar/passos/`; `enc/` = `fluxo/sa-desenvolver/encerrar/passos/`; `ini/` = `fluxo/sa-desenvolver/iniciar/passos/`; `regras` = `fluxo/sa-desenvolver/regras.md`.

## ALTA

**A1. O disjuntor para o `encerrar`, que é da pessoa. [decidir] (simulado)**
- Onde: `cli/loop.mjs:28-30`, `:353-354` e `:398`, contra `encerrar/encerrar.md:30` ("Em toda autonomia, o fluxo é da pessoa").
- Erro: num item da IA autopilot, o `encerrar` herda a autonomia e entra na conta.
  - Com o `paralelo` padrão (1) e a ft-002 com passo aberto, `loop iniciar ft-001 --fluxo sa-desenvolver.encerrar` sai com 3. `regras:57-58` manda parar: não dá para mergear A enquanto B roda.
  - O tempo do merge soma nas `horas`. Com 3h50 usadas, fechar `merge` deu "teto: horas", e `conferir` foi recusado depois do merge.
  - O `iniciar`, também com a pessoa, soma horas do mesmo jeito.
- Correção: (a) excluir `sa-desenvolver.encerrar` (e as horas do `iniciar`) de `noDisjuntor` e `contas`, ajustando a seção 8.4 do contrato e o `loop.schema.json:5`; ou (b) dizer em `encerrar.md` que ali o 3 não para o fluxo. A (b) sozinha não abre o passo.

**A2. Sem CI, a revisão do agente sai sempre AMBIENTE.**
- Onde: `cod/revisar.md:11-12`. O pedido leva critérios, pasta de trabalho e diff, mas não a saída do validar.
- Erro: `sa-revisar/revisar/passos/ci.md:14-16` depende dessa saída, e `revisar.md:53-54` diz que sem ela "o item fica AMBIENTE". Na IA autopilot, para com "precisa da pessoa".
- Correção: acrescentar em `cod/revisar.md:12` "e, sem CI ou com o MCP fora do ar, a saída do passo `validar` e o baseline".

**A3. Com ELM, a IA autopilot para entre o plano e a codificação por árvore suja.**
- Onde: `fluxo/sa-plano/plano/passos/seguir.md:19`: "grave as duas no Em aberto como `ELM a fazer: …`", sem commit.
- Erro: o último commit foi no `aprovar.md:19`. O `status.md` fica alterado, e `cod/preparar.md:10` e `:26` param com árvore suja. O passo equivalente `cod/avisar.md:15-16` diz "com commit e push".
- Correção: "…como `ELM a fazer: …`, com commit e push."

**A4. O modelo do `tasks.md` contradiz o passo da tarefa. [decidir]**
- Onde: `template/sa-plano/spec.md:253-254` e `:276-277` separam "1.1 Teste (vermelho)" de "1.2 Implementar (verde)".
- Erro: `cod/tarefa.md:6` e `:18-28` dão uma `N.M` por subagente, com vermelho e verde no mesmo ciclo e "Vermelho → corrija antes de devolver". `:42` relança e depois vai a `desvio`. A 1.1 termina vermelha por definição. O próprio template (`:283`) diz "uma tarefa = um comportamento".
- Correção: (a) juntar teste e implementação numa `N.M` nos dois modelos (e na `waves`, `:265`); ou (b) o passo lançar o grupo `N.` inteiro.

**A5. Achado `corrige` no plano vira parada da IA autopilot.**
- Onde: `fluxo/sa-plano/plano/passos/revisar.md:22` lista em Pare se "Achado `corrige` ou BLOQUEANTE aberto → volta ao passo `escrever`".
- Erro: `regras:46-49` diz que os outros Pare se param, "também quando a saída do Pare se volta a um passo". Lida à letra, a autopilot para no primeiro achado, e o teto de 2 reprovações nunca é alcançado. O mesmo vale para `plano/passos/aprovar.md:28` (arquivo da matriz faltando).
- Correção: tirar as duas linhas do Pare se; em `revisar.md:18` a Saída já cobre o caso. Em `aprovar.md`, mover para Saída.

## MÉDIA

**M1. Rede proibida onde o passo instala dependências.** `regras:54` ("Sem rede além do git da própria branch, das URLs de teste e das leituras…") contra `cod/preparar.md:12-13` e `cod/verificar.md:12` (linha Dependências, ex.: `npm ci`, em worktree nova). Correção: incluir "da linha Dependências dos Comandos" na exceção.

**M2. Baseline sem CI se perde. [decidir]**
- Manual: `codificar.md:7` leva o "terminei" direto a `validar`, sem passar por `preparar`. `cod/validar.md:13` compara com um baseline que não existe. Também pula `retrabalho` e `atualizar` (rebase).
- Retomada: `preparar.md:12` roda "antes de mexer", mas a branch já tem código. "Baseline anotado" (`:22`) não tem lugar no `status.md`, então o vermelho próprio pode entrar como herdado.
- Correção: definir onde anotar o baseline e colhê-lo antes da codificação manual, ou medi-lo em `origin/<branch_base>`.

**M3. O `3` do `loop iniciar` não é só `paralelo` (simulado em parte).** `regras:57-58` contra `cli/loop.mjs:341-346`: o teto `tentativas` só sai pelo `iniciar`, e tentativa já com teto também devolve 3. Lido como `paralelo`, pararia sem Retomar nem push. Correção: "No `loop iniciar`, o 3 é o `paralelo` ou o teto: siga a mensagem; no teto, pare como na Parada."

**M4. Retomada presa depois de teto no `replanejar`. [decidir] (simulado)** `regras:61-63` manda retomar pelo `codificar` com `--retomar`. Ao voltar ao `sa-plano.replanejar`, `loop.mjs:341` acha o teto antigo e devolve 3 de novo. Correção: ignorar teto anterior à última retomada, ou retomar no fluxo em que o item parou.

**M5. A volta da virada não ganha tentativa nova (simulado).** `ini/atribuicao.md:11` afirma que ganha. A última saída de `iniciar.seguir` vai para `→ sa-plano.plano`, não para `fim`, e `loop.mjs:338` mantém a tentativa 1. Se havia teto, sai com 3. Correção: "na volta da virada, leva também `--retomar`".

**M6. A linha Execução não tem commit onde entrar. [decidir]** `enc/archive.md:19` diz "no mesmo commit do archive". No Kiro não há esse commit (`sa-especificar/archive/passos/arquivar.md:12`). No OpenSpec, ele já foi feito quando o archive devolve, e `arquivar.md` não cita a Execução. Depois, `enc/worktree.md:16` apaga o loop. A retrospectiva lê essa linha (`sa-planejamento/retrospectiva/passos/dados.md:14`). Correção: gravar antes do archive, ou num commit próprio pelo passo `gravar`.

**M7. `desvio` sem saída quando só restam tarefas bloqueadas.** `codificar.md:11`. `cod/desvio.md:15-16` bloqueia "só essa tarefa", mas não há chave para quando ela é a última. `banco` tem (`codificar.md:12`). Correção: chave `"só restam tarefas bloqueadas pelo Em aberto": "fim"` e o Pare se correspondente.

**M8. BLOQUEANTE com destino `volta-spec` não tem caminho. [decidir]**
- Código: `cod/revisar.md:18` e `:25`, sem chave em `codificar.md:16`.
- Plano: `plano/passos/revisar.md:13` e `:22` voltam a `escrever`, que não pode mudar o texto aprovado. Fica em volta até o disjuntor, ou sem fim na supervisionada.
- Correção: uma chave `fim`, "BLOQUEANTE que depende do especificador ou do P.O.", nos dois.

**M9. O retrabalho ignora `volta-plano` e `volta-spec` do MR.** `cod/retrabalho.md:21` diz "Os outros destinos já saíram na triagem do revisor". `sa-revisar/mr/passos/veredito.md:16-17` os deixa como thread para o autor, que replaneja ou registra o Em aberto. Correção: tratar os dois no passo e criar a saída `volta-plano` → `→ sa-plano.replanejar`.

**M10. A Fase `retrabalho` não dura até o MR. [decidir]** `cod/retrabalho.md:17` diz que ela fica até o passo `mr`. `cod/revisar.md:10` grava `revisando` e `cod/verificar.md:10`, `verificando`. No quadro, o item volta de "MR em revisão" para "Em andamento" (`cli/status.mjs:51`). Correção: a mesma ressalva do `cod/tarefa.md:12` nos dois passos, ou corrigir a frase do retrabalho.

**M11. `preparar` falha com branch não publicada (simulado).** `ini/push.md:16` e `:24` deixam seguir só com a branch local. `cod/preparar.md:10` exige `git pull --ff-only`. Com `git switch -c … origin/<branch_base>` (`ini/branch.md:16`), o upstream é a branch base: o pull vem dela, ou falha quando as duas divergem. Sem remoto, não há de onde puxar. Correção: "com a branch publicada, `git pull --ff-only origin <branch>`".

**M12. O revisor do MR não tem a spec à mão.** `sa-revisar/revisar/passos/escopo.md:20` manda ler a pasta da spec, e `revisar.md:33-34` supõe a branch na raiz ou numa worktree. `sa-revisar/mr/passos/ler.md:17` faz só `fetch`, sem checkout. Correção: em `escopo.md`, no apoio ao `sa-revisar.mr`, ler spec e arquivos por `git show origin/<branch>:<caminho>`.

**M13. Revisão humana na máquina do autor. [decidir] (primeira parte simulada)** `sa-verificar/revisao-humana/passos/branch.md:12` usa `git checkout -B`.
- Com a worktree da IA autopilot ainda de pé (só sai no encerrar), o git recusa: "already used by worktree". Não há saída para isso.
- Sem worktree, o `-B` descarta commits locais não publicados do autor.
- Correção: usar a worktree quando existir, e parar se houver commit local à frente do remoto.

**M14. O prompt do agente nega o que a trava permite.** `skills/sa-setup/assets/agents/sa-desenvolvedor.md:39` ("você não revisa o próprio") contra `fluxo/travas.json:6` e `sa-revisar/mr/mr.md:19`. Correção: "Revisar um MR → `sa-revisar.mr` (o recomendado é o de outra pessoa; o próprio autor pode, com o aviso)".

**M15. Comandos proibidos no prompt e exigidos pelos passos. [decidir]** `sa-desenvolvedor.md:51-53` e `sa-especificador.md:47-49` proíbem `git restore` e push com `--delete`.
- `fluxo/commit-na-branch-base.md:56` manda `git restore --staged`.
- `enc/conferir.md:12`, `cod/mr.md:25` e `plano/passos/aprovar.md:13` mandam apagar branch já publicada.
- Correção: ressalvar `git restore --staged` e a remoção da própria branch com o "sim", ou trocar os passos.

**M16. Parada que volta a um passo não aparece como "parado".** `regras:48-49` para nesses casos, mas `paradaDoLoop` (`cli/loop.mjs:177-182`) e `painel/passos/execucao.md:14` só reconhecem teto ou saída `fim`. Exemplos: `tarefa` ("teste que parece errado") e `pesquisa` (pistas). [decidir]: chave própria com destino `fim` para a IA autopilot, ou outra marca no loop.

## BAIXA

- **B1.** `ini/push.md:12` faz commit do `status.md` e do `.config.kiro`, mas não do `.openspec.yaml` criado em `ini/pasta.md:20`. Acrescentar.
- **B2.** `fluxo/commit-na-branch-base.md:60`: a chave `id no commit` não existe; é `id_no_commit` (`schemas/acordos.schema.json:69`).
- **B3.** `sa-atender/atender/atender.md:6` não tem chave para pedido em texto ou id inexistente, que `:26-27` manda ao `registrar`. O caso 1 de `fluxo/entrada.md:24` cadastra antes, sem confirmar a categoria. Acrescentar `"pedido em texto, ou id que não existe": "registrar"`.
- **B4.** `sa-revisar/mr/passos/entrega.md:10` diz que o `gitlabpr` "só lê", mas `cod/mr.md:19` e `enc/merge.md:11` criam e mergeiam por ele. `revisao-humana/passos/entrega.md:10-11` supõe que ele comenta. Dizer só o que ele não faz (comentar, aprovar), depois de conferir no MCP.
- **B5.** `sa-pesquisar/pesquisar/passos/investigar.md:17` manda usar `javap` e `-sources.jar`. `pesquisar.md:32-34` e `sa-desenvolvedor.md:77` limitam o shell a git em leitura, `grep` e `ls`. [decidir]
- **B6.** `enc/merge.md:10`: "Com auto-merge… não pergunte", contra a trava `sim-da-pessoa` (`travas.json:4`). [decidir]
- **B7.** Manual sem chave de espera: `cod/tarefa.md:48` e `cod/validar.md:21-22` esperam o "terminei", mas `codificar.md:10` e `:15` não têm saída `fim`. A seção 8.5 do contrato pede uma chave por parada.
- **B8.** Trivial × replanejar: `codificar.md:11` e `:16` mandam ao `sa-plano.replanejar`, que devolve a trivial ao `codificar` (`replanejar.md:24`). Nenhum passo diz como trocar a trilha, embora `status.md:13` do template preveja o desvio `trilha`. [decidir]
- **B9.** `cod/avisar.md:21-23` oferece o merge sem aprovação, mas `codificar.md:21` só tem a chave "MR já aprovado e CI verde".
- **B10.** `enc/ler-mr.md:15` grava o Retomar no `status.md`, que está na branch `<id>`. O encerrar tem `branch: nao` e, na IA autopilot, roda na branch base, "nunca na worktree" (`encerrar.md:30-31`). O retrabalho já lê o conflito no MR: tirar a gravação.
- **B11.** `ini/branch.md:16-17` não prevê a branch local já existente, caso aceito por `iniciar.md:27` (parou antes do push). `git switch -c` e `worktree add -b` falham.
- **B12.** `cod/retrabalho.md:17` e `:25-27` alteram `status.md` e `tasks.md` e depois fazem rebase, sem commit entre eles. O git recusa com alteração na árvore (simulado). Acrescentar o commit.
- **B13.** `revisao-humana/passos/cenarios.md:12` não sobe os módulos antes de lançar a verificação. `verificar/passos/ambiente.md:12-13` deixa ⚠️ com dois ou mais. O `sabia.md:117` gerado atribui isso a quem chama.
- **B14.** Comandos com `<id>` no lugar da branch: `cod/atualizar.md:19`, `regras:27`, `mr/passos/ler.md:17`, `mr/passos/criterios-revisao.md:11`, `escopo.md:20` e `revisao-humana/passos/branch.md:12`. A branch é `<prefixo><id>-<slug>` (`ini/assumir.md:39`). Trocar por `<branch>`.

## O que foi lido e conferido
- **Lido por inteiro:** todos os fluxos, passos e regras das seis skills; `entrada.md`, `cadastro.md`, `commit-na-branch-base.md`, `travas.json`; os quatro templates; `skills/sa-setup/assets/agents/*`; `loop.schema.json`; `cli/loop.mjs`; seções 7, 8 e 9 do contrato.
- **Lido em parte, como alvo:** `sa-especificar.archive`, trechos de `sa-status`, `cli/status.mjs`, `acordos.schema.json`, `skills/sabia/SKILL.md` e o steering `sabia.md`.
- **Por script, sem achado na área:** travas citadas, destinos de `saidas`, fluxos em `chama`, existência dos arquivos de passo, referências `skill.fluxo[.passo]` e menções "passo `x`".

## O que não deu para conferir
- As ferramentas reais do MCP `gitlabpr` (afeta B4) e o comportamento do GitLab.
- O `openspec` e os agentes rodando no Kiro ou no opencode. A simulação da autopilot foi por leitura, salvo os pontos marcados.
- O prompt final gerado para cada agente (vi só a fonte) e os passos da `sa-elm`, fora da área.
