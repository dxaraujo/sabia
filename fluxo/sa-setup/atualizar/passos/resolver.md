---
{"resumo": "Resolve as pendências com a pessoa, uma por vez, levando cada arquivo ao formato de hoje sem perder conteúdo."}
---
## Entrada

A lista das pendências.

## Faça

Uma pendência por vez. Diga o arquivo, o que falta e a sua proposta; grave com o "sim". O destino de cada uma:

| Pendência | Como fica |
|---|---|
| requisito que só existe no PRD | um arquivo por requisito em `<planejamento>/epicos/<ep>-<slug>/requisitos/`, no formato do [elm-arquivo.md](~/.sabia/framework/template/sa-elm/elm-arquivo.md), com o texto como está; na ficha do épico, um item em `requisitos` ([epico.md](~/.sabia/framework/template/sa-refinar/epico.md)); do PRD, o bloco sai |
| seção do pitch ou do PRD que é da ficha do épico | cada conteúdo no campo dele ([epico.md](~/.sabia/framework/template/sa-refinar/epico.md)), sem perder nada; a seção sai do texto |
| ficha do épico com decisão de número repetido | pergunte qual muda; o novo é o próximo livre, e quem cita o antigo acompanha |
| pitch aprovado sem dizer se é para investir | pergunte a quem tem `produto` e grave em `investimento` |
| documento em `docs/requisitos/` | `<planejamento>/requisitos/`, um arquivo por requisito, por funcionalidade |
| requisito na pasta de uma fatia que terminou | `npx sabia requisitos levar <id> --funcionalidade <nome>`: pergunte a funcionalidade |
| cópia de um passo que hoje faz parte de outro | copie o passo de hoje (`npx sabia skills copiar <passo>`), leve para ele só o que a cópia muda e apague a antiga |
| linha ou seção que falta ou sobra no `.sabia/sabia.md` | a do modelo que o aviso cita, com o que o projeto já dizia no lugar certo |
| release sem Início e Fim, item sem campo obrigatório | pergunte o valor à pessoa |
| branch com o id sem a sigla | quem é dono dela renomeia: `git branch -m <antiga> <nova>`, push da nova e MR trocado, se houver |
| branch ou worktree em curso com a spec no formato antigo | dentro dela: traga a branch base e rode `npx sabia atualizar` |
| `pa` do ELM incompleto | `sa-elm.setup` |

Com os itens de trabalho no ELM e os ids trocados nesta atualização, ofereça trocar os títulos pela `sa-elm.item`:
`[FT-031] …` → `[cor-ft-031] …`.

## Saída

As pendências resolvidas, ou deixadas pela pessoa → passo `rodar-de-novo`.

## Pare se

- Nunca invente valor, data, responsável nem texto de requisito: o que não está no projeto, a pessoa diz.
- Nunca apague um arquivo antes de mostrar que o conteúdo dele está no lugar novo.
- Nunca reescreva o histórico do git nem mexa na branch de outra pessoa.
