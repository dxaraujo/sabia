---
{"resumo": "concluida e concluida_em no backlog e na linha da sprint; na última fatia aberta do épico fatiado, o épico concluido; na rápida e no completo, a linha Execução do loop no status.md; tudo no mesmo commit."}
---
## Entrada

A data do merge e a linha do item no `backlog.md` da branch base.

## Faça

1. Pelo passo `gravar`, commit `<FT> concluir`: no `backlog.md`, status `concluida` e `concluida_em` = data do merge;
   na linha Item · `desenvolvimento` da sprint, `concluida_em` = a mesma data.
2. Fatia ou bug com `pai` `ep-nn`: se o épico está `fatiado` e não resta nenhuma outra fatia ou bug dele aberto
   (`nova`, `aceita`, `elegivel`, `em-andamento` ou `impedida`), grave também `concluido` e `concluida_em` na linha do épico, no
   mesmo commit.
3. Rápida e completo, no mesmo commit `<FT> concluir`, no `status.md` da pasta da spec (já na branch base, pelo merge):
   a linha `| Execução | … |`, com o que `npx sabia loop resumo <id>` devolve, que traz também as voltas de revisão e o
   tempo em revisão (da abertura do MR ao merge, as métricas de revisão do painel; sem o loop nesta máquina, a linha fica
   fora) e, com mais de um repositório, o Estado `mesclado AAAA-MM-DD` de cada linha da tabela. Fica antes do archive,
   que a leva junto.
   Na migração (há `cobertura.md` no planejamento), rode `npx sabia reversa mapa --gravar` e leve o mapa no mesmo commit.
4. **Lições.** No modo kanban não há retrospectiva: mostre cada lição do item com a regra proposta e pergunte sim ou não, uma a uma.
   O sim vira uma linha nas Regras aprendidas do `.sabia/sabia.md` (`- <regra> · origem <id> · AAAA-MM-DD`), no mesmo
   commit; o não fica só no `status.md` (na trivial, no MR). A regra que já existe não se repete.

## Pare se

- A gravação na branch base parou → mostre o que gravaria; o resto segue na próxima sessão pela entrada (item mergeado).
