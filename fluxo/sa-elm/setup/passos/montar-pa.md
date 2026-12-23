---
{"resumo": "Monta o pa pela descoberta e pela pessoa, um bloco por mensagem."}
---
## Entrada

MCP e credencial conferidos, e as partes ligadas no passo `escopo`. No modo atualização, o `pa` atual.

## Faça

Rode `elm_setup_descobrir` e siga o roteiro de [pa.md](~/.sabia/framework/skills/sa-elm/references/pa.md), bloco a bloco, só os da parte
ligada: com os itens de trabalho, os blocos 1 a 6 e o 8, e o `pa` tem o `ccm`; com os requisitos, o bloco 7, e o `pa` tem o `rm`. São eles: project areas, time e categoria, tipos (IB,
tarefa e, opcional, Defeito), campos e obrigatórios (no IB, Pontos de História e Descrição são obrigatórios), transições (o caminho de cada estado aberto do IB e da tarefa até concluir), valores, valor por item (tarefas só `DEV` · `ESP` · `ATD`),
horas, links, DOORS Next (tipo e pasta de cada sigla; `EL` só com Telas = sim) e o backlog do produto (a
iteração que a importação usa). O time, a categoria e o backlog vão em `ccm.equipes.<sigla>`, com a sigla da equipe
(`npx sabia equipe`; na configuração inicial, a que a pessoa deu à `sa-setup`); o resto vale para todas. No modo kanban, também a
iteração de acompanhamento, opcional (bloco 8). Sem bloco do ETM e sem IBs de estrutura. Valor só da descoberta ou da pessoa.

## Saída

O `pa` montado, ainda não gravado → passo `et`.

## Pare se

- A pessoa não sabe um valor obrigatório → deixe em aberto, diga quem decide e pare o bloco.
