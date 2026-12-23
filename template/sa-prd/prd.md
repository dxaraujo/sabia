---
{"resumo": "PRD do épico (prd.md): Aprovado no topo, Problema, Objetivos e métricas, Atores, Requisitos (a tabela dos que o épico muda, com o texto no arquivo de cada um), Fora do escopo, Decisões, Em aberto e Mudanças, com o checklist do validar."}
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

| Requisito | Ação | O que muda | Fonte |
|---|---|---|---|
| HF-emprestimo-04 Renovar pelo site | inclui | o leitor renova sem ir ao balcão | D-02 |
| REG-2101 Validar empréstimo | altera | o limite passa de 5 para 8 livros | ata-03 [12:40] |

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
- **Requisitos:** o texto de cada um mora no arquivo dele, em `requisitos/`, ao lado deste PRD, e vai ao oficial com a aprovação; aqui vão o id, o título, a ação
  (inclui · altera · exclui), o que muda em uma frase e a fonte. O id não muda nem é reaproveitado. O existente que não muda não entra.
- **PRD antigo**, com um bloco por requisito: continua valendo; o texto passa ao arquivo quando a fatia o abre.
- **Decisões** continuam a numeração D-nn do `pitch.md`.
- **Mudanças:** Versão = `v<N>`; Origem ∈ pedido · `ata-nn` · `protótipo v<N>` · `ft-nnn`. A aprovação de cada versão
  é a linha Aprovado do topo.
- Sem caminho de arquivo, classe nem SQL. Seção sem conteúdo fica só com o título.

## Checklist

- [ ] Todas as seções presentes; Problema, Objetivos e métricas, Atores e Requisitos preenchidos.
- [ ] Todo requisito da tabela com o arquivo dele, a ação e o que muda.
- [ ] Nenhuma regra, valor ou ator sem fonte (D-nn, ATA, requisito vigente ou código).
- [ ] Todo Em aberto com Para quem e Bloqueia.
- [ ] EL só com Telas = `sim` e com o protótipo aprovado (D-nn `Protótipo v<N> aprovado`); UC só com Casos de uso = `sim`.
- [ ] Cada requisito confere com o Checklist do template do tipo (o do Sabiá, ou o do toolkit que desvia o tipo).
- [ ] Sem termo vago: superlativo, linguagem subjetiva, pronome sem referente, "etc.", "entre outros", "se possível", "quando for o caso".
