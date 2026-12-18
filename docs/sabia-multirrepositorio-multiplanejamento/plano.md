# Sabiá multirrepositório e multiplanejamento — plano de entrega

> Plano final da demanda descrita em [demanda.md](demanda.md)
> (a "demanda"). Lá estão o porquê e as decisões; aqui, o como e em que ordem. F01 a F15 e F21 concluídas (M1 e M2 completos); a próxima é a F16.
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
9. [Decisões de execução](#9-decisões-de-execução)

## 1. Como ler este plano

- **Fatia** = uma entrega vertical, com testes e documentação dela, que deixa o Sabiá funcionando. A numeração é a
  da seção 10 da demanda; a F21 nasceu na execução (E9) e roda logo depois da F02.
- **Tamanho:** P (até ~1 dia), M (2 a 4 dias), G (mais de 4 dias). Pela regra do próprio Sabiá, **toda fatia G é
  dividida antes de começar**; a divisão sugerida já vai junto (1a, 1b…).
- **Arquivos** = onde a mudança cai. Os números de linha são do 2.4.2 e servem de ponto de partida.

## 2. Versões e marcos

A mudança do formato do id, do formato dos agentes e da pasta dos ADRs **quebra compatibilidade**: é uma versão
maior. **Há uma publicação só, a 3.0.0**, com os quatro marcos prontos (E1). Os marcos são internos, sem versão
própria, e o `main` só recebe a integração nessa publicação.

| Marco | Fatias | O que entrega |
|---|---|---|
| M1 — Base | 1 a 6 | Ids com sigla, agentes simples, ADRs e glossário no `.sabia/`, migração no `sabia atualizar` (sigla e orientação) |
| M2 — Multiplanejamento | 7 a 13 | Segunda equipe no mesmo repositório, painel por equipe, roadmap de todas, impedimento entre equipes |
| M3 — Multirrepositório | 14 a 18 (+ `mcp-gitlabpr` novo) | Fatias que atravessam backend e frontend em repositórios separados |
| M4 — Verificação da migração | 20 | Comando que confere a migração e vira `ids_com_sigla` para `true` |
| Publicação **3.0.0** | 19 | Documentação revista; a integração vai para o `main` com a versão |

Depois do M1, as trilhas M2, M3 e M4 podem andar em paralelo; a fatia 18 espera a 11.

```
1 ──┬── 3 ──┬── 6 (migração) ──┬──► M1
    ├── 4 ──┘                  └── 20 ──► M4
2 ──┤   5 ──┘
    │
    ├── 7 ──┬── 10
    │       ├── 11 ──┬── 13 ──► M2
    ├── 8 ──┴── 9    │
    ├── 12           │
    │                │
    ├── 14 ──┬── 16 ─┤
    │        │       ├── 17 ── 18 ──► M3
    └── 15 ──┴───────┘
                                     19 ──► publicação 3.0.0 (main)
```

## 3. Regras de engenharia

Valem para todas as fatias.

1. **Nenhum caminho de planejamento fixo no código.** Toda leitura passa por um módulo só (`cli/equipes.mjs`, fatia
   1). O `prova.test.mjs` ganha a checagem: nenhum `".sabia/planejamento` literal fora dele.
2. **Um regex de id só**, exportado pelo mesmo módulo. A prova falha se aparecer outro `[A-Z]{2,3}-\d` no CLI.
3. **Testes para o comportamento novo**, no `cli/` (ou no `prova.test.mjs`).
4. **Fixtures com duas equipes e dois repositórios** a partir da fatia 7 e da 14; os testes de uma equipe continuam
   (o caso N = 1).
5. **Os fluxos mudam pelo compilador**: todo passo editado continua passando no `compilar.test.mjs` e na `sabia rota`.
6. **Cada fatia atualiza** a ajuda do CLI e a referência da skill que ela toca; a fatia 19 só revisa o conjunto.
7. **Versão** no `plugin.json` e no `cli/package.json` só uma vez, na publicação da 3.0.0, depois da fatia 19.
8. **Uma branch por fatia**, com a ficha (o registro do trabalho) atualizada na própria branch (seção 4.1).

## 4. Fatias

Cada fatia tem a sua ficha em [`fatias/`](fatias/): o registro do trabalho, para retomar de onde parou. Diz o que a
fatia atende do plano e da demanda (escopo e arquivos), o que já foi feito e o que mudou. Esta tabela aponta para elas.

### 4.1 Como executar: uma branch por fatia

- **Branch de integração:** `sabia3/integracao`, criada a partir de `main` com este plano (é nela que o plano mora).
  As fatias se mesclam nela; o `main` só a recebe uma vez, com as 21 fatias prontas, na publicação da 3.0.0 (E8).
- **Branch da fatia:** `sabia3/fNN-<nome>`, a partir de `sabia3/integracao` já com as fatias de que ela depende
  mescladas. Nome na ficha e na tabela abaixo.
- **Fatia G dividida** (2a, 2b…): as partes são commits (ou MRs) em sequência na mesma branch; cada parte deixa os
  testes verdes.
- **Ficha na branch:** ao começar, a ficha passa a `em andamento`; o que foi feito vai no "Registro de execução" e o
  que mudou em "Mudanças em relação ao plano". O MR leva a ficha `concluída`.
- **Status possíveis:** não iniciada · em andamento · concluída.
- **Fatia 12:** a branch `pa-por-equipe` no repositório do `mcp-elm` (versão 4.2.0) e a da fatia neste. O `mcp-elm` é
  publicado antes da 3.0.0, porque o `mcp.json` o fixa.
- **Fatia 15:** a mesma branch `sabia3/f15-mcp-gitlabpr` no repositório do `mcp-gitlabpr` (versão 2.3.0) e neste (só o `mcp.json`).
  Também é publicado antes da 3.0.0.
- **Commits:** a mensagem cita a fatia (`F07: …`); sem dados do produto de quem usa o Sabiá.

### 4.2 Marco M1 — Base

| Fatia | Tamanho | Branch | Depende de | Status |
|---|---|---|---|---|
| [F01 — Equipe, sigla e id](fatias/F01-equipe-sigla-id.md) | M | `sabia3/f01-equipe-sigla-id` | — | concluída |
| [F02 — Agentes em Markdown + capacidade](fatias/F02-agentes-markdown.md) | G → 2a, 2b, 2c | `sabia3/f02-agentes-markdown` | — | concluída |
| [F21 — Autopilot coordenado](fatias/F21-autopilot-coordenado.md) | G → 21a, 21b | `sabia3/f21-autopilot-coordenado` | [F02](fatias/F02-agentes-markdown.md) | concluída |
| [F03 — Nomes com a sigla](fatias/F03-nomes-com-sigla.md) | G → 3a, 3b, 3c | `sabia3/f03-nomes-com-sigla` | [F01](fatias/F01-equipe-sigla-id.md) | concluída |
| [F04 — ADRs em `.sabia/adr/`](fatias/F04-adr-no-sabia.md) | P | `sabia3/f04-adr-no-sabia` | [F01](fatias/F01-equipe-sigla-id.md) | concluída |
| [F05 — Glossário como escolha do projeto](fatias/F05-glossario-escolha.md) | M | `sabia3/f05-glossario-escolha` | — | concluída |
| [F06 — Migração no `sabia atualizar`](fatias/F06-migracao-atualizar.md) | M | `sabia3/f06-migracao-atualizar` | [F01](fatias/F01-equipe-sigla-id.md), [F03](fatias/F03-nomes-com-sigla.md), [F04](fatias/F04-adr-no-sabia.md) | concluída |

### 4.3 Marco M2 — Multiplanejamento

| Fatia | Tamanho | Branch | Depende de | Status |
|---|---|---|---|---|
| [F07 — CLI pela pasta da equipe](fatias/F07-cli-por-equipe.md) | G → 7a, 7b | `sabia3/f07-cli-por-equipe` | [F01](fatias/F01-equipe-sigla-id.md) | concluída |
| [F08 — Fluxos com `<planejamento>` e commit na base](fatias/F08-fluxos-planejamento.md) | G → 8a, 8b | `sabia3/f08-fluxos-planejamento` | [F01](fatias/F01-equipe-sigla-id.md) | concluída |
| [F09 — Steering](fatias/F09-steering-equipes.md) | M | `sabia3/f09-steering-equipes` | [F01](fatias/F01-equipe-sigla-id.md), [F08](fatias/F08-fluxos-planejamento.md) | concluída |
| [F10 — `sabia equipes adicionar`](fatias/F10-equipes-adicionar.md) | M | `sabia3/f10-equipes-adicionar` | [F07](fatias/F07-cli-por-equipe.md), [F08](fatias/F08-fluxos-planejamento.md) | concluída |
| [F11 — Painel](fatias/F11-painel-equipes.md) | G → 11a, 11b | `sabia3/f11-painel-equipes` | [F07](fatias/F07-cli-por-equipe.md) | concluída |
| [F12 — ELM por equipe](fatias/F12-elm-por-equipe.md) | M | `sabia3/f12-elm-por-equipe` | [F01](fatias/F01-equipe-sigla-id.md) | concluída |
| [F13 — Impedimento entre equipes](fatias/F13-impedimento-entre-equipes.md) | M | `sabia3/f13-impedimento-entre-equipes` | [F07](fatias/F07-cli-por-equipe.md), [F11](fatias/F11-painel-equipes.md) | concluída |

### 4.4 Marco M3 — Multirrepositório

| Fatia | Tamanho | Branch | Depende de | Status |
|---|---|---|---|---|
| [F14 — Repositórios](fatias/F14-repositorios.md) | M | `sabia3/f14-repositorios` | [F01](fatias/F01-equipe-sigla-id.md) | concluída |
| [F15 — MCP `gitlabpr`](fatias/F15-mcp-gitlabpr.md) | M (fora deste repositório) | `sabia3/f15-mcp-gitlabpr` | — | concluída |
| [F16 — Comandos por repositório e base por repositório](fatias/F16-comandos-por-repositorio.md) | M | `sabia3/f16-comandos-por-repositorio` | [F14](fatias/F14-repositorios.md) | não iniciada |
| [F17 — Item em N repositórios](fatias/F17-item-em-n-repositorios.md) | G → 17a, 17b, 17c | `sabia3/f17-item-em-n-repositorios` | [F14](fatias/F14-repositorios.md), [F15](fatias/F15-mcp-gitlabpr.md), [F16](fatias/F16-comandos-por-repositorio.md) | não iniciada |
| [F18 — Painel com N MRs](fatias/F18-painel-n-mrs.md) | M | `sabia3/f18-painel-n-mrs` | [F11](fatias/F11-painel-equipes.md), [F17](fatias/F17-item-em-n-repositorios.md) | não iniciada |

### 4.5 Marco M4 — Verificação da migração

| Fatia | Tamanho | Branch | Depende de | Status |
|---|---|---|---|---|
| [F20 — Verificação da migração](fatias/F20-verificacao-migracao.md) | M | `sabia3/f20-verificacao-migracao` | [F06](fatias/F06-migracao-atualizar.md) | não iniciada |

### 4.6 Publicação 3.0.0

| Fatia | Tamanho | Branch | Depende de | Status |
|---|---|---|---|---|
| [F19 — Documentação](fatias/F19-documentacao.md) | M | `sabia3/f19-documentacao` | todas as anteriores, a F20 inclusive | não iniciada |

## 5. Prova de ponta a ponta

Ao fim de cada marco, o `cli/prova.test.mjs` ganha um cenário completo, com fixtures sintéticas:

| Marco | Cenário |
|---|---|
| M1 | Projeto 2.4.2 → `sabia atualizar --sigla PAB` → `ids_com_sigla: false` e `.sabia/migracao-v3.md` com todos os ids, nomes, commits e branches a trocar → cadastro de um item novo (`PAB-FT-…`) → painel com o aviso de migração pendente → agentes gerados sem regras finas → `sabia rota` ok |
| M2 | O projeto do M1 → `sabia equipes adicionar PAG` → cada equipe cadastra e impede um item; COR impedida por PAG; PAG conclui; o painel da COR mostra "resolvido" e o da PAG mostra "citada como impedimento"; o roadmap mostra as duas |
| M3 | Principal + `repos/frontend` (remotos `--bare` locais) → um item que toca os dois → duas branches, dois MRs simulados → encerrar só com os dois mesclados |
| M4 | O projeto do M1 com a orientação aplicada na fixture → `sabia migracao verificar` passa e vira `ids_com_sigla` para `true`; com um id antigo esquecido num arquivo ou numa mensagem de commit → recusa e cita onde |

## 6. Migração da equipe que usa o Sabiá hoje

Hoje só a **PAB** usa o Sabiá, com uma equipe só. Na 3.0.0, todos os ids do projeto ganham a sigla, mas **o Sabiá
não faz a troca**: ele orienta, e a equipe decide quando e como (E2).

1. `npx sabia@3.0.0 atualizar` no projeto. O comando pede a sigla (`PAB`) e não segue sem ela; grava
   `"ids_com_sigla": false`.
2. O comando gera `.sabia/migracao-v3.md`: a orientação para o agente, com o levantamento de tudo que precisa
   ganhar a sigla (ids nos artefatos, nomes de arquivos e pastas, mensagens de commit, branches remotas abertas,
   títulos de IB e tarefa no EWM, marcas `CT-nn`) e os cuidados da reescrita do histórico.
3. Enquanto a chave é `false`, o Sabiá funciona normalmente; os ids novos nascem `PAB-…`; o painel avisa que a
   migração está pendente; `sabia equipes adicionar` recusa até a migração terminar.
4. A equipe segue a orientação quando quiser, com o agente. A reescrita do histórico e o push forçado
   (`--force-with-lease`, com a proteção do GitLab aberta e fechada de novo) são da equipe.
5. Até o M4, a equipe vira `ids_com_sigla` para `true` à mão. Com o M4, `sabia migracao verificar` confere o
   repositório, o histórico e as branches remotas, a `sa-elm` confere o ELM, e só então a chave vira `true`.
6. A conferência da proteção da base pela `sa-setup` (resto da fatia 2c) é decidida depois da F21 (E9).

## 7. Riscos do plano

| Risco | Efeito | Resposta |
|---|---|---|
| O modelo grava na pasta de outra equipe | planejamento misturado | travas da demanda 4.6: comando decide, marcador nos passos, commit confere a pasta |
| A fatia 8a é grande (63 arquivos de texto) | revisão cansativa, erro de cópia | mudança mecânica e validada pelo compilador (passo com o caminho literal não compila); revisão por amostragem + a prova |
| Reescrita do histórico feita pela equipe | clones quebrados, MRs perdidos | a orientação traz as condições e o roteiro (seção 6); a verificação do M4 confere o resultado |
| Ids antigos e novos convivendo enquanto a migração não termina | buscas e links com dois formatos | com `ids_com_sigla: false`, o regex aceita os dois; os novos já nascem com a sigla; aviso no painel |
| Ler o remoto de outra equipe (impedimento, roadmap) deixa o painel lento | painel demora | um `git fetch` por montagem, com cache curto; aviso "não atualizado" em vez de esperar |
| Mais pedidos de permissão no harness | atrito no dia a dia | guia por harness (2c) |
| GitLab sem a proteção configurável por quem roda a setup | autopilot desligado | a setup explica o que pedir ao administrador |

## 8. Resumo de esforço

| Marco | Fatias | P | M | G (já divididas) |
|---|---|---|---|---|
| M1 | 1–6, 21 | 1 (4) | 3 (1, 5, 6) | 3 (2, 3, 21 → 8 partes M/P) |
| M2 | 7–13 | — | 4 (9, 10, 12, 13) | 3 (7, 8, 11 → 6 partes M) |
| M3 | 14–18 | — | 4 (14, 15, 16, 18) | 1 (17 → 3 partes M) |
| M4 | 20 | — | 1 (20) | — |
| Publicação | 19 | — | 1 (19) | — |
| **Total** | **21 fatias → 31 entregas** (M1: 12 · M2: 10 · M3: 7 · M4: 1 · publicação: 1) | | | |

Ordem de grandeza: M1 é o maior marco (quebra de formato e migração); M2 e M3 são parecidos entre si.

## 9. Decisões de execução

Todas decididas; o plano está pronto para começar pela fatia 1, que só começa quando for liberada.

| # | Decisão |
|---|---|
| E1 | **Uma publicação só, a 3.0.0**, com M1, M2, M3 e M4 prontos; os marcos são internos, sem versão própria |
| E2 | Hoje só a **PAB** usa o Sabiá, e não existe legado com várias equipes. Todos os ids ganham a sigla; o `sabia atualizar` só cadastra a sigla e gera a orientação `.sabia/migracao-v3.md`; a equipe faz a troca quando e como decidir (fatia 6) |
| E3 | A máquina da implementação terá acesso ao repositório do `mcp-gitlabpr` (fatia 15) |
| E4 | A execução é documentada em Markdown no projeto, **uma ficha (registro) e uma branch por fatia** (seção 4) |
| E5 | `ids_com_sigla` é do projeto: `true` obrigatório nos novos; `false` só no legado até a migração terminar; com `false`, o Sabiá funciona, os ids novos nascem com a sigla e o painel avisa |
| E6 | Até o M4, a equipe vira a chave à mão. No M4, `sabia migracao verificar` (CLI) confere repositório, histórico e branches remotas, e a `sa-elm` confere o ELM (fatia 20) |
| E7 | `sabia equipes adicionar` recusa enquanto `ids_com_sigla` for `false` (fatia 10) |
| E8 | O plano mora na `sabia3/integracao`, criada do `main`; as fatias partem dela; o `main` só recebe na publicação da 3.0.0 |
| E9 | **Autopilot coordenado (F21, 17/12):** um coordenador `sa-autopilot` lança o `sa-desenvolvedor`, que segue o fluxo padrão e só acrescenta o retorno em `loop-<id>.md` pelas regras de `autopilot/regras.md`; os trechos de autopilot saem dos fluxos padrão; 6 agentes; sem depender de ferramenta. A F02 fecha sem mexer no autopilot; a conferência da proteção no GitLab (resto da 2c) é decidida depois da F21 |
| E10 | **17/12, com a pessoa:** todo id do Sabiá em minúsculas (`pab-ft-031`; F03, D6); a setup começa sempre com uma equipe, e as outras entram só pelo `sabia equipes adicionar`, que move e cria sem fazer commit (F10, D1 a D3); sem a chave `equipes`, o CLI recusa e manda rodar o `sabia atualizar` (F06, D1) |
