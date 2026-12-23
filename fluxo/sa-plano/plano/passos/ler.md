---
{"resumo": "Lê status.md, ficha, requisitos, prd.md do épico pai, Projeto do sabia.md, Regras aprendidas da equipe e do repositório e o steering de tecnologia e estrutura."}
---
## Entrada

A branch `<id>` e a pasta da spec com o `status.md`.

## Faça

Leia:

1. o `status.md` (Trilha, Autonomia);
2. a ficha `<planejamento>/fatias/ft-nnn-<slug>.md` da branch base (`git show origin/<branch_base>:<caminho>`): Regras,
   Cenários `CT-nn`, artefatos afetados com a versão de referência, linha Aprovado, Não muda, Decisões;
3. os requisitos da ficha, no caminho que o `npx sabia requisitos situacao <id>` mostra, e os que eles citam;
4. o `prd.md` do épico pai, na fatia de épico;
5. as Regras aprendidas da equipe do item, da branch base (`git show origin/<branch_base>:<planejamento>/regras-aprendidas.md`;
   sem o arquivo, não há), nunca as de outra equipe;
6. o Projeto e as Regras aprendidas do repositório, no `.sabia/sabia.md`, e o steering de tecnologia e estrutura.

## Pare se

- Sem ficha na branch base → "a ficha é do refinamento (`sa-refinar.detalhar`, agente `sa-especificador`)" e pare.
