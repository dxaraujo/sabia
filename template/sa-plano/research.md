---
{"resumo": "As seções dos fatos que a sa-pesquisar devolve; no completo, a sa-plano guarda no research.md só os que pesam numa decisão."}
---
```markdown
# Pesquisa — ft-<nnn> <título>

## Perguntas e respostas
1. <pergunta> → <fato> (`caminho/arquivo.ext:42`, `:88-97`)

## Fluxo atual
<ponto de entrada → … → dado, com arquivo:linha em cada passo>

## Análogos
| Funcionalidade | Arquivos | O que imitar |
|---|---|---|

## Reaproveitar
| Componente | Onde | Para quê |
|---|---|---|

## Dados
<tabelas e colunas reais, índices e chaves; só a consulta e a contagem, nunca dado real>

## Testes
<onde estão, como rodar só eles (Comandos do sabia.md), o que já cobrem, fixtures a usar>

## Documentação × código
- <sigla>-<id> × `arquivo:linha` — <divergência>

## Restrições e riscos
<concorrência, volume, transação, dependências externas, DDL necessária>

## Não encontrado
<o que foi procurado e não existe — evita que o plano invente>
```

A `sa-pesquisar` devolve os fatos nestas seções. O arquivo só existe no completo e guarda só o que mudou ou sustenta uma decisão
do plano: seção sem conteúdo não aparece, e o que já está na ficha, no delta ou no desenho não se repete. Nada de opinião nem
solução: só fatos com `arquivo:linha`. O Não encontrado fica sempre que há algo nele, porque evita que o plano invente.
