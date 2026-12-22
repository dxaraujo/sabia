---
{"resumo": "Redistribui o que ainda não começou, mostra o que muda e o novo fim, e grava com o ok; a linha de base fica."}
---
## Entrada

O `cronograma.md` gravado, e o motivo: atrasou, entrou item, mudou uma precedência ou a release de um item, ou o
Reversa atualizou a extração.

## Faça

1. **O Reversa mudou** (só na migração): rode `npx sabia reversa atualizar` e mostre o que mudou. Regra nova ganha item, "já
   existe" ou "não vai"; regra que mudou num item aberto pede a revisão da ficha, e num entregue, a prova de novo; pergunta
   respondida vai à coluna Resposta do `cobertura.md` e libera as fatias. Com o ok, rode com `--gravar` e ajuste o
   `cobertura.md`. O item novo entra pela `sa-triar.cadastrar`, com os ids das regras numa linha da tabela Itens do
   `cobertura.md`. O caminho de volta é o
   `npx sabia reversa devolver`: o texto que a pessoa leva ao Reversa.
2. Rode `npx sabia cronograma --refazer` e mostre os itens que mudam de período, o fim novo contra o de antes e se cabe no
   prazo. Não cabe: as três saídas (vazão, data, escopo), e pergunte qual.
3. Com o ok de quem tem `produto`, rode com `--gravar`. A linha de base fica: a diferença aparece no burn-up.
4. **Outra linha de base** só quando quem tem `produto` diz que o projeto mudou de verdade (outra meta, outro prazo):
   `--refazer --nova-base --gravar`. Atraso não é motivo.
5. Com o `cobertura.md`, rode `npx sabia reversa cobertura`: a regra que ficou sem item (o cancelado, o dividido) vai à
   pessoa, "entra em qual, ou não vai?", e a linha do arquivo muda no mesmo commit. Refaça o mapa: `npx sabia reversa mapa --gravar`.

Mensagem do commit: `planejamento: cronograma refeito, fim <data>`.

## Saída

Com o ok → passo `commit-na-branch-base`. Sem o ok → o fluxo termina sem gravar.
