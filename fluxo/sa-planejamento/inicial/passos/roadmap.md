---
{"resumo": "Roadmap opcional: cria e revê as releases e as sub-releases (objetivos, datas, itens), conclui (quem tem produto) e converte o formato antigo."}
---
## Entrada

Equipe e acordos gravados, ou sem mudança (passo `inicio`).

## Faça

**Escopo `fechado` e ainda sem `cronograma.md`**: as releases nascem com os itens. Ofereça planejar o projeto inteiro
(`sa-planejamento.projeto`), na mesma sessão; com o sim, este passo termina.

Pergunte "usa roadmap?". Não → siga. Sim → leia `<planejamento>/roadmap.md` da branch base e `npx sabia roadmap --json`
(as releases com o avanço, o estado, o prazo, a previsão, com o farol, os itens sem release e os avisos) e mostre um
resumo: uma linha por release (`<release> · <Início> → <Fim> · <x> de <y> itens · previsão <data ou faixa> ·
atrasada | em risco`), as sub-releases recuadas logo abaixo da release delas (os `subs`), e os itens sem release. Pergunte o que muda. É o único caminho que edita o `roadmap.md`; a
coluna `release` de um item muda também na página dele, no painel.

- **Criar ou rever**, pelo template `sa-planejamento/roadmap.md`: o nome da release e os Objetivos (vários num campo,
  separados por ` · `). No escopo `aberto`, também o Início e o Fim (`AAAA-MM-DD`): sem o Fim, a release fica sem previsão,
  e avise a pessoa. No `fechado`, não pergunte as datas: elas saem dos itens. Mudar uma data é editar o campo: sem
  histórico no arquivo (o commit guarda o que era).
- **Precedência**: a release que só termina depois de outra leva `Depende de` com o nome dela, nos dois escopos. Proponha pela
  coluna `depende de` dos itens e pelos avisos do `sabia roadmap`; quem tem `produto` confirma.
- **Itens**: a coluna `release` do `backlog.md`, com o nome da release. Proponha os itens sem release, na ordem de valor e
  risco (a maior incerteza mais cedo). No épico, a coluna vale para as fatias que não têm a própria; ao mudar o épico de
  release, pergunte se as fatias abertas vão junto. O item concluído fica na release em que saiu. O backlog sem a coluna
  a ganha depois de `pai`.
- **Sub-release**: uma seção como a release, com `Dentro de` = o nome da release, logo depois dela (ou das irmãs).
  Um nível só: a sub-release não tem sub-release. As datas dentro do período da release. Ao criar a primeira sub-release de uma
  release com itens, pergunte para qual sub-release vai cada um: a coluna de cada item passa a ter o nome dela.
- **Concluir**: quando todos os itens da release terminaram (o aviso do `sabia roadmap`), ou a pedido, pergunte a
  quem tem `produto` "a <release> está concluída?". Só com o "sim" dela, `Concluída em` = hoje (ou a data que ela der).
  Sem quem tem `produto` na sessão, mostre os nomes com a booleana e não grave a conclusão. A sub-release conclui
  do mesmo jeito; a release com sub-releases só depois de todas elas (com alguma aberta, recuse e diga quais).
- **Formato antigo** (a tabela `Release | Objetivo | Épicos | Previsão`, que o `sabia roadmap` avisa): converta para
  uma seção por release, pedindo o Início e o Fim de cada uma (a Previsão antiga é só a sugestão do Fim); os épicos
  ganham a release na coluna do backlog; o que não é id (`a moldar (sa-refinar.moldar)`) sai.

Mostre o arquivo e as linhas do backlog que mudam e, com o "ok", grave os dois num commit só, pelo passo `commit-na-branch-base`, commit `planejamento: roadmap` (com a
conclusão, `planejamento: roadmap <release> concluída`).
