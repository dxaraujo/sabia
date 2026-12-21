---
{"resumo": "Roadmap opcional: cria e revê as releases e as sub-releases (objetivos, tags, datas, itens), conclui (quem tem produto) e converte o formato antigo."}
---
## Entrada

Equipe e acordos gravados, ou sem mudança (passo `inicio`).

## Faça

Pergunte "usa roadmap?". Não → siga. Sim → leia `<planejamento>/roadmap.md` da branch base e `npx sabia roadmap --json`
(as releases com o avanço, o estado, o prazo, a previsão pela vazão, os itens sem release e os avisos) e mostre um
resumo: uma linha por release (`<release> · <Início> → <Fim> · <x> de <y> itens · previsão <data ou faixa> ·
atrasada | em risco`), as sub-releases recuadas logo abaixo da release delas (os `subs`), e os itens sem release. Pergunte o que muda. É o único caminho que edita o roadmap: o painel
só mostra.

- **Criar ou rever**, pelo template `sa-planejamento/roadmap.md`: o nome da release, os Objetivos (vários num campo,
  separados por ` · `), o Início e o Fim (obrigatórios, `AAAA-MM-DD`) e os itens, de qualquer tipo, na ordem de valor
  e risco (a maior incerteza mais cedo). Proponha os itens sem release. Um item fica numa release só: se a pessoa
  põe numa segunda, diga em qual ele está e pergunte se muda. Mudar uma data é editar o campo: sem histórico no
  arquivo (o commit guarda o que era).
- **Sub-release**: uma seção como a release, com `Dentro de` = o nome da release, logo depois dela (ou das irmãs).
  Um nível só: a sub-release não tem sub-release. As datas dentro do período da release. A release com sub-releases
  não tem itens próprios: ao criar a primeira sub-release de uma release com itens, pergunte para qual sub-release
  vai cada um e tire a lista `### Itens` da release.
- **Tags** (opcional, na release e na sub-release, até 5): pergunte as tags de cada uma; a sub-release não herda as
  da release. Antes de gravar, confira as novas com `npx sabia tags --parecidas <tag…>`: se alguma parece uma que já
  existe, mostre as parecidas e pergunte qual fica; nunca troque sozinho. As tags das releases não vão para o MR.
- **Concluir**: quando todos os itens da release terminaram (o aviso do `sabia roadmap`), ou a pedido, pergunte a
  quem tem `produto` "a <release> está concluída?". Só com o "sim" dela, `Concluída em` = hoje (ou a data que ela der).
  Sem quem tem `produto` na sessão, mostre os nomes com a booleana e não grave a conclusão. A sub-release conclui
  do mesmo jeito; a release com sub-releases só depois de todas elas (com alguma aberta, recuse e diga quais).
- **Formato antigo** (a tabela `Release | Objetivo | Épicos | Previsão`, que o `sabia roadmap` avisa): converta para
  uma seção por release, pedindo o Início e o Fim de cada uma (a Previsão antiga é só a sugestão do Fim); os épicos
  viram os itens; o que não é id (`a moldar (sa-refinar.moldar)`) sai.

Mostre o arquivo e, com o "ok", grave pelo passo `commit-na-branch-base`, commit `planejamento: roadmap` (com a
conclusão, `planejamento: roadmap <release> concluída`).

## Saída

Roadmap com o "ok" → passo `commit-na-branch-base`. Sem roadmap ou sem o "ok" → passo `seguir`.

## Pare se

Sem condição própria.
