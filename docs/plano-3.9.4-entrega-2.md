# 3.9.4, entrega 2: a estrutura (épicos, fatias, ficha, arquivos)

Itens 6, 7, 12 a 20 e 29 de `docs/planejamento-da-migracao.md`, com as decisões de `docs/plano-3.9.4-decisoes.md` e os ajustes
da decisão 18 (`docs/plano-3.9.4-e-cenarios.md`). Levantamento feito na branch `v3.9.4` (após `2160700b`, a entrega 1).

## O caminho de hoje, em resumo

- O agente monta o rascunho com a pessoa (`fluxo/sa-planejamento/projeto/passos/*.md`); o `sabia projeto` (`cli/acoes/projeto-do-rascunho.mjs`)
  só o confere, numera, planeja e grava. Toda decisão de estrutura (épicos, fatias, títulos, tamanhos) é do agente; o CLI confere.
- Etapas: `projeto-do-rascunho/rascunho.mjs` (a tabela Ref | Tipo | Título | Tam. | Pai | Release | Depende de | Fonte), `migracao.mjs`
  (lê extração e cobertura, dá os erros), `plano.mjs` (backlog e roadmap), `avisos.mjs`, `arquivos.mjs` (fichas, cobertura, extracao.json).

- Hoje, na migração, o épico é uma **casa do molde** (grupo · categoria): `fluxo/sa-planejamento/projeto/passos/molde.md`,
  `itens.md:24`, `cli/migracao/molde.mjs` (`gradeDe`, `classificar`, `sugestoesDe`), lido em `projeto-do-rascunho/migracao.mjs:13-21` e
  cobrado em `migracao.mjs:23-30` (regra sem casa e casa vazia barram). A ficha da fatia ganha só `pedido` = título + Fonte + casas
  (`arquivos.mjs:21-37`); o épico, só `pedido` (`arquivos.mjs:30`), status `fatiado` se tem fatia (`plano.mjs:35,43`).
- A entrega 1 já dá: `lerExtracao` (regras filtradas, `descartadas`, `semDecisao`, `unit.rnf`, `unit.moscow`, perguntas LAC, e
  `regra.paridade` = os `.feature` de `parity_tests/` que citam o id, `reversa.mjs:453-456`); `lerAlvo` (`contextos`, `fluxos`,
  `telas[].transicoes`, `onde`, `riscos`, `virada`, `escopo`), hoje só usado no `reversa migracao`, no `reversa grade` (sugestões) e no mapa.
- Princípio que mantenho nas propostas: **o agente monta, o CLI confere e grava**. O CLI ganha leitores e conferências puras
  (testáveis em `cli/migracao/*.test.mjs` e `cli/acoes/projeto-do-rascunho.test.mjs`); o fluxo diz ao agente como usar.

## Item 6. Um épico por contexto do domínio

**(a)** Na migração, o épico é um contexto (BC) do `target_architecture.md`, soma de units inteiras; mais os épicos de fundação,
paridade e troca. A contagem do épico (migram → fatias; descartadas → "Fora do escopo"/"Não implementar"; pendentes → perguntas).
Rastro cenário → fatia → unit → contexto. Contexto grande se divide pelas units.

**(b)** Hoje: épico = casa do molde (`itens.md:24`; `projeto-do-rascunho/migracao.mjs:13-21` lê o molde e `:23-30` cobra a grade;
`avisos.mjs:37` avisa a casa grande, via `molde.mjs:92-101` (`grandes`: > 40 regras e > 2× a média)). O plano cita `cli/projeto.mjs:151`,
que hoje é esse `avisos.mjs:37`. Os contextos já são lidos: `alvo.mjs:35-45` (`contextosDe`, com `units` e `aPerguntar`; sem BC, um
contexto por unit). Ninguém no `sabia projeto` usa o `lerAlvo`.

**(c)** PARCIAL: a leitura existe (entrega 1); o corte, a conferência e o fluxo, não.

**(d)** Passos:
1. `cli/migracao/alvo.mjs`: `epicosDoAlvo(ext, alvo)` → `[{ contexto, nome, units, regras: { migram, descartadas, pendentes }, grande }]`,
   com a conta tirada de `ext.regras` (por `unit`), `ext.descartadas` e `decisao.aberta`. A unit em dois contextos ou em nenhum vai a
   `soltas` (aviso). Teste em `cli/migracao/mapa.test.mjs` (onde estão os do `lerAlvo`) com a fixture de `target_architecture.md`.
2. Comando: `sabia reversa migracao` mostra a tabela "Épicos por contexto" (`textoDoAlvo`), para o agente propor. Teste no mesmo arquivo.
3. Rascunho: a linha do épico ganha na Fonte o contexto (`BC-01`) ou `fundação`/`paridade`/`troca`. `projeto-do-rascunho/migracao.mjs`:
   com `migration/` (`ext.decidida`), **não** lê o molde (`grade = null`) e confere: cada fatia de regra está sob o épico do contexto da
   unit das regras que cita (erro "F3 cita EMP-02, da unit emprestimo, do BC-01, mas está sob E2 (BC-02)"); fatia sem Fonte de regra
   precisa de épico de fundação/paridade/troca. Teste em `cli/migracao/reversa.test.mjs` (o `RASCUNHO` da migração ganha `BC-nn`).
