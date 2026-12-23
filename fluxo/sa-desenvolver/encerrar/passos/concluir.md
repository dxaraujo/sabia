---
{"resumo": "Confere o merge e grava na branch base, num commit: concluida e concluida_em no item e na tarefa, concluido no épico na última fatia, os requisitos levados a docs/requisitos/, a linha Execução e, no kanban, as lições."}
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
   - na rápida e no completo, no `status.md` da pasta da spec, a linha `| Execução | … |` com o que `npx sabia loop
     resumo <id>` devolve (sem o loop nesta máquina, fica fora) e o Estado `mesclado AAAA-MM-DD` de cada repositório.
     Vai antes do archive, que a leva junto;
   - **os requisitos**: `npx sabia requisitos ligar <requisito> <arquivos>` com os da seção Artefatos afetados do MR, e o vínculo a
     refazer que o `conferir` mostrou. Depois, `npx sabia requisitos mover <id>` leva a `docs/requisitos/` o que a fatia aprovou, porque agora é o que
     o sistema faz, mesmo que ainda não tenha subido ao ELM. Mostre o que ficou e por quê; os arquivos que ele lista entram neste
     commit;
   - na migração (há `cobertura.md` no planejamento), a regra do legado que o trabalho achou e a extração não tinha vira
     linha na tabela Descobertas dele (`Descoberta | Onde | Item`); depois, o mapa refeito: `npx sabia reversa mapa --gravar`;
   - **no modo kanban, as lições**: mostre cada uma com a regra proposta e pergunte sim ou não, uma a uma. O sim vira
     linha nas Regras aprendidas do `.sabia/sabia.md` (`- <regra> · origem <id> · AAAA-MM-DD`), sem repetir a que já
     existe; o não fica no `status.md` (na trivial, no MR).

## Pare se

- Não mergeado → mostre o estado.
- Falta o MR de outro repositório → `falta o MR do <repositório>: !<iid> (<estado>)`: nem `concluida` nem archive.
- A gravação na branch base parou → mostre o que gravaria; o resto segue na próxima sessão pela entrada (item mergeado).
