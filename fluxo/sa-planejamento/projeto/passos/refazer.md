---
{"resumo": "Redistribui o que ainda não começou, mostra o que muda e o novo fim, e grava com o ok; a linha de base fica."}
---
## Entrada

O `cronograma.md` gravado, e o motivo: atrasou, entrou item, mudou uma precedência ou a release de um item, ou o
Reversa atualizou a extração, ou os arquivos da migração saíram de sincronia.

## Faça

1. **O Reversa mudou** (só na migração): rode `npx sabia reversa atualizar` e mostre o que mudou. Regra nova ganha item, "já
   existe" ou "não vai"; regra que mudou num item aberto pede a revisão da ficha, e num entregue, a prova de novo; pergunta
   respondida vai à coluna Resposta do `cobertura.md` e libera as fatias; com a `migration/`, a 🔴 respondida e a 🟡
   confirmada viram REG na hora, como no passo `origem-reversa` (`requisitos novo REG … --fonte`). Com o ok, rode com `--gravar`
   e ajuste o `cobertura.md`. O item novo entra pela `sa-triar.cadastrar`, com os ids das regras numa linha da tabela Itens do
   `cobertura.md`. O caminho de volta é o
   `npx sabia reversa devolver`: o texto que a pessoa leva ao Reversa.
   **Projeto gravado com o molde e a extração que agora tem a `migration/`**: o `reversa atualizar` não converte o projeto (o
   molde, a tabela Itens do `cobertura.md` e as fichas antigas ficam como estão). Mostre a diferença (o épico passa a ser o
   contexto, a ficha leva as regras inteiras, o tipo e o não implementar) e decida com quem está na sessão: refazer o projeto
   pelo fluxo desde o passo `origem-reversa`, ou acrescentar só o que é novo pela `sa-triar.cadastrar`, mantendo o resto.
2. Rode `npx sabia cronograma --refazer` e mostre os itens que mudam de período, o fim novo contra o de antes e se cabe no
   prazo. Não cabe: as três saídas (vazão, data, escopo), e pergunte qual.
3. Com o ok de quem tem `produto`, rode com `--gravar`. A linha de base fica: a diferença aparece no burn-up.
4. **Outra linha de base** só quando quem tem `produto` diz que o projeto mudou de verdade (outra meta, outro prazo):
   `--refazer --nova-base --gravar`. Atraso não é motivo.
5. Com o `cobertura.md`, rode `npx sabia reversa sincronia`: ele confere a extração, o molde, o confronto, a cobertura, o
   cronograma, as fichas e as provas uns com os outros. Leve cada ponto à pessoa e acerte no arquivo que é a fonte, no mesmo
   commit: a regra sem item, "entra em qual, ou não vai?", na `cobertura.md`; a sem grupo, no `molde-migracao.md` (com a
   `migration/`, não há molde: a sincronia não o cobra); a do lugar que mudou
   no sistema novo, conferida de novo pelo passo `confronto`, no `confronto.md`; a resposta, também no Em aberto da ficha.
   O mapa é calculado e se refaz no commit.

Mensagem do commit: `planejamento: cronograma refeito, fim <data>`.

## Saída

Com o ok → passo `commit-na-branch-base`. Sem o ok → o fluxo termina sem gravar.
