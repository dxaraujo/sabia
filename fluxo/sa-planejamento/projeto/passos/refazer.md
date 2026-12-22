---
{"resumo": "Redistribui o que ainda não começou, mostra o que muda e o novo fim, e grava com o ok; a linha de base fica."}
---
## Entrada

O `cronograma.md` gravado, e o motivo: atrasou, entrou item, mudou uma precedência ou a release de um item.

## Faça

1. Rode `npx sabia cronograma --refazer` e mostre os itens que mudam de período, o fim novo contra o de antes e se cabe no
   prazo. Não cabe: as três saídas (vazão, data, escopo), e pergunte qual.
2. Com o ok de quem tem `produto`, rode com `--gravar`. A linha de base fica: a diferença aparece no burn-up.
3. **Outra linha de base** só quando quem tem `produto` diz que o projeto mudou de verdade (outra meta, outro prazo):
   `--refazer --nova-base --gravar`. Atraso não é motivo.

Mensagem do commit: `planejamento: cronograma refeito, fim <data>`.

## Saída

Com o ok → passo `commit-na-branch-base`. Sem o ok → o fluxo termina sem gravar.
