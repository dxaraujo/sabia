# 3.9.4, entregas 4 e 5: os passos (itens 9, 10, 11, 21, 22, a verificação reforçada nos fluxos, e 23 a 28)

Itens de `docs/planejamento-da-migracao.md` (PM): 9, 10, 11 ("Os marcos"), 21, 22 ("As conferências"), 23 a 28 ("O acompanhamento", "O
relatório para a direção"), mais o pendente do `docs/RETOMAR-3.9.4.md` (`sa-revisar`/`sa-verificar` lendo `verificacao: reforçada`, item 14
passo 4 de `docs/plano-3.9.4-entrega-2.md`) e os riscos do `risk_register.md` no portão da última release. Fatos em
`docs/plano-3.9.4-entregas-4-e-5-perguntas.md` (PERG); decisões em `docs/plano-3.9.4-decisoes.md` (DEC: "Entregas 4 e 5" e as gerais).
Levantamento na branch `v3.9.4` depois da entrega 3 (`063ac660`). Só levantamento: nenhum código mudou.

Para cada item: (a) o que já existe, arquivo:linha; (b) o que falta; (c) os passos, um commit cada, com o teste que prova.

## Entrega 4, os marcos

### Item 9. A release como marco (frase, Prova, Pré-requisitos, Portão, Fonte)

**(a)** Já existe:
- O rascunho lê só Release, Dentro de e Objetivos (`cli/acoes/projeto-do-rascunho/rascunho.mjs:18`; template
  `template/sa-planejamento/projeto.md:9`). A frase "o operador consegue X" já cabe nos Objetivos (PERG, item 9).
- O `montarRoadmap` escreve Dentro de, Objetivos, Depende de (das precedências dos itens) e Concluída em vazia
  (`cli/acoes/projeto-do-rascunho/plano.mjs:49-60`, a `secao` em `:56-59`); é chamado em `cli/acoes/projeto-do-rascunho.mjs:63`.
- O `lerRoadmap` lê Dentro de, Depende de, Objetivos, Início, Fim, Concluída em; campo desconhecido é ignorado
  (`cli/projeto/releases.mjs:30-45`). Teste em `cli/calculo/roadmap.test.mjs`.
- Sem limite de releases na migração: já no fluxo (`fluxo/sa-planejamento/projeto/passos/releases.md:10`, entrega 2, `e99a6cd1`).
  "Um épico pode ter fatias em mais de uma release": `releases.md:11` e `releasesDosItens` (`releases.mjs:77-86`). Nada a fazer.
- Os cenários de cada fatia na montagem: `daFatiaMigrada` → `cenarios` (`cli/acoes/projeto-do-rascunho/arquivos.mjs:45-52`, via
  `cenariosDasRegras`, `:32`); o `@meta` sai da conta como em `tamanhoPorCenarios` (`cli/migracao/fatias.mjs:7-9`).
- Os riscos vivos: `lerAlvo` → `riscos: [{ id, texto, grau, dono }]`, sem os de Status encerrado/fechado (`cli/migracao/alvo.mjs:83`,
  `:101`). Mas "aceito" passa (só `encerrado|fechado` sai), e a DEC quer só os abertos e em mitigação.
- O `cutover_plan.md`: só os passos são lidos (`virada`, `cutover`, `alvo.mjs:103-104`); os "Pré-requisitos" (lista `- [ ]`) e os
  "Critérios de go / no-go" (Go/No-go em sublistas) não (modelo: `reversa-strategist/references/templates/cutover_plan.md:18-21`, `:46-52`).
- O `epico.mjs:9` já diz "Os riscos não entram (vão ao portão da última release)".

**(b)** Falta:
- Ler do `cutover_plan.md` os Pré-requisitos e o Go / No-go; filtrar os riscos por Status `aberto` e `mitigando` (DEC "Entregas 4 e 5").
- O `roadmap.md` com as linhas Prova, Pré-requisitos, Portão e Fonte (PM:190), na migração com `migration/`:
  - Prova: o total de cenários das fatias da release (sem `@meta`), "N cenários de parity_tests/"; na última, também "a suíte inteira
    passando, o lote de paridade, a homologação com usuários e a troca" (PM:88).
  - Pré-requisitos: nas que não são a última, as releases de que ela depende (o Depende de já calculado); na última, os do
    `cutover_plan.md` (DEC).
  - Portão: nas que não são a última, "os cenários da release passando"; na última, o Go / No-go do `cutover_plan.md` e os riscos
    abertos e em mitigação do `risk_register.md` (DEC).
  - Fonte: o arquivo de cada parte (PERG:62-63, nomes ajustáveis, PM:187).
  - "A última": a última release de topo na ordem do roadmap (o `releases.md:10`: "a última é sempre a virada").
