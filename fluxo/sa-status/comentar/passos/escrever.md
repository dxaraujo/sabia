---
{"resumo": "Acrescenta o comentário no fim da seção Comentários do documento do item, com data, hora e usuário; o pedido com o texto já é o sim."}
---
## Entrada

O item, o documento dele e o texto do comentário.

## Faça

1. Sem o texto, pergunte "qual o comentário?". O texto é o da pessoa: não resuma, não complete e não corrija o que
   ela disse. Sem dado que identifique pessoas de fora da equipe (CPF, conta, nome de cliente).
2. A data e a hora são as da máquina: `date '+%Y-%m-%d %H:%M'`. O usuário é o da sessão.
3. O que entra, no fim da seção `## Comentários` (a seção nasce no fim do documento se ainda não existe):

   ```markdown
   ## Comentários
   ### 2026-12-10 14:32 · ana.souza
   Falta o layout do arquivo de exportação. Pergunto à área financeira.
   ```

   - um `### <AAAA-MM-DD HH:MM> · <usuario>` por comentário, o mais antigo primeiro, com uma linha em branco entre um
     e outro;
   - o texto vai embaixo, em Markdown simples, sem linha começando por `#`;
   - os comentários que já estão lá não mudam: comentário não se edita nem se apaga por aqui.
4. Nada mais muda no documento: nem o Aprovado, nem as outras seções, nem a linha do `backlog.md`.
5. O pedido com o texto já é o "sim": mostre o que entrou, sem perguntar.

## Saída

→ passo `commit-na-branch-base`, só com o documento do item e a mensagem `<ID> comentário`.

## Pare se

Sem o texto → nada é gravado; o fluxo termina.
