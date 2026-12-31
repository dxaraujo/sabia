# Plano da 3.9.5: as skills (levantamento)

Levantamento de 31/12/2026, sem mudança de código. Fontes citadas como arquivo:linha.

Origem: decisão 20 (`~/Pessoal/sabia-revisao/docs/revisao/decisoes.md:58-60`): a 3.9.5 é a Fase 5 (enxugar skills e fluxos) e a
prova da eficácia, com avaliação antes e depois. Pedido original: `pedido.md:25-26` ("o que o modelo carrega é meta. Corte ou divida
só com avaliação que mostre que o acerto não caiu") e `pedido.md:72` ("Meça acerto e tokens, enxugue o que é carregado e meça de novo").
Caminhos `docs/...` sem prefixo são de `~/Pessoal/sabia-revisao/docs/revisao/`; `docs/skills.md` e `docs/mercado.md` desta branch são iguais.

## 1. O que a Fase 5 propõe

Fonte: `skills.md` (13 linhas). Medida de 28/12/2026 num projeto gerado (`node cli/exemplos.mjs <pasta> --so kanban-aberto`):
623 arquivos de skill, 231.414 palavras (`skills.md:3`). Repetição entre arquivos não custa por si: o modelo só lê o passo em que
está (`skills.md:4`). O que pesa em cada uso:

1. **O `SKILL.md` traz todos os fluxos da skill** (sa-status 4.040 palavras, sa-elm 3.992). Candidato: cada fluxo num arquivo
   próprio, o `SKILL.md` só com as regras e a tabela Fluxos; não corta regra (`skills.md:8-9`).
2. **Passo comum lido de novo no mesmo fluxo**: gravar, cadastro e entrada, quando a trilha os repete (`skills.md:10`).
3. **Textos longos**: o cadastro tem 578 palavras num bloco só, e cada tipo usa uma parte (`skills.md:11`).

Ordem (`skills.md:13`): **avaliação antes, uma mudança por vez, avaliação depois. Corte só fica se o acerto não cair.**

Medida de hoje (31/12/2026, `node cli/sabia.mjs skills medir` na v3.9.4), as 3 maiores trilhas: `sa-refinar.detalhar` 34.775
palavras (mercado.md:32 dizia 34.152), `sa-prd.prd` 26.669, `sa-refinar.moldar` 22.672.

## 2. Como as skills são geradas hoje

**Fonte** (`cli/instalacao/compilar.mjs:1-2`): `fluxo/` + `template/` + `skills/` → skills comuns (`SKILL.md` + `references/`)
numa pasta de staging, uma por alvo.

- `fluxo/<skill>/regras.md` → seção `## Regras` do SKILL.md (`cli/instalacao/escrever.mjs:13,123`).
- `fluxo/<skill>/<fluxo>/<fluxo>.md` (o mestre, com `passos` no JSON) → seção `## Fluxo <fluxo>` do SKILL.md
  (`escrever.mjs:14,134-166`); `fluxo/<skill>/<fluxo>/passos/<id>.md` → `references/<fluxo>/<id>.md`, um por passo, mais
  `references/<fluxo>/grafo.md` (`escrever.mjs:238-243`). Carregamento: `cli/instalacao/fonte.mjs:100-111`.
- Passo compartilhado `{"de": "entrada"}`: o corpo vem de `fluxo/<de>.md`, copiado para o arquivo do passo em cada fluxo
  (`fonte.mjs:106-107`). Usos hoje: `commit-na-branch-base` 41, `entrada` 23, `cadastro` 15, em 44 mestres.
- `skills/<s>/SKILL.md` dá só o front-matter e o H1 numa skill de fluxo (a trava `validar.mjs:142`: "skill de fluxo com corpo
  além do H1"); `skills/<s>/references/` é copiado; `template/` vira `references/template/...` (`escrever.mjs:250-251`).
- `skills/sabia/references/tipos.md` e `travas.md` são gerados (`compilar.mjs:94-101`).

**O SKILL.md compilado** (`escrever.mjs:119-181`, `skillMd`), em ordem: front-matter, H1, `## Regras`, `## Como seguir um fluxo`
("leia o arquivo dele (não os dos outros passos)", `:124`), `## Fluxos` (tabela Fluxo | Quando, só com mais de 1 fluxo, `:128-131`),
e **para cada fluxo** `## Fluxo <x>`: agente, corpo do mestre, tabela `# | Passo | Arquivo | Chama | Travas | Saídas`, grafo e travas
do fluxo (`:134-166`); depois `## Travas`, `## Arquivos`, `## No projeto`. É aqui que o ponto 1 mora: todos os fluxos num arquivo só.

**Links entre fluxos**: o destino de um id de fluxo é a âncora `SKILL.md#fluxo-<x>` (`escrever.mjs:83-84`, `destinoId`); o de um
passo é `references/<fluxo>/<id>.md`. A linha de entrada aponta para "a seção Entrada: desvios do fluxo do [Fluxo a](…SKILL.md#fluxo-a)"
(`escrever.mjs:241`). O texto de agentes também cita "colunas Chama e Saídas da tabela de cada fluxo no SKILL.md"
(`cli/instalacao/agentes.mjs:24`).

**Como mede**: `sabia skills medir` (`cli/comandos/fluxos.mjs:15-26`, `ajuda.mjs:142`) chama `medir()` (`compilar.mjs:49-80`):
compila num temporário e conta, por fluxo, as palavras do `SKILL.md` da skill dona + os passos do fluxo; na trilha, soma os fluxos
chamados (`chama`), cada um uma vez, e o SKILL.md de cada skill uma vez. "É a régua da simplificação: só informa, nunca falha"
(`compilar.mjs:51`). Já `node cli/exemplos.mjs <pasta> [--so <projeto>] [--sem-skills]` (`cli/exemplos.mjs:198-199`) gera o projeto
de exemplo com as skills instaladas, de onde saiu a contagem de 623 arquivos (`skills.md:3`).

**Travas e testes que conferem** (o que quebraria se um fluxo virar arquivo próprio):

- `conferirSaida` (`compilar.mjs:26-47`): todo link da saída para `base/…` tem de existir e toda âncora `#x` tem de existir no
  arquivo. Mover a seção `## Fluxo x` sem trocar `destinoId` quebra a compilação ("âncora #fluxo-x não existe").
- `validar` (`cli/instalacao/validar.mjs:122-142`): description ≤ 1024 e skill de fluxo sem corpo além do H1.
- `cli/instalacao/compilar.test.mjs`: `:66-75` (SKILL.md de 1 fluxo traz "## Fluxo a", "Agente:", "### Regras" e link
  `SKILL.md#fluxo-x`), `:118-120` (tabela `[x](#fluxo-x)` e "## Fluxo x"/"## Fluxo y" no SKILL.md), `:224-233` (linha da entrada com
  `SKILL.md#fluxo-a` e desvios com `SKILL.md#fluxo-x`), `:197-200` ("Agente: (subagente)" no SKILL.md), `:307-320` (o repo real valida,
  compila nos dois alvos, e o SKILL.md de sa-desenvolver contém "## Fluxo codificar" e os links `[sa-revisar.revisar]`).
- `cli/sabia.test.mjs:225` (`## Fluxo codificar` no SKILL.md instalado).
- `cli/atualizacao/prova.test.mjs` (prova de ponta a ponta: o framework instalado e compilado nos dois alvos, a rota e o grafo).
- Os ids de passo e de fluxo não mudam em nenhum dos 3 pontos; o que muda é onde o texto fica, logo as asserções acima que leem
  o SKILL.md mudam de arquivo, não de conteúdo.

## 3. A avaliação

**No repositório não há avaliação de skill.** O grep por avalia/eval/benchmark em `docs/` e `cli/` (`*.md`) acha só `docs/mercado.md`,
`docs/skills.md` (as citações abaixo) e `docs/integracoes/notas-web.md` (sem relação: é sobre ids de issue). Não há pasta `evals/`.
mercado.md confirma: "O Sabiá não tem nenhuma. [...] A fase 5 cria a primeira avaliação" (`mercado.md:29-31`).

**O que mercado.md diz que a avaliação mede** (`mercado.md:29-33`):
- **Prova de que funciona**, no molde do BMAD ("avaliações no repositório (`evals/`, com casos por agente)", `:29`) e da medida
  pública da Uvik: 50 tickets, **taxa de merge** (72% sem spec, 80% Spec Kit, 82% Kiro e BMAD, 84% OpenSpec, margem de 10 pontos,
  `:30-31`); a fonte é "Uvik, benchmark de 15/10/2026 [...] só tickets em Python, sem repetição independente" (`mercado.md:64`).
- **O tamanho do que o modelo lê**: palavras pela `sabia skills medir` (`:32`) e, na medida pública, minutos e tokens da fase de
  spec ("de 12 a 28 minutos e 35% dos tokens", `:33`).
- O pedido junta as duas: "Meça acerto e tokens" (`pedido.md:72`). Nenhum documento define "acerto".

**O que já existe e serve de régua, sem ser avaliação de modelo:**
- `sabia skills medir` (palavras por fluxo e por trilha, seção 2) — mede o custo, não o acerto.
- `docs/revisao/comportamento/comportamento.mjs` (na sabia-revisao): roda os mesmos casos na referência e na árvore atual pelas
  portas públicas (CLI e HTTP) e mostra a diferença (`comportamento.mjs:2-8`); a `foto` de um projeto instalado lista os arquivos e o
  texto (`ambiente.mjs:50-56`, usada em `casos.mjs:126`). Prova que o CLI não mudou; as skills compiladas mudam de propósito nesta fase.
- Projetos de exemplo `scrum-aberto`, `scrum-fechado`, `kanban-aberto`, `kanban-fechado` (`cli/exemplos/exemplos.test.mjs:21`,
  `cli/exemplos/dados.mjs:199`): servem de projeto onde rodar as tarefas da avaliação.

**A skill `skill-creator`** (não está em `~/.config/opencode/skills/`, que só tem `hex`; está em
`~/.claude/skills/synced/<org>/skill-creator/` e no plugin `~/.claude/plugins/marketplaces/claude-plugins-official/plugins/skill-creator`):
1. Casos de teste em `evals/` na pasta da skill, um por pasta, com o prompt e asserções (`SKILL.md:145-160`, `references/schemas.md`).
2. Cada caso roda em dois subagentes no mesmo turno: com a skill e a linha de base; ao melhorar uma skill, a base é a versão antiga
   copiada antes de editar (`skill-snapshot/`) (`SKILL.md:185-202`).
3. Guarda `total_tokens` e `duration_ms` de cada rodada em `timing.json` (`SKILL.md:228-234`).
4. Um subagente avaliador (`agents/grader.md`) julga cada asserção → `grading.json`; `scripts/aggregate_benchmark.py` gera
   `benchmark.json/.md` com taxa de acerto, tempo e tokens, média ± desvio e a diferença (`SKILL.md:246-252`); há o visualizador
   `eval-viewer/generate_review.py` e a comparação cega A/B (`agents/comparator.md`, `SKILL.md:346-348`).
5. Avalia também o disparo pela description: 20 consultas que devem e não devem disparar (`SKILL.md:356-379`).
É exatamente "avaliação antes, uma mudança por vez, avaliação depois" (`skills.md:13`) com acerto e tokens (`pedido.md:72`).

## 4. Os três pontos: o que muda, onde, o risco e o passo pequeno

Regra que vale para os três: não mudam ids de passo e de fluxo, comandos, nem o texto (`pedido.md:21-22`); muda onde o texto fica
e quantas vezes é lido. Cada passo é um commit, com `node --test` em `cli/` verde, `sabia skills medir` antes/depois no commit, e a
avaliação da seção 3 antes/depois (o corte só fica se o acerto não cair, `skills.md:13`).

**Prova de "nada mudou" comum aos três (passo 0, um commit, só teste):** um teste em `cli/instalacao/compilar.test.mjs` que compila o
repo real e guarda, por fluxo, o texto que o agente lê (o SKILL.md da skill + os passos), normalizado (sem os links e os títulos de
seção); depois de cada mudança, o mesmo conjunto de frases tem de continuar lá, só redistribuído. Mais a avaliação de base gravada.

### Ponto 1 — cada fluxo num arquivo próprio

- **O que muda:** `skillMd` (`escrever.mjs:119-181`) deixa no SKILL.md as regras, "Como seguir um fluxo", a tabela Fluxos (passa a
  existir também com 1 fluxo?) e as travas; a seção de cada fluxo (agente, corpo do mestre, tabela de passos, grafo, travas do fluxo,
  `:134-166`) vai para `references/<fluxo>/<fluxo>.md` (ou outro nome). `destinoId` (`escrever.mjs:83-84`) passa a apontar para esse
  arquivo em vez de `SKILL.md#fluxo-x`; a linha da entrada (`escrever.mjs:241`) e o texto "da tabela de cada fluxo no SKILL.md"
  (`agentes.mjs:24`) mudam junto; `medir` (`compilar.mjs:53-61`) passa a somar o arquivo do fluxo, e não o SKILL.md inteiro.
- **Arquivos:** `cli/instalacao/escrever.mjs`, `cli/instalacao/compilar.mjs` (`medir`), `cli/instalacao/agentes.mjs:24`, os testes
  `compilar.test.mjs:66-75,118-120,197-200,224-233,307-320` e `cli/sabia.test.mjs:225`. A fonte (`fluxo/`) não muda.
- **Risco:** é o de maior ganho (sa-status 4.040, sa-elm 3.992 palavras, `skills.md:8`) e o de maior risco: o agente passa a ter de
  abrir mais um arquivo antes do primeiro passo; o texto da `agentes.mjs:24` muda (texto que o agente lê, pede aprovação);
  overrides e toolkits que apontam para `SKILL.md#fluxo-x` (verificar `cli/instalacao/passos-de-toolkit.mjs` e
  `cli/comandos/toolkits/`) — `conferirSaida` (`compilar.mjs:26-47`) acusa todo link morto na compilação, o que dá a rede.
- **Passo pequeno:** (a) commit só do `destinoId` + a geração do arquivo do fluxo, mantendo a seção no SKILL.md (duplicado; testes
  verdes, links trocados); (b) commit que tira a seção do SKILL.md e ajusta os testes; (c) avaliação depois.

### Ponto 2 — passo comum lido de novo no mesmo fluxo

- **O que muda:** hoje o corpo de `fluxo/entrada.md`, `cadastro.md` e `commit-na-branch-base.md` é copiado no arquivo de cada passo
  `{"de": ...}` (`fonte.mjs:106-107`, `escrever.mjs:241-243`); usos: `commit-na-branch-base` 41, `entrada` 23, `cadastro` 15. Quando a
  trilha passa duas vezes pelo mesmo comum (o "gravar" de `skills.md:10`), o modelo lê o mesmo texto duas vezes. Candidato: gerar o
  comum uma vez (ex.: `sabia/references/<de>.md`) e o arquivo do passo ficar com a linha injetada (papel, branch, desvios) e o link.
- **Arquivos:** `cli/instalacao/escrever.mjs:238-245`, talvez `fonte.mjs:106-107`; teste `compilar.test.mjs:224-233` (hoje exige o
  corpo de `fluxo/entrada.md` dentro do arquivo do passo).
- **Risco:** troca uma leitura por um link a seguir em todo passo comum, inclusive na trilha que não repete; hoje a medida não diz
  quantas trilhas repetem o comum (falta medir antes); o texto "Papel deste fluxo..." fica.
- **Passo pequeno:** (a) commit só de medida: `medir` conta quantas vezes cada `de` aparece na trilha (informa, não falha); (b) se a
  repetição for real, o commit do link; (c) avaliação.

### Ponto 3 — textos longos

- **O que muda:** `fluxo/cadastro.md` (764 palavras com o front-matter; 578 no bloco, `skills.md:11`), com seções Entrada, Faça (6
  itens, o 5 "Corpo" por tipo), Saída e Pare se (`cadastro.md:4,10,34,46,51`). Candidato: a parte por tipo (o item 5) num arquivo por
  tipo ou ligada a `sabia/references/tipos.md`, lida só pelo tipo em uso.
- **Arquivos:** `fluxo/cadastro.md` e os arquivos novos; nenhum id muda. Os outros textos longos: os maiores pela `medir`
  (`sa-setup.configurar` 10.412 palavras próprias, `sa-especificar.elm` 7.756, `sa-refinar.detalhar` 7.363).
- **Risco:** é mudança de texto da fonte (pede aprovação, regra do dono); dividir pode perder a regra que vale para todos os tipos.
- **Passo pequeno:** um commit por texto, sem trocar frase, só mover; a prova do passo 0 (as mesmas frases continuam no que o fluxo
  lê) mais a avaliação.

Conferido: fora dos testes, só `escrever.mjs:84` e `:241` geram link `SKILL.md#fluxo-…` (grep em `cli/`), então o ponto 1 mexe em dois lugares.

## 5. Perguntas que restam

Só as que bloqueiam e que nenhum documento responde. Os documentos dizem *que* a avaliação vem antes e depois e mede acerto e tokens
(`skills.md:13`, `pedido.md:72`), não *como*.

**P1. O que é "acerto"?** (bloqueia tudo: sem ele não há "o acerto não caiu")
- a) A **taxa de merge** do ticket, como a medida pública (`mercado.md:30`).
- b) **Asserções por caso** julgadas por um avaliador, com a taxa de asserções cumpridas (`skill-creator`, `SKILL.md:246-252`;
  o molde do BMAD, "casos por agente", `mercado.md:29`).
