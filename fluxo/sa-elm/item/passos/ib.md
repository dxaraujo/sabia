---
{"resumo": "Cria o IB '[<id>] <título>' com a Descrição montada do documento do item e os Pontos de História sugeridos pelo tamanho, se a coluna ib está vazia; senão usa o existente."}
---
## Entrada

O id do Sabiá e a linha dele no `backlog.md` da branch base.

## Faça

Coluna `ib` vazia → crie o IB `[<id>] <título>` com o título do `backlog.md` (`elm_criar_wi`, tipo do IB no
`pa`, `equipe` = a sigla do item, iteração `backlog`, a da equipe, fora de sprint), com prévia. A prévia traz os **Pontos de História** sugeridos pelo tamanho do
item, começando pelo menor valor da faixa e subindo só por regra atendida, com a origem
(`Pontos de História: 5 pts (tamanho M; subiu por artefato afetado)`), pela tabela do [pontos.md](~/.sabia/framework/skills/sa-elm/references/pontos.md); `pontos <valor>` troca
antes do "sim". A prévia traz também a **Descrição**, passada em `descricao_md`: montada do documento do item, sem
inventar (fatia e bug: Pedido da ficha; sustentação: Pedido do registro; épico: o problema, no
`pitch.md` ou no `prd.md`, ou, antes deles, o Pedido da ficha; sem nenhum → pergunte uma frase), com a origem (`Descrição: do Pedido da ficha`); `descricao
<texto>` troca antes do "sim". Nunca crie IB sem Descrição: a PA a exige para concluir. Guarde o número para o passo
`gravar-ids`. Já tem `ib` → use esse; sem Descrição no EWM (`elm_ler_wi`) → ofereça a montada, com prévia
(`elm_atualizar_wi`). O item tem pai `ep-nn` com IB → o IB nasce filho dele.

## Saída

O número do IB → passo `linha-no-sprint`. Só o IB → passo `gravar-ids` (só a coluna `ib`).

## Pare se

- Sem o "sim" → passo `devolver`, sem nada criado.
