---
{"resumo": "Formato do <planejamento>/roadmap.md (opcional): uma seção por release ou sub-release, com Dentro de, Objetivos, Tags, Início, Fim, Concluída em e a lista dos itens."}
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

### Itens
- ep-03
- ft-041
- at-012

## R2

| Campo | Valor |
|---|---|
| Objetivos | cobrança automática |
| Tags | cobranca |
| Início | 2027-03-01 |
| Fim | 2027-04-30 |
| Concluída em | |

## R2.1

| Campo | Valor |
|---|---|
| Dentro de | R2 |
| Objetivos | boleto registrado |
| Tags | boleto |
| Início | 2027-03-01 |
| Fim | 2027-03-31 |
| Concluída em | |

### Itens
- ep-05

## R2.2

| Campo | Valor |
|---|---|
| Dentro de | R2 |
| Objetivos | cobrança por pix |
| Tags | pix |
| Início | 2027-04-01 |
| Fim | 2027-04-30 |
| Concluída em | |

### Itens
- ft-060
```

- Release (o título da seção), Objetivos, Início e Fim são obrigatórios. Objetivos é um campo só: vários, separados
  por ` · `. As datas em `AAAA-MM-DD`. Sem descrição e sem histórico de datas: mudar uma data é editar o campo, e o
  commit guarda o que era.
- Itens: os ids do `backlog.md`, de qualquer tipo, um por linha, na ordem da prioridade (a maior incerteza mais
  cedo). Um item fica numa release só: a segunda vez é recusada. A fatia de um épico que está em outra release é a
  fatia antecipada e sai da conta do épico.
- Concluída em: a data em que quem tem `produto` declarou a release concluída; vazio enquanto não.
- Dentro de (opcional): faz da seção uma sub-release da release com esse nome. O nome é livre (`R2.1`, `1.1`): o
  Sabiá não deduz a release pelo número. Um nível só, logo depois da release; as datas dentro do período dela. A
  release com sub-releases não tem `### Itens`: todo item fica numa sub-release. Ela soma o avanço das sub-releases,
  fica com a previsão da última e só conclui depois de todas.
- Tags (opcional): até 5, separadas por vírgula, com as regras das tags dos itens (minúsculas, sem acento,
  kebab-case). A sub-release tem as dela, sem herdar as da release. O `sabia tags --juntar` troca também aqui.
- Não há a previsão no arquivo: o painel a calcula por Monte Carlo, sorteando a vazão de fatias e bugs dos períodos
  passados (as sprints fechadas no modo `scrum`, as semanas no `kanban`), com as releases em sequência. A data é a de 85%
  de chance (P85), com a faixa P50 a P95; o épico sem fatias pesa a mediana das fatias dos épicos concluídos (≈); a
  sustentação fica fora. Precisa de 3 sprints ou 4 semanas de histórico e, no escopo `aberto`, do Fim da
  release: sem data, não há previsão.
- **Farol**: verde (P85 até o Fim), amarelo (só o P50 até o Fim), vermelho (nem o P50), cinza (pouco histórico).
  **Atrasada**: passou do Fim sem a Concluída em. **Em risco**: a previsão depois do Fim.
- O formato antigo (a tabela `Release | Objetivo | Épicos | Previsão`) ainda é lido, com aviso: a
  `sa-planejamento.inicial` o converte, pedindo o Início e o Fim de cada release.

Escreve: só a `sa-planejamento.inicial` (com "usa roadmap?" = sim, a pedido): as releases, as datas, os itens e a
conclusão. O painel só mostra.