- c) **O agente seguiu o fluxo**: os arquivos que ele gravou no projeto batem com o esperado, comparados pela `foto` como o
  `comportamento.mjs` já faz com o CLI (`ambiente.mjs:50-56`, `comportamento.mjs:2-8`).

**P2. Que tarefas, e quantas?**
- a) 50 tickets, como a Uvik (`mercado.md:30`).
- b) Casos por skill/agente, como o BMAD (`mercado.md:29`) e o `skill-creator` (`evals/` por skill, `SKILL.md:145`): começando
  pelas trilhas mais longas (`sa-refinar.detalhar`, `sa-prd.prd`, `sa-refinar.moldar`, `sabia skills medir`) e as skills do ponto 1
  (sa-status, sa-elm, `skills.md:8`).
- c) Os fluxos rodados num projeto de exemplo (`kanban-aberto`, o de `skills.md:3`, ou os quatro de `exemplos.test.mjs:21`).

**P3. Que modelo e que agente rodam a avaliação, e quantas rodadas por caso?** Nenhum documento diz. Base escrita: os dois alvos
instalados (Kiro e opencode, `mercado.md:34`); o `skill-creator` roda em subagente e dá média ± desvio, o que pede mais de uma rodada
(`SKILL.md:252`); a medida pública tem margem de 10 pontos e não foi repetida (`mercado.md:31,64`), então uma rodada só não distingue.
- a) Um alvo (opencode) e um modelo, N rodadas por caso (N a definir).
- b) Os dois alvos.