4. Aviso "contexto grande" no lugar do aviso da casa: mesma regra do `grandes`, por contexto; o texto diz "divida pelas units: …".
5. Fluxo: `fluxo/sa-planejamento/projeto/passos/itens.md` (Origem Reversa) troca "um épico por casa da grade" por "um por contexto";
   `projeto.md` pula o passo `molde` quando há `migration/` (saída nova em `origem`); template `sa-planejamento/projeto.md`, exemplo
   com `BC-01`. Teste de fluxo: os que conferem os `passos` (procurar em `cli/fluxo*.test.mjs`).

**(e)** Ambíguo:
- Onde se grava o contexto do épico? Na Fonte da linha (texto livre) basta, ou o épico ganha um campo (`origem: contexto` só existe
  na ficha da fatia no plano) — proponho a Fonte, sem campo novo no `epico.schema.json`.
- Sem `migration/` (extração só com units), continua o molde? O plano diz "sai o `cli/molde.mjs` do caminho da migração"; proponho:
  sem `migration/`, o molde segue como hoje.
- A "Contagem por unit" do `target_business_rules.md`: o modelo do Reversa não a tem (`alvo.mjs:33`); proponho contar das regras lidas.
- A unit que aparece em dois BCs (o `citaUnit` acha por nome): erro ou aviso?

## Item 7. O épico nasce com pitch e PRD escritos e aprovados, e já `fatiado`

**(a)** Na gravação da migração, cada épico ganha `pitch.md` e `prd.md` tirados da `migration/`, e a ficha com `investimento`
(`decisao: investir`, por, em) e `prd` (`aprovado_por`, `aprovado_em`) do "ok" de quem tem `produto`; status `fatiado`. Os requisitos
**não** se aprovam com o PRD (item 8, entrega 3).

**(b)** Hoje: `arquivos.mjs:30` grava a ficha do épico só com `{ id, titulo, pedido }`; o status é `fatiado` quando tem fatia no
rascunho (`plano.mjs:35`, `:43`) — **sem** pitch, PRD nem aprovação. Quem cobra: `cli/acoes/epico.mjs:31` e `:80` (pitch/PRD
precisam existir) e `:59` (aprovar PRD pede `investimento`); `cli/conferencia/documentos.mjs:184-187` confere Pitch e PRD na pasta do
épico. Schema: `schemas/epico.schema.json:44-125` (`investimento`, `prd`) já serve. Templates: `template/sa-refinar/pitch.md`
(Problema, Esboço, Riscos, Fora do escopo), `template/sa-prd/prd.md` (Problema, Objetivos e métricas, Atores, Fora do escopo).
Fontes já lidas: `lerAlvo` dá `riscos` (`alvo.mjs:76`, sem ligação com unit), `escopo.exclui` (brief), `telas` (sem atores),
`ext.descartadas` (motivo). **Não** lidos: o "critério de paridade aceita" do `parity_specs.md` e os atores do `target_screens.md`.
O usuário do "ok" é o `quem` da gravação (`projeto-do-rascunho.mjs:27,58`, já exige o perfil).

**(c)** FALTA (o `fatiado` já sai; o resto não).

**(d)** Passos:
1. `cli/migracao/alvo.mjs`: ler do `parity_specs.md` o critério de paridade (seção "Critério"/"Aceite", a confirmar o nome no
   modelo do Reversa) e do `target_screens.md` o ator de cada tela (campo `**Ator:**`/`**Perfil:**`, idem). Teste em `mapa.test.mjs`.
2. `cli/migracao/epico.mjs` (novo, puro): `pitchDoEpico({ epico, regras, descartadas, riscos, exclui })` e `prdDoEpico({ epico,
   criterio, telas })` → texto nos formatos dos templates (seção vazia não aparece). Teste novo `cli/migracao/epico.test.mjs`.
3. `arquivos.mjs:30`: com `migration/`, o épico de contexto grava `pitch.md`, `prd.md` e a ficha com `investimento: { decisao:
   "investir", por: quem, em: hoje }` e `prd: { aprovado_por: quem, aprovado_em: hoje }`; os de fundação/paridade/troca idem, com o
   pitch mínimo. Teste no `reversa.test.mjs` ("a extração vira projeto…"): os arquivos existem, a ficha valida no schema, e o
   `sabia conferir` (documentos) não reclama.
4. `textoDoProjeto`/fluxo `cronograma.md` passo 4: o "ok" passa a dizer "e aprova o pitch e o PRD dos N épicos (vale como investir)";
   o agente mostra antes a lista dos épicos com o pitch resumido (comando: `sabia projeto` sem gravar lista "épico · problema em 1 linha").
5. `fluxo/sa-prd/prd/passos/aprovar.md:13-14`: nota de que na migração o PRD nasce aprovado e os requisitos não vão junto (só o texto;
   a mecânica dos requisitos é da entrega 3).

**(e)** Ambíguo:
- Os nomes das seções no `parity_specs.md` (o critério de paridade aceita) e o campo do ator no `target_screens.md`: o modelo do
  Reversa não está no repositório; preciso do modelo ou de um exemplo real.
- O risco do `risk_register.md` não cita unit/contexto no leitor atual: vai a todos os épicos, ou só o que cita a unit pelo nome?
- O "Problema" do pitch: de onde sai na migração (o brief, a descrição do BC no `target_architecture.md`)? Proponho o texto do BC.
- "Atores pelas telas": a tela não diz a que contexto pertence; ligar pela Origem da tela → unit?

