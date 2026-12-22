---
{"resumo": "Migração: pergunta por onde agrupar as regras (processos ou arquivos, na origem ou no destino) e em que categorias, monta o molde e fecha a grade sem casa vazia."}
---
## Entrada

O inventário e as decisões do passo `origem-reversa`.

## Faça

1. Rode `npx sabia reversa grade <pasta>`: sem o molde, ele mostra os grupos possíveis em cada um dos quatro modos.
2. **Já há um molde de outra migração parecida?** Rode com `--molde <arquivo>` e proponha partir dele: o mesmo desenho deixa as
   migrações comparáveis. As linhas de Onde cada parte entra se refazem.
3. Pergunte **por onde agrupar**, com a recomendação do comando e um exemplo dos grupos de cada modo:
   - processo no destino: as fases do sistema novo (o padrão quando ele já existe);
   - processo na origem: como o legado se divide;
   - arquivos no destino: as partes do código novo que mudam;
   - arquivos na origem: os programas do legado.
4. Pergunte os **grupos** (o que leva cada um: tudo, ou só o que muda) e as **categorias**, que são as etapas que se repetem
   dentro de cada grupo. Proponha a partir das units; os nomes são do projeto. Em cada um, de qual ele depende.
5. Escreva `.sabia/local/molde-migracao.md` pelo template `sa-planejamento/molde-migracao.md` e rode a grade de novo. Vale a linha
   mais específica: a regra, depois o arquivo, depois a unit.
6. Feche o que ela aponta: regra sem casa ganha linha; **casa vazia é pergunta** ("não muda nada aqui, ou ninguém olhou?"), e a
   resposta vai à tabela Casas vazias; casa com regra demais será dividida em mais de um épico.

## Saída

A grade sem regra sem casa e sem casa vazia por responder → passo `confronto`.
