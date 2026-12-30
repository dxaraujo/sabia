# 3.9.4, entrega 3: os requisitos nascem na montagem (item 8 e Anexo R1 a R14)

Item 8 e Anexo (R1 a R14) de `docs/planejamento-da-migracao.md` (PM), com os fatos de `docs/plano-3.9.4-entregas-3-a-5-perguntas.md`
(PERG) e as decisões de `docs/plano-3.9.4-decisoes.md` (DEC, a seção "Entrega 3 e o código morto" e as gerais). Levantamento na
branch `v3.9.4` depois da entrega 2 (`36b8fa00`). Só levantamento: nenhum código mudou.

## O caminho de hoje, em resumo

- `cli/acoes/projeto-do-rascunho.mjs:33`: com a extração, `requisitos: []` (não procura nem cria requisito); fora dela,
  `requisitosAbertos` (`projeto-do-rascunho/requisitos.mjs:6-8`).
- `projeto-do-rascunho/requisitos.mjs:17-21` `requisitosAfetados`: a primeira fatia que cita o id na Fonte/título `inclui`, a seguinte
  `altera`; gravado na ficha em `arquivos.mjs:85` (`artefatos_afetados`).
- `cli/requisitos/requisitos.mjs:467-477` `novo`: sem `--item`, grava no oficial `.sabia/planejamento/requisitos/<func>/`, `em-analise`,
  `draft`; um `sources` só, do `--arquivo`. `aprovar` (`:533-555`) grava `verified` de quem está na sessão; `--implementado` dá
  `situacao: implementado` (`:551`).
- `requisitos.mjs:681-702` `delta`: o delta OpenSpec por funcionalidade, ADDED/MODIFIED/REMOVED pela `acao`; cada requisito leva os
  cenários do `.feature` da fatia que o citam.
- `cli/migracao/reversa.mjs:410-428`: `unit.requisitos` ({ id `<unit>/RF-nn`, texto, prioridade, criterio }), `unit.rnf`, e o
  `apelidos` do RF pela coluna Origem.
- Princípio mantido: **o agente monta, o CLI confere e grava** (como na entrega 2).

