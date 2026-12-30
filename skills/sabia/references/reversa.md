# Documentação do legado — a extração do Reversa

Em projeto legado, o [Reversa](https://github.com/sandeco/reversa) lê o código e grava a documentação do sistema
**como ele é hoje**; o Sabiá conduz **o que vai mudar**. Vale quando a linha Documentação do legado da seção
Especificação do `.sabia/sabia.md` aponta a pasta (padrão `_reversa_sdd/`). Sem a linha, ou com `não há`, ignore este
arquivo.

O Sabiá só lê a extração: nunca grava em `_reversa_sdd/`, `.reversa/`, `_reversa_forward/` nem `_reversa_bugs/`, e
não roda as skills `reversa-*`. O ciclo para frente é o do Sabiá (`sa-refinar` → `sa-plano` → `sa-desenvolver`), não o
`/reversa-forward`.

## O que vale como fato

Cada afirmação da extração traz a confiança:

| Marca | O que é | No Sabiá |
|---|---|---|
| 🟢 confirmado | tirado do código, com arquivo e linha | fato, citado com o arquivo da extração e o `caminho:linha` do código |
| 🟡 inferido | deduzido de padrão | pista: confira no código antes de citar; sem conferir, vai para Não encontrado ou Em aberto |
| 🔴 lacuna | o código não diz | pergunta para a pessoa (`sa-entrevistar`); nunca vira regra sozinha |

- **Precedência**: código → requisito aprovado e DOORS → extração 🟢. A extração nunca é o texto oficial do
  requisito: com ELM, o oficial é o requisito aprovado.
- **Idade**: a extração é uma foto. Diga a data dela (o último commit que tocou a pasta) junto do que achou; se o
  código do trecho tocado tem commit mais novo, avise "a extração do Reversa é anterior a <n> commits neste trecho" e
  confira no código o que citar.
- **Divergência** entre a extração e o código é um achado (seção Documentação × código da pesquisa); quem decide
  o que fazer é quem chamou.
- Regra ou fluxo que só existe na extração, sem requisito no ELM, é **requisito não documentado**: entra nos artefatos
  afetados como `inclui`, e o rascunho sai no template do tipo, pela `sa-especificar.elm`.

## Onde ficam os arquivos

- A pasta é o `output_folder` do `.reversa/state.json` (padrão `_reversa_sdd`); a linha do `.sabia/sabia.md` traz o
  valor real.
- **Por unit**: uma pasta por unit, com `requirements.md` (requisitos, critérios de aceitação em Dado/Quando/Então,
  MoSCoW), `design.md` (fluxos e regras) e `tasks.md`, mais os opcionais `contracts.md`, `flows.md`, `edge-cases.md`,
  `decisions.md`, `legacy-mapping.md` e `questions.md`. A unit é módulo, caso de uso, endpoint, feature ou módulo com
  casos de uso aninhados, conforme a `granularity` da seção `[specs]` do `.reversa/config.toml`; o nome da pasta segue
  o idioma da extração. A `traceability/code-spec-matrix.md` diz qual unit cobre cada arquivo do código: chegue à unit
  por ela, não pelo nome.
- **Globais**, na raiz da pasta: os demais arquivos da tabela abaixo. Parte deles só existe conforme o `doc_level`
  (`essencial` · `completo` · `detalhado`): arquivo que a tabela cita e a extração não tem vai para Não encontrado.
- O `tasks.md` da unit e as pastas `migration/`, `_pricing/`, `brainstorms/` e `sdd/` (projeto novo pelo
  `/reversa-new`) não são fonte do Sabiá. Uma exceção: ao planejar a migração inteira (`sa-planejamento.projeto`), a
  `migration/` diz o descarte proposto, os testes de paridade e o plano de virada; e, no plano da fatia migrada (`sa-plano.plano`), a
  arquitetura alvo dá o design (o `tasks.md` e o `design.md` da unit ficam só para consulta).

## Quem lê o quê

| Fluxo | Arquivos da extração | Para quê |
|---|---|---|
| `sa-pesquisar.pesquisar` | `traceability/code-spec-matrix.md`, `<unit>/requirements.md` e `<unit>/design.md` (e `contracts.md`, `flows.md`, `legacy-mapping.md` da unit), `code-analysis.md`, `data-dictionary.md`, `database/`, `flowcharts/`, `sequences/` | do arquivo de código à spec do componente e de volta, antes de varrer o código |
| `sa-entrevistar.entrevistar` | `questions.md` (o da raiz e o `<unit>/questions.md`), `gaps.md`, `confidence-report.md`, `domain.md` | o 🟢 responde sozinho; o 🔴 e as perguntas já escritas vão à pessoa, só do trecho tocado |
| `sa-refinar.moldar` · `sa-prd.prd` | `soul.md`, `domain.md`, `user-stories/`, `permissions.md`, `architecture.md`, `c4-context.md` | o vigente do épico: atores, regras e limites do que existe |
| `sa-refinar.detalhar` | `domain.md`, `state-machines.md`, `permissions.md`, `user-stories/`, `ui/` | rascunho das Regras e dos Cenários, e a busca dos artefatos afetados |
| `sa-especificar.elm` | `<unit>/requirements.md` e `<unit>/design.md` (regras e critérios de aceitação), `<unit>/edge-cases.md`, `domain.md`, `state-machines.md`, `flowcharts/` | rascunho de HF, UC ou REG do requisito não documentado, no template do tipo; o que não é 🟢 vai ao Em aberto |
| `sa-especificar.documentar` | `npx sabia reversa inventario --unit <nome>`, `<unit>/requirements.md`, `user-stories/`, `domain.md`, `ui/` | os requisitos do que já existe, reunidos por assunto; o 🟢 se aprova de uma vez, o 🔴 vira pergunta |
| `sa-plano.plano` | `architecture.md`, `c4-*.md`, `adrs/`, `<unit>/decisions.md`, `erd-complete.md`, `openapi/`, `traceability/spec-impact-matrix.md`, `dependencies.md`; na migração, `migration/target_architecture.md`, `topology_decision.md`, `target_data_model.md`, `target_screens.md`, os `contracts.md` e `openapi/` da unit, e, como referência, `<unit>/legacy-mapping.md`, `traceability/` e `migration/risk_register.md` | a pesquisa e o design; a matriz de impacto diz o que mais pode regredir; na migração, o design parte da arquitetura alvo |
| `sa-revisar.revisar` · `sa-verificar.verificar` | `traceability/spec-impact-matrix.md`, `state-machines.md` | o que conferir além do trecho tocado |
| `sa-planejamento.projeto` | tudo pelo `npx sabia reversa inventario`: `business-rules.md`, `<unit>/requirements.md`, `<unit>/questions.md`, `questions.md`; e `dependencies.md`, `traceability/spec-impact-matrix.md`, `data-dictionary.md`, `migration/` | os épicos (um por casa da grade do molde), as fatias, as perguntas com dono e as precedências do projeto que troca o legado |
| `sa-atender.atender` | `domain.md`, `<unit>/design.md`, `data-dictionary.md` | explicar como o sistema se comporta hoje |

## A migração inteira

O `npx sabia reversa inventario [pasta]` lê a extração e conta as regras pela confiança; com `--unit <nome>`, mostra cada uma.
O projeto que sai dela tem o `<planejamento>/cobertura.md`: que regras cada item cobre, as perguntas com dono, o que já
existe no sistema novo e o que não vai, com o motivo; com a `migration/`, também a tabela Candidato a RNF (os Requisitos Não
Funcionais que o Reversa inferiu: o aceito vira RNF pelo `npx sabia requisitos novo RNF`, o descartado fica, com o motivo). O `npx sabia reversa cobertura` o confere contra o backlog: toda regra 🟢 está num item que não foi
cancelado, no Já existe ou no Não vai, e toda lacuna 🔴 tem dono. A regra que está no catálogo e numa unit é uma só, com a confiança mais
baixa; a que não tem id ganha um número (`emprestimo/R3`), que não muda mais depois que o projeto é
gravado: a regra nova ganha o seguinte, e o da retirada não volta.

**Os comandos da migração** (todos só leem a extração):

| Comando | O que faz |
|---|---|
| `reversa inventario` | as regras, as decisões do Curator, as perguntas e o que não foi lido |
| `reversa migracao` | o que há em `migration/` além das regras: escopo, de-para de módulos e dados, telas, riscos e virada |
| `reversa grade` | grupo × categoria do molde, com as casas vazias e as regras sem casa |
| `reversa cobertura` | toda regra 🟢 tem destino, e toda pergunta tem dono |
| `reversa mapa` | cada regra com o legado, a decisão, o item, o sistema novo, a prova e o estado; `--gravar` escreve o `mapa-migracao.md` |
| `reversa batimento` | quantas regras estão provadas e quais faltam; o farol da virada, que não a impede. Na atualização de versão, os cenários do `cenarios.md`. Com `--aceitar`, registra o desvio: quem aceitou, quando e o que faltava |
| `reversa atualizar` | o que mudou na extração desde a foto (`extracao.json`) e em quais itens |
| `reversa devolver` | o que o projeto descobriu, em texto, para a pessoa levar ao Reversa |
| `reversa anterior` | o que o mapa de outra migração ensina a esta |

**Os estados** de uma regra, calculados e nunca digitados: `sem destino` · `planejada` (num item aberto) · `entregue` (o item
fechou, ou ela já existia, sem prova) · `provada` (há linha em `provas/`, com um
cenário que existe no item) · `não vai`; a 🟡 ou 🔴 que ninguém levou fica `a confirmar`.

**O confronto com o sistema novo** é a tabela com o id da regra na primeira coluna, a coluna Estado (`já existe` · `tem parte` ·
`faz diferente` · `não achada` · `a conferir` · `sem par`) e a de onde está. Marca própria da
equipe também serve, se o arquivo tiver a legenda dela: a tabela `Marca | Significado`, com o significado começando por
implementada, parcial, divergente, não localizada, indeterminada, sem correspondente ou deixou de existir. O CLI lê o `confronto*.md` ou `cruzamento*.md` da raiz da extração, ou o de `--confronto`; a tabela por tema
(`comparacao*.md`) vale pelas regras que cada linha cita. Com a linha `**Sistema novo:** <pasta> · commit <hash>`, a regra cujo arquivo mudou
depois daquele commit volta a `a conferir`. O que
ele diz é uma foto: aparece no `mapa-migracao.md` e se confere no código ao detalhar cada item, que corrige o confronto. Não
aparece no backlog, na sprint nem no quadro.

`addenda/` (uma por entrega, do `/reversa-sync`) é lida junto do componente que ela complementa.
