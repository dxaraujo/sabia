---
{"resumo": "Roda o sabia projeto, mostra as sprints ou semanas até o fim, o caminho crítico e se cabe no prazo; não cabendo, mostra as três saídas; com o ok de quem tem produto, grava."}
---
## Entrada

O rascunho completo.

## Faça

1. Rode `npx sabia projeto .sabia/local/projeto.md --inicio <data>` e mostre: o que entra em cada sprint ou semana, o
   caminho crítico, o fim e se cabe no prazo.
2. **Não cabe**: o comando diz a vazão que seria necessária, a data realista e o que sairia do escopo. Mostre as três e
   pergunte qual. Não encolha tamanhos nem tire precedência para a conta fechar.
3. Diga o que o plano não sabe: a vazão é estimada até haver histórico, e bug e item novo ainda vão entrar.
4. Peça o "ok" a quem tem `produto`: "grava <n> itens, <n> releases e a linha de base com fim em <data>?".
5. Com o ok, rode de novo com `--gravar`. Ele escreve o `backlog.md`, o `roadmap.md`, as fichas curtas e o
   `cronograma.md`, sem commit. Na origem Reversa, também o `cobertura.md`, o `molde-migracao.md`, o
   `confronto.md`, o `mapa-migracao.md`, a foto `extracao.json` e, nas fichas, as perguntas em aberto, a conferência com o
   legado e o que não implementar.
6. Ofereça a planilha para quem não abre o painel: `npx sabia planilha`. Quando ela voltar preenchida, `npx sabia planilha ler
   <arquivo>` mostra o que muda; com o ok, `--gravar`.

Mensagem do commit: `planejamento: projeto até <fim>`.

## Saída

Gravado → passo `commit-na-branch-base`. Mudança → o passo do que muda.

## Pare se

- Sem o "ok" → nada é gravado; o rascunho fica em `.sabia/local/projeto.md` para continuar depois.