- O `lerRoadmap` passar a ler as quatro linhas (para a tela e a planilha, entrega 5, e para não as perder), com "sem esse campo" no
  projeto antigo; o rascunho não ganha coluna (o CLI calcula; o agente ajusta no `roadmap.md` depois, como os Objetivos).

**(c)** Passos:
1. `cli/migracao/alvo.mjs`: `lerAlvo` dá `prerequisitos: [texto]` (a lista da seção "Pré-requisitos" do `cutover_plan.md`) e `gonogo:
   { go: [texto], nogo: [texto] }` (seção "Critérios de go / no-go"); os riscos ganham `status` (o campo Status) e `vivos` passa a
   excluir também `aceito`. Teste em `cli/migracao/mapa.test.mjs` (o de `lerAlvo`, `:62`), com um risco aceito que sai e um mitigando
   que fica. Conferir antes que nenhum uso de `riscos` (o `textoDoAlvo`, `alvo.mjs:158`) espera o aceito.
2. `cli/projeto/releases.mjs`: `lerRoadmap` lê `prova`, `prerequisitos`, `portao` e `fonte` (texto, `null` sem a linha). Teste em
   `cli/calculo/roadmap.test.mjs`.
3. `cli/acoes/projeto-do-rascunho/plano.mjs`: `montarRoadmap` recebe os cenários por fatia e o alvo (`c.migracao.alvo`) e, só com
   `c.migracao.epicos`, escreve Prova, Pré-requisitos, Portão e Fonte pelas regras de (b). Função pura nova `marcoDaRelease({ release,
   ultima, cenarios, depende, alvo })` no mesmo arquivo (um uso só: não vira módulo). Teste em `cli/acoes/projeto-do-rascunho.test.mjs`
   (a migração do exemplo: duas releases, a primeira com "N cenários" e o portão dos cenários, a última com o go/no-go e o risco).
   Sem `migration/`, o `roadmap.md` igual ao de hoje (o teste que já existe não muda).
4. Template `template/sa-planejamento/projeto.md` (o que a gravação faz, perto de `:101`) e o fluxo `releases.md` (passo 1): a frase
   nos Objetivos ("o operador consegue X de ponta a ponta") e as quatro linhas que a gravação escreve. Só texto; os testes de
   compilação dos fluxos na suíte.

### Item 10. A ordem pelo fluxo do sistema novo

**(a)** Já existe:
- `lerAlvo` dá `telas: [{ nome, origem, transicoes }]` (`cli/migracao/alvo.mjs:76-81`); o `textoDoAlvo` mostra as telas sem as
  transições (`alvo.mjs:158`, "Telas com leiaute": só nome e origem). Nenhum outro uso de `transicoes` no CLI.
- O `handoff.md` não tem ordem por contexto (só "bottom-up", `reversa-migrate/references/templates/handoff.md:77`) e o
  `target_domain_model.md` não tem campo de dependência (PERG, item 10); a ordem padrão do Sabiá já é a do handoff
  (`fluxo/sa-planejamento/projeto/passos/itens.md:47-48`).
- A ordem é proposta do agente e decisão de quem tem `produto` (`releases.md:10-19`); o CLI já confere que quem o item espera não está
  numa release depois (`releases.md:11-12`; `dependeDasReleases` em `plano.mjs:55`).

**(b)** Falta: o agente ver as transições (hoje o comando as lê e não mostra) e a regra escrita no fluxo `releases.md` (as três fontes
do PM:89-92, com o caminho sem fonte: propõe e pergunta a quem tem `produto`, dizendo que não achou). Nada no cálculo.

**(c)** Passos:
1. `textoDoAlvo` (`alvo.mjs:158`): a linha da tela ganha `→ <transições>` quando há. Teste em `cli/migracao/mapa.test.mjs` (`:61`,
   o `textoDoAlvo`), com a fixture de `target_screens.md` ganhando uma "Transições de saída" se ainda não tem.
2. Fluxo `fluxo/sa-planejamento/projeto/passos/releases.md`, passo 1: na migração, a ordem das releases sai das transições das telas
   (`npx sabia reversa migracao`, Telas), depois da ordem de construção do `handoff.md` e das dependências de dados do
   `target_domain_model.md`; sem fonte, propõe e pergunta a quem tem `produto`, dizendo que não achou. Só texto (suíte).

### Item 11. Os outros dados da release (a estratégia, a release que só fecha com o fluxo inteiro)

**(a)** Já existe:
- A Prova e o Portão: item 9 acima.
- O `migration_strategy.md` não é lido nem está em `AGENTES` (`alvo.mjs:11`; o `grep migration_strategy` em `cli/migracao/alvo.mjs`
  dá 0; a PERG:52 diz que está: não está). Modelo: Estratégias A/B/C com Prós/Contras (`migration_strategy.md:17-26`),
  "Recomendação do Strategist" (`:43-45`), "Decisão humana › Estratégia escolhida" (`:51-55`).
