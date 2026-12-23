---
{"resumo": "Formato do <planejamento>/roadmap.md (opcional): uma seção por release ou sub-release, com Dentro de, Objetivos, Início, Fim e Concluída em; os itens estão na coluna release do backlog."}
---
```markdown
# Roadmap

## R1

| Campo | Valor |
|---|---|
| Objetivos | cliente consulta o extrato sozinho · reduzir chamados de extrato em 30% |
| Início | 2027-01-04 |
| Fim | 2027-02-26 |
| Concluída em | |

## R2

| Campo | Valor |
|---|---|
| Objetivos | cobrança automática |
| Depende de | R1 |
| Início | 2027-03-01 |
| Fim | 2027-04-30 |
| Concluída em | |

## R2.1

| Campo | Valor |
|---|---|
| Dentro de | R2 |
| Objetivos | boleto registrado |
| Início | 2027-03-01 |
| Fim | 2027-03-31 |
| Concluída em | |

## R2.2

| Campo | Valor |
|---|---|
| Dentro de | R2 |
| Objetivos | cobrança por pix |
| Depende de | R2.1 |
| Início | 2027-04-01 |
| Fim | 2027-04-30 |
| Concluída em | |
```

- **Os itens** de uma release são os que a citam na coluna `release` do `backlog.md`: para mudar um item de release,
  mude a coluna, e o `roadmap.md` fica como está. A fatia e o bug sem a coluna valem a do épico pai. O avanço conta as
  fatias, os bugs e a sustentação; o épico conta pelas fatias dele.
- Release (o título da seção) e Objetivos são obrigatórios. Objetivos é um campo só: vários, separados por ` · `.
- **Início e Fim** (`AAAA-MM-DD`): no escopo `aberto`, uma pessoa os declara, e a release sem o Fim fica sem previsão. No
  `fechado`, não se escrevem: o painel os calcula pelas datas dos itens e, do que falta, pelo `cronograma.md`. Sem descrição e sem histórico de datas: mudar uma
  data é editar o campo, e o commit guarda o que era.
- Concluída em: a data em que quem tem `produto` declarou a release concluída; vazio enquanto não.
- Dentro de (opcional): faz da seção uma sub-release da release com esse nome. O nome é livre (`R2.1`, `1.1`): o
  Sabiá não deduz a release pelo número. Um nível só, logo depois da release; as datas dentro do período dela. Na
  release com sub-releases, o item vai numa delas. Ela soma o avanço das sub-releases, fica com a previsão da última e só
  conclui depois de todas.
- `Depende de` (opcional, os nomes das releases separados por vírgula): a release só termina depois dessas. É daqui, nos dois
  escopos, que saem as setas do Calendário; o da release vale para as sub-releases dela. No escopo `fechado`, o `sabia projeto`
  o preenche pelas precedências dos itens. Item que espera outro de uma release que o campo não diz, ou de uma posterior,
  vira aviso.
- Não há a previsão no arquivo: o painel a calcula por Monte Carlo, sorteando a vazão de fatias e bugs dos períodos
  passados (as sprints fechadas no modo `scrum`, as semanas no `kanban`), com as releases em sequência. A data é a de 85%
  de chance (P85), com a faixa P50 a P95; a sustentação fica fora. Precisa de 3 sprints ou 4 semanas de histórico. No
  escopo `aberto`, precisa também do Fim da release e de que os épicos dela já tenham fatias; no `fechado`, o épico sem
  fatias pesa a mediana das fatias dos épicos concluídos (≈).
- **Farol** (só no escopo `aberto`; no `fechado`, o farol é o do projeto contra o prazo): verde (P85 até o Fim), amarelo (só o P50 até o Fim), vermelho (nem o P50), cinza (pouco histórico).
  **Atrasada**: passou do Fim sem a Concluída em. **Em risco**: a previsão depois do Fim.
- O formato antigo (a tabela `Release | Objetivo | Épicos | Previsão`) ainda é lido, com aviso: a
  `sa-planejamento.inicial` o converte, pedindo o Início e o Fim de cada release. A lista `### Itens` e as Tags da release, de
  antes da 3.1, também: o `sabia atualizar` passa os itens para a coluna do backlog e tira as duas.

Escreve: só a `sa-planejamento.inicial` (com "usa roadmap?" = sim, a pedido): as releases, as datas e a conclusão.
A coluna `release` do item, quem tem `produto` muda também na página do item, no painel.