## Item 12. O título da fatia diz o comportamento; o épico sem número de sequência

**(a)** Título da fatia = o comportamento ("Empréstimo bloqueado para quem tem multa em aberto"), nunca o prefixo das regras
("EMP-01..03"); o título do épico sem "1.", "E1 -", "Épico 3".

**(b)** O fluxo já pede "o título do comportamento" (`fluxo/sa-planejamento/projeto/passos/itens.md:12`). O CLI só exige título não
vazio (`projeto-do-rascunho/rascunho.mjs:45`). Nada confere id de regra nem número no título.

**(c)** PARCIAL (no fluxo; sem conferência).

**(d)** Passos:
1. `rascunho.mjs` (`errosDoRascunho`): com extração, erro quando o título da fatia cita um id da extração (usar `leitorDeIds` /
   `idsDoTexto` de `reversa.mjs:26,482` contra `ext`) — por isso a conferência mora em `migracao.mjs` (lá está o `ext`), ou passa o
   `ext` ao `errosDoRascunho`. Erro também quando o título do épico começa por número/sequência (`/^(E\d+|\d+[.)\-–]|épico\s*\d+)/i`).
   Teste em `reversa.test.mjs`: rascunho com "F1 · EMP-01..03" e "1. Empréstimo" dá os dois erros.
2. `itens.md` (Origem Reversa): o exemplo e a regra "sem o prefixo das regras; o épico sem número".

**(e)** Ambíguo: erro (barra a gravação) ou aviso? Proponho erro só para o id de regra no título da fatia, e aviso para o número no épico.

## Item 13. Quatro tipos de fatia, cada um com o seu "pronto quando"

**(a)** Toda fatia da migração tem `tipo_fatia`: fundação, especificação, implementação ou paridade, com o "pronto quando" de cada um.
O Trabalho "especificação" das métricas não muda.

**(b)** Não existe: `schemas/ficha.schema.json` tem `tipo` (fatia|bug) e `additionalProperties: false`; o rascunho tem a coluna
Tipo (épico|fatia|bug, `rascunho.mjs:8`). O "pronto quando" de cada tipo não está em lugar nenhum (fundação/dados/virada já são itens:
`itens.md:28-29`). `cli/metricas.mjs:16` (Trabalho) fica.

**(c)** FALTA.

**(d)** Passos:
1. Schema: `tipo_fatia` (enum `fundação`, `especificação`, `implementação`, `paridade`) na ficha, opcional (fora da migração não
   aparece). Teste em `cli/projeto/ficha.test.mjs` (valida e recusa valor fora do enum). Olhar também o `x-banco` ("a criar").
2. Rascunho: a coluna Tipo aceita `fatia:fundação`… ou uma coluna nova `Tipo de fatia`? (ver e). `lerRascunho` lê; `errosDoRascunho`,
   com `migration/`, exige o tipo em toda fatia; `arquivos.mjs:33` grava `tipo_fatia`. Teste em `reversa.test.mjs`.
3. Template `template/sa-refinar/ficha.md` e `itens.md`: a tabela dos quatro tipos com o "pronto quando". O "pronto quando" vai ao
   `pedido` da ficha como uma linha ("Pronto quando: …"), gerada pelo tipo (constante em `projeto-do-rascunho/arquivos.mjs`).
4. Conferência do "pronto quando" no fechamento (sa-verificar/sa-revisar): só o texto, sem trava nova nesta entrega.

**(e)** Ambíguo:
- No rascunho, coluna nova ("Tipo de fatia") ou valor composto na coluna Tipo? Proponho coluna nova, opcional fora da migração.
- O tipo vale fora da migração (projeto comum de escopo fechado)? Proponho: opcional, só cobrado com `migration/`.
- A fatia de fundação no painel/quadro aparece diferente? (fora do escopo desta entrega, proponho que não).

## Item 14. A verificação: padrão ou reforçada

**(a)** Cada fatia tem `verificacao`: padrão (P ou M sem integração externa) ou reforçada (G, paridade, integração externa ou
sincronização com o legado: dupla revisão ou lote de paridade próprio, e conferência obrigatória em homologação). O comando avisa a
fatia G ou de paridade com verificação padrão. O peso 2 na carga de revisão é do item 26 (entrega 5).

**(b)** Não existe: nem no schema da ficha, nem no rascunho, nem nos fluxos (`grep "reforç"` não acha nada). Integração externa não
é um dado lido em lugar nenhum (nem em `alvo.mjs`).

**(c)** FALTA.

**(d)** Passos:
1. Schema: `verificacao` (enum `padrão`, `reforçada`) na ficha, opcional. Teste em `cli/projeto/ficha.test.mjs`.
2. `cli/migracao/fatias.mjs` (novo, puro): `verificacaoDe({ tamanho, tipo_fatia, integracao })` → `reforçada` se G, paridade ou
   integração; senão `padrão`. Teste novo `cli/migracao/fatias.test.mjs`.
3. Rascunho: coluna opcional `Verificação`; vazia → calculada (passo 2) e gravada em `arquivos.mjs:33`. Preenchida `padrão` numa G
   ou paridade → aviso em `avisos.mjs` ("F3 é G e está com verificação padrão"). Teste em `reversa.test.mjs`.
