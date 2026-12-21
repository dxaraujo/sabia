---
{"resumo": "Formato do <planejamento>/roadmap.md (opcional): uma seção por release, com Objetivos, Início, Fim, Concluída em e a lista dos itens."}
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
| Início | 2027-03-01 |
| Fim | 2027-04-30 |
| Concluída em | |

### Itens
- ep-05
```

- Release (o título da seção), Objetivos, Início e Fim são obrigatórios. Objetivos é um campo só: vários, separados
  por ` · `. As datas em `AAAA-MM-DD`. Sem descrição e sem histórico de datas: mudar uma data é editar o campo, e o
  commit guarda o que era.
- Itens: os ids do `backlog.md`, de qualquer tipo, um por linha, na ordem da prioridade (a maior incerteza mais
  cedo). Um item fica numa release só: a segunda vez é recusada. A fatia de um épico que está em outra release é a
  fatia antecipada e sai da conta do épico.
- Concluída em: a data em que quem tem `produto` declarou a release concluída; vazio enquanto não.
- Não há a previsão no arquivo: o painel a calcula pela vazão das três últimas sprints fechadas (a faixa, da menor à
  maior), com as releases em sequência; o épico sem fatias pesa a mediana das fatias dos épicos concluídos (≈); a
  sustentação fica fora. **Atrasada**: passou do Fim sem a Concluída em. **Em risco**: a previsão depois do Fim.
- O formato antigo (a tabela `Release | Objetivo | Épicos | Previsão`) ainda é lido, com aviso: a
  `sa-planejamento.inicial` o converte, pedindo o Início e o Fim de cada release.

Escreve: só a `sa-planejamento.inicial` (com "usa roadmap?" = sim, a pedido): as releases, as datas, os itens e a
conclusão. O painel só mostra.