**P4. Quem julga?**
- a) Um subagente avaliador (`agents/grader.md`), ou a comparação cega A/B (`agents/comparator.md`) do `skill-creator`.
- b) Script determinístico sobre os arquivos gravados (o modelo do `comportamento.mjs`).
- c) O Daniel, pelo visualizador `eval-viewer` (`SKILL.md:17`).

**P5. Onde a avaliação mora?** `evals/` dentro de cada skill (`skill-creator`, `SKILL.md:145`) entraria no pacote compilado
(`escrever.mjs` copia a árvore de `skills/<s>/`, `:229-246`); a alternativa escrita é ao lado das réguas da revisão,
`docs/revisao/comportamento/` (na sabia-revisao). Não bloqueia o desenho, mas bloqueia o primeiro commit.

**P6. O ponto 1 e o 3 mudam texto que o agente lê** (`agentes.mjs:24` "da tabela de cada fluxo no SKILL.md"; a linha da entrada,
`escrever.mjs:241`; a divisão do `cadastro.md`), e texto só muda com aprovação (regra do dono). Pedir a aprovação junto com a P1?

## As respostas do Daniel (31/12/2026)

1. Acerto: afirmações por caso, que se conferem ("gravou a ficha com o pedido", "perguntou antes de assumir"), julgadas por um avaliador,
   como na `skill-creator`.
