---
{"resumo": "Exemplo do <planejamento>/acordos.json, validado pelo acordos.schema.json da sa-planejamento."}
---
```json
{
  "$schema": "https://raw.githubusercontent.com/dxaraujo/sabia/main/schemas/acordos.schema.json",
  "modo": "kanban",
  "escopo": "aberto",
  "wip": {"em-andamento": 3, "em-revisao": 2},
  "sle": {"percentual": 85, "dias": 5},
  "alertas": {"mr_parado_dias": 1, "impedimento_dias": 7, "publicacao_pendente_dias": 3},
  "tamanhos": {"P": 4, "M": 1, "G": 3},
  "dod": ["CI verde", "aprovação de desenvolvedor ≠ autor (recomendada, não obrigatória)", "Evidência no MR", "Artefatos afetados no MR", "Lições aprendidas no status.json"],
  "classes_de_servico": {"urgente": "prioridade crítica", "urgente_passa_wip": true},
  "disjuntor": {"tentativas": 3, "horas": 4, "reprovacoes": 2, "paralelo": 1},
  "id_no_commit": false,
  "ct_no_teste": true
}
```

No `scrum`, entram também `"timebox_semanas": 2` e `"reserva_capacidade_pct": 20`. No escopo `fechado`, `"meta"` e, se houver, `"prazo"`, `"vazao_inicial"` e `"dias_por_tamanho"`.

| Chave | Valores | Quem lê |
|---|---|---|
| `modo` | `kanban` (sem sprint, review nem retrospectiva; o trabalho de cada item no `<planejamento>/kanban.md`) · `scrum` (com sprint, review e retrospectiva) | todos os fluxos que gravam o trabalho do item, `sabia status`, `sabia painel` |
| `escopo` | `aberto` (fluxo contínuo) · `fechado` (o trabalho é conhecido desde o início, com uma meta e, se houver, um prazo; item novo, bug e retrabalho ainda podem entrar) | `sabia roadmap`, `sabia metricas`, `sabia painel` |
| `meta` | só no `fechado`: onde o projeto quer chegar, numa frase, ex. `"desligar a folha antiga"` | `sabia painel` (tela Projeto), `sabia equipe` |
| `prazo` | só no `fechado`, opcional: a data em que o projeto precisa terminar, `"2027-04-02"`. Sem ele, a pergunta é quando termina | `sabia painel` (topo e tela Projeto), `sabia equipe` |
| `vazao_inicial` | só no `fechado`, opcional: os itens que a equipe acha que entrega por sprint (`scrum`) ou por semana (`kanban`), ex. `4`. Vale até haver 3 sprints ou 4 semanas fechadas | `sabia cronograma` |
| `dias_por_tamanho` | só no `fechado`, opcional: os dias úteis de cada tamanho até haver histórico, `{"P": 1, "M": 2, "G": 3}` (o padrão) | `sabia cronograma` |
| `timebox_semanas` | só no `scrum`: semanas da sprint | `sa-planejamento.sprint` (datas) |
| `wip` | limite por status ∈ `aceita` · `elegivel` · `em-andamento` · `em-revisao` (derivado do MR aberto); conta fatia e bug | `sa-status.painel`, `sa-desenvolver.iniciar`, `sabia status` |
| `sle` | o prazo esperado (SLE do Kanban): `percentual`% dos itens em até `dias` dias, ex. `{"percentual": 85, "dias": 5}`. O item em andamento com idade acima de `dias` vira aviso crítico. Opcional: sem a chave, não há aviso | `sa-status.painel` (idade), `sa-status.pendencias`, `sabia status` e `sabia painel` |
| `previsao` | o ponto de partida da previsão: `{"a_partir_de": "2026/Sprint 03"}` ou `{"a_partir_de": "2026-09-07"}` (no kanban, só a data). O que vem antes sai do Monte Carlo, mas fica no histórico. Se depois dele sobra menos de 3 sprints (ou 4 semanas), vale o histórico todo. Opcional: sem a chave, conta tudo | `sabia painel` (Roadmap e Métricas), `sabia metricas` |
| `alertas` | `mr_parado_dias` (padrão 1) · `impedimento_dias` (padrão 7) · `publicacao_pendente_dias` (padrão 3; só com ELM); opcional | `sa-status.painel`, `sabia status` |
| `reserva_capacidade_pct` | só no `scrum`: % do tempo da sprint para o atendimento; o planejamento converte em itens: vazão × pct ÷ (100 − pct) | `sa-planejamento.sprint`, `sa-atender.atender` |
| `tamanhos` | até quanto vale cada um, em números: `P` em horas, `M` e `G` em dias (maior que G é épico) | `sa-triar.triar`, `sa-desenvolver.iniciar` |
| `dod` | o checklist, um item por elemento | `sa-desenvolver.codificar`, `sa-revisar.mr` |
| `classes_de_servico` | `urgente` = o que torna o item urgente (vai ao topo, puxado sem aprovação) · `urgente_passa_wip`: `true` = pode passar o WIP em 1 | `sa-triar.triar`, `sa-desenvolver.iniciar` |
| `disjuntor` | teto da IA autopilot por item: `tentativas` (padrão 3) · `horas` (padrão 4; soma das durações dos passos, sem a espera) · `reprovacoes` (padrão 2; `ANALISE: AJUSTAR`, `VEREDITO: REVISAR` ou `VERIFICACAO: REJEITADO` seguidos) · `paralelo` (padrão 1; itens na IA autopilot ao mesmo tempo nesta máquina) | `sa-desenvolver` (IA autopilot), o CLI `npx sabia loop` |
| `id_no_commit` | `true` · `false` (o id da tarefa do EWM na mensagem do commit) | commit direto na branch base, `sa-status.pendencias` |
| `ct_no_teste` | `true` · `false` (a marca `<id> CT-nnn` no teste automatizado) | `sa-desenvolver.codificar`, `sa-status.pendencias` |
| `tags_no_mr` | opcional, `true` quando falta · `false` = as tags do item não vão como labels no MR, nem a linha Tags · Release na descrição | `sa-desenvolver.codificar` |

Cria: `sa-planejamento.inicial`; a `sa-planejamento.projeto` grava a `vazao_inicial` e os `dias_por_tamanho`. Ajusta: `sa-planejamento.retrospectiva` (com o "ok" de quem tem `produto`). Para
mostrar os acordos à pessoa, use uma tabela `Chave | Acordo`; o arquivo é sempre o JSON.
