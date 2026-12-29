---
{"resumo": "Propõe o acordos.json (modo, escopo, timebox, WIP, SLE, alertas, DoD, classes de serviço, reserva de capacidade, tamanhos, disjuntor, id no commit, CT no teste), validado pelo schema, e grava com a equipe."}
---
## Entrada

O `acordos.json` atual, se existe, e a equipe proposta (passo `equipe`).

## Faça

Proponha `<planejamento>/acordos.json` pelo template `sa-planejamento/acordos.md`, com o `$schema` e estes
padrões quando o time não diz outro valor. Mostre a proposta à pessoa como tabela `Chave | Acordo`.

- **`modo`**: pergunte sempre na equipe nova, sem padrão: `kanban` (sem sprint, review nem retrospectiva: a equipe puxa
  pela ordem do backlog, com vaga no WIP) ou `scrum` (com sprint, review e retrospectiva; é o que a pessoa costuma chamar de Scrum).
- **`escopo`**: pergunte sempre na equipe nova: `aberto` (o backlog cresce sem fim marcado) ou `fechado` (o
  trabalho já é conhecido, com uma meta a atingir; item novo e bug ainda podem entrar).
- **`meta`** e **`prazo`** (só no `fechado`): pergunte a meta, numa frase, e se há uma data para terminar (`AAAA-MM-DD`). O
  prazo é opcional: sem data, não grave a chave nem invente uma. A `vazao_inicial` e os `dias_por_tamanho` ficam para a
  `sa-planejamento.projeto`.
- **`previsao`** (opcional): `a_partir_de`, quando o começo do histórico não representa mais a equipe.
- **`timebox_semanas`** (só no `scrum`): padrão 2.
- **`wip`**: limite por status de fatia e bug (`aceita` · `elegivel` · `em-andamento` · `em-revisao`); padrão
  `em-andamento` e `em-revisao`.
- **`sle`** (opcional): o prazo esperado, `percentual` e `dias` (ex.: 85% dos itens em até 5 dias). Acima de `dias`, o
  item em andamento vira aviso crítico no painel e no Kanban.
- **`alertas`** (opcional): `mr_parado_dias` (padrão 1), `impedimento_dias` (padrão 7) e, só com os requisitos no ELM,
  `publicacao_pendente_dias` (padrão 3): depois de quantos dias da conclusão a publicação pendente no DOORS vira aviso
  crítico e sobe no painel.
- **`dod`**: CI verde · aprovação de desenvolvedor ≠ autor (recomendada, não obrigatória) · Evidência no MR · Artefatos afetados no MR · Lições aprendidas no `status.json`.
- **`classes_de_servico`**: `urgente` = prioridade `crítica` (vai ao topo e é puxada sem aprovação) ·
  `urgente_passa_wip` (padrão `true`: pode passar o WIP em 1). O resto segue a ordem das linhas.
- **`reserva_capacidade_pct`** (só no `scrum`): % do tempo da sprint para o atendimento (padrão 20). Sem as horas de cada tarefa, o
  planejamento converte em itens sobre a vazão de desenvolvimento e especificação (`sa-planejamento.sprint`, passo
  `capacidade`).
- **`tamanhos`**: sempre em números inteiros, `P` em horas, `M` e `G` em dias, cada um maior que o anterior; padrão `{"P": 4, "M": 1, "G": 3}`. Maior que G é épico.
- **`disjuntor`**: teto da IA autopilot por item, `tentativas` (padrão 3) · `horas` (padrão 4, soma das durações dos
  passos) · `reprovacoes` (padrão 2: reprovações seguidas da revisão ou da verificação) · `paralelo` (padrão 1: itens
  na IA autopilot ao mesmo tempo nesta máquina).
- **`id_no_commit`**: `true` ou `false` (o id da tarefa do EWM na mensagem do commit).
- **`ct_no_teste`**: `true` ou `false` (a marca `<id> CT-nnn` do cenário no teste automatizado).
- **`tags_no_mr`** (opcional; sem ela, `true`): `false` só se o time não quer as tags do item como labels no MR.

Mudar o `modo` de uma equipe que já trabalha: de `kanban` para `scrum`, troque o campo e planeje a primeira sprint. De
`scrum` para `kanban`, só entre sprints e à mão, no mesmo commit: junte as tabelas Itens de todos os `sprint-<nn>.md` num
`kanban.md` (a linha que passou de uma sprint a outra fica uma só, com o primeiro `iniciada_em`), passe as linhas do
`regras-aprendidas.md` para as Regras aprendidas do `.sabia/sabia.md` e apague `sprints/` e `regras-aprendidas.md`. Mostre a
lista do que muda e só faça com o "sim".

Valide contra o [acordos.schema.json](~/.sabia/framework/schemas/acordos.schema.json); o que
não passa volta à pessoa antes de gravar.

Mostre o `equipe.json` e o `acordos.json` juntos. Com o "ok", grave os dois pelo passo `commit-na-branch-base`, commit
`planejamento: equipe e acordos`.

## Saída

Com o "ok" → passo `commit-na-branch-base`. Ajuste → a proposta de novo.

## Pare se

Sem o "ok" → nada é gravado; o fluxo termina.
