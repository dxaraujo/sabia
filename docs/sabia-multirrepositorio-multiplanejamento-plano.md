# Sabiá multirrepositório e multiplanejamento — plano de entrega

> Plano final da demanda descrita em [sabia-multirrepositorio-multiplanejamento.md](sabia-multirrepositorio-multiplanejamento.md)
> (a "demanda"). Lá estão o porquê e as decisões; aqui, o como e em que ordem. Nada foi implementado.
> Base: Sabiá 2.4.2, 200 testes (`node --test` em `cli/`, 199 passam, 1 pulado).

## Sumário

1. [Como ler este plano](#1-como-ler-este-plano)
2. [Versões e marcos](#2-versões-e-marcos)
3. [Regras de engenharia](#3-regras-de-engenharia)
4. [Fatias](#4-fatias)
5. [Prova de ponta a ponta](#5-prova-de-ponta-a-ponta)
6. [Migração da equipe que usa o Sabiá hoje](#6-migração-da-equipe-que-usa-o-sabiá-hoje)
7. [Riscos do plano](#7-riscos-do-plano)
8. [Resumo de esforço](#8-resumo-de-esforço)
9. [Pontos para confirmar antes de começar](#9-pontos-para-confirmar-antes-de-começar)

## 1. Como ler este plano

- **Fatia** = uma entrega vertical, com testes e documentação dela, que deixa o Sabiá funcionando. A numeração é a
  da seção 10 da demanda.
- **Tamanho:** P (até ~1 dia), M (2 a 4 dias), G (mais de 4 dias). Pela regra do próprio Sabiá, **toda fatia G é
  dividida antes de começar**; a divisão sugerida já vai junto (1a, 1b…).
- **CT-nn** = critério de aceite falsificável. Cada um vira teste automatizado no `cli/` (ou no `prova.test.mjs`) com
  a marca `<fatia> CT-nn`.
- **Arquivos** = onde a mudança cai. Os números de linha são do 2.4.2 e servem de ponto de partida.

## 2. Versões e marcos

A mudança do formato do id, do formato dos agentes e da pasta dos ADRs **quebra compatibilidade**: o marco da base é
uma versão maior.

| Marco | Versão | Fatias | O que a equipe de hoje ganha |
|---|---|---|---|
| M1 — Base | **3.0.0** | 1 a 6 | Ids com sigla, agentes simples, ADRs e glossário no `.sabia/`, migração feita |
| M2 — Multiplanejamento | **3.1.0** | 7 a 13 | Segunda equipe no mesmo repositório, painel por equipe, roadmap de todas, impedimento entre equipes |
| M3 — Multirrepositório | **3.2.0** (+ `mcp-gitlabpr` novo) | 14 a 18 | Fatias que atravessam backend e frontend em repositórios separados |
| Fechamento | 3.2.x | 19 | Documentação revista de ponta a ponta |

Depois do M1, as trilhas M2 e M3 podem andar em paralelo; a fatia 18 espera a 11.

```
1 ──┬── 3 ──┬── 6 (migração) ──► M1 3.0.0
    ├── 4 ──┘
2 ──┤   5 ──┘
    │
    ├── 7 ──┬── 10
    │       ├── 11 ──┬── 13 ──► M2 3.1.0
    ├── 8 ──┴── 9    │
    ├── 12           │
    │                │
    ├── 14 ──┬── 16 ─┤
    │        │       ├── 17 ── 18 ──► M3 3.2.0
    └── 15 ──┴───────┘
                                     19 ──► fechamento
```

## 3. Regras de engenharia

Valem para todas as fatias.

1. **Nenhum caminho de planejamento fixo no código.** Toda leitura passa por um módulo só (`cli/equipes.mjs`, fatia
   1). O `prova.test.mjs` ganha a checagem: nenhum `".sabia/planejamento` literal fora dele.
2. **Um regex de id só**, exportado pelo mesmo módulo. A prova falha se aparecer outro `[A-Z]{2,3}-\d` no CLI.
3. **Teste primeiro**, como manda o próprio Sabiá: cada CT entra vermelho e sai verde.
4. **Fixtures com duas equipes e dois repositórios** a partir da fatia 7 e da 14; os testes de uma equipe continuam
   (o caso N = 1).
5. **Os fluxos mudam pelo compilador**: todo passo editado continua passando no `compilar.test.mjs` e na `sabia rota`.
6. **Cada fatia atualiza** a ajuda do CLI e a referência da skill que ela toca; a fatia 19 só revisa o conjunto.
7. **Versão** no `plugin.json` e no `cli/package.json` só no fechamento de cada marco.

## 4. Fatias

### Marco M1 — Base (3.0.0)

#### Fatia 1 — Equipe, sigla e id · M

**Objetivo.** O Sabiá conhece equipes e siglas e resolve a equipe ativa, sem mudar o comportamento de quem tem uma
equipe.

**Escopo.**
- `cli/equipes.mjs` (novo): leitura e validação da chave `equipes`; `ID_ITEM` e `partesDoId(id)` (sigla, série,
  número); `equipeAtiva({ raiz, exec, equipe, id })` pela ordem da demanda 4.4; `planejamentoDe(equipe)`; leitura do
  formato antigo (sem `equipes` → uma equipe implícita, sem sigla, `planejamento = produto`).
- `cli/agentes.mjs`: `CHAVES` e `validarCfg` aceitam `equipes` e `integracao`; `produto` e `branch_base` na raiz só no
  formato antigo.
- `cli/sabia.mjs`: comando `sabia equipe [--equipe X] [--id X] [--json] [--projeto P]`.
- Os 5 regex de id (`cli/acoes.mjs:228`, `cli/item.mjs:16,27`, `cli/telas.mjs:207`, `cli/documentos.mjs:15`) passam
  a usar a constante.
- `skills/sa-setup/references/agentes.md`: o esquema novo.

**Critérios de aceite.**
- CT-01 Sigla com 2 ou 6 letras, minúscula, repetida ou igual a uma série reservada (`EP`, `FT`, `AT`, `IM`, `BD`,
  `IN`, `OP`, `EX`, `ATA`, `CT`, `ADR`, `GL`, `HF`, `UC`, `REG`, `MSG`, `EL`, `RF`, `RNF`, `ET`, `DEV`, `ESP`, `ATD`,
  `REV`) → erro de validação que cita a regra.
- CT-02 `integracao` com uma equipe só → erro; com duas → aceita.
- CT-03 Duas equipes com a mesma pasta de planejamento, ou uma dentro da outra → erro.
- CT-04 `ID_ITEM` aceita `COR-FT-031`, `CADAS-EP-04`, `FT-031`; recusa `CO-FT-031`, `COR-FT-`, `cor-ft-031` fora da
  leitura de pasta.
- CT-05 `sabia equipe` resolve: `--equipe` > id com sigla > branch de trabalho > branch base > usuário do git em um
  `equipe.json` só > equipe única > "pergunte" (com as candidatas); cada caso com o `por` no `--json`.
- CT-06 Projeto 2.4.2 sem a chave `equipes`: `sabia equipe` devolve a equipe implícita e todos os 200 testes de hoje
  continuam verdes.

**Testes.** `cli/equipes.test.mjs` (novo); casos novos em `agentes.test.mjs` (validação).
**Riscos.** A ordem de resolução surpreender alguém → o `--json` diz sempre por onde resolveu.

#### Fatia 2 — Agentes em Markdown + capacidade · G → 2a, 2b, 2c

**Objetivo.** Os agentes viram prompt + skills + uma capacidade (`leitura` · `escrita`); a proteção forte passa a ser
conferida no GitLab (demanda 6.8, Apêndice C).

**2a — Gerador (M).**
- `skills/sa-setup/assets/agents/perfis.json`: sai `modelos`, `harness`, `segredos`, `autopilot`, `liberacoes`; fica
  por agente `mode`, `capacidade`, `skills`, `subagentes`.
- `cli/agentes.mjs`: sai o motor de regras (`permissoes`, `valoresDo`, os marcadores de regra, `EFEITOS`,
  `CATEGORIAS`, `LACUNAS`); fica o tradutor: Kiro (`tools` só de leitura ou com escrita) e opencode (`mode`,
  `permission.edit: deny` para `leitura`).
- `cli/agentes.test.mjs`: reescrito para o tradutor.
- CT-01 `leitura` no Kiro → `tools` sem escrita nem shell de escrita; no opencode → `permission.edit: deny`.
- CT-02 O agente gerado não contém nenhuma branch, caminho de projeto ou URL (nenhum `{{` sobra).
- CT-03 `agentes.json` com `elm.regras` ou `agentes.<n>.permissao` → aviso "chave descontinuada, ignorada" (não erro),
  para a migração passar.

**2b — Travas em texto (P).**
- `fluxo/travas.json` e os prompts em `skills/sa-setup/assets/agents/*.md`: o que era regra vira frase (não editar o
  harness, não ler segredo, `curl` só nas URLs de teste, push só da própria branch no autopilot).
- CT-04 Cada trava que saiu do `perfis.json` tem a frase correspondente no prompt do agente dono (teste lista as duas).

**2c — Setup confere o GitLab e o sandbox (M).**
- `fluxo/sa-setup/configurar/passos/gitlab.md` e `git.md`: conferir pela API do GitLab que a branch base (e a de
  integração, quando houver) está protegida, sem force push e com merge só por MR com aprovação; sem isso, aviso e
  `autopilot: desligado` gravado no `agentes.json`.
- `fluxo/sa-desenvolver/iniciar/passos/autopilot.md`: só oferece o autopilot com o sandbox do harness ligado e o
  autopilot liberado pela setup.
- Guia curto por harness (Kiro e opencode) em `skills/sa-setup/references/`: como ligar o sandbox e o que liberar
  para perguntar menos.
- CT-05 Branch base sem proteção → a setup avisa e grava o autopilot desligado; o `iniciar` não oferece o autopilot.
- CT-06 Com proteção e sandbox → o autopilot é oferecido como hoje.

**Riscos.** Mais pedidos de permissão no dia a dia → o guia diz o que liberar. GitLab sem permissão de administrador
para conferir a proteção → a setup pergunta à pessoa e registra a resposta.

#### Fatia 3 — Nomes com a sigla · G → 3a, 3b, 3c

**Objetivo.** Tudo o que nasce de um id nasce com a sigla (demanda 4.2).

**3a — Cadastro e triagem (M).**
- `cli/acoes.mjs` (`criar`): o próximo id da série na pasta da equipe, com `<SIGLA>-`; o slug e os nomes de ficha,
  registro e épico com a sigla.
- `fluxo/cadastro.md`, `fluxo/sa-triar/*`, `skills/sa-triar/references/backlog.md`, `skills/sabia/SKILL.md:50-52`.
- CT-01 Backlog com `COR-FT-030` e `FT-029` (antigo) → o próximo é `COR-FT-031`.
- CT-02 A ficha nasce em `fatias/COR-FT-031-<slug>.md`, com o título `# COR-FT-031 · …`.

**3b — Branch, spec, archive, worktree (M).**
- `cli/status.mjs` (`pastasDaSpec`, `fechamentoDe`, MR mesclado), `cli/item.mjs`; `fluxo/sa-desenvolver/iniciar/passos/branch.md`,
  `pasta.md`; `fluxo/sa-especificar/archive*`; `fluxo/sa-plano/*` (nome da pasta da spec); templates de `status.md`.
- CT-03 `pastasDaSpec("COR-FT-031")` acha `.kiro/specs/cor-ft-031-x/` e não acha `pag-ft-031-x/` nem `ft-031-x/`.
- CT-04 O MR da branch `feature/PAG-FT-031` não marca `COR-FT-031` como mesclado.

**3c — Commit, teste, `elm/`, ata, EWM (M).**
- Padrão de commit na setup; marca `<id> CT-nn` (`acordos.ct_no_teste`); nomes de `elm/` provisórios
  (`fluxo/tipos.json`, `sa-especificar.elm`); série das atas (`cli/documentos.mjs:176-182`, `sa-especificar.reuniao`);
  títulos do IB e da tarefa (`fluxo/sa-elm/item/passos/ib.md`, `tarefa.md`).
- CT-05 A ata nova é `COR-ATA-08-…` quando a maior da sigla é `COR-ATA-07`, mesmo com `ATA-09` antiga na pasta.
- CT-06 O id provisório de artefato é `HF-COR-FT-01` e o arquivo `COR-FT031-01-HF-<slug>.md`.

#### Fatia 4 — ADRs em `.sabia/adr/` · P

- Padrão da chave `adr` = `.sabia/adr`; nome `<SIGLA>-NNNN-<titulo>.md`, NNNN = maior da sigla + 1.
- `skills/sa-setup/references/agentes.md:45`, `wizard.md:293`; `fluxo/sa-setup/configurar/passos/glossario.md`
  (parte dos ADRs); `fluxo/sa-desenvolver/codificar/passos/as-built.md:10`; `fluxo/sa-plano/plano/passos/decisoes.md`;
  `skills/sa-setup/assets/steering/sabia.md:53`; `skills/sabia/SKILL.md:157`; o painel (índice de documentos).
- CT-01 Com `COR-0007` e `PAG-0003` na pasta, o próximo ADR da COR é `COR-0008`.
- CT-02 A chave `adr` apontando para `docs/adr` continua funcionando (projeto que não moveu).

#### Fatia 5 — Glossário como escolha do projeto · M

- Chave `glossario`: `"doors"` · `".sabia/glossario.md"` · `null` (demanda 6.3).
- `fluxo/sa-setup/configurar/passos/glossario.md` (pergunta sempre; com ELM, as duas opções);
  `fluxo/sa-elm/setup/passos/gl.md` (só informa se a PA tem GL); `fluxo/sa-entrevistar/entrevistar/passos/linguagem.md`
  (decide pela chave); `fluxo/sa-prd/prd/passos/entender.md` e `escrever.md`, `sa-especificar.elm` (GL só com
  `"doors"`); `fluxo/sa-elm/publicar/passos/fonte.md`, `sa-elm.lint`; validação em `cli/agentes.mjs`; leitor do
  glossário no painel.
- CT-01 Com ELM e `glossario: ".sabia/glossario.md"`, a entrevista grava o termo no arquivo e não cria `GL` em `elm/`.
- CT-02 Sem ELM, `"doors"` → erro de validação.
- CT-03 Com `"doors"`, o comportamento é o de hoje (o teste de hoje continua verde).

#### Fatia 6 — Migração · G → 6a, 6b

**6a — `sabia equipes migrar <sigla>` (M).**
- Cria `equipes` com a equipe; renomeia ids em `backlog.md`, fichas, épicos, registros, sprints, atas, `status.md`,
  specs (pastas e conteúdo), ADRs (e move para `.sabia/adr/`); move as Regras aprendidas da retrospectiva para
  `regras-aprendidas.md`; regera agentes e `sabia.md`; grava `id antigo → id novo` no commit.
- Roda em **modo prévia por padrão** (`--gravar` para valer), como o `sabia agentes gerar`.
- CT-01 Fixture 2.4.2 com 5 itens, 2 specs, 1 archive, 2 ADRs e 1 ata → depois da migração, nenhum id sem sigla nos
  arquivos (busca pelo regex antigo devolve zero) e a tabela de/para no commit.
- CT-02 Rodar duas vezes não muda nada na segunda.
- CT-03 Sem `--gravar`, nada muda no disco.

**6b — Fora do repositório e histórico (M).**
- Passos com o "sim" da pessoa: branches remotas abertas (renomear), títulos de IB e tarefa no EWM (`sa-elm`), marcas
  `CT-nn` nos testes (lista os arquivos; a troca é commit normal).
- O roteiro do rebase impresso (demanda, seção 7): `git filter-repo --message-callback` ou `git rebase` com
  `exec`, a tabela `hash antigo → hash novo`, a sequência proteger/desproteger no GitLab, o aviso para todos clonarem
  de novo.
- CT-04 O roteiro impresso, aplicado numa fixture com 10 commits, deixa zero mensagens com id sem sigla e produz a
  tabela de hashes.

### Marco M2 — Multiplanejamento (3.1.0)

#### Fatia 7 — CLI pela pasta da equipe · G → 7a, 7b

**7a — Leitura (M).** `cli/status.mjs`, `metricas.mjs`, `cerimonia.mjs`, `item.mjs`, `documentos.mjs` leem
`planejamentoDe(equipeAtiva)`; `sabia status` e `sabia metricas` com `--equipe` e `--todas`.
- CT-01 Fixture com COR e PAG: `sabia status --equipe PAG` só traz itens `PAG-*`; `--todas` traz as duas, separadas.
- CT-02 `sabia metricas --todas` não soma a vazão das duas equipes num número só.
- CT-03 A prova não acha `".sabia/planejamento` literal fora de `equipes.mjs`.

**7b — Escrita (M).** `cli/acoes.mjs`: `podeGravar` compara com a base da equipe ativa; identidade pelo `equipe.json`
da equipe; todas as ações gravam na pasta dela.
- CT-04 Na `develop-pag`, gravar um item da COR → recusa com "o quadro da COR grava na develop-cor".
- CT-05 Pessoa em duas equipes com papéis diferentes: o papel que vale é o do `equipe.json` da equipe ativa.

#### Fatia 8 — Fluxos com `<planejamento>` e commit na base · G → 8a, 8b

**8a — Marcador (M).** Os 63 arquivos de `fluxo/`, `template/` e `skills/` que citam `.sabia/planejamento` passam a
`<planejamento>`, com a linha de cabeçalho do passo. O compilador (`cli/compilar.mjs`) valida: passo que cita
`<planejamento>` tem a linha; nenhum passo cita o caminho literal.
- CT-01 `compilar.test.mjs`: um passo com `.sabia/planejamento/` literal → erro de compilação.
- CT-02 `sabia rota` de um passo mostra o marcador e a frase.

**8b — `commit-na-branch-base` (M).** `fluxo/commit-na-branch-base.md`, `fluxo/travas.json`: a base é a da equipe
ativa; a trava da pasta; a exceção do merge que vem de `origin/<integracao>`.
- CT-03 Commit na `develop-cor` com arquivo de `planejamento/pag/` → recusa.
- CT-04 Histórico da `develop-cor` com um merge cujo segundo pai é de `origin/develop` (integração) → aceito; com
  outro merge → o aviso de hoje.
- CT-05 Com uma equipe e sem `integracao`, a regra é a de hoje.

#### Fatia 9 — Steering · M

- `skills/sa-setup/assets/steering/sabia.md`: seção Equipes (gerada) e a regra do `npx sabia equipe`; sai a parte
  das Regras aprendidas da equipe.
- `fluxo/sa-planejamento/retrospectiva/*`: grava em `<planejamento>/regras-aprendidas.md`; `sa-revisar`, `sa-plano`
  leem as duas fontes; `template/sa-planejamento/regras-aprendidas.md`.
- `cli/agentes.mjs`: imprime a seção Equipes (o mesmo mecanismo das tabelas de toolkit).
- CT-01 O `sabia.md` gerado com duas equipes tem a tabela com as duas e a regra do comando.
- CT-02 A retrospectiva da PAG grava no arquivo da PAG; o revisor de um item da PAG cita as regras da PAG e as do
  repositório, nunca as da COR.

#### Fatia 10 — `sabia equipes adicionar` · M

- Cria a pasta pelo template; na segunda equipe, `git mv` da primeira para `planejamento/<sigla>/`; atualiza
  `equipes`; oferece `integracao`; regera agentes e `sabia.md`. Também `sabia equipes listar`.
- `fluxo/sa-setup/configurar` e `sa-planejamento.inicial`: "mais de uma equipe?" e a pasta da nova.
- CT-01 Uma equipe → `adicionar PAG` → `planejamento/cor/` e `planejamento/pag/`, nenhum arquivo solto, nenhum id
  alterado, `git log --follow` da ficha antiga mostra o histórico.
- CT-02 Mistura de arquivos soltos e subpastas → o CLI recusa com a explicação.

#### Fatia 11 — Painel · G → 11a, 11b

**11a — Por equipe (M).** Seletor no topo, rota `/<sigla>/…`, abre na equipe ativa; o quadro e as abas leem a pasta
da equipe; comandos copiados com o id completo.
- CT-01 `/<sigla>/` de cada equipe mostra só os cards dela.
- CT-02 Todo comando copiável da página do item contém o id com a sigla.

**11b — Roadmap de todas (M).** Aba só leitura com as releases de todas as equipes numa linha do tempo, lidas do
`roadmap.md` de cada uma (da base de cada equipe no remoto, como no impedimento).
- CT-03 Duas equipes com releases sobrepostas → as duas linhas aparecem, com o avanço de cada release.
- CT-04 Sem acesso ao remoto de uma equipe → a linha dela aparece marcada "não atualizada", sem quebrar a página.

#### Fatia 12 — ELM por equipe · M

- `equipes[].elm` (time, categoria, linha do tempo, backlog) preenchido pela `sa-elm.setup` por equipe; `sa-elm.item`,
  `iteracao`, `importar-backlog`, `conferir`, `horas` usam os da equipe ativa; `skills/sa-elm/references/pa.md`.
- CT-01 Com a COR ativa, a chamada de criar IB leva o time, a categoria e a iteração de backlog da COR (MCP simulado).
- CT-02 `importar-backlog` filtra pelo backlog da equipe ativa.

#### Fatia 13 — Impedimento entre equipes · M

- `skills/sa-triar/references/backlog.md` (`por` em lista); `cli/acoes.mjs` (`impedir` aceita lista e confere ids de
  outras equipes no remoto); `cli/status.mjs` (revalidação e os avisos); `cli/item.mjs` e telas (os avisos na equipe
  impedida e na que impede); `fluxo/sa-status/*` (painel, pendências, situação).
- CT-01 `por PAG-FT-012` com a PAG-FT-012 `concluida` na `origin/develop-pag` → aviso "resolvido: pode liberar"; o
  item continua impedido.
- CT-02 `por PAG-FT-012, PAG-EP-03` com só um concluído → aviso parcial com o que falta.
- CT-03 Item do `por` cancelado → "reveja o impedimento".
- CT-04 Id inexistente → aviso de atenção; sem remoto → "não deu para conferir", sem erro.
- CT-05 No quadro da PAG, o card da PAG-FT-012 mostra "citada como impedimento de COR-FT-031".
- CT-06 `por COR-FT-010` da própria equipe é revalidado pelo backlog local.

### Marco M3 — Multirrepositório (3.2.0)

#### Fatia 14 — Repositórios · M

- Chave `repositorios`; `principal`; validação; `.sabia/local/repositorios.json` (caminho por máquina);
  `sabia repos clonar · atualizar · listar`; seção Repositórios no `sabia.md` (gerada); `npx sabia equipe` passa a
  mostrar a base da equipe em cada repositório.
- CT-01 Dois repositórios, um principal → validação ok; dois principais ou nenhum → erro.
- CT-02 `sabia repos clonar` com remoto local (fixture `git init --bare`) cria a pasta no caminho do `sabia.md`.
- CT-03 `.sabia/local/repositorios.json` muda o caminho só naquela máquina.

#### Fatia 15 — MCP `gitlabpr` · M (fora deste repositório)

- No repositório do `mcp-gitlabpr`: parâmetro de projeto em todas as tools (padrão: o `origin`, para não quebrar);
  versão nova; o `mcp.json` do Sabiá aponta para ela.
- **Pré-requisito:** acesso ao repositório do MCP nesta sessão de trabalho (hoje só `dxaraujo/sabia` está liberado).
- CT-01 Criar, ler e mesclar MR num projeto que não é o `origin`.
- CT-02 Sem o parâmetro, o comportamento é o de hoje.

#### Fatia 16 — Comandos por repositório e base por repositório · M

- `## Comandos` e `## Verificação de aceite` com uma coluna por repositório (ou módulo dele), com o caminho do
  repositório no comando; `branches_base` por repositório; `sa-setup` detecta stack e toolkit por repositório.
- CT-01 O validar de uma alteração em `repos/frontend` roda a coluna do frontend.
- CT-02 A base da COR no frontend é `dev-cor` quando `branches_base.frontend` diz isso.

#### Fatia 17 — Item em N repositórios · G → 17a, 17b, 17c

**17a — Iniciar e `status.md` (M).** Branch em cada repositório tocado; `status.md` com a tabela Repositório · Branch
· MR · Estado; worktree por repositório no autopilot.
- CT-01 Fatia com backend e frontend → duas branches `feature/COR-FT-031` e a tabela com as duas linhas.

**17b — Codificar e MR (M).** Backpressure por repositório; um MR por repositório, com os links cruzados e o link da
spec; a spec no principal (branch só de spec quando o principal não tem código tocado).
- CT-02 Os dois MRs citam um ao outro e a spec.
- CT-03 Principal de produto → existe a branch `feature/COR-FT-031` no principal só com a spec.

**17c — Encerrar (M).** Acompanha todos os MRs; `concluida` e archive só com todos mesclados; o merge de cada MR
continua com o "sim" da pessoa e na ordem que ela escolher.
- CT-04 Um MR mesclado e outro aberto → o item não conclui; o aviso diz qual falta.
- CT-05 Os dois mesclados → conclui e arquiva a spec.

#### Fatia 18 — Painel com N MRs · M

- O card e a página do item mostram um MR por repositório, com o estado de cada um; "mesclado" só com todos.
- CT-01 Card de item com dois MRs, um mesclado → o card mostra 1/2.

### Fechamento

#### Fatia 19 — Documentação · M

- README (as tabelas "O que a setup instala" e "Onde as coisas moram", o diagrama), `skills/sabia/SKILL.md`, ajuda
  do CLI, referências da `sa-setup`; um guia "várias equipes" e um "vários repositórios"; o mapa interativo
  (`gh-pages`), se mudar o fluxo.
- CT-01 Nenhum `docs/adr`, `FT-nnn` sem sigla ou `.sabia/planejamento/` literal na documentação, fora dos exemplos do
  formato antigo na migração.

## 5. Prova de ponta a ponta

Ao fim de cada marco, o `cli/prova.test.mjs` ganha um cenário completo, com fixtures sintéticas:

| Marco | Cenário |
|---|---|
| M1 | Projeto 2.4.2 → `sabia atualizar` → `sabia equipes migrar COR --gravar` → cadastro de um item novo (`COR-FT-…`) → agentes gerados sem regras finas → `sabia rota` ok |
| M2 | O projeto do M1 → `sabia equipes adicionar PAG` → cada equipe cadastra e impede um item; COR impedida por PAG; PAG conclui; o painel da COR mostra "resolvido" e o da PAG mostra "citada como impedimento"; o roadmap mostra as duas |
| M3 | Principal + `repos/frontend` (remotos `--bare` locais) → um item que toca os dois → duas branches, dois MRs simulados → encerrar só com os dois mesclados |

## 6. Migração da equipe que usa o Sabiá hoje

Acontece **uma vez**, depois do M1 publicado, com a equipe combinada:

1. Fechar ou mesclar os MRs abertos; ninguém com commit local por publicar.
2. `npx sabia@3 atualizar` no projeto.
3. `npx sabia equipes migrar <SIGLA>` (prévia) → conferir → `--gravar`.
4. Seguir o roteiro impresso: renomear branches remotas abertas, títulos no EWM, marcas `CT-nn`.
5. Abrir a proteção da base no GitLab, aplicar o rebase do histórico pelo roteiro, push com `--force-with-lease`,
   fechar a proteção.
6. Todos clonam de novo e apagam `.sabia/local/wt/`.
7. `npx sabia agentes gerar --gravar` e a `sa-setup` confere a proteção (fatia 2c).

## 7. Riscos do plano

| Risco | Efeito | Resposta |
|---|---|---|
| O modelo grava na pasta de outra equipe | planejamento misturado | travas da demanda 4.6: comando decide, marcador nos passos, commit confere a pasta |
| A fatia 8a é grande (63 arquivos de texto) | revisão cansativa, erro de cópia | mudança mecânica e validada pelo compilador (CT-01 da 8a); revisão por amostragem + a prova |
| Rebase do histórico | clones quebrados, MRs perdidos | roteiro com checklist, feito uma vez, com a equipe parada (seção 6) |
| `mcp-gitlabpr` em outro repositório | a trilha M3 trava | pedir acesso antes de começar o M3; a 15 é a primeira do marco |
| Ler o remoto de outra equipe (impedimento, roadmap) deixa o painel lento | painel demora | um `git fetch` por montagem, com cache curto; aviso "não atualizado" em vez de esperar |
| Mais pedidos de permissão no harness | atrito no dia a dia | guia por harness (2c) |
| GitLab sem a proteção configurável por quem roda a setup | autopilot desligado | a setup explica o que pedir ao administrador |

## 8. Resumo de esforço

| Marco | Fatias | P | M | G (já divididas) |
|---|---|---|---|---|
| M1 | 1–6 | 1 (4) | 2 (1, 5) | 3 (2, 3, 6 → 8 partes M/P) |
| M2 | 7–13 | — | 4 (9, 10, 12, 13) | 3 (7, 8, 11 → 6 partes M) |
| M3 | 14–18 | — | 4 (14, 15, 16, 18) | 1 (17 → 3 partes M) |
| Fechamento | 19 | — | 1 | — |
| **Total** | **19 fatias → 29 entregas** (M1: 11 · M2: 10 · M3: 7 · fechamento: 1) | | | |

Ordem de grandeza: M1 é o maior marco (quebra de formato e migração); M2 e M3 são parecidos entre si.

## 9. Pontos para confirmar antes de começar

São de execução, não de produto; com eles, o plano está pronto para virar backlog.

| # | Ponto | Proposta |
|---|---|---|
| E1 | Versões: 3.0.0 (base), 3.1.0 (multiplanejamento), 3.2.0 (multirrepositório), em vez de uma versão só no fim | sim: a equipe de hoje ganha o M1 cedo e a migração acontece antes da segunda equipe |
| E2 | A sigla da equipe que usa o Sabiá hoje (para a migração e para os exemplos) | a definir pela equipe |
| E3 | Acesso ao repositório do `mcp-gitlabpr` para a fatia 15 | liberar antes do M3 |
| E4 | Esta demanda entra no backlog do próprio Sabiá (com as fatias acima como itens) ou segue por este documento | seguir por este documento e pelas branches, uma por fatia |