4. Fluxos: `template/sa-refinar/ficha.md` e o passo de revisão/verificação (`fluxo/sa-revisar/…`, `fluxo/sa-verificar/…`) leem
   `verificacao: reforçada` como "dupla revisão e homologação obrigatória". Só texto.

**(e)** Ambíguo:
- "Integração externa" e "sincronização com o legado": de onde o CLI sabe? Proponho uma coluna/marca do rascunho escrita pelo agente
  (ex.: `Integração` = sim), já que a `migration/` não tem o dado em formato lido; ou o agente simplesmente escreve `reforçada`.
- "Dupla revisão" é um segundo revisor no MR, ou duas rodadas do `sa-revisar`? Afeta o fluxo de revisão, não esta entrega.

## Item 15. O tamanho sai dos cenários

**(a)** P até 5 cenários, M de 6 a 12, G acima de 12 — ou G com decisão aberta ou integração externa. Esquema do Cenário vale 1; o
cenário-meta dos negativos não conta. Paridade não se divide por tamanho. Com a decisão 18: conta no `.feature` da fatia.

**(b)** Hoje o tamanho é declarado no rascunho (`rascunho.mjs:46`, P/M/G). O leitor de Gherkin já dá `cenarios[]` com `esquema`
(`cli/projeto/cenarios.mjs:22-53`), então "o Esquema vale 1" já é natural (um cenário por Esquema). O cenário-meta não tem marca.
Os cenários de cada regra já são achados: `regra.paridade` (`reversa.mjs:453-456`), por arquivo, não por cenário.

**(c)** FALTA (o leitor existe).

**(d)** Passos:
1. `cli/migracao/fatias.mjs`: `tamanhoPorCenarios(n, { aberta, integracao })` → P|M|G. Teste em `fatias.test.mjs` (5→P, 6→M, 12→M,
   13→G, 2 com aberta→G).
2. `cenariosDaFatia(ext, fatia)`: os cenários (de `parity_tests/`, via `lerFeature`) que a fatia leva (ver item 16), sem o meta.
   Teste em `fatias.test.mjs` com uma fixture de `.feature` com Esquema e um meta.
3. `sabia projeto`, com `migration/`: tamanho do rascunho diferente do calculado → aviso ("F1 tem 8 cenários: M, não P"); vazio →
   o calculado. Paridade: sem aviso de "divida". Teste em `reversa.test.mjs`.
4. Fluxo `itens.md`: o tamanho é o da conta; a fatia de especificação/fundação (sem cenário) segue o tamanho declarado.

**(e)** Ambíguo:
- Como reconhecer o "cenário-meta dos negativos" ("o teste falha se o comportamento aparecer")? Proponho uma tag (`@meta`) ou o
  título começando por "o teste falha se"; precisa de um exemplo real do Reversa.
- Fatia sem cenário (fundação, especificação, implementação de regra sem cenário): o tamanho é o declarado? (proponho que sim)
- Divergência tamanho declarado × calculado: erro ou aviso? (proponho aviso, a pessoa pode ter motivo)

## Item 16. Os cenários vêm só dos `.feature`

**(a)** Fonte dos cenários = `migration/parity_tests/*.feature`. O cenário cobre a regra cujo id está na tag (decisão 18:
`@BR-MIGRAR-001`, `@EMP-03`) — a faixa no cabeçalho não prova nada. Decisão do Daniel: o cenário é **copiado** para o `.feature`
da pasta da fatia, com os passos, `@CT-nnn` e a tag de origem `@paridade:<arquivo>:<título com _>`. A ficha só tem
`"cenarios": "<id>-<slug>.feature"`. O cenário que cobre mais de uma fatia é dividido (cada fatia leva a parte dela).

**(b)** Hoje: `reversa.mjs:449-453` lê os `.feature` e liga **arquivo → regra** por **qualquer id no texto** (`idsDoTexto` do
arquivo inteiro, incluindo comentário e cabeçalho), em `regra.paridade` (só mostrado no inventário, `:593`, `:608`). Não há ligação
por cenário nem por tag. `cli/projeto/cenarios.mjs` lê (`lerFeature`, tags por cenário) e escreve (`escreverFeature`, com `@CT-nnn`
e tags extras) o Gherkin; `featureDaFicha` acha o `.feature` pela ficha. O schema (`ficha.schema.json:195`) já é `cenarios: string`
(o "terceiro ramo do oneOf" do plano sai, decisão 18). O `sabia projeto` não grava `.feature` (`arquivos.mjs:33` não põe `cenarios`).
`lerAlvo().fluxos` (`alvo.mjs:47-63`) dá a unit de cada `.feature`.

**(c)** PARCIAL: leitor/escritor de Gherkin prontos; a ligação por tag, a cópia e a gravação faltam.

**(d)** Passos:
1. `reversa.mjs:449-453`: trocar a ligação por arquivo pela ligação por cenário: para cada cenário de `lerFeature`, os ids das
   **tags** do cenário (e, por compatibilidade, os do título); a regra ganha `cenarios: [{ arquivo, titulo }]` (manter `paridade` =
   arquivos, derivado). Ids só no cabeçalho/comentário não contam. Teste em `reversa.test.mjs` (a fixture `01-limite.feature` passa a
   ter `@BR-MIGRAR-001` no cenário; um segundo arquivo só com a faixa no cabeçalho não cobre nada).