2. Tarefas: principalmente as trilhas de especificação e de desenvolvimento. O intuito do Sabiá, nas palavras dele: possibilitar um
   desenvolvimento assertivo com agente, sem alucinações; não é ter travas nem processos burocráticos, é um ambiente efetivo, simples e
   eficaz. As afirmações medem isso: o agente acerta sem inventar, e não para em burocracia.
3. Agente e rodadas: o opencode, com o modelo da sessão, 3 rodadas por caso, antes e depois.
4. Quem julga: um subagente avaliador; o Daniel vê a comparação antes e depois (média e desvio) e só decide se o corte fica.
5. Onde fica: em `docs/revisao/comportamento/` (ao lado das réguas da revisão), fora do pacote do npm.
6. Textos: pode redistribuir, desde que só mudem de lugar, sem mudar o sentido; o teste do passo 0 prova que o texto lido por fluxo é o
   mesmo, e o Daniel vê o que mudou de lugar.
7. Fato (31/12): o `docs/revisao/comportamento/` só existe na branch local `revisao-estrutural` (worktree `~/Pessoal/sabia-revisao`), não na
   `main`. A avaliação fica ao lado dele: `~/Pessoal/sabia-revisao/docs/revisao/avaliacao/`, com commit na `revisao-estrutural`. As
   mudanças das skills vão para uma branch `v3.9.5` criada da `main` depois do merge da 3.9.4.
