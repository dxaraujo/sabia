# Plano: tags, roadmap com Gantt e roadmap unificado

Desenvolvido direto no repositório, fora do fluxo do Sabiá. Ordem: 0 → A → B1–B3 → B4 → C, cada parte num commit
(ou MR) próprio.

## Parte 0 — O painel abre numa equipe escolhida

O quadro, as abas e os documentos são sempre de uma equipe. Hoje o `sabia painel --equipe <sigla>` já existe, mas
sem ele o painel abre na `ativa` do perfil e só pergunta quando não há perfil (`cli/painel.mjs:21–34`, uma lista de
links).

- `--equipe <sigla>`: abre direto na equipe (como hoje). Sigla que não é do projeto: o erro com as siglas válidas,
  antes de subir o servidor.
- Sem `--equipe`, com várias equipes: a página inicial é a escolha, com um combo box das equipes (nome e sigla),
  já marcado na `ativa` do perfil quando há, e o botão Abrir. O perfil não escolhe mais sozinho.
- Com uma equipe só: abre nela, sem a escolha.
- O seletor do topo segue trocando de equipe depois de aberto; o endereço `/<sigla>/` continua valendo direto.
- O log do comando mostra o link da escolha, ou o da equipe quando veio `--equipe`.
- Testes em `cli/painel.test.mjs`; a ajuda do `sabia painel` (`cli/sabia.mjs:2130`) e o README.

## Parte A — Tags

1. **Modelo.** Coluna `tags` no `backlog.md`, depois de `ib`, para todo tipo (épico, fatia, bug, sustentação): lista
   livre, separada por vírgula (`pagamento, legado`). `cli/tags.mjs`: `normalizarTags` (minúsculas, sem acento,
   kebab-case, até 30 caracteres, até 5 por item, sem repetida), `tagsParecidas`, `tagsEmUso` e `juntarTags`.
   O `editarTabela` acrescenta a coluna ao backlog antigo na primeira gravação que a usa. A `sa-refinar.fatiar`
   sugere às fatias as tags do épico (grava só com o "sim").
2. **Parecidas.** Tag nova com tags parecidas já gravadas → mostra as parecidas (até 3, as mais usadas primeiro) e
   pergunta: usar uma delas ou criar a nova. Nunca troca sozinho. Parecida = depois da normalização, distância de
   edição pequena (1 até 5 letras, 2 acima), singular e plural, as mesmas palavras em outra ordem, ou uma é o
   começo da outra (4+ letras). O servidor confere de novo (a tag nova parecida sem a confirmação é recusada). Os
   agentes usam `sabia tags --parecidas <tag…>`.
3. **Juntar.** Qualquer pessoa da equipe: pelo painel ou `sabia tags --juntar <de> <para>`, num commit só.
4. **Painel.** Checkbox "Tags" na barra (ligado por padrão, guardado no navegador) mostra ou esconde os chips no
   card e na Lista; filtro "Tags ▾" e a busca valem com ele desligado. O clique no chip filtra. Página do item:
   as tags, com edição. Aba Backlog: a coluna e o filtro `tag:`.
5. **MR (ligado por padrão).** As tags vão como `labels` no `gitlab_criar_mr` e se atualizam no retrabalho; a
   descrição ganha a linha "Tags · Release". `tags_no_mr: false` no `acordos.json` desliga.

## Parte B — Roadmap da equipe

### B1. Formato do `roadmap.md`

```markdown
# Roadmap

## R1

| Campo | Valor |
|---|---|
| Objetivos | cliente consulta o extrato sozinho · reduzir chamados de extrato em 30% |
| Início | 2027-01-04 |
| Fim | 2027-02-26 |
| Concluída em | |

### Itens
- cor-ep-03
- cor-ft-041
- cor-at-012
```

- Release, Objetivos, Início e Fim obrigatórios. Objetivos é um campo só (vários, separados por ` · `), da
  release. Sem descrição curta e sem histórico de datas: mudar uma data é editar o arquivo e fazer o commit.
- Itens de qualquer tipo, na ordem da prioridade. Um item numa release só (o agente recusa a segunda); a fatia de
  um épico que está em outra release é a fatia antecipada e sai da conta do épico.
- Sem a Previsão: o painel calcula.
- Concluída em: só quem tem `produto`, pela `sa-planejamento.inicial`; o Sabiá avisa quando todos os itens terminaram.
- O formato antigo (`Release | Objetivo | Épicos | Previsão`) continua lido, com aviso; a conversão pede as datas.

### B2. Previsão (`cli/roadmap.mjs`)

- Vazão: a média planejável das 3 últimas sprints fechadas (a da aba Métricas); a faixa vai da menor à maior.
- Releases em sequência; dentro delas, a ordem dos itens. Épico sem fatias: a mediana de fatias dos épicos
  concluídos, com ≈. Sustentação fora da vazão (usa o prazo, quando há). Sem sprint fechada: sem previsão, com aviso.
- Estado (`andamento`, `futura`, `passou`, `prazo`, `antes`, `depois`) e prazo (`atrasada`: passou do Fim sem
  concluir; `em risco`: a previsão depois do Fim), as regras do sabia-app.

### B3. Fluxos

- `sa-planejamento.inicial`: cria e revê as releases (objetivos, datas, itens), conclui (quem tem `produto`) e
  converte o formato antigo. É o único caminho para editar o roadmap: o painel só mostra.
- `sa-planejamento.sprint`: deixa de gravar a previsão; mostra as releases atrasadas ou em risco e pergunta se
  replaneja.
- Review e `sa-status`: a release em curso, os objetivos, o atraso e os avisos.

### B4. Aba Roadmap no painel (visual do sabia-app)

- Gantt (padrão), pelo `ReleaseGantt.tsx` do sabia-app, em HTML e CSS: a coluna fixa (o selo, os objetivos, o
  selo de prazo), o cabeçalho por mês com o "hoje", a barra na cor do estado (`data-estado`, filete de 4px), a
  linha do Fim até hoje, a faixa da previsão com ◆, a legenda e a linha das sprints com a meta. O clique na barra
  expande os itens (início real ao fim real; o que não começou, pontilhado onde a vazão o prevê).
- Lista, pelo `ReleaseSection.tsx`: um bloco por release (selo, objetivos um por linha, datas, previsão, "x de y
  itens") e a tabela Item · Tipo · Título · Tags · Situação · Avanço · Responsável.
- Itens sem release no fim da aba. No quadro: o selo da release no card (segue o checkbox "Tags") e o filtro
  "Release ▾".

## Parte C — Roadmap unificado

- `npx sabia roadmap`: página própria, só leitura e gerencial, com o Gantt da B4 agrupado por equipe (releases de
  todas num eixo comum, a previsão de cada uma pela vazão dela), lidas da branch base de cada equipe no remoto
  (`roadmapDeTodas`). Resumo no topo (em curso, atrasadas, em risco, avanço por equipe) e filtros por equipe,
  estado e tag. `--rede`, `--porta`, `--json`.
- O quadro é sempre de uma equipe: a aba "Roadmap das equipes" sai do painel.
