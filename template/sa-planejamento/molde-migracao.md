---
{"resumo": "Molde da migração: por onde agrupar as regras do legado, os grupos, as categorias, onde cada parte da extração entra e a resposta das casas vazias. O sabia reversa grade o confere."}
---
```markdown
# Molde da migração

**Agrupar por:** processo no destino

## Grupos

| Grupo | Depende de | Leva |
|---|---|---|
| Empréstimo | | tudo |
| Renovação | Empréstimo | só o que muda |

## Categorias

| Categoria | Depende de | O que entra |
|---|---|---|
| Pedido | | quem pode pedir e com que dados |
| Cálculo | Pedido | prazos, limites e valores |

## Onde cada parte entra

| Parte da extração | Grupo | Categoria |
|---|---|---|
| emprestimo | Empréstimo | Pedido |
| BIB-EMP-04..07 | Empréstimo | Cálculo |
| renovacao | Renovação | Cálculo |

## Casas vazias

| Casa vazia | Resposta |
|---|---|
| Renovação · Pedido | é o mesmo do empréstimo, decisão de bia.lima em 12/10 |
```

- **Agrupar por**: `processo no destino` · `processo na origem` · `arquivos no destino` · `arquivos na origem`.
- **Grupos e categorias**: os nomes são do projeto. O grupo vira release; a casa (grupo · categoria), épico. Só com um eixo, deixe
  uma categoria só.
- **Leva**: `tudo`, ou `só o que muda` em relação ao grupo de que ele depende.
- **Parte da extração**: a unit, o arquivo (da origem ou do destino, conforme o modo) ou os ids das regras. Vale a linha mais
  específica: a regra, depois o arquivo, depois a unit.
- **Casa vazia**: a casa sem regra nenhuma precisa de resposta. `Renovação · *` responde o grupo inteiro.
- **Casas**: ao gravar, o molde ganha a tabela `Casa | Grupo | Categoria`, com um id por casa (`CASA-01`), que a ficha cita. Não a escreva: o
  `sabia projeto` e o `sabia atualizar` a mantêm, e o id de uma casa não muda.
- Na conversa ele fica em `.sabia/local/molde-migracao.md`; o `sabia projeto --gravar` o leva para
  `<planejamento>/molde-migracao.md`. A migração seguinte parte dele: `npx sabia reversa grade --molde <arquivo>`.
