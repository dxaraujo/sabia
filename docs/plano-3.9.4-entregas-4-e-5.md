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
