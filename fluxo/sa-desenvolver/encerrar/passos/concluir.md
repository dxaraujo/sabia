---
{"resumo": "Confere o merge e grava na branch base, num commit: concluida e concluida_em no item e na tarefa, concluido no épico na última fatia, os requisitos levados ao oficial, a execucao e, no kanban, as lições."}
---
## Entrada

O MR depois do merge (deste fluxo ou feito por fora) e a linha do item no `backlog.md` da branch base.

## Faça

1. **Confira o merge**: estado `merged` pelo `gitlab_obter_mr`. Sem o MCP: `git fetch` e diff vazio entre
   `origin/<branch_base>` e a branch nos arquivos da fatia. Com mais de um repositório, o de cada um, e a data do item é a
   do último merge; trivial fora do principal → com o "sim", apague a branch de atribuição no principal.
2. Pelo passo `gravar`, um commit `<FT> concluir` com:
   - no `backlog.md`, status `concluida` e `concluida_em` = data do merge; na linha Item · `desenvolvimento`, a mesma data;
   - o épico pai `fatiado` sem nenhuma outra fatia ou bug aberto → `concluido` e `concluida_em` na linha dele;
   - na rápida e no completo, no `status.json` da pasta da spec, a `execucao` com o que `npx sabia loop
     resumo <id> --json` devolve (sem o loop nesta máquina, fica fora) e, em cada repositório, `estado` `mesclado` e `mesclado_em`.
     Vai antes do archive, que a leva junto;
   - **os requisitos**: `npx sabia requisitos ligar <requisito> <arquivos>` com os da seção Artefatos afetados do MR, e o vínculo a
     refazer que o `conferir` mostrou. Com o `backlog.md` já em `concluida`, `npx sabia requisitos levar <id>` leva todos ao oficial como
     implementados e os libera. Mostre o que ficou e por quê; os arquivos listados entram neste commit;
   - na migração (há `cobertura.md` no planejamento), regra do legado que a extração não tinha vira
     linha nas Descobertas dele (`Descoberta | O que diz | Onde | Item`), com o próximo id livre, `DES-nn`. Ela também pede prova: a do
     item que a leva;
   - no merge aceito com 🔴 (CI ou revisão), um item nos `desvios` do `status.json`, antes do archive: `tipo` `aprovação`; `o_que`, a lista mostrada; `decisao`,
     `mergear assim mesmo: <usuario>, <motivo ou "não informado">`. Na trivial, a mesma frase na `obs` do item;
   - na virada com farol 🟡 ou 🔴 aceita no merge, `npx sabia reversa batimento --aceitar --motivo "<o motivo>"`, que registra no
     `cobertura.md` (ou no `cenarios.md`) quem aceitou, quando e o que faltava; e, na `obs` do item, `virada com farol <cor>, desvio aceito por
     <usuario> em AAAA-MM-DD`;
   - **no modo kanban, as lições**: a escolhida na pergunta do merge (mergeado por fora, pergunte aqui) vira
     linha nas Regras aprendidas do `.sabia/sabia.md` (`- <regra> · origem <id> · AAAA-MM-DD`), sem repetir a que já
     existe; a outra fica no `status.json` (na trivial, no MR).

## Pare se

- Não mergeado → mostre o estado.
- Falta o MR de outro repositório → `falta o MR do <repositório>: !<iid> (<estado>)`: nem `concluida` nem archive.
- A gravação na branch base parou → mostre o que gravaria; o resto segue na próxima sessão pela entrada (item mergeado).