- As fatias da troca já saem dos passos do `cutover_plan.md` (`fatiasDaTroca`, `alvo.mjs:112-115`). Quantas releases a troca leva é
  proposta do agente com o ok de quem tem `produto`, citando a estratégia na Fonte (PERG, item 11).

**(b)** Falta: ler a estratégia escolhida (nome e Contras) e mostrá-la ao agente; sem a "Decisão humana" preenchida, a recomendação,
marcada como proposta. A Fonte da release da troca cita a estratégia (`migration_strategy.md › Estratégia escolhida`).

**(c)** Passos:
1. `alvo.mjs`: `AGENTES` ganha `"migration_strategy.md": "Strategist"`; `lerAlvo` dá `estrategia: { nome, escolhida: bool, contras: [texto] }
   | null` (a escolhida pela letra da "Decisão humana"; sem ela, a da "Recomendação", `escolhida: false`). `textoDoAlvo` mostra
   "Estratégia: <nome> (escolhida | recomendada, a confirmar com quem tem produto)" e os Contras. Teste em `cli/migracao/mapa.test.mjs`
   (as duas formas e o arquivo que falta em `faltam`). Atenção: o `faltam` novo muda a saída do `reversa migracao` nos testes que
   contam os arquivos que faltam (procurar `Não há, e quem faz` em `migracao/*.test.mjs`).
2. `montarRoadmap` (passo 3 do item 9): a Fonte da última release diz também `migration_strategy.md › <nome>`. Teste no mesmo
   `projeto-do-rascunho.test.mjs`.
3. Fluxo `releases.md`, passo 1: quantas releases a troca leva sai da estratégia (Strangler Fig: incremental; Big Bang: uma janela;
   Parallel Run: prova longa, `reversa-strategist/references/migration-strategies.md:7-25`), e os Contras dizem qual release só fecha
   com o fluxo inteiro. Só texto.

## Entrega 4, as conferências

### Item 21. Toda regra tem destino e, se coberta, cenário

**(a)** Já existe:
- Sem destino: erro "regras 🟢 fora dos itens, do 'já existe' e do 'não vai'" (`errosDaCobertura`, `cli/migracao/reversa.mjs:529-531`,
  pela `coberturaDe`, `:514-525`); o mapa tem o estado "sem destino" (`cli/migracao/mapa.mjs:74`).
- Na montagem, a regra sem cenário em `parity_tests/` já é erro se não vai a uma fatia de implementação que espera a de especificação
  do épico (`errosDaEspecificacao`, `cli/acoes/projeto-do-rascunho/migracao.mjs:55-69`, entrega 2). Logo, no rascunho, "coberta sem
  cenário ligado" já trava: o "passa a avisar" do PM:132 só tem o que fazer no projeto gravado.
- A ficha migrada guarda `regras[].fonte` = `<unit>/requirements.md § <id>` (`arquivos.mjs:51`) e o `.feature` da fatia leva a tag
  do id da unit em cada cenário (`featureDaFatia`, `cli/migracao/fatias.mjs:23-27`, E3-G).
- A conferência do projeto gravado já lê o `.feature` da ficha (`conferirCenarios`, `cli/conferencia/conferencia.mjs:171-187`) e já
  tem a parte só da migração (`conferirReferencias`, `:190-198`, chamada em `:281`; `migracao.decidida`, `:206`).

**(b)** Falta: no projeto gravado (a extração mudou, a ficha foi editada, a de especificação fechou sem escrever), o aviso da regra da
ficha sem nenhum cenário com a tag do id dela; não vale para a fatia que ainda espera a de especificação do épico (o `depende de` com
uma fatia `tipo_fatia: especificação` não concluída), nem para a de fundação. A descartada e a sem decisão não entram (DEC:20-22).

**(c)** Passos:
1. `cli/conferencia/conferencia.mjs`: função `regrasSemCenario(d, feature, { espera })` → os ids de `d.regras[].fonte` (o que vem depois
   do `§`) sem cenário com a tag `@<id>`; chamada em `conferirDocumento` só com `migracao?.decidida` e a ficha com `tipo_fatia`
   implementação ou paridade; aviso (`trava: false`) "EMP-03 está na fatia e nenhum cenário do <feature> a cita (@EMP-03)". O "espera"
   sai das `linhas` do backlog (a dependência de especificação aberta). Teste no teste da conferência (procurar o de
   `tituloDePrefixo` em `cli/conferencia/*.test.mjs`): fatia com regra sem tag → aviso; com a tag → nada; esperando a de
   especificação → nada.
