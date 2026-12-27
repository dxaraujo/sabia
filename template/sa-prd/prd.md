---
{"resumo": "PRD do épico (prd.md), o texto para quem lê e aprova: Problema, Objetivos e métricas, Atores e Fora do escopo, com o checklist do validar."}
---
```markdown
# ep-<nn> · <título>

## Problema

<O problema na visão de quem sofre: quem, quando, quanto custa hoje. 3–6 linhas, do pitch.md.>

## Objetivos e métricas

- <objetivo> · <métrica: como se mede>

## Atores

| Ator | Quem é | Como interage |
|---|---|---|
| <Operador do faturamento> | <perfil> | <tela · API · agendamento · arquivo> |

## Fora do escopo

- <o que fica fora do épico>
```

As seções orientam a escrita, e a que não tem conteúdo não aparece. A aprovação, os requisitos, as Decisões, o Em aberto e as Mudanças ficam na ficha do
épico (`sa-refinar/epico.md`), e não aqui.

- O texto de cada requisito mora no arquivo dele, em `requisitos/`, ao lado deste PRD, e vai ao oficial com a aprovação.
- Sem caminho de arquivo, classe nem SQL.

## Checklist

- [ ] No PRD: Problema, Objetivos e métricas e Atores preenchidos, e nenhuma seção vazia.
- [ ] Na ficha: todo requisito com o arquivo dele, a ação e o que muda.
- [ ] Nenhuma regra, valor ou ator sem fonte (D-nn, ATA, requisito vigente ou código).
- [ ] Na ficha: todo Em aberto com Para quem e, se segura algo, o Bloqueia.
- [ ] EL só com Telas = `sim` e com o protótipo aprovado (D-nn `Protótipo v<N> aprovado`); UC só com Casos de uso = `sim`.
- [ ] Cada requisito confere com o Checklist do template do tipo (o do Sabiá, ou o do toolkit que desvia o tipo).
- [ ] Sem termo vago: superlativo, linguagem subjetiva, pronome sem referente, "etc.", "entre outros", "se possível", "quando for o caso".