2. `cli/migracao/fatias.mjs`: `tagDeOrigem(arquivo, titulo)` → `@paridade:01-limite.feature:o_quarto_livro_é_recusado` (espaços → `_`;
   decidir o `arquivo`: só o nome ou o caminho em `parity_tests/`) e `featureDaFatia({ id, titulo, cenarios })` com `escreverFeature`,
   numerando `@CT-001…` e mantendo as tags de regra. Teste em `fatias.test.mjs` (ida e volta pelo `lerFeature`).
3. Rascunho: como a fatia diz quais cenários leva? Proposta: a Fonte aceita `01-limite.feature › <título>` (o separador do plano) ou
   `01-limite.feature` inteiro; sem citação, a fatia leva os cenários cujas regras ela cita na Fonte. Erro: cenário em duas fatias
   sem divisão. Teste em `reversa.test.mjs`.
4. `arquivos.mjs:33`: com cenário, grava `fatias/<id>-<slug>/<id>-<slug>.feature` e `cenarios` na ficha. Teste: a ficha valida,
   `featureDaFicha` acha o arquivo, os `@CT` em ordem, a tag de origem presente.
5. Conferência da sincronia (`cli/migracao/sincronia.mjs`): cenário de `parity_tests/` sem fatia (pela tag de origem) → ponto "sem
   fatia". Teste em `sincronia.test.mjs`.

**(e)** Ambíguo:
- "O cenário que cobre mais de uma fatia é dividido": dividir o quê, num cenário Gherkin (os passos)? Quem divide é o agente, à mão,
  e o CLI só confere que a tag de origem não aparece em duas fatias sem uma marca de "parte"? Proponho permitir a mesma tag de origem
  em duas fatias desde que as tags de regra de cada cópia sejam disjuntas.
- Na tag `@paridade:<arquivo>:<título>`, o `<arquivo>` é o nome (`01-limite.feature`) ou o caminho (`parity_tests/01-limite.feature`)?
  E caracteres como `:` ou `@` no título?
- O id no título do cenário (sem tag) ainda vale, para extrações antigas? Proponho que sim, com aviso.

## Item 17. Regra sem cenário vai à fatia de implementação do seu fluxo, que espera a de especificação

**(a)** A regra que migra e não tem cenário entra na fatia de implementação do fluxo dela, que depende da fatia de especificação do
épico; a de especificação escreve os cenários no `.feature` da de implementação (decisão 18). Sem implementação que sirva, a de
especificação propõe uma, como escopo novo, com o motivo. O burn-up sobe quando ela fecha (item 23, entrega 5).

**(b)** Não existe: a cobertura (`reversa.mjs:502-513`) só sabe "regra em algum item", sem cenário nem tipo; o `Depende de` é livre
(`rascunho.mjs:53`). Fluxo: o cenário que falta nasce hoje no `sa-refinar.detalhar` (passo `cenarios`).

**(c)** FALTA.

**(d)** Passos:
1. `cli/migracao/fatias.mjs`: `regrasSemCenario(ext)` (migram, sem `cenarios` do item 16). Teste em `fatias.test.mjs`.
2. `sabia projeto`, com `migration/`: regra sem cenário numa fatia de implementação que não depende (direto) de uma fatia de
   especificação do mesmo épico → erro ("F3 leva MUL-04, sem cenário: dependa de uma fatia de especificação de E2"). Regra sem
   cenário em fatia de paridade → erro. Teste em `reversa.test.mjs`.
3. `arquivos.mjs`: a fatia de especificação ganha no `pedido` a lista "escreve os cenários de MUL-04 em <id da implementação>".
4. Fluxo: `fluxo/sa-refinar/` (o `detalhar`, passo `cenarios`): na fatia de especificação da migração, os cenários vão ao `.feature`
   da fatia de implementação (o caminho dela), não ao da própria; o "propõe uma" é o caminho da triagem/item novo com o motivo.

**(e)** Ambíguo:
- "O fluxo" da regra (fatia de implementação "do seu fluxo"): é o fluxo do `parity_specs.md` (Fluxos cobertos) ou a unit? Proponho a unit.
- A fatia de especificação é uma por épico, ou uma por fatia de implementação que espera?
- A de especificação também cobre "tela sem layout" (item 13): de onde o CLI sabe que a tela não tem layout (o `target_screens.md` sem
  a tela)?

## Item 18. O descarte tem prova

**(a)** O código morto que não deve voltar ganha uma fatia de paridade com testes negativos; toda fatia lista o seu "Não implementar".

**(b)** `ext.descartadas` já vem com texto e motivo (`reversa.mjs:447`); o mapa ainda as mostra. "Não implementar" já existiu na ficha
em Markdown e **saiu** na migração para JSON (`cli/atualizacao/documentos.mjs:50`, `SAEM`); o fluxo `cronograma.md:19` ainda diz
"nas fichas, … o que não implementar". `itens.md:32-33` proíbe item só de paridade (salvo antes da virada), o que este item contraria.
Não há marca de "código morto" na `descartadas` (o motivo é texto livre do `discard_log.md`).

**(c)** PARCIAL (a leitura das descartadas); a fatia e o campo, FALTA.

**(d)** Passos:
1. Schema: `nao_implementar` (lista de `{ regra, texto, motivo }`, ou de strings) na ficha. Teste em `ficha.test.mjs`.
2. `arquivos.mjs`: cada fatia leva em `nao_implementar` as descartadas da(s) unit(s) das regras que ela cita (com o motivo). Teste em
   `reversa.test.mjs`: F1 (emprestimo) leva a descartada de emprestimo; F3 (multa) leva MUL-03.
