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
