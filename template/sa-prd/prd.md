---
{"resumo": "PRD do épico (prd.md): Aprovado no topo, Problema, Objetivos e métricas, Atores, Requisitos (um bloco por requisito com Tipo e Ação), Fora do escopo, Decisões, Em aberto e Mudanças, com o checklist do validar."}
---
```markdown
# PRD — ep-<nn> <título>
**Aprovado:** <usuario> · <AAAA-MM-DD> | —

## Problema

<O problema na visão de quem sofre: quem, quando, quanto custa hoje. 3–6 linhas, do pitch.md.>

## Objetivos e métricas

- <objetivo> · <métrica: como se mede>

## Atores

| Ator | Quem é | Como interage |
|---|---|---|
| <Operador do faturamento> | <perfil> | <tela · API · agendamento · arquivo> |

## Requisitos

### <sigla>-<id> · <título>
**Tipo:** HF | UC | REG | MSG | EL | GL | RF | RNF · **Ação:** inclui | altera | exclui · **Fonte:** D-<nn> | ata-<nn> [mm:ss] | <sigla>-<id>

<corpo pelo template do tipo>

## Fora do escopo

- <o que fica fora do épico>

## Decisões

| D-nn | Decisão | Por quê | Quem | Quando | Fonte |
|---|---|---|---|---|---|
| D-04 | <decisão> | <por quê, numa frase \| —> | <nome> (<papel>) \| suposição | <AAAA-MM-DD> | conversa \| ata-nn \| e-mail \| protótipo v<N> |

## Em aberto

| Pergunta | Para quem | Bloqueia |
|---|---|---|
| <pergunta> | <nome (papel)> | <sigla>-<id> \| ft-nnn \| nada |

## Mudanças

| Versão | Data | O que mudou | Origem |
|---|---|---|---|
| v1 | <AAAA-MM-DD> | primeira versão | pedido |
```

- **Aprovado:** de quem tem `produto`, logo abaixo do título, gravado pela `sa-prd.prd` ou pelo Quadro Kanban. Mudança depois da aprovação tira a linha (volta a `—`),
  ganha uma linha em Mudanças e pede a aprovação de novo.
- **Id do requisito:** existente = `<sigla>-<id do ELM>` (sem ELM, o id da especificação vigente); novo = provisório
  `<sigla>-ep<nn>-<nn>` (ex.: `REG-ep03-01`; com a chave `equipes`, `REG-cor-ep03-01`), trocado pelo id do ELM na publicação da fatia. O id nunca é
  reaproveitado; o que sai fica com Ação exclui.
- **Requisito só citado** (o existente que não muda) vai no texto pelo id, sem bloco.
- **Decisões** continuam a numeração D-nn do `pitch.md`.
- **Mudanças:** Versão = `v<N>`; Origem ∈ pedido · `ata-nn` · `protótipo v<N>` · `ft-nnn`. A aprovação de cada versão
  é a linha Aprovado do topo.
- Sem caminho de arquivo, classe nem SQL. Seção sem conteúdo fica só com o título.

## Checklist

- [ ] Todas as seções presentes; Problema, Objetivos e métricas, Atores e Requisitos preenchidos.
- [ ] Todo requisito com id, Tipo e Ação.
- [ ] Nenhuma regra, valor ou ator sem fonte (D-nn, ATA, requisito vigente ou código).
- [ ] Todo Em aberto com Para quem e Bloqueia.
- [ ] EL só com Telas = `sim` e com o protótipo aprovado (D-nn `Protótipo v<N> aprovado`); UC só com Casos de uso = `sim`.
- [ ] Cada requisito confere com o Checklist do template do tipo (o do Sabiá, ou o do toolkit que desvia o tipo).
- [ ] Sem termo vago: superlativo, linguagem subjetiva, pronome sem referente, "etc.", "entre outros", "se possível", "quando for o caso".