3. `sabia projeto`, com `migration/`: descartada "código morto" sem fatia de paridade que a cite (Fonte) → erro. Teste.
4. Fluxo: `itens.md:32-33` troca a proibição pela regra nova (fatias de paridade próprias: código morto, não regressão, lote); o
   `cronograma.md:19` fica certo com o campo de volta. Revogar o `SAEM` "Não implementar" na atualização? (ver e)
5. Cobertura: "Não vai" passa a nascer das `descartadas` aceitas (o `textoDaCobertura` já tem a tabela).

**(e)** Ambíguo:
- Como saber que uma descartada é "código morto que não deve voltar" (e não "o relatório acabou")? Campo do `discard_log.md`? Ou
  toda descartada ganha teste negativo? Proponho: todas as descartadas vão ao "Não implementar"; só as que o agente marca no rascunho
  (ou cujo motivo cita "morto/dead code") pedem a fatia de paridade.
- "Não implementar" de cada fatia: as descartadas da unit, ou só as que a pessoa associa? (proponho da unit, a pessoa tira)
- O `SAEM` de `cli/atualizacao/documentos.mjs:50` tirou "Não implementar" da ficha antiga: o projeto migrado antes perde o dado;
  voltamos a converter?

## Item 19. A troca vira fatias próprias

**(a)** Do `cutover_plan.md` e do `parity_specs.md` saem as fatias do épico de troca: o comparador, a decisão em paralelo, o
roteamento, o plano de volta, a homologação com usuários e a decisão de seguir ou não.

