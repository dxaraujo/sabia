# Sabiá multirrepositório e multiplanejamento — plano de entrega

> Plano final da demanda descrita em [demanda.md](demanda.md)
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
9. [Decisões de execução](#9-decisões-de-execução)

## 1. Como ler este plano

- **Fatia** = uma entrega vertical, com testes e documentação dela, que deixa o Sabiá funcionando. A numeração é a
  da seção 10 da demanda.
- **Tamanho:** P (até ~1 dia), M (2 a 4 dias), G (mais de 4 dias). Pela regra do próprio Sabiá, **toda fatia G é
  dividida antes de começar**; a divisão sugerida já vai junto (1a, 1b…).
- **CT-nn** = critério de aceite falsificável. Cada um vira teste automatizado no `cli/` (ou no `prova.test.mjs`) com
  a marca `Fnn CT-nn`.
- **Arquivos** = onde a mudança cai. Os números de linha são do 2.4.2 e servem de ponto de partida.

## 2. Versões e marcos

A mudança do formato do id, do formato dos agentes e da pasta dos ADRs **quebra compatibilidade**: o marco da base é
uma versão maior.

| Marco | Versão | Fatias | O que a equipe de hoje ganha |
|---|---|---|---|
| M1 — Base | **3.0.0** | 1 a 6 | Ids com sigla, agentes simples, ADRs e glossário no `.sabia/`, migração no `sabia atualizar` |
| M2 — Multiplanejamento | **3.0.1** | 7 a 13 | Segunda equipe no mesmo repositório, painel por equipe, roadmap de todas, impedimento entre equipes |
| M3 — Multirrepositório | **3.0.2** (+ `mcp-gitlabpr` novo) | 14 a 19 | Fatias que atravessam backend e frontend em repositórios separados; documentação revista (a 19 fecha a 3.0.2) |

A numeração é a decidida (E1): a quebra de compatibilidade fica toda na 3.0.0; a 3.0.1 e a 3.0.2 só acrescentam.

Depois do M1, as trilhas M2 e M3 podem andar em paralelo; a fatia 18 espera a 11.

```
1 ──┬── 3 ──┬── 6 (migração) ──► M1 3.0.0
    ├── 4 ──┘
2 ──┤   5 ──┘
    │
    ├── 7 ──┬── 10
    │       ├── 11 ──┬── 13 ──► M2 3.0.1
    ├── 8 ──┴── 9    │
    ├── 12           │
    │                │
    ├── 14 ──┬── 16 ─┤
    │        │       ├── 17 ── 18 ──► M3 3.0.2
    └── 15 ──┴───────┘
                                     19 ──► fecha a 3.0.2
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
8. **Uma branch por fatia**, com a ficha da fatia atualizada na própria branch (seção 4.1).

## 4. Fatias

Cada fatia tem a sua ficha em [`fatias/`](fatias/), com escopo, arquivos, critérios de aceite (CT-nn), como fechar e
o registro de execução. A ficha é a fonte do andamento; esta tabela só aponta para elas.

### 4.1 Como executar: uma branch por fatia

- **Branch de integração:** `sabia3/integracao`, criada a partir de `main` no começo do M1. As fatias se mesclam nela;
  ao fim de cada marco, ela vai para `main` com a versão (3.0.0, 3.0.1, 3.0.2) e a publicação.
- **Branch da fatia:** `sabia3/fNN-<nome>`, a partir de `sabia3/integracao` já com as fatias de que ela depende
  mescladas. Nome na ficha e na tabela abaixo.
- **Fatia G dividida** (2a, 2b…): as partes são commits (ou MRs) em sequência na mesma branch; cada parte deixa os
  testes verdes.
- **Ficha na branch:** ao começar, a ficha passa a `em andamento` e ganha a primeira linha do registro; cada commit
  relevante ganha uma linha; o que mudou em relação ao plano vai em "Desvios do plano". O MR leva a ficha `concluída`.
- **Status possíveis:** não iniciada · em andamento · em revisão · concluída · bloqueada (com o motivo na ficha).
- **Fatia 15:** a mesma branch `sabia3/f15-mcp-gitlabpr` no repositório do `mcp-gitlabpr` e neste (só o `mcp.json`).
- **Commits:** a mensagem cita a fatia (`F07: …`); sem dados do produto de quem usa o Sabiá.

### 4.2 Marco M1 — Base (3.0.0)

| Fatia | Tamanho | Branch | Depende de | Status |
|---|---|---|---|---|
| [F01 — Equipe, sigla e id](fatias/F01-equipe-sigla-id.md) | M | `sabia3/f01-equipe-sigla-id` | — | não iniciada |
| [F02 — Agentes em Markdown + capacidade](fatias/F02-agentes-markdown.md) | G → 2a, 2b, 2c | `sabia3/f02-agentes-markdown` | — | não iniciada |
| [F03 — Nomes com a sigla](fatias/F03-nomes-com-sigla.md) | G → 3a, 3b, 3c | `sabia3/f03-nomes-com-sigla` | [F01](fatias/F01-equipe-sigla-id.md) | não iniciada |
| [F04 — ADRs em `.sabia/adr/`](fatias/F04-adr-no-sabia.md) | P | `sabia3/f04-adr-no-sabia` | [F01](fatias/F01-equipe-sigla-id.md) | não iniciada |
| [F05 — Glossário como escolha do projeto](fatias/F05-glossario-escolha.md) | M | `sabia3/f05-glossario-escolha` | — | não iniciada |
| [F06 — Migração no `sabia atualizar`](fatias/F06-migracao-atualizar.md) | G → 6a, 6b | `sabia3/f06-migracao-atualizar` | [F01](fatias/F01-equipe-sigla-id.md), [F03](fatias/F03-nomes-com-sigla.md), [F04](fatias/F04-adr-no-sabia.md) | não iniciada |

### 4.3 Marco M2 — Multiplanejamento (3.0.1)

| Fatia | Tamanho | Branch | Depende de | Status |
|---|---|---|---|---|
| [F07 — CLI pela pasta da equipe](fatias/F07-cli-por-equipe.md) | G → 7a, 7b | `sabia3/f07-cli-por-equipe` | [F01](fatias/F01-equipe-sigla-id.md) | não iniciada |
| [F08 — Fluxos com `<planejamento>` e commit na base](fatias/F08-fluxos-planejamento.md) | G → 8a, 8b | `sabia3/f08-fluxos-planejamento` | [F01](fatias/F01-equipe-sigla-id.md) | não iniciada |
| [F09 — Steering](fatias/F09-steering-equipes.md) | M | `sabia3/f09-steering-equipes` | [F01](fatias/F01-equipe-sigla-id.md), [F08](fatias/F08-fluxos-planejamento.md) | não iniciada |
| [F10 — `sabia equipes adicionar`](fatias/F10-equipes-adicionar.md) | M | `sabia3/f10-equipes-adicionar` | [F07](fatias/F07-cli-por-equipe.md), [F08](fatias/F08-fluxos-planejamento.md) | não iniciada |
| [F11 — Painel](fatias/F11-painel-equipes.md) | G → 11a, 11b | `sabia3/f11-painel-equipes` | [F07](fatias/F07-cli-por-equipe.md) | não iniciada |
| [F12 — ELM por equipe](fatias/F12-elm-por-equipe.md) | M | `sabia3/f12-elm-por-equipe` | [F01](fatias/F01-equipe-sigla-id.md) | não iniciada |
| [F13 — Impedimento entre equipes](fatias/F13-impedimento-entre-equipes.md) | M | `sabia3/f13-impedimento-entre-equipes` | [F07](fatias/F07-cli-por-equipe.md), [F11](fatias/F11-painel-equipes.md) | não iniciada |

### 4.4 Marco M3 — Multirrepositório (3.0.2)

| Fatia | Tamanho | Branch | Depende de | Status |
|---|---|---|---|---|
| [F14 — Repositórios](fatias/F14-repositorios.md) | M | `sabia3/f14-repositorios` | [F01](fatias/F01-equipe-sigla-id.md) | não iniciada |
| [F15 — MCP `gitlabpr`](fatias/F15-mcp-gitlabpr.md) | M (fora deste repositório) | `sabia3/f15-mcp-gitlabpr` | — | não iniciada |
| [F16 — Comandos por repositório e base por repositório](fatias/F16-comandos-por-repositorio.md) | M | `sabia3/f16-comandos-por-repositorio` | [F14](fatias/F14-repositorios.md) | não iniciada |
| [F17 — Item em N repositórios](fatias/F17-item-em-n-repositorios.md) | G → 17a, 17b, 17c | `sabia3/f17-item-em-n-repositorios` | [F14](fatias/F14-repositorios.md), [F15](fatias/F15-mcp-gitlabpr.md), [F16](fatias/F16-comandos-por-repositorio.md) | não iniciada |
| [F18 — Painel com N MRs](fatias/F18-painel-n-mrs.md) | M | `sabia3/f18-painel-n-mrs` | [F11](fatias/F11-painel-equipes.md), [F17](fatias/F17-item-em-n-repositorios.md) | não iniciada |
| [F19 — Documentação](fatias/F19-documentacao.md) | M | `sabia3/f19-documentacao` | todas as anteriores | não iniciada |

## 5. Prova de ponta a ponta

Ao fim de cada marco, o `cli/prova.test.mjs` ganha um cenário completo, com fixtures sintéticas:

| Marco | Cenário |
|---|---|
| M1 | Projeto 2.4.2 → `sabia atualizar --sigla PAB --renomear-ids` (e, noutro cenário, `--manter-ids`) → cadastro de um item novo (`PAB-FT-…`) → agentes gerados sem regras finas → `sabia rota` ok |
| M2 | O projeto do M1 → `sabia equipes adicionar PAG` → cada equipe cadastra e impede um item; COR impedida por PAG; PAG conclui; o painel da COR mostra "resolvido" e o da PAG mostra "citada como impedimento"; o roadmap mostra as duas |
| M3 | Principal + `repos/frontend` (remotos `--bare` locais) → um item que toca os dois → duas branches, dois MRs simulados → encerrar só com os dois mesclados |

## 6. Migração da equipe que usa o Sabiá hoje

Hoje só a **PAB** usa o Sabiá. A migração acontece **uma vez**, no `sabia atualizar` para a 3.0.0, com a equipe
combinada:

1. Se for reescrever o histórico: fechar ou mesclar os MRs abertos; ninguém com commit local por publicar.
2. `npx sabia@3.0.0 atualizar` no projeto. O comando pede a sigla (`PAB`) e não segue sem ela.
3. Pergunta "renomear todos os ids?": a prévia mostra o que muda.
   - **Não:** os ids antigos seguem valendo como da PAB; os novos nascem `PAB-…`. Fim (dá para rodar
     `sabia equipes migrar PAB` depois).
   - **Sim:** troca nos arquivos e segue.
4. Pergunta "reescrever o histórico?":
   - **Sim:** o comando reescreve localmente e imprime o roteiro. A pessoa abre a proteção da base no GitLab, faz o
     push com `--force-with-lease`, fecha a proteção; todos clonam de novo e apagam `.sabia/local/wt/`.
   - **Não:** só os arquivos mudam.
5. Os passos fora do repositório, cada um com o "sim" da pessoa: branches remotas abertas, títulos no EWM, marcas
   `CT-nn`.
6. A `sa-setup` confere a proteção da base (fatia 2c).

## 7. Riscos do plano

| Risco | Efeito | Resposta |
|---|---|---|
| O modelo grava na pasta de outra equipe | planejamento misturado | travas da demanda 4.6: comando decide, marcador nos passos, commit confere a pasta |
| A fatia 8a é grande (63 arquivos de texto) | revisão cansativa, erro de cópia | mudança mecânica e validada pelo compilador (CT-01 da 8a); revisão por amostragem + a prova |
| Rebase do histórico | clones quebrados, MRs perdidos | opcional, com as condições conferidas pelo comando e o push feito pela pessoa (seção 6) |
| Ids antigos e novos convivendo (se a PAB não renomear) | buscas e links com dois formatos | um regex que aceita os dois e a marca `ids_sem_sigla` (fatia 1); `sabia equipes migrar` a qualquer hora |
| Ler o remoto de outra equipe (impedimento, roadmap) deixa o painel lento | painel demora | um `git fetch` por montagem, com cache curto; aviso "não atualizado" em vez de esperar |
| Mais pedidos de permissão no harness | atrito no dia a dia | guia por harness (2c) |
| GitLab sem a proteção configurável por quem roda a setup | autopilot desligado | a setup explica o que pedir ao administrador |

## 8. Resumo de esforço

| Marco | Fatias | P | M | G (já divididas) |
|---|---|---|---|---|
| M1 | 1–6 | 1 (4) | 2 (1, 5) | 3 (2, 3, 6 → 8 partes M/P) |
| M2 | 7–13 | — | 4 (9, 10, 12, 13) | 3 (7, 8, 11 → 6 partes M) |
| M3 | 14–19 | — | 5 (14, 15, 16, 18, 19) | 1 (17 → 3 partes M) |
| **Total** | **19 fatias → 29 entregas** (M1: 11 · M2: 10 · M3: 8) | | | |

Ordem de grandeza: M1 é o maior marco (quebra de formato e migração); M2 e M3 são parecidos entre si.

## 9. Decisões de execução

Todas decididas; o plano está pronto para começar pela fatia 1.

| # | Decisão |
|---|---|
| E1 | Versões **3.0.0** (base), **3.0.1** (multiplanejamento) e **3.0.2** (multirrepositório) |
| E2 | Hoje só a **PAB** usa o Sabiá. A migração fica no `sabia atualizar`: sigla obrigatória; perguntas de renomear os ids e de reescrever o histórico; com "não", os ids antigos seguem valendo (fatia 6) |
| E3 | A máquina da implementação terá acesso ao repositório do `mcp-gitlabpr` (fatia 15) |
| E4 | A execução é documentada em Markdown no projeto, **uma ficha e uma branch por fatia** (seção 4) |