2. Fluxo da conferência/sincronia (o texto que lista o que a conferência avisa, se houver lista) e o `sa-planejamento` `itens.md`:
   uma linha. Só texto.

### Item 22. A decisão tem prazo

**(a)** Já existe:
- O prazo: sem `Até`, a véspera do período do primeiro item que a pergunta segura, nunca antes de hoje; a que segura release, a véspera
  da primeira fatia dela (`perguntasComPrazo`, `cli/acoes/projeto-do-rascunho/arquivos.mjs:20-28`, entrega 2 passo 8c). A vencida
  avisa (`cli/migracao/sincronia.mjs:105-106`).
- Toda decisão que segura fatia já é pergunta: a decisão humana aberta e a ambiguidade pendente viram `ext.perguntas`
  (`reversa.mjs:291-335`), e a lacuna 🔴 sem pergunta com dono é erro (`errosDaCobertura`, `reversa.mjs:532`, pela Fonte da pergunta,
  `comDono`, `:518`). A pergunta sem Segura é erro (`rascunho.mjs:66`).
- Falta de ligação: nada confere que a pergunta que cita a regra (na Fonte) segura a fatia que leva a regra; uma pergunta que cita
  `EMP-04` mas segura outra fatia passa, e o prazo sai pela fatia errada (PERG:90-91: "falta só o `Segura` delas apontar a fatia
  da regra").

**(b)** Falta: erro no rascunho da migração quando a pergunta cita (na Fonte) uma regra que está numa fatia (`cob.porItem`) e não segura
essa fatia; assim o prazo de toda decisão que bloqueia uma fatia é a véspera dela.

**(c)** Passos:
1. `cli/acoes/projeto-do-rascunho/migracao.mjs`: `errosDasPerguntas({ rascunho, cob, ext })`, entra em `errosDaMigracao` (`:107`):
   "a pergunta "…" cita EMP-04, que está em F2: ela segura F2". Os ids pela mesma leitura da cobertura (`leitorDeIds`, como em
   `coberturaDe`). Teste em `cli/migracao/reversa.test.mjs` (o do rascunho com perguntas; o exemplo `cli/exemplos/migracao.mjs:55`
   já segura a fatia certa: conferir que continua sem erro).
2. Template `template/sa-planejamento/projeto.md:99` e `itens.md:49-50`: "a pergunta segura as fatias das regras que ela cita". Só texto.

### O pendente: `verificacao: reforçada` nos fluxos de revisão e verificação (item 14, passo 4)

**(a)** Já existe:
- A ficha da migração tem `verificacao` (`padrão` | `reforçada`), gravada na montagem (`arquivos.mjs:51`, `verificacaoDe`,
  `cli/migracao/fatias.mjs:14`); o refinamento já diz "`reforçada` pede dupla revisão e homologação obrigatória"
  (`fluxo/sa-refinar/detalhar/passos/ficha.md:15`). O sinal "na migração" nos fluxos é "a ficha tem `tipo_fatia`" (`sa-plano/plano/passos/escrever.md:18`).
- A revisão do MR: um desenvolvedor, de preferência não o autor (`fluxo/sa-revisar/mr/passos/revisor.md:9-17`); a revisão humana
  só é oferecida quando o Risco do MR pede (`fluxo/sa-revisar/mr/passos/veredito.md:21`; `fluxo/sa-desenvolver/codificar/passos/avisar.md:22`;
  `fluxo/sa-verificar/revisao-humana/revisao-humana.md:3`).
- O merge: a aprovação é "recomendada … e nunca obrigatória" e "o que falta não impede o merge" (`fluxo/sa-desenvolver/encerrar/passos/aprovacao.md:2`, `:31-32`);
  o que falta vira 🔴 na pergunta do merge (`merge.md:19-20`).
- O `sa-revisar.revisar` (o subagente) não fala com a pessoa nem decide (`revisar.md:27-31`): não é lugar da regra.

**(b)** Falta (só texto, nos fluxos): na fatia com `verificacao: reforçada`, (1) a revisão do MR pede a segunda revisão; (2) a revisão
humana (homologação) deixa de ser só "quando o Risco pede" e é oferecida sempre; (3) no encerrar, a falta de uma ou de outra é 🔴 na
pergunta do merge. Como o PM:115 e a DEC não dizem o que é a "dupla revisão" nem se "obrigatória" trava, ver a pergunta E4-A no fim.

**(c)** Passos (depois da E4-A; um commit só de texto):
1. `fluxo/sa-revisar/mr/passos/revisor.md` e `veredito.md`: com `verificacao: reforçada` na ficha, a segunda revisão (pela E4-A) e a
   oferta da `sa-verificar.revisao-humana` sempre, antes de aprovar.
2. `fluxo/sa-verificar/revisao-humana/revisao-humana.md` (o `quando` e o texto) e `passos/cenarios.md:2`: a fatia reforçada entra
   sem o Risco pedir; na de paridade, o padrão dos cenários é o lote inteiro da fatia.
3. `fluxo/sa-desenvolver/encerrar/passos/aprovacao.md` (item 1) e `codificar/passos/avisar.md:22`: na reforçada, menos de duas
   revisões ou sem a revisão humana → 🔴 na pergunta do merge (sem travar, pela regra de `aprovacao.md:31`, salvo outra resposta à E4-A).
   Os testes de compilação dos fluxos na suíte (`npm test`).

## Entrega 5, o acompanhamento

### Item 23. Um burn-up só, por cenários

**(a)** Já existe:
- O burn-up conta fatias e bugs, cada um 1 (`CONTA`, `cli/projeto/backlog.mjs:38`; `burnupDoProjeto`, `cli/calculo/burnup.mjs:74-104`;
  a foto do dia, `fotoDe`, `:29-35`; o crescimento, `crescimentoDe`, `:38-42`). A previsão conta as entregas por período (`ENTREGA`,
  `cli/calculo/metricas.mjs:110`, `amostraDaPrevisao`, `:123-133`; `previsaoDe`, `:192-196`); o corte é uma busca pelo número de itens
  (`corteDe`, `burnup.mjs:59-66`, com `cabe(n)` em `:101`). O farol: `farolDe` (`metricas.mjs:200-203`).
- Quem chama: o painel (`cli/conferencia/documentos.mjs:295`), o portal (`acompanhamentoDaEquipe`, `cli/calculo/gerencial.mjs:22-44`,
  de `cli/situacao/remoto.mjs:87`), o cronograma (`cli/calculo/cronograma.mjs:207`, fica por itens, PM:157) e o roadmap (item 24).
- Os cenários de cada fatia: o `.feature` da ficha (`featureDaFicha`, `cli/projeto/cenarios.mjs:70-75`; por item, `cenariosDaFicha`,
  `cli/migracao/mapa.mjs:37-40`, só com `fs`); a foto guarda `cenarios: { <fatia>: ["CT-001"] }` só na gravação e no `reversa atualizar`
  (`mapa.mjs:232-237`, `:252`, `:264`), não quando a de especificação escreve. O remoto tem `ler` e `listar` (`remoto.mjs:42-48`).
- "Na migração": a foto com decisão (`decidida`, `cli/conferencia/conferencia.mjs:206`); o `@meta` fora e o esquema valendo 1
  (`tamanhoPorCenarios`, `cli/migracao/fatias.mjs:7-9`); o copiado de `parity_tests/` tem a tag `@paridade:` (`tagDeOrigem`, `fatias.mjs:18`).
- A tela: os rótulos dizem "item/itens" (`cli/painel/navegador/telas/projeto-fechado.mjs:19`, `:24`, `:27`) e a marca do que entrou,
  "itens que entraram" (`cli/painel/navegador/telas/burnup.mjs:41`).

**(b)** Falta:
- Um peso por item, "os cenários da fatia" (sem `@meta`), na migração decidida com algum `.feature` nas fichas; o bug e a fatia sem
  cenário pesam 0 (PERG:109-110; PM:141). Fora disso, o peso é 1, como hoje (PM:137).
- A data de entrada de cada cenário (PM:139): o com `@paridade:` entra com a fatia (`entrou_em`); o sem a tag (escrito pela de
  especificação) entra no `concluida_em` da fatia de especificação de que a fatia depende (sem ela, com a fatia). O de regra com decisão
  pendente já conta (DEC:10), e já está no `.feature` (a montagem copia os cenários das regras da fatia).
- A vazão em cenários concluídos por período, o corte somando cenários e a `unidade` do burn-up ("cenário") para os rótulos.

**(c)** Passos:
1. `cli/migracao/fatias.mjs`: `pesoDosCenarios(cenarios)` → o número sem `@meta` (o `tamanhoPorCenarios` passa a usá-lo: dois usos)
   e `entradaDoCenario(c, { fatia, especificacao })` → a data, pela regra de (b). Teste em `cli/migracao/fatias.test.mjs`.
2. `cli/migracao/mapa.mjs`: `cenariosDoBurnup({ fonte, plan, backlog })` → `null` fora da migração decidida (ou sem `.feature`); senão
   `Map(id → [{ em }])` (as datas de entrada dos cenários de cada fatia), lendo as fichas pelo `fonte.ler`/`listar` (serve ao local e ao
   remoto). Teste em `cli/migracao/mapa.test.mjs` (a extração do teste gravada: as fatias com cenários e a de especificação concluída).
3. `cli/calculo/burnup.mjs`: `fotoDe(conta, { cenarios })` e `burnupDoProjeto({ …, cenarios })`: com `cenarios`, o feito e o escopo
   somam os cenários (o do item, o que já tinha entrado no dia), e `unidade_de_conta: "cenário"`; sem, como hoje. O `entraram` passa a
   ser em cenários. `crescimentoDe` recebe o mesmo. Teste em `cli/calculo/burnup.test.mjs` (o burn-up de hoje intacto e um com
   cenários: a fatia sem cenário não mexe, o cenário da especificação entra na data dela).
4. `cli/calculo/metricas.mjs`: `amostraDaPrevisao(…, { peso })` e `previsaoDe(…, { peso })`: cada entrega vale `peso(item)` na vazão
   (padrão 1). Teste em `cli/calculo/metricas.test.mjs`.
5. `burnup.mjs` `corteDe`: com `cenarios`, `cabe` pela soma dos cenários dos últimos abertos (a busca passa a ser pelo prefixo somado);
   sem, como hoje. Teste em `burnup.test.mjs`.
6. Ligar: `documentos.mjs:295` e `gerencial.mjs:24-26` (o portal, por `remoto.mjs:87`) passam `cenarios` e o `peso` à previsão e ao
   burn-up; o `cronograma.mjs:207` não (fica por itens). Teste em `cli/conferencia/documentos.test.mjs` e `calculo/gerencial.test.mjs`.
7. Tela: `projeto-fechado.mjs:19`, `:24`, `:27` e `burnup.mjs:41` dizem "cenário/cenários" quando `B.unidade_de_conta === "cenário"`.
   Teste em `cli/painel/painel.test.mjs` (o texto do bloco do burn-up no exemplo da migração, `cli/exemplos/migracao.mjs`).

### Item 24. O que a release mostra

**(a)** Já existe:
- A release do `roadmapDaEquipe` tem `itens` (sem o épico), `total` e `feitos` (`cli/calculo/roadmap.mjs:53-60`, `:83`), a soma nas
  sub-releases (`:96-98`); a tela por coluna, "N de M itens" (`cli/painel/navegador/telas/roadmap-itens.mjs:42-46`); a planilha, Feitos e
  Itens (`cli/acoes/planilha/abas.mjs:63-72`).
- As regras "sem destino" do mapa (`cli/migracao/mapa.mjs:74`, `:104`; a lista `semDestino` da conferência, `:153`); a release de cada
  regra no mapa (`release`, `mapa.mjs:106`, pelas fatias dela) e o `porRelease` da conferência (`mapa.mjs:146`, provadas e total).

**(b)** Falta: na release, `cenarios` e `concluidos` (as somas do peso do item 23 nas fatias dela) e `semFatia` (as regras 🟢 "sem
destino" do épico da release, pelo contexto da unit: o épico cuja Fonte cita o contexto, `epicoDaFonte`, `cli/migracao/alvo.mjs:147`),
só na migração com cenários (PM:137). "Fatias" e "prontas" (PM:142) contam só `tipo === "fatia"` da release (o `total` de hoje
leva também bug e sustentação, `roadmap.mjs:55`); fora da migração com cenários, `total`/`feitos` como hoje.

**(c)** Passos:
1. `cli/calculo/roadmap.mjs`: `roadmapDaEquipe(…, { cenarios })` (o `Map` do item 23, passo 2): com ele, cada release ganha `cenarios`,
   `concluidos` e `fatias`/`prontas` (só `tipo === "fatia"`); as sub-releases somam. Teste em `cli/calculo/roadmap.test.mjs`.
2. `semFatia` por release: `cli/migracao/mapa.mjs` dá, nas linhas do mapa "sem destino", o contexto (já em `casa`, `:93`); o
   `documentos.mjs` junta pelo épico do contexto e põe na release do épico. Teste em `cli/conferencia/documentos.test.mjs`.
3. Ligar no `documentos.mjs:294` e no `remoto.mjs:86` (o `cenarios` do item 23). Teste no mesmo `documentos.test.mjs`.
4. Tela `roadmap-itens.mjs:44`: com `cenarios`, "N de M cenários · P de F fatias prontas" e, com `semFatia`, "R regras sem fatia".
   Teste em `cli/painel/painel.test.mjs`.
5. Planilha (item 27, passo 2).

### Item 25. A situação da pergunta

**(a)** Já existe: a regra de vencida (sem Resposta e `Até` antes de hoje) em `cli/migracao/sincronia.mjs:105` e na tela da migração
(`cli/painel/navegador/telas/migracao.mjs:68`, o ponto vermelho). A aba Perguntas: Pergunta, Segura, Dono, Até, Resposta
(`cli/acoes/planilha/abas.mjs:74-80`).

**(b)** Falta: a situação calculada (aberta, vencida, respondida), não gravada (PM:192), num lugar só, usada pela sincronia, pela
tela, pela planilha e pelo relatório (item 28).

**(c)** Passos:
1. `cli/migracao/reversa.mjs` (junto de `lerPartes`, que lê as perguntas, `:568`): `situacaoDaPergunta(p, hoje)` → `"respondida"` |
   `"vencida"` | `"aberta"`; a `sincronia.mjs:105` e a tela `migracao.mjs:68` passam a usá-la (a tela, pelo dado que o servidor manda:
   o `migracaoDoProjeto`, `sincronia.mjs:120`, põe `situacao` em cada pergunta). Teste em `cli/migracao/sincronia.test.mjs`.
2. A tela mostra "vencida" ao lado do ponto vermelho. Teste em `painel.test.mjs`.
3. Planilha (item 27, passo 3).

### Item 26. A capacidade de revisão só avisa

**(a)** Já existe: o membro do `equipe.json` com `additionalProperties: false` (`schemas/equipe.schema.json:15-17`); `desenvolvedor`
revisa MR (`:22`). A `verificacao` na ficha (`padrão` | `reforçada`). O período planejado de cada item: `onde` do cronograma
(`cli/calculo/cronograma.mjs:95`; lido do `cronograma.md`, `:128-133`). No `scrum` o período é a sprint (PERG:145-146).

**(b)** Falta: o campo opcional `revisoes_semana` (inteiro ≥ 0) no membro; a carga por período = soma do peso (1 padrão, 2 reforçada)
das fatias planejadas nele; a capacidade = soma de `revisoes_semana` dos membros ativos com `desenvolvedor`, vezes as semanas do
período (`timebox_semanas` no scrum; 1 no kanban). Acima: aviso. Sem nenhum membro com o campo, nada (PM:144). O cronograma e a previsão
não mudam.

**(c)** Passos:
1. `schemas/equipe.schema.json`: `revisoes_semana` (`integer`, `minimum: 0`, descrição "quantas fatias por semana revisa; só avisa").
   Teste em `cli/projeto/equipes.test.mjs` (o schema aceita e recusa negativo). O `template` da equipe e o `sa-setup` que monta a equipe:
   uma linha de texto.
2. `cli/calculo/cronograma.mjs`: `cargaDeRevisao({ periodos, pesoDe, membros, semanas })` → `[{ periodo, carga, capacidade, acima }]`
   ou `null` sem capacidade. O `pesoDe(id)` lê a `verificacao` da ficha (o `documentos.mjs` já lê as fichas). Teste em
   `cli/calculo/cronograma.test.mjs`.
3. Ligar no `documentos.mjs` (`precedenciasDe`, `:256-262`, ou ao lado): `revisao: { periodos, acima }`. Teste em `documentos.test.mjs`.
4. Planilha e relatório: itens 27 (passo 4) e 28.

### Item 27. A planilha

**(a)** Já existe: as abas em `cli/acoes/planilha/abas.mjs` (Resumo `:14-30`, Itens `:33-46`, Cronograma `:49-60`, Releases `:63-72`,
Perguntas `:74-80`, Mapa de-para `:90-100`, Conferência `:102-108`), montadas em `abasDoProjeto` (`:113-117`) sobre o `estadoDo`
(`cli/acoes/planilha/estado.mjs:26-32`, que já tem o `doc` do painel). O Mapa ainda tem "Grupo e categoria" (`:95`); a troca por
Cenário e Release é do item 29 (entrega 2), não daqui.

**(b)** Falta, aba a aba (PM:145-156): Resumo em cenários (23); Releases com fatias, prontas, cenários, concluídos e regras sem fatia
(24); Perguntas com a Situação (25); a carga de revisão (26); na aba Itens, a Verificação (14) e o Tipo da fatia com o "pronto quando"
(13), lidos da ficha. Ficam como estão o Cronograma e as voltas de revisão (PM:157).

**(c)** Passos (o teste de todos: `cli/acoes/planilha.test.mjs`, com o exemplo da migração):
1. Resumo: com `B.unidade_de_conta === "cenário"`, "Cenários feitos N de M" no lugar de "Itens feitos" (`:22`) e o Ritmo em
   "cenários por <unidade>" (`:25`).
2. Releases: as colunas Fatias, Prontas, Cenários, Concluídos e Regras sem fatia quando a release tem `cenarios` (item 24); sem, Feitos
   e Itens como hoje.
3. Perguntas: a coluna Situação (`situacaoDaPergunta`, item 25), depois de Até; não volta (não é amarela).
4. Revisão: aba nova "Revisão" (Período, Carga, Capacidade, Acima) a partir de `doc.revisao` (item 26); não sai sem capacidade.
5. Itens: as colunas Tipo da fatia e Verificação, da ficha (o `estadoDo` passa a ler `tipo_fatia` e `verificacao` das fichas, pelo
   mesmo leitor de `cli/migracao/reversa.mjs:578`); o "pronto quando" pela tabela dos quatro tipos do item 13 (um texto curto por tipo,
   num lugar só em `cli/migracao/fatias.mjs`, que o template do item 13 também cita). Só na migração.

### Item 28. O relatório para a direção

**(a)** Já existe:
- Os comandos de página em `cli/comandos/paginas.mjs:19-30` (`roadmap`, `painel`); a página do painel embute os dados
  (`dadosDaPagina`, `cli/painel/codigo.mjs:26`) e carrega os módulos do navegador (`modulo`, `:22`); a ajuda em `cli/comandos/ajuda.mjs:51`.
- O desenho do burn-up: `burnup(B, { larg })` em `cli/painel/navegador/telas/burnup.mjs:16-46` (usa `DOC.hoje` e, sem `larg`, a largura
  da `caixa`, `:15`).
- As peças: `farolDe` (`cli/calculo/metricas.mjs:200-203`), o burn-up e a previsão (item 23), as releases com prazo, previsão e
  `concluida_em` (`cli/calculo/roadmap.mjs:53-87`), as perguntas e o que seguram (`cli/migracao/sincronia.mjs:149`), a duração por
  Trabalho (`entregasDaSprint`, `metricas.mjs:72-84`; `envelhecimentoDe`, `:247`), as voltas (`revisaoDosItens`, `:207-213`) e o efeito
  no prazo (`cronograma.mjs:213-221`). Os períodos: `periodosDoProjeto` (`cli/calculo/periodos.mjs:11`).

**(b)** Falta: o cálculo do relatório, a página e o comando; e no painel, um botão que abre a mesma página (DEC: só sob pedido, qualquer
pessoa gera). Sem id de regra, de fatia nem nome de pessoa (PM:171).

**(c)** Passos:
1. `cli/calculo/relatorio.mjs`: `relatorioDe(doc, { hoje, desde })` → { cabeçalho (projeto, data, prazo, farol; "atrasado"/"em risco"
   só aqui), andou (pct, p50, p85), releases (frase, prazo, previsão; no `fechado`, o fim estimado e o percentual, DEC), entregues
   (`concluida_em >= desde`; sem `desde`, o início do último período fechado), pegando, proximas (as 2 ou 3 seguintes) }. Teste em
   `cli/calculo/relatorio.test.mjs` (o exemplo da migração; e que nenhum texto tem `RN-`, `FT-` nem nome da equipe).
2. "O que está pegando" (em `relatorio.mjs`): no máximo 5, cada uma com o efeito no prazo: a pergunta vencida que segura release
   (item 25); a etapa acima do P85 do próprio histórico, por Trabalho (sem histórico suficiente, nada, DEC); a revisão acima da
   capacidade (item 26); o risco aberto do portão da última release (item 9). Teste no mesmo arquivo.
3. `cli/painel/relatorio.mjs`: a página HTML imprimível (`@media print`, um CSS em `cli/painel/estilo/relatorio.css`), com os dados
   embutidos e o `burnup(B, { larg: 900 })` reaproveitado por um módulo `cli/painel/navegador/relatorio.mjs`. Teste em
   `cli/painel/painel.test.mjs` (o HTML tem as seções e o SVG).
4. `cli/comandos/paginas.mjs`: `relatorio` (`--desde AAAA-MM-DD`, `--json`, grava em `.sabia/local/relatorio-<data>.html` e abre; a
   validação da data como em `planejamento.mjs:80`), a linha na ajuda (`ajuda.mjs:51`, `:156`). Teste em `cli/comandos/comandos.test.mjs`.
5. Painel: rota `/relatorio` em `cli/painel/servidor.mjs:38-39` e o botão na tela do Andamento. Teste em `painel.test.mjs`.

## Perguntas

**E4-A. O que é a "dupla revisão" da `verificacao: reforçada`, e o "obrigatória" trava o merge?** O plano diz "dupla revisão ou lote
de paridade próprio, e conferência obrigatória em homologação" (PM:115); nem as decisões nem o código dizem quem são os dois.
- A: dois desenvolvedores aprovam o MR, nenhum deles o autor (`fluxo/sa-revisar/mr/passos/revisor.md`).
- B: a revisão do desenvolvedor mais a revisão humana (`sa-verificar`, `revisao-humana`).
- C: na fatia de paridade, o lote próprio substitui a segunda revisão (PM:115, "ou lote de paridade próprio"); nas outras, A ou B.

E sobre travar: hoje "o que falta não impede o merge" (`fluxo/sa-desenvolver/encerrar/passos/aprovacao.md:31`). Opções: a falta sai
🔴 no fechamento sem travar (como hoje), ou trava o merge da fatia reforçada até a segunda revisão e a homologação.