**(b)** `lerAlvo().virada` já lê os passos do `cutover_plan.md` (`alvo.mjs:91`, tabela `Passo | Dono`); a linha `**Virada:**` do
rascunho aponta **um** item (`rascunho.mjs`, `avisos.mjs:9-13`, gravada na cobertura). Hoje a troca é um item só ("Desligar o
sistema antigo", fixture `reversa.test.mjs` F4). O `parity_specs.md` só tem lido o "Fluxos cobertos".

**(c)** PARCIAL (os passos são lidos; as fatias, não).

**(d)** Passos:
1. `alvo.mjs`: classificar os passos do `cutover_plan.md` nas seis fatias (por palavra: compar…, paralelo, rotea…, volta/rollback,
   homologa…, go/no-go/seguir), e a lista do que falta. Teste em `mapa.test.mjs`.
2. `sabia reversa migracao`: mostra "Fatias da troca" (as seis, com os passos de cada e as que faltam no plano). Teste.
3. `sabia projeto`, com `migration/`: o épico de troca sem alguma das seis → aviso (não erro: o plano de troca pode juntar duas).
   A **Virada** continua sendo a última (a decisão de seguir). Teste em `reversa.test.mjs`.
4. Fluxo `itens.md` e `releases.md`: o épico de troca com as seis fatias, e todas `verificacao: reforçada` (item 14) — a homologação
   com usuários é `tipo_fatia: paridade`? (ver e)

**(e)** Ambíguo:
- O tipo de cada fatia da troca (comparador e roteamento são fundação? homologação e decisão de seguir são paridade?).
- A **Virada** (o item que desliga o legado) é a "decisão de seguir ou não" ou um sétimo item ("desligar")?
- Os passos do `cutover_plan.md` reais têm esse vocabulário? Preciso de um exemplo para a classificação; senão, o agente monta à mão
  e o CLI só avisa as que faltam pela palavra do título da fatia.

## Item 20. Processo do escopo sem extração não se assume

**(a)** Processo declarado no `migration_brief.md` (escopo) sem unit, contexto, tela nem `.feature`: as regras que o citam migram com
a unit delas; o fluxo vira pergunta com dono (`produto`): "nova extração ou fora desta migração?". Só com "fora" vai ao "Não vai", com
motivo e quem aprovou. Sinais: lacunas declaradas do `parity_specs.md` (fluxo "não escavado") e regra que cita unit inexistente.

**(b)** `lerAlvo().escopo` dá `inclui`/`exclui` como texto (`alvo.mjs:68,88`, um campo, não uma lista de processos); o `citaUnit`
(`alvo.mjs:28-29`) já casa nome/título de unit num texto. O "Não vai" já exige motivo e guarda quem aprovou (`rascunho.mjs:68`,
`arquivos.mjs:44-48`, `assinado`). As perguntas exigem dono e o que seguram (`rascunho.mjs:56-63`). Não há leitura das lacunas do
`parity_specs.md` nem da regra que cita unit inexistente.

**(c)** FALTA.

**(d)** Passos:
1. `alvo.mjs`: `processosSemExtracao` — os processos do escopo incluído (o `inclui` partido por vírgula/"e"/itens), cada um sem
   unit (`citaUnit`), sem contexto, sem tela e sem `.feature` em `fluxos`; mais os da seção de lacunas do `parity_specs.md` ("não
   escavado"). Vai ao objeto do `lerAlvo` e ao `textoDoAlvo` ("Processos sem extração"). Teste em `mapa.test.mjs`.
2. `sabia projeto`, com `migration/`: cada processo sem extração precisa de uma Pergunta (Fonte com o nome do processo) ou de uma linha
   do Não vai que o cite → senão erro. A pergunta não "segura" fatia? (ver e) Teste em `reversa.test.mjs`.
3. Regra que cita unit inexistente: aviso no inventário (`lerExtracao`), na lista do processo. Teste em `reversa.test.mjs`.
4. Fluxo `origem-reversa.md`: o passo de perguntas inclui os processos sem extração, ao dono com `produto`.

**(e)** Ambíguo:
- A pergunta "nova extração ou fora" segura o quê? Hoje toda pergunta precisa segurar uma fatia (`rascunho.mjs:58`); um processo
  sem extração não tem fatia. Proponho permitir `Segura` = o épico do contexto mais próximo, ou "a virada".
- O formato do escopo no `migration_brief.md` e da lista de lacunas no `parity_specs.md` (o modelo do Reversa não está aqui).
- Com a resposta "nova extração", o que acontece com o projeto já gravado (refaz a extração e entra pela `reversa atualizar`)?

## Item 29. Os arquivos do Sabiá na migração: fica só o que ainda é preciso

**(a)** `molde-migracao.md` sai (e o `cli/molde.mjs` do caminho da migração); `confronto.md` só quando o destino já tem parte do que
migra; `cobertura.md` fica menor (sai a tabela Itens e a linha Molde); `mapa-migracao.md` ganha Cenário e Release e perde "Grupo e
categoria"; `extracao.json` passa a guardar os cenários de cada fatia (decisão 18: os `@CT-nnn` de cada `.feature`).

**(b)** e **(c)**, por arquivo:
- `molde-migracao.md` — FALTA. Lido/gravado em `projeto-do-rascunho/migracao.mjs:10-21,33-37`, `arquivos.mjs:43,49`, `cli/migracao/
  mapa.mjs:84,88` (a casa no mapa), `cli/migracao/sincronia.mjs:85-88,140`, `cli/comandos/reversa.mjs:36-42` (`reversa grade`), passo
  `fluxo/sa-planejamento/projeto/passos/molde.md` e `projeto.md` (o passo `molde`), `precedencias.md:19`, `refazer.md:22-24`.
- `confronto.md` — JÁ FEITO quase todo: o passo `confronto.md:6` já pula quando o sistema novo não existe; `daMigracao` só grava o que
  veio de `.sabia/local/` (`arquivos.mjs:42-45`). Falta só o caso "o destino existe, mas não tem nada do que migra" (o fluxo pergunta).
- `cobertura.md` — FALTA. `textoDaCobertura` (`reversa.mjs:529-532`) escreve `## Itens` e `**Molde:**`; e **`coberturaDoProjeto` lê a
  tabela Itens** (`reversa.mjs:563`) para saber o que cada item cobre — tirá-la pede outra fonte (a ficha: hoje a Fonte está só no
  texto do `pedido`, `arquivos.mjs:28`; ou o backlog). Também `sincronia.mjs:82` lê "Item" da cobertura.
- `mapa-migracao.md` — FALTA. `COLUNAS` em `mapa.mjs:23-25`; a casa vem de `classificar` (`mapa.mjs:84`); a leitura `lerMapa`
  (`mapa.mjs:109`) e a sincronia (`sincronia.mjs:101,131-139`) usam `casa`/`grupo`/`categoria`; `textoDoBatimento` agrupa por casa
  (`mapa.mjs:155,171`). Release: do backlog do item (já lido em `deQuem`).
- `extracao.json` — FALTA. `fotoDaExtracao`/`textoDaFoto` (`mapa.mjs:218-219`) guardam regras, perguntas, `ultimos`, `mudou`,
  `vencidas`; sem cenários.

**(d)** Passos (cada um com os testes existentes de `mapa.test.mjs`, `sincronia.test.mjs`, `reversa.test.mjs` ajustados):
1. A Fonte de cada item fora da tabela Itens: gravar `fonte` na ficha? O schema não tem esse campo (`additionalProperties: false`);
   as regras da fatia já podem ir a `regras: [{ numero, texto, fonte }]` (o plano: "a regra leva o texto inteiro e a fonte no
   `requirements.md`"). Proposta: a ficha da fatia migrada grava `regras` (uma por regra coberta, `fonte` = `<unit>/requirements.md §
   <id>`), e `coberturaDoProjeto` lê o que cada item cobre das fichas (com reserva na tabela Itens, para o projeto antigo). Teste:
   cobertura igual com e sem a tabela.
2. `textoDaCobertura`: sem `## Itens` e sem `**Molde:**` quando há `migration/`. Teste em `reversa.test.mjs`.
3. Mapa: com `migration/`, a coluna "Grupo e categoria" vira "Contexto" (o BC da unit, do item 6) — ou some (ver e) —, e entram
   "Cenário" (os `@CT` / a tag de origem que provam a regra) e "Release" (a do item). `lerMapa` aceita os dois formatos. Batimento
   agrupado por contexto (ou release). Teste em `mapa.test.mjs` ("a tela da migração…", "o batimento…").
4. Foto: `fotoDaExtracao` ganha `cenarios: { <fatia>: ["CT-001", …] }` (lidos dos `.feature` gravados) e a data; `diferencaDe` não
   muda. Teste em `mapa.test.mjs` (a foto gravada pelo projeto tem os cenários da F1).
5. Molde fora do caminho da migração: `lerMigracao` não lê molde com `migration/`; `sincronia.mjs` não cobra molde; `reversa grade`
   avisa "com a migration/, o épico é o contexto: veja `sabia reversa migracao`"; o passo `molde` só sem `migration/` (`projeto.md`
   ganha a saída em `origem-reversa`). Testes em `reversa.test.mjs`/`sincronia.test.mjs`/teste dos fluxos.

**(e)** Ambíguo:
- Sem `migration/` (extração antiga, só units): o molde e a tabela Itens continuam? Proponho que sim (o plano fala "na migração", e a
  entrega 1 manteve os dois caminhos).
- Onde fica a Fonte de cada item, se a tabela Itens sai (ficha `regras`, campo novo `fonte`, ou o backlog)? Proponho `regras` na ficha.
- No mapa, "Grupo e categoria" sai sem substituto, ou vira "Contexto"? O batimento e a tela agrupam por casa hoje.
- Projeto já gravado com molde: a decisão diz "o agente pergunta e decide (refazer ou acrescentar)"; o `sabia reversa atualizar`
  converte o mapa e a cobertura antigos, ou só o agente?

## Ordem sugerida dos passos

Cada linha é um commit ("3.9.4, entrega 2: …"), com `npm test` em `cli/` verde.

1. Schema da ficha: `tipo_fatia`, `verificacao`, `nao_implementar` (itens 13, 14, 18 passo 1) — `ficha.test.mjs`. (`origem` e
   `onde_mexer` do plano ficam para quando houver quem os grave: `onde_mexer` sai de `lerAlvo().onde` na gravação, passo 10.)
2. `cli/migracao/fatias.mjs` puro: `tamanhoPorCenarios`, `verificacaoDe`, `tagDeOrigem`, `featureDaFatia` (itens 14, 15, 16) — `fatias.test.mjs`.
3. A ligação cenário → regra pela tag do cenário, e `regra.cenarios` (item 16 passo 1) — `reversa.test.mjs`.
4. `epicosDoAlvo` e a tabela no `reversa migracao` (item 6 passos 1-2) — `mapa.test.mjs`.
5. `processosSemExtracao` e as fatias da troca no `lerAlvo` (itens 20 e 19 passo 1-2) — `mapa.test.mjs`.
6. Rascunho: coluna "Tipo de fatia" e "Verificação"; com `migration/`, sem molde, épico pelo contexto, conferências de título (itens 6
   passo 3, 12, 13 passo 2) — `reversa.test.mjs`.
7. Rascunho: tamanho pelos cenários (aviso), verificação reforçada (aviso), regra sem cenário × especificação (erro), código morto ×
   paridade (erro), processo sem extração × pergunta/Não vai (erro), troca sem as seis (aviso) (itens 14, 15, 17, 18, 19, 20).
8. Gravação: o `.feature` da fatia e `cenarios` na ficha; `tipo_fatia`, `verificacao`, `nao_implementar`, `regras` na ficha (itens
   13, 14, 16, 18, 29 passo 1).
9. Gravação: pitch, PRD e ficha do épico aprovada (item 7) — `epico.test.mjs` novo + `reversa.test.mjs`.
10. Os arquivos (item 29): a cobertura lê as fichas; sem Itens e Molde; mapa com Cenário e Release; foto com os cenários; molde fora
    da sincronia. Um commit por arquivo.
11. Os fluxos e templates: `itens.md`, `projeto.md` (pula o `molde`), `origem-reversa.md`, `cronograma.md`, `confronto.md`,
    `releases.md` (sem limite na migração, decisão), `sa-prd/prd/passos/aprovar.md`, `sa-refinar` (detalhar, ficha), templates
    `sa-planejamento/projeto.md`, `sa-refinar/ficha.md`; `CHANGELOG.md`.

## Os formatos no modelo do Reversa (lidos em `~/Pessoal/sabia-backup-sessao/externos/reversa/agents/*/references/templates/`)

- `parity_specs.md`: `## Critérios de "paridade aceita"` com Métrica primária, Janela de observação e Critério de bloqueio. Não tem tabela
  de fluxos cobertos (o `fluxos` da entrega 1 é para quando a extração tiver; sem ela, os ids citados nos cenários).
- `target_screens.md`: não tem ator da tela; tem `**Tela crítica?**: sim | não` e as Transições de saída.
- `migration_brief.md`: `## Escopo declarado`, com `- **Incluído**:` e `- **Excluído**:`.
- "não escavado": não existe no modelo.
- `cutover_plan.md`: `## Passos do cutover`, tabela `| # | Passo | Owner | Duração | Reversível? |` (4 de exemplo); depois Plano de
  rollback, Critérios de go / no-go e Pós-cutover. Sem "virada" nem "desligar".
- `target_architecture.md`: `## Componentes` com `Componente | Tipo | Responsabilidade | Origem`; não tem "Local no alvo"; tem
  `## Bordas com o legado durante a migração` (texto livre).
- `discard_log.md`: `### BR-DESCARTAR-nnn` com Justificativa livre, `Vinculado a paradigma: sim | não` e Risco; sem categoria de motivo.
- `parity_tests/*.feature`: tags `@paridade` mais uma de tipo (`@critico`, `@idempotencia`, `@ordem`); `# spec-id: PT-001` no cabeçalho;
  sem cenário meta ou negativo marcado.
- Integração externa e sincronização: não há marca; o mais perto é `data_migration_plan.md` `## Backfill e delta` e as Bordas com o legado.
